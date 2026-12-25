import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Music2,
  Pause,
  Play,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PublicUser, Story } from '../types/socialx';
import { formatRelativeTime } from '../lib/validation';
import { getOverlayFontClass, parseReelOverlays } from '../lib/reelEffects';
import {
  findStoryMusicTrack,
  startStoryMusicLoop,
  STORY_STICKER_BADGES,
} from '../lib/storyMusic';
import { Avatar } from './Avatar';

interface StoryViewerProps {
  stories: Story[];
  initialIndex: number | null;
  currentUser: PublicUser | null;
  onClose: () => void;
  onDeleteStory: (story: Story) => void;
  onOpenProfile: (authorUid: string) => void;
}

const IMAGE_DURATION_MS = 5000;

export function StoryViewer({
  stories,
  initialIndex,
  currentUser,
  onClose,
  onDeleteStory,
  onOpenProfile,
}: StoryViewerProps) {
  const [activeIndex, setActiveIndex] = useState<number>(initialIndex ?? 0);
  const [progress, setProgress] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stopMusicRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (initialIndex !== null) {
      setActiveIndex(Math.min(Math.max(initialIndex, 0), Math.max(stories.length - 1, 0)));
      setProgress(0);
      setPaused(false);
    }
  }, [initialIndex, stories.length]);

  const story = initialIndex !== null ? stories[activeIndex] : null;
  const overlays = useMemo(
    () => parseReelOverlays(story?.overlaysJson),
    [story?.overlaysJson]
  );
  const musicTrack = useMemo(
    () => findStoryMusicTrack(story?.musicTrack),
    [story?.musicTrack]
  );
  const storyVolume = typeof story?.volume === 'number' ? Math.min(Math.max(story.volume, 0), 100) : 100;
  const trimStart = typeof story?.trimStart === 'number' && story.trimStart > 0 ? story.trimStart : 0;
  const trimEnd = typeof story?.trimEnd === 'number' && story.trimEnd > trimStart ? story.trimEnd : 0;
  const hasMusic = musicTrack.id !== 'none';

  function stopMusic() {
    if (stopMusicRef.current) {
      stopMusicRef.current();
      stopMusicRef.current = null;
    }
  }

  function goPrev() {
    stopMusic();
    if (activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
      setProgress(0);
      setPaused(false);
    } else {
      setProgress(0);
    }
  }

  function goNext() {
    stopMusic();
    if (activeIndex < stories.length - 1) {
      setActiveIndex((prev) => prev + 1);
      setProgress(0);
      setPaused(false);
    } else {
      onClose();
    }
  }

  // Image auto-advance timer
  useEffect(() => {
    if (!story || story.mediaType !== 'image' || paused) return;
    const stepMs = 50;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / IMAGE_DURATION_MS) * 100;
        if (next >= 100) {
          window.clearInterval(timer);
          if (activeIndex < stories.length - 1) {
            setActiveIndex((i) => i + 1);
            return 0;
          }
          onClose();
          return 100;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id, story?.mediaType, paused, activeIndex, stories.length]);

  // Video play/pause, volume & trim start sync
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !story || story.mediaType !== 'video') return;
    el.volume = storyVolume / 100;
    el.muted = muted || storyVolume <= 0;
    if (paused) {
      el.pause();
    } else {
      if (trimStart > 0 && el.currentTime < trimStart - 0.15) {
        el.currentTime = trimStart;
      }
      void el.play().catch(() => {});
    }
  }, [paused, muted, story, storyVolume, trimStart]);

  // Background music playback sync when unmuted & playing
  useEffect(() => {
    stopMusic();
    if (!story || !hasMusic || paused || muted) return;
    stopMusicRef.current = startStoryMusicLoop(musicTrack.id, Math.max(storyVolume, 35));
    return () => stopMusic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id, hasMusic, musicTrack.id, paused, muted, storyVolume]);

  // Keyboard navigation
  useEffect(() => {
    if (initialIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        stopMusic();
        onClose();
      }
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialIndex, activeIndex, stories.length]);

  if (initialIndex === null || !story) return null;

  const isOwn = currentUser?.uid === story.authorId && !story.isFeatured;
  const remainingHours =
    typeof story.expiresAt === 'number'
      ? Math.max(0, Math.ceil((story.expiresAt - Date.now()) / (60 * 60 * 1000)))
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Story viewer"
    >
      {/* Desktop Prev Arrow */}
      {activeIndex > 0 && (
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous story"
          className="hidden sm:flex absolute left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer z-20"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      {/* Story Card Stage */}
      <div className="relative w-full h-full sm:w-[420px] sm:h-[min(86vh,760px)] sm:rounded-2xl overflow-hidden bg-slate-950 flex flex-col justify-between shadow-2xl">
        {/* Background media */}
        {story.mediaType === 'video' ? (
          <video
            ref={videoRef}
            key={story.id}
            src={story.mediaURL}
            autoPlay
            muted={muted || storyVolume <= 0}
            playsInline
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              v.volume = storyVolume / 100;
              if (trimStart > 0 && v.duration > trimStart) {
                v.currentTime = trimStart;
              }
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (!v.duration || v.duration <= 0) return;
              const start = trimStart;
              const end = trimEnd > start && trimEnd <= v.duration ? trimEnd : v.duration;
              const span = Math.max(end - start, 0.25);
              if (v.currentTime >= end) {
                goNext();
                return;
              }
              const pct = ((v.currentTime - start) / span) * 100;
              setProgress(Math.min(Math.max(pct, 0), 100));
            }}
            onEnded={goNext}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <img
            key={story.id}
            src={story.mediaURL}
            alt={story.caption || `${story.authorName}'s story`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Saved Text & Sticker Overlays */}
        {overlays.map((item) => (
          <div
            key={item.id}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute z-15 pointer-events-none"
          >
            {item.kind === 'sticker' ? (
              item.content.length > 2 && STORY_STICKER_BADGES.includes(item.content) ? (
                <span className="inline-block px-3.5 py-1.5 rounded-xl bg-[#1877F2] text-white font-black tracking-wider text-base shadow-lg border-2 border-white">
                  {item.content}
                </span>
              ) : (
                <span
                  className="block leading-none drop-shadow-lg"
                  style={{ fontSize: `${item.size || 44}px` }}
                >
                  {item.content}
                </span>
              )
            ) : (
              <span
                className={`inline-block px-3 py-1.5 rounded-xl max-w-[260px] text-center break-words leading-snug shadow-md ${getOverlayFontClass(
                  item.fontFamily
                )} ${
                  item.bgStyle === 'solid'
                    ? 'bg-slate-900'
                    : item.bgStyle === 'translucent'
                      ? 'bg-black/55 backdrop-blur-xs'
                      : ''
                }`}
                style={{
                  color: item.color || '#FFFFFF',
                  fontSize: `${item.size || 26}px`,
                }}
              >
                {item.content}
              </span>
            )}
          </div>
        ))}

        {/* Top & bottom readability scrims */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/30 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />

        {/* Tap Zones (Left = Prev, Right = Next) */}
        <div className="absolute inset-y-20 inset-x-0 flex z-10">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous story"
            className="w-1/3 h-full cursor-pointer"
          />
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play story' : 'Pause story'}
            className="w-1/3 h-full cursor-pointer"
          />
          <button
            type="button"
            onClick={goNext}
            aria-label="Next story"
            className="w-1/3 h-full cursor-pointer"
          />
        </div>

        {/* Top Progress Bars + Author Header */}
        <div className="relative z-20 p-3.5 pt-4 space-y-3">
          <div className="flex items-center gap-1">
            {stories.map((item, idx) => (
              <div
                key={item.id}
                className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden"
              >
                <div
                  className="h-full bg-white transition-all duration-75 ease-linear"
                  style={{
                    width:
                      idx < activeIndex
                        ? '100%'
                        : idx === activeIndex
                          ? `${Math.min(progress, 100)}%`
                          : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label={`Open ${story.authorName}'s profile`}
              onClick={(e) => {
                e.stopPropagation();
                setPaused(true);
                videoRef.current?.pause();
                stopMusic();
                onClose();
                onOpenProfile(story.authorId);
              }}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer rounded-full pr-2 py-0.5 hover:bg-white/10 active:scale-[0.98] transition-all"
            >
              <div className="rounded-full ring-2 ring-[#1877F2] p-0.5 shrink-0">
                <Avatar src={story.authorPhotoURL} name={story.authorName} size="sm" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate drop-shadow-xs">
                  {story.authorName}
                </p>
                <p className="text-[11px] text-white/80 truncate flex items-center gap-1">
                  <Globe className="w-3 h-3 shrink-0" />
                  <span>
                    {story.isFeatured ? 'Featured story' : formatRelativeTime(story.createdAt)}
                  </span>
                  {remainingHours !== null && !story.isFeatured && (
                    <span className="inline-flex items-center gap-0.5 text-white/70">
                      · <Clock className="w-2.5 h-2.5" /> {remainingHours}h left
                    </span>
                  )}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play' : 'Pause'}
                className="w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center cursor-pointer"
              >
                {paused ? <Play className="w-4 h-4 fill-white" /> : <Pause className="w-4 h-4 fill-white" />}
              </button>
              {(story.mediaType === 'video' || hasMusic) && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  className="w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
              {isOwn && (
                <button
                  type="button"
                  onClick={() => {
                    stopMusic();
                    onDeleteStory(story);
                    onClose();
                  }}
                  aria-label="Delete story"
                  className="w-9 h-9 rounded-full bg-black/35 hover:bg-red-600/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  stopMusic();
                  onClose();
                }}
                aria-label="Close story viewer"
                className="w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Music Badge */}
          {hasMusic && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-md px-3 py-1 border border-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>{musicTrack.title}</span>
              {muted && <span className="text-[10px] text-white/70">· Tap to listen</span>}
            </button>
          )}
        </div>

        {/* Bottom Mentions, Caption & Privacy Status */}
        <div className="relative z-20 px-4 pb-6 pt-2 space-y-2">
          {Array.isArray(story.mentions) && story.mentions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {story.mentions.map((handle) => (
                <span
                  key={handle}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/95 text-[#1877F2] text-xs font-bold shadow-xs"
                >
                  @{handle}
                </span>
              ))}
            </div>
          )}

          {story.caption && (
            <p className="text-sm font-medium text-white leading-relaxed drop-shadow-sm">
              {story.caption}
            </p>
          )}
        </div>
      </div>

      {/* Desktop Next Arrow */}
      {activeIndex < stories.length - 1 && (
        <button
          type="button"
          onClick={goNext}
          aria-label="Next story"
          className="hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer z-20"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}

