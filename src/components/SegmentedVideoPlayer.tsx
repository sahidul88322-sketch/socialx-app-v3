import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { VideoSegment } from '../types/socialx';
import { fetchVideoSegments } from '../lib/socialxService';

function formatTime(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '0:00';
  const s = Math.floor(totalSec);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface SegmentedVideoPlayerProps {
  parentCollection: 'posts' | 'reels';
  videoId: string;
  originalMediaURL: string;
  posterURL?: string;
  segmentCount?: number;
  knownDurationSec?: number | null;
  className?: string;
  containerClassName?: string;
  isVlog?: boolean;
  mutedDefault?: boolean;
  controlsVisible?: boolean;
  onVideoErrorFallback?: () => void;
}

/**
 * Plays all ordered 30-second Cloudinary video segments sequentially inside
 * ONE continuous video player with a unified timeline scrubber, silent next-segment
 * preloading, and automatic fallback to the preserved original video URL.
 */
export function SegmentedVideoPlayer({
  parentCollection,
  videoId,
  originalMediaURL,
  posterURL,
  segmentCount = 0,
  knownDurationSec = null,
  className = 'w-full h-full object-contain',
  containerClassName = 'relative w-full h-full bg-slate-950 flex items-center justify-center overflow-hidden',
  isVlog = false,
  mutedDefault = false,
  controlsVisible = true,
}: SegmentedVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pendingAutoPlayRef = useRef(false);
  const pendingSeekOffsetRef = useRef<number | null>(null);

  const [segments, setSegments] = useState<VideoSegment[]>([]);
  const [segmentsLoaded, setSegmentsLoaded] = useState(segmentCount <= 0);
  const [useOriginalFallback, setUseOriginalFallback] = useState(segmentCount <= 0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [localTime, setLocalTime] = useState(0);
  const [localDuration, setLocalDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(mutedDefault);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const segRetryCountRef = useRef<Record<string, number>>({});
  const origRetryCountRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex(0);
    setLocalTime(0);
    setLocalDuration(0);
    setIsPlaying(false);
    setPlaybackError(null);
    setReloadNonce(0);
    segRetryCountRef.current = {};
    origRetryCountRef.current = 0;
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    pendingAutoPlayRef.current = false;
    pendingSeekOffsetRef.current = null;

    if (!segmentCount || segmentCount <= 0 || !videoId) {
      setSegments([]);
      setSegmentsLoaded(true);
      setUseOriginalFallback(true);
      return;
    }

    let cancelled = false;
    setSegmentsLoaded(false);
    setUseOriginalFallback(false);

    void fetchVideoSegments(parentCollection, videoId).then((loaded) => {
      if (cancelled) return;
      if (loaded.length > 0) {
        setSegments(loaded);
        setUseOriginalFallback(false);
      } else {
        setSegments([]);
        setUseOriginalFallback(true);
      }
      setSegmentsLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, [parentCollection, videoId, segmentCount]);

  useEffect(() => {
    function handleFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement === containerRef.current));
    }
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
  }, []);

  const hasMultiSegments = !useOriginalFallback && segments.length > 1;
  const activeSegment = !useOriginalFallback && segments.length > 0
    ? segments[Math.min(activeIndex, segments.length - 1)]
    : null;
  const nextSegment =
    hasMultiSegments && activeIndex + 1 < segments.length ? segments[activeIndex + 1] : null;

  const activeSrc = activeSegment ? activeSegment.mediaURL : originalMediaURL;

  // Compute cumulative segment offsets for the unified single-timeline scrub bar
  const segmentTimeline = useMemo(() => {
    let cursor = 0;
    const offsets = segments.map((seg) => {
      const start = cursor;
      const dur =
        Number.isFinite(seg.durationSec) && seg.durationSec > 0
          ? seg.durationSec
          : Math.max(0.5, seg.endSec - seg.startSec);
      cursor += dur;
      return { start, duration: dur, end: cursor };
    });
    const total =
      cursor > 0
        ? cursor
        : typeof knownDurationSec === 'number' && knownDurationSec > 0
          ? knownDurationSec
          : localDuration;
    return { offsets, total };
  }, [segments, knownDurationSec, localDuration]);

  const currentGlobalTime = useMemo(() => {
    if (useOriginalFallback || segments.length === 0) return localTime;
    const segOffset = segmentTimeline.offsets[activeIndex]?.start ?? 0;
    return Math.min(segmentTimeline.total || Infinity, segOffset + localTime);
  }, [useOriginalFallback, segments.length, segmentTimeline, activeIndex, localTime]);

  const totalGlobalDuration = useMemo(() => {
    if (useOriginalFallback || segments.length === 0) {
      return localDuration || knownDurationSec || 0;
    }
    return segmentTimeline.total || knownDurationSec || localDuration || 0;
  }, [useOriginalFallback, segments.length, segmentTimeline.total, localDuration, knownDurationSec]);

  const progressPct =
    totalGlobalDuration > 0
      ? Math.min(100, Math.max(0, (currentGlobalTime / totalGlobalDuration) * 100))
      : 0;

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setShowControls(true);
    if (isPlaying) {
      hideTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
      }, 2600);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      setShowControls(true);
    } else {
      scheduleHideControls();
    }
  }, [isPlaying, scheduleHideControls]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      // If finished at the very end of last segment, restart cleanly from segment 1
      if (
        hasMultiSegments &&
        activeIndex >= segments.length - 1 &&
        v.duration > 0 &&
        v.currentTime >= v.duration - 0.15
      ) {
        pendingAutoPlayRef.current = true;
        pendingSeekOffsetRef.current = 0;
        setActiveIndex(0);
        setLocalTime(0);
        return;
      }
      void v.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      v.pause();
    }
  }, [hasMultiSegments, activeIndex, segments.length]);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    const next = !isMuted;
    setIsMuted(next);
    if (v) v.muted = next;
  }, [isMuted]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement === el) {
      void document.exitFullscreen?.();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (Number.isFinite(v.duration) && v.duration > 0) {
      setLocalDuration(v.duration);
    }
    if (pendingSeekOffsetRef.current !== null) {
      const target = Math.max(
        0,
        Math.min(
          Number.isFinite(v.duration) && v.duration > 0 ? v.duration - 0.1 : pendingSeekOffsetRef.current,
          pendingSeekOffsetRef.current
        )
      );
      try {
        v.currentTime = target;
      } catch {
        // Ignore seek failure before metadata completes
      }
      setLocalTime(target);
      pendingSeekOffsetRef.current = null;
    }
    if (pendingAutoPlayRef.current) {
      pendingAutoPlayRef.current = false;
      void v.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, []);

  const handleEnded = useCallback(() => {
    if (hasMultiSegments && activeIndex + 1 < segments.length) {
      // Seamless automatic transition to the next ordered segment
      pendingAutoPlayRef.current = true;
      pendingSeekOffsetRef.current = 0;
      setIsBuffering(true);
      setActiveIndex((prev) => prev + 1);
      setLocalTime(0);
    } else {
      setIsPlaying(false);
    }
  }, [hasMultiSegments, activeIndex, segments.length]);

  const handleVideoError = useCallback(() => {
    const segKey = activeSegment ? activeSegment.id : '__orig__';
    const wasPlaying = isPlaying || pendingAutoPlayRef.current;

    // 1. Automatic single retry on the current segment / source for transient mobile 4G blips
    if (!useOriginalFallback && activeSegment) {
      const tried = segRetryCountRef.current[segKey] ?? 0;
      if (tried < 1) {
        segRetryCountRef.current[segKey] = tried + 1;
        setIsBuffering(true);
        setPlaybackError(null);
        pendingAutoPlayRef.current = wasPlaying;
        pendingSeekOffsetRef.current = localTime > 0.2 ? localTime : null;
        if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          setReloadNonce((n) => n + 1);
        }, 900);
        return;
      }

      // 2. Fallback to the preserved original video URL at matching global timestamp
      if (originalMediaURL) {
        const resumeAt = currentGlobalTime;
        setUseOriginalFallback(true);
        setPlaybackError(null);
        pendingSeekOffsetRef.current = resumeAt > 0.2 ? resumeAt : null;
        pendingAutoPlayRef.current = wasPlaying;
        setIsBuffering(wasPlaying);
        return;
      }
    }

    // Automatic single retry on original URL before showing inline Retry overlay
    if (origRetryCountRef.current < 1 && originalMediaURL) {
      origRetryCountRef.current += 1;
      setIsBuffering(true);
      setPlaybackError(null);
      pendingAutoPlayRef.current = wasPlaying;
      pendingSeekOffsetRef.current = localTime > 0.2 ? localTime : null;
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = window.setTimeout(() => {
        retryTimerRef.current = null;
        setReloadNonce((n) => n + 1);
      }, 900);
      return;
    }

    setIsBuffering(false);
    setIsPlaying(false);
    setPlaybackError('Video could not be loaded. Check your connection and retry.');
  }, [activeSegment, useOriginalFallback, originalMediaURL, currentGlobalTime, isPlaying, localTime]);

  const handleManualRetry = useCallback(() => {
    setPlaybackError(null);
    setIsBuffering(true);
    origRetryCountRef.current = 0;
    if (activeSegment) {
      segRetryCountRef.current[activeSegment.id] = 0;
    }
    pendingAutoPlayRef.current = true;
    pendingSeekOffsetRef.current = localTime > 0.2 ? localTime : null;
    setReloadNonce((n) => n + 1);
  }, [activeSegment, localTime]);

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const targetGlobal = Number(e.target.value);
      if (!Number.isFinite(targetGlobal)) return;
      scheduleHideControls();

      if (useOriginalFallback || segments.length <= 1) {
        const v = videoRef.current;
        if (v) {
          v.currentTime = targetGlobal;
          setLocalTime(targetGlobal);
        }
        return;
      }

      // Map global timeline time onto the exact ordered segment + local offset
      let targetSegIdx = 0;
      let targetLocal = 0;
      for (let i = 0; i < segmentTimeline.offsets.length; i += 1) {
        const span = segmentTimeline.offsets[i];
        if (targetGlobal <= span.end || i === segmentTimeline.offsets.length - 1) {
          targetSegIdx = i;
          targetLocal = Math.max(0, targetGlobal - span.start);
          break;
        }
      }

      if (targetSegIdx === activeIndex) {
        const v = videoRef.current;
        if (v) {
          v.currentTime = targetLocal;
          setLocalTime(targetLocal);
        }
      } else {
        pendingAutoPlayRef.current = isPlaying;
        pendingSeekOffsetRef.current = targetLocal;
        setIsBuffering(isPlaying);
        setActiveIndex(targetSegIdx);
        setLocalTime(targetLocal);
      }
    },
    [
      useOriginalFallback,
      segments.length,
      segmentTimeline.offsets,
      activeIndex,
      isPlaying,
      scheduleHideControls,
    ]
  );

  // If this video has no segment subcollection metadata, render a standard native player with error recovery
  if (segmentsLoaded && (!segmentCount || segmentCount <= 0) && useOriginalFallback) {
    return (
      <div className={containerClassName}>
        <video
          key={`${originalMediaURL}-r${reloadNonce}`}
          src={originalMediaURL}
          poster={posterURL || undefined}
          controls={controlsVisible}
          playsInline
          preload="metadata"
          onError={() => {
            if (origRetryCountRef.current < 1 && originalMediaURL) {
              origRetryCountRef.current += 1;
              if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
              retryTimerRef.current = window.setTimeout(() => {
                retryTimerRef.current = null;
                setReloadNonce((n) => n + 1);
              }, 900);
            } else {
              setPlaybackError('Video could not be loaded. Check your connection and retry.');
            }
          }}
          onLoadedData={() => setPlaybackError(null)}
          onPlaying={() => setPlaybackError(null)}
          className={className}
        />
        {playbackError && (
          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2.5 px-4 text-center text-white">
            <AlertCircle className="w-7 h-7 text-amber-400" />
            <p className="text-xs font-medium max-w-[260px]">{playbackError}</p>
            <button
              type="button"
              onClick={handleManualRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onTouchStart={scheduleHideControls}
      className={containerClassName}
    >
      <video
        ref={videoRef}
        key={`${activeSrc}-r${reloadNonce}`}
        src={activeSrc}
        poster={activeIndex === 0 ? posterURL || undefined : undefined}
        playsInline
        muted={isMuted}
        preload="auto"
        onClick={togglePlay}
        onLoadedMetadata={handleLoadedMetadata}
        onLoadedData={() => setPlaybackError(null)}
        onTimeUpdate={(e) => setLocalTime(e.currentTarget.currentTime)}
        onPlay={() => {
          setIsPlaying(true);
          setIsBuffering(false);
          setPlaybackError(null);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => {
          setIsBuffering(false);
          setPlaybackError(null);
        }}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={handleEnded}
        onError={handleVideoError}
        className={`${className} cursor-pointer`}
      />

      {/* Hidden preloader for seamless gapless transition to the next ordered segment */}
      {nextSegment && (
        <video
          key={`preload-${nextSegment.id}`}
          src={nextSegment.mediaURL}
          preload="auto"
          muted
          playsInline
          aria-hidden="true"
          className="hidden"
        />
      )}

      {/* Subtle segment progress chip inside the player only (never separate feed posts) */}
      {hasMultiSegments && showControls && (
        <span className="pointer-events-none absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-semibold tabular-nums backdrop-blur-xs">
          Part {activeIndex + 1}/{segments.length}
        </span>
      )}

      {/* Inline Playback Error + One-Tap Retry Overlay */}
      {playbackError && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-10 bg-black/75 flex flex-col items-center justify-center gap-2.5 px-4 text-center text-white"
        >
          <AlertCircle className="w-7 h-7 text-amber-400" />
          <p className="text-xs font-medium max-w-[260px]">{playbackError}</p>
          <button
            type="button"
            onClick={handleManualRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Center play / buffering button */}
      {!playbackError && (!isPlaying || isBuffering) && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isBuffering ? 'Loading video' : 'Play video'}
          className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/60 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer backdrop-blur-xs"
        >
          {isBuffering ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : (
            <Play className="w-7 h-7 fill-white translate-x-0.5" />
          )}
        </button>
      )}

      {/* Unified Continuous Controls Overlay */}
      {controlsVisible && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pt-6 pb-2.5 transition-opacity duration-200 ${
            showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Unified timeline scrubber across ALL ordered segments */}
          <div className="relative flex items-center mb-1.5">
            <input
              type="range"
              aria-label="Video timeline"
              min={0}
              max={totalGlobalDuration > 0 ? totalGlobalDuration : 1}
              step={0.1}
              value={Math.min(currentGlobalTime, totalGlobalDuration || 1)}
              onChange={handleSeek}
              className="w-full h-1.5 accent-[#1877F2] bg-white/30 rounded-full cursor-pointer"
            />
            {/* Visual segment divider ticks on the unified timeline */}
            {hasMultiSegments && totalGlobalDuration > 0 && (
              <div className="pointer-events-none absolute inset-x-0 h-1.5">
                {segmentTimeline.offsets.slice(1).map((seg, i) => {
                  const pct = (seg.start / totalGlobalDuration) * 100;
                  return (
                    <span
                      key={i}
                      style={{ left: `${pct}%` }}
                      className="absolute top-0 bottom-0 w-[2px] bg-white/75 -translate-x-1/2"
                    />
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-4.5 h-4.5 fill-white" />
                ) : (
                  <Play className="w-4.5 h-4.5 fill-white" />
                )}
              </button>

              <span className="text-[12px] font-semibold tabular-nums">
                {formatTime(currentGlobalTime)}
                <span className="text-white/70">
                  {' '}
                  / {formatTime(totalGlobalDuration)}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <div
                aria-hidden="true"
                className="hidden sm:block w-14 h-1 rounded-full bg-white/25 overflow-hidden"
              >
                <div
                  className="h-full bg-[#1877F2]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4.5 h-4.5" />
                ) : (
                  <Volume2 className="w-4.5 h-4.5" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keep Vlog badge clear if needed */}
      {isVlog && !hasMultiSegments && !segmentsLoaded && (
        <span className="pointer-events-none sr-only">Loading video segments</span>
      )}
    </div>
  );
}
