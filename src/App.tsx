/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Bell,
  Bookmark,
  Film,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createPost,
  createReel,
  createStory,
  deletePost,
  deleteReel,
  deleteStory,
  ensureUserProfiles,
  fetchNotifications,
  fetchPublicPosts,
  fetchPublicReels,
  fetchPublicStories,
  fetchPublicUserById,
  fetchPublicUsers,
  fetchUserLikedPostIds,
  fetchUserLikedReelIds,
  getOrCreateConversation,
  incrementPostShare,
  incrementReelShare,
  saveMediaUrlFallback,
  saveReelToRealtimeDb,
  saveVideoSegments,
  saveVlogToRealtimeDb,
  sendMessage,
  subscribeConversations,
  subscribeMyFollowingIds,
  subscribeMyPosts,
  subscribeMyReels,
  subscribeNotifications,
  subscribePublicPosts,
  subscribePublicReels,
  subscribePublicStories,
  subscribePublicUsers,
  subscribeRealtimeDbPosts,
  subscribeSavedPostIds,
  toggleFollow,
  togglePostLike,
  toggleReelLike,
  toggleSavePost,
  updatePostVisibility,
} from './lib/socialxService';
import {
  captureMediaThumbnailDataUrl,
  deriveCloudinaryVideoPosterUrl,
  isValidCloudinaryVideoUrl,
  isValidHttpsVideoUrl,
  uploadImageToCloudinary,
  uploadVideoWithSegmentsToCloudinary,
} from './lib/cloudinary';
import {
  FEATURED_CREATORS,
  FEATURED_SHOWCASE_POSTS,
  FEATURED_SHOWCASE_REELS,
  FEATURED_SHOWCASE_STORIES,
} from './data/showcase';
import type {
  AppTab,
  Conversation,
  FeedPost,
  PublicUser,
  Reel,
  SocialComment,
  SocialNotification,
  Story,
} from './types/socialx';
import {
  computeAspectRatioLabel,
  formatCompactCount,
  makeSafeId,
  resolveMediaContentType,
} from './lib/validation';
import { SocialXLogo } from './components/SocialXLogo';
import { Avatar } from './components/Avatar';
import { AuthModal } from './components/AuthModal';
import { HomeFeedView } from './components/HomeFeedView';
import { ReelsView } from './components/ReelsView';
import { FriendsView } from './components/FriendsView';
import { ProfileView } from './components/ProfileView';
import { ChatView } from './components/ChatView';
import { NotificationsView } from './components/NotificationsView';
import {
  UploadModal,
  type ActiveVlogUpload,
  type UploadMode,
} from './components/UploadModal';
import {
  ReelStudioModal,
  type BackgroundReelUploadPayload,
} from './components/ReelStudioModal';
import { StoryEditorModal } from './components/StoryEditorModal';
import { StoryViewer } from './components/StoryViewer';
import { CommentsDrawer } from './components/CommentsDrawer';
import { ShareSheet, type ShareTargetItem } from './components/ShareSheet';
import { SocialXMenuDrawer } from './components/SocialXMenuDrawer';
import { AccountSettingsModal } from './components/AccountSettingsModal';
import { MonetiseModal } from './components/MonetiseModal';
import { PaymentAccountFlow } from './components/payment-screens/PaymentAccountFlow';
import { isPaymentAccountPath, pushPaymentScreenRoute } from './lib/paymentRoutes';
import { PayoutsHubModal, type PayoutHubInitialView } from './components/PayoutsHubModal';
import { PhotoLightboxModal } from './components/PhotoLightboxModal';
import { AppPermissionsModal } from './components/AppPermissionsModal';
import {
  AccountCenterModal,
  type AccountCenterScreen,
} from './components/AccountCenterModal';
import { CreatorDashboardModal } from './components/CreatorDashboardModal';
import type { DashboardRangeKey } from './lib/creatorDashboardService';
import { QuickMediaUploadModal } from './components/QuickMediaUploadModal';
import { SearchOverlay } from './components/SearchOverlay';
import { CallOverlay } from './components/CallOverlay';
import { IncomingCallModal } from './components/IncomingCallModal';
import { useSocialxCalls } from './hooks/useSocialxCalls';
import {
  createDefaultSecurityStatus,
  type SecurityStatusRecord,
} from './types/security';
import {
  saveSecurityStatus,
  subscribeSecurityStatus,
} from './lib/securityService';

const SEEN_CONV_STORAGE_KEY = 'socialx_seen_convs_v1';
const FEATURED_STATE_STORAGE_KEY = 'socialx_featured_interactions_v1';

interface FeaturedInteractionState {
  followedIds: string[];
  likedIds: string[];
  shareCounts: Record<string, number>;
  comments: Record<string, SocialComment[]>;
}

function readFeaturedState(): FeaturedInteractionState {
  try {
    const raw = window.localStorage.getItem(FEATURED_STATE_STORAGE_KEY);
    if (!raw) return { followedIds: [], likedIds: [], shareCounts: {}, comments: {} };
    const parsed = JSON.parse(raw) as Partial<FeaturedInteractionState>;
    return {
      followedIds: Array.isArray(parsed.followedIds) ? parsed.followedIds : [],
      likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
      shareCounts: parsed.shareCounts && typeof parsed.shareCounts === 'object' ? parsed.shareCounts : {},
      comments: parsed.comments && typeof parsed.comments === 'object' ? parsed.comments : {},
    };
  } catch {
    return { followedIds: [], likedIds: [], shareCounts: {}, comments: {} };
  }
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function readSeenConvs(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(SEEN_CONV_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function getTimeMs(value: unknown): number {
  if (!value) return 0;
  if (
    typeof value === 'object' &&
    value !== null &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  return 0;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [previousTab, setPreviousTab] = useState<AppTab>('home');
  const [selectedReelId, setSelectedReelId] = useState<string | null>(null);
  const [viewedProfileUid, setViewedProfileUid] = useState<string | null>(null);
  const [fetchedProfile, setFetchedProfile] = useState<PublicUser | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const latestProfileUidRef = useRef<string | null>(null);
  const [lightboxPostId, setLightboxPostId] = useState<string | null>(null);
  const [hiddenPostIds, setHiddenPostIds] = useState<Set<string>>(new Set());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [accountCenterOpen, setAccountCenterOpen] = useState(false);
  const [accountCenterInitialScreen, setAccountCenterInitialScreen] =
    useState<AccountCenterScreen>('settings-hub');
  const [authUserEmail, setAuthUserEmail] = useState('');
  const [securityStatus, setSecurityStatus] = useState<SecurityStatusRecord>(() =>
    createDefaultSecurityStatus('guest')
  );
  const [monetiseOpen, setMonetiseOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [analyticsRange, setAnalyticsRange] = useState<DashboardRangeKey>('30d');
  const [quickUploadOpen, setQuickUploadOpen] = useState(false);
  const [paymentAccountOpen, setPaymentAccountOpen] = useState(() =>
    typeof window !== 'undefined' ? isPaymentAccountPath(window.location.pathname) : false
  );
  const [payoutsOpen, setPayoutsOpen] = useState(false);
  const [payoutsInitialView, setPayoutsInitialView] = useState<PayoutHubInitialView>('payouts');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [activeVlogUpload, setActiveVlogUpload] = useState<ActiveVlogUpload | null>(() => {
    try {
      const raw = window.localStorage.getItem('activeReelUpload');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<ActiveVlogUpload>;
      if (!parsed || typeof parsed.id !== 'string' || !parsed.status) return null;
      const restoredStatus: ActiveVlogUpload['status'] =
        parsed.status === 'uploading' || parsed.status === 'posting'
          ? 'interrupted'
          : parsed.status;
      return {
        id: parsed.id,
        kind: parsed.kind === 'reel' ? 'reel' : 'vlog',
        title: typeof parsed.title === 'string' ? parsed.title : 'Uploading...',
        description: typeof parsed.description === 'string' ? parsed.description : '',
        previewUrl:
          typeof parsed.previewUrl === 'string' && !parsed.previewUrl.startsWith('blob:')
            ? parsed.previewUrl
            : '',
        thumbnailDataUrl:
          typeof parsed.thumbnailDataUrl === 'string' ? parsed.thumbnailDataUrl : undefined,
        progress: typeof parsed.progress === 'number' ? parsed.progress : 0,
        status: restoredStatus,
        errorMessage:
          restoredStatus === 'interrupted'
            ? 'পেজ রিলোড হয়েছে — পুনরায় আপলোড করুন'
            : typeof parsed.errorMessage === 'string'
              ? parsed.errorMessage
              : undefined,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    } catch {
      return null;
    }
  });
  const vlogUploadAbortRef = useRef<AbortController | null>(null);
  const vlogUploadClearTimerRef = useRef<number | null>(null);
  const lastFailedVlogPayloadRef = useRef<{
    file: File;
    title: string;
    description: string;
    visibility: 'public' | 'private';
    aspectRatio: string;
    durationSec: number | null;
  } | null>(null);
  const lastFailedReelPayloadRef = useRef<BackgroundReelUploadPayload | null>(null);

  useEffect(() => {
    try {
      if (!activeVlogUpload) {
        window.localStorage.removeItem('activeReelUpload');
      } else {
        const persisted: ActiveVlogUpload = {
          id: activeVlogUpload.id,
          kind: activeVlogUpload.kind ?? 'vlog',
          title: activeVlogUpload.title,
          description: activeVlogUpload.description,
          previewUrl: activeVlogUpload.previewUrl.startsWith('blob:')
            ? ''
            : activeVlogUpload.previewUrl,
          thumbnailDataUrl: activeVlogUpload.thumbnailDataUrl,
          progress: activeVlogUpload.progress,
          status: activeVlogUpload.status,
          errorMessage: activeVlogUpload.errorMessage,
          updatedAt: Date.now(),
        };
        window.localStorage.setItem('activeReelUpload', JSON.stringify(persisted));
      }
    } catch {
      // Ignore quota / storage errors
    }
  }, [activeVlogUpload]);

  useEffect(() => {
    if (!activeVlogUpload) return;
    if (
      (activeVlogUpload.status === 'posted' || activeVlogUpload.status === 'done') &&
      !vlogUploadAbortRef.current &&
      !vlogUploadClearTimerRef.current
    ) {
      const doneId = activeVlogUpload.id;
      vlogUploadClearTimerRef.current = window.setTimeout(() => {
        vlogUploadClearTimerRef.current = null;
        setActiveVlogUpload((prev) => {
          if (prev && prev.id === doneId) {
            if (prev.previewUrl.startsWith('blob:')) {
              URL.revokeObjectURL(prev.previewUrl);
            }
            return null;
          }
          return prev;
        });
      }, 2800);
    }
  }, [activeVlogUpload]);

  const [publicReels, setPublicReels] = useState<Reel[]>([]);
  const [myReels, setMyReels] = useState<Reel[]>([]);
  const [publicPosts, setPublicPosts] = useState<FeedPost[]>([]);
  const [myPosts, setMyPosts] = useState<FeedPost[]>([]);
  const [rtdbPosts, setRtdbPosts] = useState<FeedPost[]>([]);
  const [publicStories, setPublicStories] = useState<Story[]>([]);
  const [publicUsers, setPublicUsers] = useState<PublicUser[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [featuredFollowedIds, setFeaturedFollowedIds] = useState<Set<string>>(
    () => new Set(readFeaturedState().followedIds)
  );
  const [featuredLikedIds, setFeaturedLikedIds] = useState<Set<string>>(
    () => new Set(readFeaturedState().likedIds)
  );
  const [featuredShareCounts, setFeaturedShareCounts] = useState<Record<string, number>>(
    () => readFeaturedState().shareCounts
  );
  const [featuredComments, setFeaturedComments] = useState<Record<string, SocialComment[]>>(
    () => readFeaturedState().comments
  );
  const followInFlightRef = useRef<Set<string>>(new Set());
  const [likedReelIds, setLikedReelIds] = useState<Set<string>>(new Set());
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());
  const [featuredSavedIds, setFeaturedSavedIds] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<SocialNotification[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [seenConvMap, setSeenConvMap] = useState<Record<string, string>>(readSeenConvs);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<UploadMode>('post');
  const [reelStudioOpen, setReelStudioOpen] = useState(false);
  const [reelStudioAudioTrack, setReelStudioAudioTrack] = useState<string | null>(null);
  const [reelStudioAudioUrl, setReelStudioAudioUrl] = useState<string | null>(null);
  const [reelStudioInitialStep, setReelStudioInitialStep] = useState<'picker' | 'publish' | 'editor' | undefined>(undefined);
  const [storyEditorOpen, setStoryEditorOpen] = useState(false);
  const [storyInitialFile, setStoryInitialFile] = useState<File | null>(null);
  const [storyInitialUrl, setStoryInitialUrl] = useState<string>('');
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [commentTarget, setCommentTarget] = useState<{
    collection: 'reels' | 'posts';
    id: string;
    authorId: string;
    title: string;
    isFeatured?: boolean;
    mediaURL?: string;
    mediaType?: 'video' | 'image';
    thumbnailURL?: string;
  } | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTargetItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const handleOpenChatFromCall = useCallback((conversationId: string) => {
    setActiveConversationId(conversationId);
    setActiveTab('chat');
  }, []);

  const {
    blockedUserIds,
    chatPrefs,
    callHistory,
    incomingCall,
    acceptingIncoming,
    activeCall,
    localStream,
    remoteStream,
    startCall,
    acceptIncomingCall,
    declineIncomingCall,
    endCall,
    toggleMic,
    toggleCamera,
    switchCamera,
  } = useSocialxCalls({
    currentUser,
    onNotify: showToast,
    onOpenChat: handleOpenChatFromCall,
  });

  // Persist featured showcase interactions so Likes, Comments, Shares & Follows survive reloads
  useEffect(() => {
    try {
      const payload: FeaturedInteractionState = {
        followedIds: Array.from(featuredFollowedIds),
        likedIds: Array.from(featuredLikedIds),
        shareCounts: featuredShareCounts,
        comments: featuredComments,
      };
      window.localStorage.setItem(FEATURED_STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [featuredFollowedIds, featuredLikedIds, featuredShareCounts, featuredComments]);

  // Mark active conversation seen for unread Messenger badge
  useEffect(() => {
    if (activeTab !== 'chat' || !activeConversationId) return;
    const conv = conversations.find((c) => c.id === activeConversationId);
    if (!conv || !conv.lastMessageText) return;
    setSeenConvMap((prev) => {
      if (prev[conv.id] === conv.lastMessageText) return prev;
      const next = { ...prev, [conv.id]: conv.lastMessageText };
      try {
        window.localStorage.setItem(SEEN_CONV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [activeTab, activeConversationId, conversations]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          setAuthUserEmail(firebaseUser.email || '');
          const profile = await ensureUserProfiles(firebaseUser);
          setCurrentUser(profile);
        } catch (err) {
          console.error('Failed to sync profile:', err);
          setCurrentUser(null);
        }
      } else {
        setAuthUserEmail('');
        setSecurityStatus(createDefaultSecurityStatus('guest'));
        setCurrentUser(null);
        setFollowingIds(new Set());
        setLikedReelIds(new Set());
        setLikedPostIds(new Set());
        setSavedPostIds(new Set());
        setMyReels([]);
        setMyPosts([]);
        setNotifications([]);
        setConversations([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Public content sync (one-time fetch for guests, live onSnapshot when signed in)
  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      void fetchPublicReels().then(setPublicReels).catch(() => {});
      void fetchPublicPosts().then(setPublicPosts).catch(() => {});
      void fetchPublicStories().then(setPublicStories).catch(() => {});
      void fetchPublicUsers().then(setPublicUsers).catch(() => {});
      const unsubRtdbGuest = subscribeRealtimeDbPosts(setRtdbPosts, () => {});
      return () => {
        unsubRtdbGuest();
      };
    }

    const uid = currentUser.uid;
    const unsubReels = subscribePublicReels(setPublicReels);
    const unsubMyReels = subscribeMyReels(uid, setMyReels, () => {});
    const unsubPosts = subscribePublicPosts(setPublicPosts);
    const unsubMyPosts = subscribeMyPosts(uid, setMyPosts, () => {});
    const unsubRtdbPosts = subscribeRealtimeDbPosts(setRtdbPosts, () => {});
    const unsubStories = subscribePublicStories(setPublicStories, () => {});
    const unsubSaved = subscribeSavedPostIds(uid, setSavedPostIds, () => {});
    const unsubUsers = subscribePublicUsers((users) => {
      setPublicUsers(users);
      const refreshedMe = users.find((u) => u.uid === uid);
      if (refreshedMe) setCurrentUser(refreshedMe);
    });
    const unsubFollows = subscribeMyFollowingIds(uid, setFollowingIds);
    const unsubNotifs = subscribeNotifications(uid, setNotifications);
    const unsubConvs = subscribeConversations(uid, setConversations);
    const unsubSecurity = subscribeSecurityStatus(uid, setSecurityStatus, () => {});

    return () => {
      unsubReels();
      unsubMyReels();
      unsubPosts();
      unsubMyPosts();
      unsubRtdbPosts();
      unsubStories();
      unsubSaved();
      unsubUsers();
      unsubFollows();
      unsubNotifs();
      unsubConvs();
      unsubSecurity();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, currentUser?.uid]);

  // Merge public reels + own friends/private/scheduled reels (deduplicated, newest first)
  const mergedLiveReels = useMemo(() => {
    const byId = new Map<string, Reel>();
    publicReels.forEach((r) => byId.set(r.id, r));
    myReels.forEach((r) => byId.set(r.id, r));
    return Array.from(byId.values()).sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
  }, [publicReels, myReels]);

  // Merge RTDB /posts + public Firestore posts + own private posts (deduplicated by id, newest first)
  const mergedLivePosts = useMemo(() => {
    const byId = new Map<string, FeedPost>();
    rtdbPosts.forEach((p) => byId.set(p.id, p));
    publicPosts.forEach((p) => {
      const existing = byId.get(p.id);
      byId.set(p.id, {
        ...p,
        authorName: p.authorName?.trim() || existing?.authorName || '',
        authorPhotoURL: p.authorPhotoURL?.trim() || existing?.authorPhotoURL || '',
      });
    });
    myPosts.forEach((p) => {
      const existing = byId.get(p.id);
      byId.set(p.id, {
        ...p,
        authorName: p.authorName?.trim() || existing?.authorName || '',
        authorPhotoURL: p.authorPhotoURL?.trim() || existing?.authorPhotoURL || '',
      });
    });
    return Array.from(byId.values()).sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
  }, [rtdbPosts, publicPosts, myPosts]);

  // Hydrate liked reel IDs when signed in and reels list updates
  useEffect(() => {
    if (!currentUser || mergedLiveReels.length === 0) return;
    const ids = mergedLiveReels.map((r) => r.id);
    void fetchUserLikedReelIds(ids, currentUser.uid).then(setLikedReelIds);
  }, [currentUser?.uid, mergedLiveReels.length]);

  useEffect(() => {
    if (!currentUser || mergedLivePosts.length === 0) return;
    const ids = mergedLivePosts.map((p) => p.id);
    void fetchUserLikedPostIds(ids, currentUser.uid).then(setLikedPostIds);
  }, [currentUser?.uid, mergedLivePosts.length]);

  const combinedSavedPostIds = useMemo(() => {
    const merged = new Set(savedPostIds);
    featuredSavedIds.forEach((id) => merged.add(id));
    return merged;
  }, [savedPostIds, featuredSavedIds]);

  const combinedFollowingIds = useMemo(() => {
    const merged = new Set(followingIds);
    featuredFollowedIds.forEach((id) => merged.add(id));
    return merged;
  }, [followingIds, featuredFollowedIds]);

  const combinedLikedReelIds = useMemo(() => {
    const merged = new Set(likedReelIds);
    featuredLikedIds.forEach((id) => merged.add(id));
    return merged;
  }, [likedReelIds, featuredLikedIds]);

  const combinedLikedPostIds = useMemo(() => {
    const merged = new Set(likedPostIds);
    featuredLikedIds.forEach((id) => merged.add(id));
    return merged;
  }, [likedPostIds, featuredLikedIds]);

  // Combine live user-uploaded items first, followed by featured editorial showcase cards
  const unfilteredReels = useMemo(() => {
    const hydratedFeatured = FEATURED_SHOWCASE_REELS.map((r) => ({
      ...r,
      likesCount: r.likesCount + (featuredLikedIds.has(r.id) ? 1 : 0),
      commentsCount: r.commentsCount + (featuredComments[r.id]?.length || 0),
      sharesCount: r.sharesCount + (featuredShareCounts[r.id] || 0),
    }));
    return [...mergedLiveReels, ...hydratedFeatured];
  }, [mergedLiveReels, featuredLikedIds, featuredComments, featuredShareCounts]);

  const allReels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return unfilteredReels;
    return unfilteredReels.filter(
      (r) =>
        r.caption.toLowerCase().includes(q) ||
        r.authorName.toLowerCase().includes(q) ||
        r.authorUsername.toLowerCase().includes(q)
    );
  }, [unfilteredReels, searchQuery]);

  const unfilteredPosts = useMemo(() => {
    const hydratedFeatured = FEATURED_SHOWCASE_POSTS.map((p) => ({
      ...p,
      likesCount: p.likesCount + (featuredLikedIds.has(p.id) ? 1 : 0),
      commentsCount: p.commentsCount + (featuredComments[p.id]?.length || 0),
      sharesCount: p.sharesCount + (featuredShareCounts[p.id] || 0),
    }));
    return [...mergedLivePosts, ...hydratedFeatured];
  }, [mergedLivePosts, featuredLikedIds, featuredComments, featuredShareCounts]);

  const allPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let merged = unfilteredPosts;
    if (showSavedOnly) {
      merged = merged.filter((p) => combinedSavedPostIds.has(p.id));
    }
    if (!q) return merged;
    return merged.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        p.text.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q)
    );
  }, [unfilteredPosts, searchQuery, showSavedOnly, combinedSavedPostIds]);

  const allStories = useMemo(
    () => [...publicStories, ...FEATURED_SHOWCASE_STORIES],
    [publicStories]
  );

  const activeStoryAuthorIds = useMemo(() => {
    const set = new Set<string>();
    allStories.forEach((s) => {
      if (s.authorId) set.add(s.authorId);
    });
    return set;
  }, [allStories]);

  const feedPosts = useMemo(
    () => allPosts.filter((p) => !hiddenPostIds.has(p.id)),
    [allPosts, hiddenPostIds]
  );

  const lightboxPost = useMemo(
    () => (lightboxPostId ? allPosts.find((p) => p.id === lightboxPostId) || null : null),
    [lightboxPostId, allPosts]
  );

  const lightboxAuthorProfile = useMemo(() => {
    if (!lightboxPost) return null;
    if (currentUser?.uid === lightboxPost.authorId) return currentUser;
    return (
      publicUsers.find((u) => u.uid === lightboxPost.authorId) ||
      FEATURED_CREATORS.find((u) => u.uid === lightboxPost.authorId) ||
      null
    );
  }, [lightboxPost, publicUsers, currentUser]);

  const allDirectoryUsers = useMemo(() => {
    const byId = new Map<string, PublicUser>();
    publicUsers.forEach((u) => byId.set(u.uid, u));
    FEATURED_CREATORS.forEach((c) => {
      if (!byId.has(c.uid)) {
        byId.set(c.uid, {
          ...c,
          followersCount: c.followersCount + (featuredFollowedIds.has(c.uid) ? 1 : 0),
        });
      }
    });
    return Array.from(byId.values());
  }, [publicUsers, featuredFollowedIds]);

  const suggestedUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publicUsers
      .filter((u) => u.uid !== currentUser?.uid)
      .filter((u) =>
        q
          ? u.displayName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q)
          : true
      )
      .slice(0, 6);
  }, [publicUsers, currentUser?.uid, searchQuery]);

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return conversations.filter(
      (c) =>
        Boolean(c.lastMessageText) &&
        c.lastMessageSenderId !== currentUser.uid &&
        seenConvMap[c.id] !== c.lastMessageText
    ).length;
  }, [conversations, currentUser, seenConvMap]);

  const viewedProfile: PublicUser | null = useMemo(() => {
    if (viewedProfileUid) {
      if (fetchedProfile && fetchedProfile.uid === viewedProfileUid) {
        return fetchedProfile;
      }
      const liveUser = publicUsers.find((u) => u.uid === viewedProfileUid);
      if (liveUser) return liveUser;
      const featured = FEATURED_CREATORS.find((u) => u.uid === viewedProfileUid);
      if (featured) {
        return {
          ...featured,
          followersCount:
            featured.followersCount + (featuredFollowedIds.has(featured.uid) ? 1 : 0),
        };
      }
      return null;
    }
    return currentUser;
  }, [viewedProfileUid, fetchedProfile, publicUsers, currentUser, featuredFollowedIds]);

  // Handlers
  function requireAuth() {
    setAuthError(null);
    setAuthModalOpen(true);
  }

  async function handleGoogleSignIn() {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfiles(cred.user);
      setCurrentUser(profile);
      setAuthModalOpen(false);
      showToast(`Welcome to SocialX, ${profile.displayName.split(' ')[0]}!`);
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Sign-in failed.';
      try {
        const parsed = JSON.parse(msg) as { error?: string; path?: string };
        if (parsed?.error) {
          msg = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // plain error string
      }
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before finishing.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Please allow popups for this site to sign in with Google.');
      } else if (msg.includes('unauthorized-domain')) {
        setAuthError('This domain is not yet authorized in Firebase Authentication settings.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setViewedProfileUid(null);
    setActiveConversationId(null);
    setShowSavedOnly(false);
    setMenuDrawerOpen(false);
    setActiveTab('home');
    showToast('Signed out');
  }

  function handleOpenUpload(mode: UploadMode) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (mode === 'reel') {
      setReelStudioOpen(true);
      return;
    }
    if (mode === 'story') {
      setStoryInitialFile(null);
      setStoryInitialUrl('');
      setStoryEditorOpen(true);
      return;
    }
    setUploadMode(mode);
    setUploadOpen(true);
  }

  function handleOpenProfile(uid: string) {
    if (!uid) return;
    setActiveStoryIndex(null);
    if (activeTab !== 'profile') {
      setPreviousTab(activeTab);
    }
    latestProfileUidRef.current = uid;
    setViewedProfileUid(uid);
    setActiveTab('profile');
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (uid.startsWith('socialx-featured-')) {
      setFetchedProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    void fetchPublicUserById(uid)
      .then((user) => {
        if (latestProfileUidRef.current !== uid) return;
        if (user) {
          setFetchedProfile(user);
          setPublicUsers((prev) =>
            prev.some((u) => u.uid === user.uid)
              ? prev.map((u) => (u.uid === user.uid ? user : u))
              : [...prev, user]
          );
          if (currentUser?.uid === user.uid) {
            setCurrentUser(user);
          }
        } else {
          setFetchedProfile(null);
        }
      })
      .catch(() => {
        if (latestProfileUidRef.current === uid) {
          setFetchedProfile(null);
        }
      })
      .finally(() => {
        if (latestProfileUidRef.current === uid) {
          setProfileLoading(false);
        }
      });
  }

  function handleBackFromProfile() {
    const target = previousTab === 'profile' ? 'home' : previousTab;
    setActiveTab(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleDismissPost(post: FeedPost) {
    setHiddenPostIds((prev) => {
      const next = new Set(prev);
      next.add(post.id);
      return next;
    });
    showToast('Post hidden from your feed');
  }

  function handleShareProfile(profile: PublicUser) {
    void shareLink(
      `${profile.displayName} on SocialX`,
      profile.bio || `Check out ${profile.displayName} on SocialX`,
      `profile_${profile.uid}`
    );
  }

  function handleSwitchTab(tab: AppTab) {
    if (tab === 'profile') {
      if (activeTab !== 'profile') setPreviousTab(activeTab);
      setViewedProfileUid(currentUser?.uid ?? null);
    }
    if (tab === 'home') setShowSavedOnly(false);
    setActiveTab(tab);
  }

  async function handleFollow(targetUid: string) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (!targetUid || targetUid === currentUser.uid) {
      showToast('You cannot follow yourself');
      return;
    }
    if (followInFlightRef.current.has(targetUid)) return;

    if (targetUid.startsWith('socialx-featured')) {
      const wasFollowing = featuredFollowedIds.has(targetUid);
      setFeaturedFollowedIds((prev) => {
        const next = new Set(prev);
        if (wasFollowing) next.delete(targetUid);
        else next.add(targetUid);
        return next;
      });
      showToast(wasFollowing ? 'Unfollowed creator' : 'Following creator');
      return;
    }

    followInFlightRef.current.add(targetUid);
    const isCurrently = followingIds.has(targetUid);
    const targetName = publicUsers.find((u) => u.uid === targetUid)?.displayName || 'creator';
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (isCurrently) next.delete(targetUid);
      else next.add(targetUid);
      return next;
    });
    try {
      const nowFollowing = await toggleFollow(currentUser, targetUid, isCurrently);
      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (nowFollowing) next.add(targetUid);
        else next.delete(targetUid);
        return next;
      });
      showToast(nowFollowing ? `Following ${targetName}` : `Unfollowed ${targetName}`);
    } catch {
      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (isCurrently) next.add(targetUid);
        else next.delete(targetUid);
        return next;
      });
      showToast('Could not update follow status');
    } finally {
      followInFlightRef.current.delete(targetUid);
    }
  }

  async function handleLikeReel(reel: Reel) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (reel.isFeatured) {
      setFeaturedLikedIds((prev) => {
        const next = new Set(prev);
        if (next.has(reel.id)) next.delete(reel.id);
        else next.add(reel.id);
        return next;
      });
      return;
    }
    const currently = likedReelIds.has(reel.id);
    setLikedReelIds((prev) => {
      const next = new Set(prev);
      if (currently) next.delete(reel.id);
      else next.add(reel.id);
      return next;
    });
    try {
      await toggleReelLike(reel, currentUser, currently);
    } catch (err) {
      setLikedReelIds((prev) => {
        const next = new Set(prev);
        if (currently) next.add(reel.id);
        else next.delete(reel.id);
        return next;
      });
      showToast(err instanceof Error ? 'Could not update like. Please try again.' : 'Like failed.');
    }
  }

  async function handleLikePost(post: FeedPost) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (post.isFeatured) {
      setFeaturedLikedIds((prev) => {
        const next = new Set(prev);
        if (next.has(post.id)) next.delete(post.id);
        else next.add(post.id);
        return next;
      });
      return;
    }
    const currently = likedPostIds.has(post.id);
    setLikedPostIds((prev) => {
      const next = new Set(prev);
      if (currently) next.delete(post.id);
      else next.add(post.id);
      return next;
    });
    try {
      await togglePostLike(post, currentUser, currently);
    } catch {
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        if (currently) next.add(post.id);
        else next.delete(post.id);
        return next;
      });
      showToast('Could not update like. Please try again.');
    }
  }

  function handleAddFeaturedComment(targetId: string, text: string) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    const newComment: SocialComment = {
      id: `local_cmt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      targetId,
      authorId: currentUser.uid,
      authorName: currentUser.displayName,
      authorUsername: currentUser.username,
      authorPhotoURL: currentUser.photoURL,
      text,
      createdAt: Date.now(),
    };
    setFeaturedComments((prev) => ({
      ...prev,
      [targetId]: [...(prev[targetId] || []), newComment],
    }));
    showToast('Comment posted');
  }

  function handleDeleteFeaturedComment(targetId: string, commentId: string) {
    setFeaturedComments((prev) => ({
      ...prev,
      [targetId]: (prev[targetId] || []).filter((c) => c.id !== commentId),
    }));
    showToast('Comment deleted');
  }

  async function handleSavePost(post: FeedPost) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (post.isFeatured) {
      const wasSaved = featuredSavedIds.has(post.id);
      setFeaturedSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(post.id);
        else next.add(post.id);
        return next;
      });
      showToast(wasSaved ? 'Removed from saved posts' : 'Saved post');
      return;
    }
    const currently = savedPostIds.has(post.id);
    setSavedPostIds((prev) => {
      const next = new Set(prev);
      if (currently) next.delete(post.id);
      else next.add(post.id);
      return next;
    });
    try {
      const nowSaved = await toggleSavePost(currentUser.uid, post.id, currently);
      showToast(nowSaved ? 'Saved post' : 'Removed from saved posts');
    } catch {
      setSavedPostIds((prev) => {
        const next = new Set(prev);
        if (currently) next.add(post.id);
        else next.delete(post.id);
        return next;
      });
      showToast('Could not update saved post');
    }
  }

  async function handleTogglePostVisibility(post: FeedPost) {
    if (!currentUser || post.authorId !== currentUser.uid || post.isFeatured) return;
    const nextVisibility = post.visibility === 'private' ? 'public' : 'private';
    try {
      await updatePostVisibility(post.id, nextVisibility);
      showToast(
        nextVisibility === 'private' ? 'Post set to Only me' : 'Post is now Public'
      );
    } catch {
      showToast('Could not update post audience');
    }
  }

  async function shareLink(title: string, text: string, id: string): Promise<boolean> {
    const url = `${window.location.origin}/?item=${encodeURIComponent(id)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        showToast('Shared!');
        return true;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return false;
        }
        // fall through to clipboard fallback in restricted iframes
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copied to clipboard');
        return true;
      } catch {
        // fall through to legacy execCommand copy
      }
    }
    if (copyTextFallback(url)) {
      showToast('Link copied to clipboard');
      return true;
    }
    showToast(`Share link ready: ${url.slice(0, 48)}...`);
    return true;
  }

  function recordShareCount(target: ShareTargetItem) {
    if (target.isFeatured) {
      setFeaturedShareCounts((prev) => ({
        ...prev,
        [target.id]: (prev[target.id] || 0) + 1,
      }));
    } else if (currentUser) {
      if (target.kind === 'reel' && target.reel) {
        void incrementReelShare(target.reel, currentUser).catch(() => {});
      } else if (target.kind === 'post' && target.post) {
        void incrementPostShare(target.post, currentUser).catch(() => {});
      }
    }
  }

  function handleShareReel(reel: Reel) {
    setShareTarget({
      kind: 'reel',
      id: reel.id,
      authorId: reel.authorId,
      authorName: reel.authorName,
      text: reel.caption,
      mediaURL: reel.mediaURL,
      mediaType: reel.mediaType,
      isFeatured: reel.isFeatured,
      reel,
    });
  }

  function handleSharePost(post: FeedPost) {
    setShareTarget({
      kind: 'post',
      id: post.id,
      authorId: post.authorId,
      authorName: post.authorName,
      text: post.text,
      mediaURL: post.mediaURL,
      mediaType: post.mediaType,
      isFeatured: post.isFeatured,
      post,
    });
  }

  async function handleCopyShareLink(target: ShareTargetItem) {
    const url = `${window.location.origin}/?item=${encodeURIComponent(target.id)}`;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copied to clipboard');
        return;
      } catch {
        // fall through to legacy execCommand copy
      }
    }
    if (copyTextFallback(url)) {
      showToast('Link copied to clipboard');
      return;
    }
    showToast(`Link ready: ${url.slice(0, 48)}...`);
  }

  async function handleNativeShare(target: ShareTargetItem) {
    await shareLink(
      target.kind === 'reel' ? 'SocialX Reel' : 'SocialX Post',
      target.text || target.authorName,
      target.id
    );
  }

  async function handleShareToFeed({
    target,
    message,
    visibility,
    taggedNames,
  }: {
    target: ShareTargetItem;
    message: string;
    visibility: 'public' | 'private';
    taggedNames: string[];
  }) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    const tagLine = taggedNames.length > 0 ? ` — with ${taggedNames.join(', ')}` : '';
    const attribution = `Shared from ${target.authorName}${tagLine}`;
    const body = message.trim()
      ? `${message.trim()}\n\n${attribution}${target.text ? `\n${target.text}` : ''}`
      : `${attribution}${target.text ? `\n${target.text}` : ''}`;

    await createPost(currentUser, {
      text: body,
      mediaURL: target.mediaURL || undefined,
      mediaType: target.mediaURL
        ? target.mediaType === 'video'
          ? 'video'
          : 'image'
        : 'none',
      visibility,
    });
    recordShareCount(target);
    showToast(visibility === 'private' ? 'Shared privately to your Feed' : 'Shared to your Feed!');
  }

  async function handleShareToStory({
    target,
    message,
  }: {
    target: ShareTargetItem;
    message: string;
  }) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (!target.mediaURL) {
      throw new Error('Stories require a photo or video.');
    }
    await createStory(currentUser, {
      mediaURL: target.mediaURL,
      mediaType: target.mediaType === 'video' ? 'video' : 'image',
      caption: (message.trim() || `Shared from ${target.authorName}`).slice(0, 240),
    });
    recordShareCount(target);
    showToast('Shared to your Story!');
  }

  async function handleSendShareToFriend({
    target,
    friend,
    message,
  }: {
    target: ShareTargetItem;
    friend: PublicUser;
    message: string;
  }) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    const url = `${window.location.origin}/?item=${encodeURIComponent(target.id)}`;
    if (friend.uid.startsWith('socialx-featured-')) {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => copyTextFallback(url));
      } else {
        copyTextFallback(url);
      }
      recordShareCount(target);
      showToast(`Link copied to share with ${friend.displayName}`);
      return;
    }
    const conv = await getOrCreateConversation(currentUser, friend);
    const msgBody = message.trim()
      ? `${message.trim()}\n${url}`
      : `Check out this ${target.kind} from ${target.authorName}: ${url}`;
    await sendMessage(conv, currentUser, msgBody);
    recordShareCount(target);
    showToast(`Sent to ${friend.displayName}`);
  }

  async function handleMessageUser(target: PublicUser) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (target.uid.startsWith('socialx-featured-')) {
      showToast('Messaging is available for registered SocialX creators.');
      return;
    }
    const conv = await getOrCreateConversation(currentUser, target);
    setActiveConversationId(conv.id);
    setActiveTab('chat');
  }

  function handleSelectNotification(
    n: SocialNotification,
    opts?: { isMention?: boolean }
  ) {
    if (n.type === 'follow') {
      handleOpenProfile(n.actorId);
      return;
    }
    if (n.type === 'message' || n.type === 'call') {
      if (n.targetId) {
        setActiveConversationId(n.targetId);
      }
      setActiveTab('chat');
      return;
    }
    if (n.type === 'comment' || opts?.isMention) {
      if (n.targetId.startsWith('reel_')) {
        const reel = allReels.find((r) => r.id === n.targetId);
        setSelectedReelId(n.targetId);
        setActiveTab('reels');
        setCommentTarget({
          collection: 'reels',
          id: n.targetId,
          authorId: reel?.authorId || n.recipientId,
          title: reel?.caption || reel?.authorName || 'Reel comments',
          isFeatured: reel?.isFeatured,
          mediaURL: reel?.mediaURL,
          mediaType: reel?.mediaType,
          thumbnailURL: reel?.thumbnailURL,
        });
        return;
      }
      const post = allPosts.find((p) => p.id === n.targetId);
      setShowSavedOnly(false);
      setActiveTab('home');
      setCommentTarget({
        collection: 'posts',
        id: n.targetId,
        authorId: post?.authorId || n.recipientId,
        title: post?.authorName || 'Post comments',
        isFeatured: post?.isFeatured,
      });
      return;
    }
    if (n.targetId.startsWith('reel_')) {
      setSelectedReelId(n.targetId);
      setActiveTab('reels');
      return;
    }
    const post = allPosts.find((p) => p.id === n.targetId);
    if (post && post.mediaURL && post.mediaType === 'image') {
      setLightboxPostId(post.id);
      return;
    }
    setShowSavedOnly(false);
    setActiveTab('home');
  }

  const desktopNavItems: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'reels', label: 'Reels', icon: Film },
    { id: 'friends', label: 'Friends', icon: Users },
    { id: 'chat', label: 'Messages', icon: MessageCircle, badge: unreadMessagesCount },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const mobileNavItems: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'reels', label: 'Reels', icon: Film },
    { id: 'friends', label: 'Friends', icon: Users },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const isReelsDark = activeTab === 'reels';

  function startBackgroundVlogUpload(payload: {
    file: File;
    title: string;
    description: string;
    visibility: 'public' | 'private';
    aspectRatio: string;
    durationSec: number | null;
  }) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (vlogUploadClearTimerRef.current) {
      window.clearTimeout(vlogUploadClearTimerRef.current);
      vlogUploadClearTimerRef.current = null;
    }
    if (vlogUploadAbortRef.current) {
      vlogUploadAbortRef.current.abort();
    }
    lastFailedVlogPayloadRef.current = null;
    lastFailedReelPayloadRef.current = null;

    const controller = new AbortController();
    vlogUploadAbortRef.current = controller;
    const previewUrl = URL.createObjectURL(payload.file);
    const jobId = makeSafeId('vlog');

    setActiveVlogUpload({
      id: jobId,
      kind: 'vlog',
      title: payload.title,
      description: payload.description,
      previewUrl,
      progress: 0,
      stageText: 'Uploading original video...',
      status: 'uploading',
      updatedAt: Date.now(),
    });
    setShowSavedOnly(false);
    setActiveTab('home');

    void captureMediaThumbnailDataUrl(payload.file, 'video').then((thumbData) => {
      if (!thumbData) return;
      setActiveVlogUpload((prev) =>
        prev && prev.id === jobId ? { ...prev, thumbnailDataUrl: thumbData } : prev
      );
    });

    void (async () => {
      try {
        const segmented = await uploadVideoWithSegmentsToCloudinary(payload.file, {
          videoId: jobId,
          onProgress: (pct, stage) => {
            setActiveVlogUpload((prev) =>
              prev && prev.id === jobId
                ? {
                    ...prev,
                    progress: Math.min(92, pct),
                    stageText: stage || prev.stageText,
                    status: 'uploading',
                  }
                : prev
            );
          },
          signal: controller.signal,
        });
        const uploaded = segmented.original;
        if (!isValidCloudinaryVideoUrl(uploaded.secure_url)) {
          throw new Error('Invalid Cloudinary video URL returned. Upload was not published.');
        }

        const verifiedSegments = segmented.segments.filter((s) => isValidHttpsVideoUrl(s.mediaURL));

        setActiveVlogUpload((prev) =>
          prev && prev.id === jobId
            ? { ...prev, progress: 95, stageText: 'Saving video & segments...', status: 'posting' }
            : prev
        );

        const thumbUrl = deriveCloudinaryVideoPosterUrl(uploaded.secure_url);
        const detectedDuration =
          segmented.durationSec ??
          (typeof uploaded.duration === 'number' && uploaded.duration > 0
            ? Math.round(uploaded.duration)
            : payload.durationSec);
        const detectedSizeMB =
          typeof uploaded.bytes === 'number' && uploaded.bytes > 0
            ? Number((uploaded.bytes / (1024 * 1024)).toFixed(2))
            : Number((payload.file.size / (1024 * 1024)).toFixed(2));
        const detectedAspect =
          uploaded.width && uploaded.height
            ? computeAspectRatioLabel(uploaded.width, uploaded.height)
            : payload.aspectRatio || '16:9';

        await saveVlogToRealtimeDb(jobId, currentUser.uid, {
          title: payload.title,
          description: payload.description,
          videoUrl: uploaded.secure_url,
          thumbnailUrl: thumbUrl,
          sourceType: 'cloudinary',
          aspectRatio: detectedAspect,
          durationSec: detectedDuration,
          fileSizeMB: detectedSizeMB,
          videoId: jobId,
          originalVideoUrl: uploaded.secure_url,
          originalPublicId: uploaded.public_id,
          segmentDurationSec: segmented.segmentDurationSec,
          segmentCount: verifiedSegments.length,
          segmentationStatus: segmented.segmentationStatus,
          segments: verifiedSegments,
        });

        await createPost(currentUser, {
          id: jobId,
          postType: 'vlog',
          title: payload.title,
          text: payload.description,
          mediaURL: uploaded.secure_url,
          mediaType: 'video',
          thumbnailURL: thumbUrl,
          sourceType: 'cloudinary',
          aspectRatio: detectedAspect,
          durationSec: detectedDuration,
          fileSizeMB: detectedSizeMB,
          videoId: jobId,
          originalMediaURL: uploaded.secure_url,
          originalPublicId: uploaded.public_id,
          segmentDurationSec: segmented.segmentDurationSec,
          segmentCount: verifiedSegments.length,
          segmentationStatus: segmented.segmentationStatus,
          visibility: payload.visibility,
        });

        if (verifiedSegments.length > 0) {
          await saveVideoSegments('posts', jobId, currentUser.uid, verifiedSegments);
        }

        lastFailedVlogPayloadRef.current = null;
        setActiveVlogUpload((prev) =>
          prev && prev.id === jobId
            ? {
                ...prev,
                progress: 100,
                stageText: 'Published',
                status: 'posted',
                thumbnailDataUrl: prev.thumbnailDataUrl || thumbUrl || undefined,
                updatedAt: Date.now(),
              }
            : prev
        );
        showToast('Vlog posted!');
        vlogUploadClearTimerRef.current = window.setTimeout(() => {
          vlogUploadClearTimerRef.current = null;
          setActiveVlogUpload((prev) => {
            if (prev && prev.id === jobId) {
              if (prev.previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(prev.previewUrl);
              }
              return null;
            }
            return prev;
          });
        }, 3000);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('canceled')) {
          return;
        }
        lastFailedVlogPayloadRef.current = payload;
        setActiveVlogUpload((prev) =>
          prev && prev.id === jobId
            ? {
                ...prev,
                status: 'failed',
                stageText: undefined,
                errorMessage: msg || 'Network error. Please tap retry or use Media URL.',
                updatedAt: Date.now(),
              }
            : prev
        );
        showToast('Upload failed — আবার চেষ্টা করুন বা Media URL দিন');
      } finally {
        if (vlogUploadAbortRef.current === controller) {
          vlogUploadAbortRef.current = null;
        }
      }
    })();
  }

  function startBackgroundReelUpload(payload: BackgroundReelUploadPayload) {
    if (!currentUser) {
      requireAuth();
      return;
    }
    if (vlogUploadClearTimerRef.current) {
      window.clearTimeout(vlogUploadClearTimerRef.current);
      vlogUploadClearTimerRef.current = null;
    }
    if (vlogUploadAbortRef.current) {
      vlogUploadAbortRef.current.abort();
    }
    lastFailedVlogPayloadRef.current = null;
    lastFailedReelPayloadRef.current = null;

    const controller = new AbortController();
    vlogUploadAbortRef.current = controller;
    const { reelId, sourceFile, draft, settings } = payload;
    const displayTitle = settings.caption.trim() || draft.fileName || 'New reel';

    setActiveVlogUpload({
      id: reelId,
      kind: 'reel',
      title: displayTitle,
      description: settings.caption.trim(),
      previewUrl: draft.mediaURL,
      progress: 0,
      stageText: draft.mediaType === 'video' ? 'Uploading original video...' : 'Uploading photo...',
      status: 'uploading',
      updatedAt: Date.now(),
    });
    setShowSavedOnly(false);
    setActiveTab('home');

    if (sourceFile) {
      void captureMediaThumbnailDataUrl(sourceFile, draft.mediaType).then((thumbData) => {
        if (!thumbData) return;
        setActiveVlogUpload((prev) =>
          prev && prev.id === reelId ? { ...prev, thumbnailDataUrl: thumbData } : prev
        );
      });
    }

    void (async () => {
      try {
        let finalMediaUrl = draft.mediaURL;
        let cloudinaryPublicId = '';
        let segmentedResult: Awaited<ReturnType<typeof uploadVideoWithSegmentsToCloudinary>> | null = null;

        if (sourceFile) {
          if (draft.mediaType === 'video') {
            segmentedResult = await uploadVideoWithSegmentsToCloudinary(sourceFile, {
              videoId: reelId,
              onProgress: (pct, stage) => {
                setActiveVlogUpload((prev) =>
                  prev && prev.id === reelId
                    ? {
                        ...prev,
                        progress: Math.min(88, pct),
                        stageText: stage || prev.stageText,
                        status: 'uploading',
                      }
                    : prev
                );
              },
              signal: controller.signal,
            });
            if (!isValidCloudinaryVideoUrl(segmentedResult.original.secure_url)) {
              throw new Error('Invalid Cloudinary video URL returned. Reel was not published.');
            }
            finalMediaUrl = segmentedResult.original.secure_url;
            cloudinaryPublicId = segmentedResult.original.public_id;
          } else {
            const uploaded = await uploadImageToCloudinary(
              sourceFile,
              (pct) => {
                setActiveVlogUpload((prev) =>
                  prev && prev.id === reelId
                    ? {
                        ...prev,
                        progress: Math.min(88, pct),
                        stageText: `Uploading image... ${pct}%`,
                        status: 'uploading',
                      }
                    : prev
                );
              },
              { signal: controller.signal }
            );
            finalMediaUrl = uploaded.secure_url;
            cloudinaryPublicId = uploaded.public_id;
          }
        } else if (!isValidHttpsVideoUrl(finalMediaUrl)) {
          throw new Error('Invalid video URL. Reel was not published.');
        }

        const verifiedReelSegments = (segmentedResult?.segments ?? []).filter((s) =>
          isValidHttpsVideoUrl(s.mediaURL)
        );

        setActiveVlogUpload((prev) =>
          prev && prev.id === reelId
            ? { ...prev, progress: 90, stageText: 'Saving reel & segments...', status: 'posting' }
            : prev
        );

        let finalThumbUrl =
          draft.mediaType === 'video' ? deriveCloudinaryVideoPosterUrl(finalMediaUrl) : '';
        if (settings.coverBlob) {
          const coverContentType =
            settings.coverBlob instanceof File
              ? resolveMediaContentType(settings.coverBlob)
              : settings.coverBlob.type || 'image/jpeg';
          const coverFile = new File(
            [settings.coverBlob],
            `cover_${Date.now()}.jpg`,
            { type: coverContentType.startsWith('image/') ? coverContentType : 'image/jpeg' }
          );
          const uploadedCover = await uploadImageToCloudinary(coverFile, (pct) => {
            setActiveVlogUpload((prev) =>
              prev && prev.id === reelId
                ? {
                    ...prev,
                    progress: Math.min(95, 90 + Math.round(pct * 0.05)),
                    stageText: 'Uploading cover image...',
                    status: 'posting',
                  }
                : prev
            );
          });
          finalThumbUrl = uploadedCover.secure_url;
        }

        if (cloudinaryPublicId) {
          await saveReelToRealtimeDb({
            id: reelId,
            authorId: currentUser.uid,
            authorName: currentUser.displayName,
            authorUsername: currentUser.username,
            secure_url: finalMediaUrl,
            public_id: cloudinaryPublicId,
            thumbnailURL: finalThumbUrl || undefined,
            caption: settings.caption,
            visibility: settings.visibility,
            location: settings.location || undefined,
            mediaType: draft.mediaType,
            videoId: segmentedResult ? reelId : undefined,
            originalMediaURL: segmentedResult?.original.secure_url,
            originalPublicId: segmentedResult?.original.public_id,
            segmentDurationSec: segmentedResult?.segmentDurationSec,
            segmentCount: segmentedResult ? verifiedReelSegments.length : undefined,
            segmentationStatus: segmentedResult?.segmentationStatus,
            segments: verifiedReelSegments,
          });
        }

        const overlaysJson =
          draft.overlays.length > 0 ? JSON.stringify(draft.overlays).slice(0, 3990) : undefined;

        await createReel(currentUser, {
          id: reelId,
          caption: settings.caption,
          mediaURL: finalMediaUrl,
          mediaType: draft.mediaType,
          thumbnailURL: finalThumbUrl || undefined,
          cloudinaryPublicId: cloudinaryPublicId || undefined,
          videoId: segmentedResult ? reelId : undefined,
          originalMediaURL: segmentedResult?.original.secure_url,
          originalPublicId: segmentedResult?.original.public_id,
          segmentDurationSec: segmentedResult?.segmentDurationSec,
          segmentCount: segmentedResult ? verifiedReelSegments.length : undefined,
          segmentationStatus: segmentedResult?.segmentationStatus,
          audioTrack: draft.audioTrack || 'Original audio',
          visibility: settings.visibility,
          location: settings.location || undefined,
          taggedPeople: settings.taggedPeople,
          scheduledFor: settings.scheduledFor || undefined,
          shareToStory: settings.shareToStory,
          sharedGroups: settings.sharedGroups,
          filterId: draft.filterId,
          trimStart: draft.trimStart,
          trimEnd: draft.trimEnd > 0 ? draft.trimEnd : undefined,
          cropRatio: draft.cropRatio,
          brightness: draft.brightness,
          contrast: draft.contrast,
          saturation: draft.saturation,
          overlaysJson,
        });

        if (verifiedReelSegments.length > 0) {
          await saveVideoSegments('reels', reelId, currentUser.uid, verifiedReelSegments);
        }

        let sharedToStory = false;
        if (settings.shareToStory && settings.visibility === 'public') {
          try {
            await createStory(currentUser, {
              mediaURL: finalMediaUrl,
              mediaType: draft.mediaType,
              caption: settings.caption.slice(0, 240),
            });
            sharedToStory = true;
          } catch {
            // Reel succeeded; skip story error gracefully
          }
        }

        lastFailedReelPayloadRef.current = null;
        setSelectedReelId(reelId);
        setActiveVlogUpload((prev) =>
          prev && prev.id === reelId
            ? {
                ...prev,
                progress: 100,
                stageText: 'Published',
                status: 'posted',
                thumbnailDataUrl: prev.thumbnailDataUrl || finalThumbUrl || undefined,
                updatedAt: Date.now(),
              }
            : prev
        );
        showToast(
          settings.scheduledFor
            ? 'Reel scheduled!'
            : sharedToStory
              ? 'Reel & Story posted!'
              : 'Reel posted!'
        );

        if (settings.coverPreviewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(settings.coverPreviewUrl);
        }
        vlogUploadClearTimerRef.current = window.setTimeout(() => {
          vlogUploadClearTimerRef.current = null;
          setActiveVlogUpload((prev) => {
            if (prev && prev.id === reelId) {
              if (prev.previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(prev.previewUrl);
              }
              return null;
            }
            return prev;
          });
        }, 3000);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('canceled')) {
          if (draft.mediaURL.startsWith('blob:')) URL.revokeObjectURL(draft.mediaURL);
          if (settings.coverPreviewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(settings.coverPreviewUrl);
          }
          return;
        }
        lastFailedReelPayloadRef.current = payload;
        setActiveVlogUpload((prev) =>
          prev && prev.id === reelId
            ? {
                ...prev,
                status: 'failed',
                stageText: undefined,
                errorMessage: msg || 'Reel upload failed. Please tap retry.',
                updatedAt: Date.now(),
              }
            : prev
        );
        showToast(msg || 'Reel upload failed.');
      } finally {
        if (vlogUploadAbortRef.current === controller) {
          vlogUploadAbortRef.current = null;
        }
      }
    })();
  }

  if (paymentAccountOpen) {
    return (
      <>
        <PaymentAccountFlow
          currentUser={currentUser}
          authReady={authReady}
          onExit={() => setPaymentAccountOpen(false)}
          onRequireAuth={requireAuth}
          onNotify={showToast}
        />
        <AuthModal
          open={authModalOpen}
          loading={authLoading}
          error={authError}
          onClose={() => setAuthModalOpen(false)}
          onSignIn={() => void handleGoogleSignIn()}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[130] px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold shadow-lg whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F2F5] text-[#0F172A]">
      {/* Mobile Facebook-Style Sticky Top Header + 5-Icon Navigation Bar */}
      <header
        className={`lg:hidden sticky top-0 z-30 border-b ${
          isReelsDark
            ? 'bg-black/95 border-white/10 text-white'
            : 'bg-white border-[#E2E9F3] text-[#0F172A]'
        }`}
      >
        {/* Top Row: Menu + SocialX Logo + Create (+) + Search + Messenger */}
        {!isReelsDark && (
          <div className="h-[52px] px-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setMenuDrawerOpen(true)}
                aria-label="Open menu"
                className="w-9 h-9 rounded-full hover:bg-[#F0F2F5] flex items-center justify-center text-[#050505] cursor-pointer shrink-0"
              >
                <Menu className="w-5.5 h-5.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('home')}
                className="cursor-pointer shrink-0"
              >
                <SocialXLogo size="sm" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCreateMenuOpen((o) => !o)}
                  aria-label="Create post, story, or reel"
                  className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                    createMenuOpen
                      ? 'bg-[#EAF2FE] text-[#1877F2]'
                      : 'bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505]'
                  }`}
                >
                  <Plus className="w-5 h-5 stroke-[2.5]" />
                </button>
                {createMenuOpen && (
                  <>
                    <div
                      onClick={() => setCreateMenuOpen(false)}
                      className="fixed inset-0 z-40"
                    />
                    <div className="absolute right-0 top-11 z-50 w-44 rounded-2xl bg-white border border-[#E4E6EB] shadow-xl py-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCreateMenuOpen(false);
                          handleOpenUpload('post');
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-[#050505] hover:bg-[#F0F2F5] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 text-[#1877F2]" />
                        Post
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateMenuOpen(false);
                          handleOpenUpload('vlog');
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-[#050505] hover:bg-[#F0F2F5] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Film className="w-4 h-4 text-[#0A66FF]" />
                        Vlog (Long Video)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateMenuOpen(false);
                          handleOpenUpload('story');
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-[#050505] hover:bg-[#F0F2F5] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-[#1877F2]" />
                        Story
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateMenuOpen(false);
                          handleOpenUpload('reel');
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-[#050505] hover:bg-[#F0F2F5] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Film className="w-4 h-4 text-[#F3425F]" />
                        Reel
                      </button>
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileSearchOpen((open) => !open)}
                aria-label="Search SocialX"
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                  mobileSearchOpen
                    ? 'bg-[#EAF2FE] text-[#1877F2]'
                    : 'bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505]'
                }`}
              >
                <Search className="w-4.5 h-4.5 stroke-[2.25]" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                aria-label="Messenger"
                className="relative w-9 h-9 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] flex items-center justify-center text-[#050505] cursor-pointer"
              >
                <MessageCircle className="w-4.5 h-4.5 stroke-[2.25]" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums border-2 border-white">
                    {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* 5-Tab Facebook-Style Navigation Bar */}
        <nav aria-label="Mobile navigation" className="grid grid-cols-5 h-11">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchTab(item.id)}
                aria-label={item.label}
                className={`relative flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? isReelsDark
                      ? 'text-white'
                      : 'text-[#1877F2]'
                    : isReelsDark
                      ? 'text-white/60 hover:text-white'
                      : 'text-[#65676B] hover:bg-[#F0F2F5]'
                }`}
              >
                <span className="relative flex items-center justify-center">
                  {item.id === 'profile' && currentUser ? (
                    <span
                      className={`rounded-full p-0.5 ${
                        active ? 'ring-2 ring-[#1877F2]' : ''
                      }`}
                    >
                      <Avatar
                        src={currentUser.photoURL}
                        name={currentUser.displayName}
                        size="sm"
                      />
                    </span>
                  ) : (
                    <Icon
                      className={`w-[22px] h-[22px] ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
                    />
                  )}
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  ) : null}
                </span>
                {active && (
                  <span
                    className={`absolute bottom-0 inset-x-3 h-[3px] rounded-t-full ${
                      isReelsDark ? 'bg-white' : 'bg-[#1877F2]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Desktop 3-Column Shell + Mobile Single Column */}
      <div className="max-w-[1380px] mx-auto flex">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex flex-col sticky top-0 h-screen w-[256px] shrink-0 bg-white border-r border-[#E2E9F3] p-5 justify-between">
          <div>
            <button
              type="button"
              onClick={() => handleSwitchTab('home')}
              className="px-2 mb-6 block cursor-pointer"
            >
              <SocialXLogo size="lg" />
            </button>

            <nav className="space-y-1" aria-label="Main navigation">
              {desktopNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id && !(item.id === 'home' && showSavedOnly);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSwitchTab(item.id)}
                    className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between text-[15px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EAF2FE] text-[#1877F2]'
                        : 'text-[#334155] hover:bg-[#F0F2F5] hover:text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-5 h-5" />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E41E3F] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setShowSavedOnly(true);
                  setActiveTab('home');
                }}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between text-[15px] font-semibold transition-colors cursor-pointer ${
                  activeTab === 'home' && showSavedOnly
                    ? 'bg-[#EAF2FE] text-[#1877F2]'
                    : 'text-[#334155] hover:bg-[#F0F2F5] hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Bookmark className="w-5 h-5" />
                  <span className="whitespace-nowrap">Saved</span>
                </span>
                {combinedSavedPostIds.size > 0 && (
                  <span className="text-xs text-[#64748B] tabular-nums">
                    {combinedSavedPostIds.size}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                className="w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-[15px] font-semibold text-[#334155] hover:bg-[#F0F2F5] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                <Settings className="w-5 h-5" />
                <span className="whitespace-nowrap">Settings</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={() => handleOpenUpload('post')}
              className="mt-5 w-full h-11 rounded-xl bg-[#1877F2] hover:bg-[#1463CC] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              Create
            </button>
          </div>

          {/* Signed-in user or Sign-in CTA */}
          <div className="pt-4 border-t border-[#E2E9F3]">
            {currentUser ? (
              <button
                type="button"
                onClick={() => handleOpenProfile(currentUser.uid)}
                className="w-full p-2 rounded-xl hover:bg-[#F0F2F5] flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] truncate">
                    {currentUser.displayName}
                  </p>
                  <p className="text-xs text-[#52627A] truncate">@{currentUser.username}</p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={requireAuth}
                className="w-full h-11 rounded-xl border border-[#1877F2] text-[#1877F2] hover:bg-[#EAF2FE] text-sm font-semibold transition-colors cursor-pointer"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </aside>

        {/* Main Active Stage */}
        <main
          className={`flex-1 min-w-0 ${
            activeTab === 'reels'
              ? 'px-0 sm:px-4 py-0 lg:py-2'
              : activeTab === 'home'
                ? 'px-0 sm:px-6 py-2.5 sm:py-5'
                : 'px-3 sm:px-6 py-4 sm:py-5'
          }`}
        >
          {activeTab === 'home' && (
            <HomeFeedView
              reels={allReels}
              posts={feedPosts}
              stories={allStories}
              users={publicUsers}
              currentUser={currentUser}
              likedPostIds={combinedLikedPostIds}
              savedPostIds={combinedSavedPostIds}
              followingIds={combinedFollowingIds}
              activeStoryAuthorIds={activeStoryAuthorIds}
              showSavedOnly={showSavedOnly}
              activeVlogUpload={activeVlogUpload}
              onCancelVlogUpload={() => {
                if (vlogUploadAbortRef.current) {
                  vlogUploadAbortRef.current.abort();
                  vlogUploadAbortRef.current = null;
                }
                setActiveVlogUpload((prev) => {
                  if (prev?.previewUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(prev.previewUrl);
                  }
                  return null;
                });
                showToast('Vlog upload canceled');
              }}
              onDismissVlogUpload={() => {
                lastFailedVlogPayloadRef.current = null;
                lastFailedReelPayloadRef.current = null;
                setActiveVlogUpload((prev) => {
                  if (prev?.previewUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(prev.previewUrl);
                  }
                  return null;
                });
              }}
              onRetryVlogUpload={
                activeVlogUpload?.status === 'failed' &&
                (activeVlogUpload.kind === 'reel'
                  ? Boolean(lastFailedReelPayloadRef.current)
                  : Boolean(lastFailedVlogPayloadRef.current))
                  ? () => {
                      if (activeVlogUpload.kind === 'reel' && lastFailedReelPayloadRef.current) {
                        startBackgroundReelUpload(lastFailedReelPayloadRef.current);
                      } else if (lastFailedVlogPayloadRef.current) {
                        startBackgroundVlogUpload(lastFailedVlogPayloadRef.current);
                      }
                    }
                  : undefined
              }
              onSaveMediaUrlFallback={async (url) => {
                if (!currentUser) {
                  requireAuth();
                  return;
                }
                const title = activeVlogUpload?.title || 'New vlog';
                const desc = activeVlogUpload?.description || '';
                await saveMediaUrlFallback({
                  author: currentUser,
                  url,
                  title,
                  desc,
                  visibility: 'public',
                });
                setActiveVlogUpload((prev) => {
                  if (prev?.previewUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(prev.previewUrl);
                  }
                  return null;
                });
                showToast('Media URL সেভ হয়েছে!');
              }}
              onClearSavedFilter={() => setShowSavedOnly(false)}
              onSelectReel={(id) => {
                setSelectedReelId(id);
                setActiveTab('reels');
              }}
              onOpenStory={(index) => setActiveStoryIndex(index)}
              onOpenUpload={handleOpenUpload}
              onLikePost={(p) => void handleLikePost(p)}
              onCommentPost={(p) =>
                setCommentTarget({
                  collection: 'posts',
                  id: p.id,
                  authorId: p.authorId,
                  title: p.authorName,
                  isFeatured: p.isFeatured,
                })
              }
              onSharePost={(p) => void handleSharePost(p)}
              onSavePost={(p) => void handleSavePost(p)}
              onTogglePostVisibility={(p) => void handleTogglePostVisibility(p)}
              onDeletePost={(p) => {
                void deletePost(p).then(() => showToast('Post deleted'));
              }}
              onDismissPost={handleDismissPost}
              onOpenPhoto={(p) => setLightboxPostId(p.id)}
              onFollow={(uid) => void handleFollow(uid)}
              onOpenProfile={handleOpenProfile}
            />
          )}

          {activeTab === 'reels' && (
            <ReelsView
              reels={allReels}
              currentUser={currentUser}
              likedIds={combinedLikedReelIds}
              followingIds={combinedFollowingIds}
              initialReelId={selectedReelId}
              onLike={(r) => void handleLikeReel(r)}
              onComment={(r) =>
                setCommentTarget({
                  collection: 'reels',
                  id: r.id,
                  authorId: r.authorId,
                  title: r.caption || r.authorName,
                  isFeatured: r.isFeatured,
                  mediaURL: r.mediaURL,
                  mediaType: r.mediaType,
                  thumbnailURL: r.thumbnailURL,
                })
              }
              onShare={(r) => void handleShareReel(r)}
              onFollow={(uid) => void handleFollow(uid)}
              onOpenProfile={handleOpenProfile}
              onOpenUpload={() => {
                setReelStudioAudioTrack(null);
                setReelStudioAudioUrl(null);
                setReelStudioInitialStep(undefined);
                handleOpenUpload('reel');
              }}
              onUseAudio={(audioLabel, audioUrl) => {
                setReelStudioAudioTrack(audioLabel);
                setReelStudioAudioUrl(audioUrl || null);
                setReelStudioInitialStep('picker');
                setReelStudioOpen(true);
              }}
              onBack={() => handleSwitchTab('home')}
              onOpenSearch={() => setMobileSearchOpen(true)}
              onOpenInsights={() => setDashboardOpen(true)}
              onDeleteReel={async (r) => {
                await deleteReel(r);
                showToast('Reel deleted');
              }}
              onRequireAuth={requireAuth}
              onNotify={showToast}
            />
          )}

          {activeTab === 'friends' && (
            <FriendsView
              users={allDirectoryUsers}
              currentUser={currentUser}
              followingIds={combinedFollowingIds}
              activeStoryAuthorIds={activeStoryAuthorIds}
              onFollow={(uid) => void handleFollow(uid)}
              onMessage={(target) => void handleMessageUser(target)}
              onOpenProfile={handleOpenProfile}
              onRequireAuth={requireAuth}
            />
          )}

          {activeTab === 'chat' && (
            <ChatView
              currentUser={currentUser}
              users={publicUsers}
              conversations={conversations}
              activeConversationId={activeConversationId}
              callHistory={callHistory}
              blockedUserIds={blockedUserIds}
              chatPrefs={chatPrefs}
              onSelectConversation={setActiveConversationId}
              onStartCall={(target, convId, type) => void startCall(target, convId, type)}
              onOpenProfile={handleOpenProfile}
              onRequireAuth={requireAuth}
              onNotify={showToast}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsView
              currentUser={currentUser}
              notifications={notifications}
              onOpenMenu={() => setMenuDrawerOpen(true)}
              onRefresh={
                currentUser
                  ? async () => {
                      const fresh = await fetchNotifications(currentUser.uid);
                      setNotifications(fresh);
                    }
                  : undefined
              }
              onRequireAuth={requireAuth}
              onSelectNotification={handleSelectNotification}
              onNotify={showToast}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              profile={viewedProfile}
              loading={profileLoading && !viewedProfile}
              currentUser={currentUser}
              allUsers={publicUsers}
              followingIds={combinedFollowingIds}
              likedPostIds={combinedLikedPostIds}
              savedPostIds={combinedSavedPostIds}
              activeStoryAuthorIds={activeStoryAuthorIds}
              reels={allReels}
              posts={allPosts}
              isFollowing={Boolean(viewedProfile && combinedFollowingIds.has(viewedProfile.uid))}
              onBack={handleBackFromProfile}
              onShareProfile={handleShareProfile}
              onFollow={(uid) => void handleFollow(uid)}
              onMessage={(target) => void handleMessageUser(target)}
              onSelectReel={(id) => {
                setSelectedReelId(id);
                setActiveTab('reels');
              }}
              onOpenProfile={handleOpenProfile}
              onOpenUpload={handleOpenUpload}
              onLikePost={(p) => void handleLikePost(p)}
              onCommentPost={(p) =>
                setCommentTarget({
                  collection: 'posts',
                  id: p.id,
                  authorId: p.authorId,
                  title: p.authorName,
                  isFeatured: p.isFeatured,
                })
              }
              onSharePost={(p) => void handleSharePost(p)}
              onSavePost={(p) => void handleSavePost(p)}
              onTogglePostVisibility={(p) => void handleTogglePostVisibility(p)}
              onDeletePost={(p) => {
                void deletePost(p).then(() => showToast('Post deleted'));
              }}
              onOpenPhoto={(p) => setLightboxPostId(p.id)}
              onOpenDashboard={() => setMonetiseOpen(true)}
              onOpenPaymentAccount={() => setPaymentAccountOpen(true)}
              onOpenSettings={() => setSettingsModalOpen(true)}
              onOpenPermissions={() => setPermissionsOpen(true)}
              onOpenMenu={() => setMenuDrawerOpen(true)}
              onProfileUpdated={(next) => {
                if (currentUser?.uid === next.uid) setCurrentUser(next);
                if (fetchedProfile?.uid === next.uid) setFetchedProfile(next);
                setPublicUsers((prev) =>
                  prev.map((u) => (u.uid === next.uid ? next : u))
                );
                showToast('Profile saved');
              }}
              onRequireAuth={requireAuth}
              onSignOut={() => void handleSignOut()}
              onNotify={showToast}
            />
          )}
        </main>

        {/* Desktop Right Utility Rail */}
        {activeTab !== 'chat' && (
          <aside className="hidden xl:flex flex-col sticky top-0 h-screen w-[308px] shrink-0 p-5 space-y-5 overflow-y-auto">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setMobileSearchOpen(true)}
                onClick={() => setMobileSearchOpen(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search creators or posts"
                className="w-full h-11 rounded-full bg-white border border-[#E2E9F3] pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 cursor-pointer"
              />
            </div>

            {/* Suggested Creators */}
            <section className="bg-white rounded-2xl border border-[#E2E9F3] p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#0F172A]">People on SocialX</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('friends')}
                  className="text-xs font-semibold text-[#1877F2] hover:underline cursor-pointer"
                >
                  See all
                </button>
              </div>
              {suggestedUsers.length === 0 ? (
                <p className="text-xs text-[#52627A] leading-relaxed">
                  {currentUser
                    ? 'Invite friends to sign in so you can follow and chat with them here.'
                    : 'Sign in with Google to discover and follow SocialX creators.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {suggestedUsers.map((creator) => {
                    const isFol = followingIds.has(creator.uid);
                    return (
                      <div key={creator.uid} className="flex items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleOpenProfile(creator.uid)}
                          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                        >
                          <Avatar src={creator.photoURL} name={creator.displayName} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] truncate">
                              {creator.displayName}
                            </p>
                            <p className="text-xs text-[#64748B] truncate tabular-nums">
                              {formatCompactCount(creator.followersCount)} followers
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleFollow(creator.uid)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                            isFol
                              ? 'bg-[#F0F2F5] text-[#334155]'
                              : 'bg-[#EAF2FE] text-[#1877F2] hover:bg-[#D6E6FD]'
                          }`}
                        >
                          {isFol ? 'Following' : 'Follow'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Quick Account Card */}
            {!currentUser && (
              <section className="bg-white rounded-2xl border border-[#E2E9F3] p-4 shadow-xs">
                <h3 className="text-sm font-bold text-[#0F172A] mb-1">Join SocialX</h3>
                <p className="text-xs text-[#52627A] leading-relaxed mb-3.5">
                  Share posts, stories, and public Reels across every device.
                </p>
                <button
                  type="button"
                  onClick={requireAuth}
                  className="w-full h-10 rounded-xl bg-[#1877F2] hover:bg-[#1463CC] text-white text-xs font-semibold cursor-pointer"
                >
                  Continue with Google
                </button>
              </section>
            )}

            <p className="text-[11px] text-[#64748B] px-1">
              SocialX Web · Posts, Stories, Reels &amp; Messaging
            </p>
          </aside>
        )}
      </div>

      <SocialXMenuDrawer
        open={menuDrawerOpen}
        currentUser={currentUser}
        myReels={myReels}
        myPosts={myPosts}
        featuredCreators={FEATURED_CREATORS}
        followingIds={combinedFollowingIds}
        savedCount={combinedSavedPostIds.size}
        unreadMessagesCount={unreadMessagesCount}
        onClose={() => setMenuDrawerOpen(false)}
        onNavigateTab={handleSwitchTab}
        onOpenProfile={handleOpenProfile}
        onOpenSaved={() => {
          setShowSavedOnly(true);
          setActiveTab('home');
        }}
        onOpenMonetise={() => setMonetiseOpen(true)}
        onOpenDashboard={() => setDashboardOpen(true)}
        onOpenPaymentAccount={() => setPaymentAccountOpen(true)}
        onOpenOtherTools={() => {
          setPayoutsInitialView('other-tools');
          setPayoutsOpen(true);
        }}
        onOpenPayouts={() => {
          setPayoutsInitialView('payouts');
          setPayoutsOpen(true);
        }}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenAccountCenter={(initial) => {
          setAccountCenterInitialScreen(initial || 'settings-hub');
          setAccountCenterOpen(true);
        }}
        onOpenPermissions={() => setPermissionsOpen(true)}
        onOpenCreateStory={() => handleOpenUpload('story')}
        onOpenReelEditor={() => setReelStudioOpen(true)}
        onFollow={(uid) => void handleFollow(uid)}
        onRequireAuth={requireAuth}
        onSignOut={() => void handleSignOut()}
        onNotify={showToast}
      />

      <AccountSettingsModal
        open={settingsModalOpen}
        currentUser={currentUser}
        onClose={() => setSettingsModalOpen(false)}
        onRequireAuth={requireAuth}
        onProfileUpdated={(next) => {
          if (currentUser?.uid === next.uid) setCurrentUser(next);
          setPublicUsers((prev) =>
            prev.map((u) => (u.uid === next.uid ? next : u))
          );
        }}
        onOpenPermissions={() => setPermissionsOpen(true)}
        onNotify={showToast}
      />

      <AccountCenterModal
        open={accountCenterOpen}
        initialScreen={accountCenterInitialScreen}
        currentUser={currentUser}
        userEmail={authUserEmail}
        securityStatus={securityStatus}
        onClose={() => setAccountCenterOpen(false)}
        onRequireAuth={requireAuth}
        onSaveSecurityPatch={async (patch, options) => {
          if (!currentUser) return;
          const next = await saveSecurityStatus(
            currentUser.uid,
            securityStatus,
            patch,
            options
          );
          setSecurityStatus(next);
        }}
        onOpenAccountSettings={() => setSettingsModalOpen(true)}
        onOpenPermissions={() => setPermissionsOpen(true)}
        onOpenPaymentAccount={() => setPaymentAccountOpen(true)}
        onOpenMonetise={() => setMonetiseOpen(true)}
        onOpenMediaGallery={() => {
          if (currentUser) {
            handleOpenProfile(currentUser.uid);
          } else {
            requireAuth();
          }
        }}
        onNotify={showToast}
      />

      <AppPermissionsModal
        open={permissionsOpen}
        onClose={() => setPermissionsOpen(false)}
        onNotify={showToast}
      />

      <MonetiseModal
        open={monetiseOpen}
        currentUser={currentUser}
        myReels={myReels}
        myPosts={myPosts}
        securityStatus={securityStatus}
        selectedRange={analyticsRange}
        onChangeRange={setAnalyticsRange}
        onClose={() => setMonetiseOpen(false)}
        onCreateContent={() => setReelStudioOpen(true)}
        onOpenPaymentAccount={() => setPaymentAccountOpen(true)}
        onOpenPayouts={() => {
          setPayoutsInitialView('payouts');
          setPayoutsOpen(true);
        }}
        onOpenSecurity={() => {
          setAccountCenterInitialScreen('security-2fa');
          setAccountCenterOpen(true);
        }}
        onRequireAuth={requireAuth}
        onNotify={showToast}
      />

      <CreatorDashboardModal
        open={dashboardOpen}
        currentUser={currentUser}
        posts={allPosts}
        reels={allReels}
        unreadNotificationsCount={unreadNotifCount}
        range={analyticsRange}
        onChangeRange={setAnalyticsRange}
        onClose={() => setDashboardOpen(false)}
        onNavigateTab={handleSwitchTab}
        onOpenMenu={() => setMenuDrawerOpen(true)}
        onOpenMonetise={() => setMonetiseOpen(true)}
        onOpenSearch={() => setMobileSearchOpen(true)}
        onOpenProfile={handleOpenProfile}
        onOpenQuickUpload={() => {
          if (!currentUser) {
            requireAuth();
            return;
          }
          setQuickUploadOpen(true);
        }}
        onPublishedCreatorUpload={(kind) => {
          setActiveVlogUpload((prev) => {
            if (prev?.previewUrl.startsWith('blob:')) {
              URL.revokeObjectURL(prev.previewUrl);
            }
            return null;
          });
          showToast(
            kind === 'reel'
              ? 'Published! Reel ও Creator Dashboard-এ সেভ হয়েছে।'
              : 'Published! Creator Dashboard ও Feed-এ সেভ হয়েছে।'
          );
        }}
        onRequireAuth={requireAuth}
      />

      <QuickMediaUploadModal
        open={quickUploadOpen}
        currentUser={currentUser}
        onClose={() => setQuickUploadOpen(false)}
        onRequireAuth={requireAuth}
        onUploaded={(mediaType) => {
          showToast(mediaType === 'video' ? 'Video uploaded!' : 'Photo uploaded!');
        }}
      />

      <PayoutsHubModal
        open={payoutsOpen}
        initialView={payoutsInitialView}
        currentUser={currentUser}
        myReels={myReels}
        myPosts={myPosts}
        onClose={() => setPayoutsOpen(false)}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenMonetise={() => setMonetiseOpen(true)}
        onOpenPaymentAccount={() => {
          pushPaymentScreenRoute('PaymentAccountScreen');
          setPaymentAccountOpen(true);
        }}
        onCreateContent={() => setReelStudioOpen(true)}
        onRequireAuth={requireAuth}
        onNotify={showToast}
      />

      {/* Modals & Drawers */}
      <AuthModal
        open={authModalOpen}
        loading={authLoading}
        error={authError}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={() => void handleGoogleSignIn()}
      />

      <UploadModal
        open={uploadOpen}
        defaultMode={uploadMode}
        currentUser={currentUser}
        users={publicUsers}
        onRequireAuth={requireAuth}
        onOpenReelStudio={() => setReelStudioOpen(true)}
        onOpenStoryEditor={(file, url) => {
          setStoryInitialFile(file ?? null);
          setStoryInitialUrl(url ?? '');
          setStoryEditorOpen(true);
        }}
        onStartBackgroundVlogUpload={startBackgroundVlogUpload}
        onClose={() => setUploadOpen(false)}
        onPublished={(mode) => {
          showToast(
            mode === 'reel'
              ? 'Reel published publicly!'
              : mode === 'story'
                ? 'Story shared!'
                : mode === 'vlog'
                  ? 'Vlog published!'
                  : 'Post published!'
          );
          if (mode === 'reel') setActiveTab('reels');
          else {
            setShowSavedOnly(false);
            setActiveTab('home');
          }
        }}
      />

      <ReelStudioModal
        open={reelStudioOpen}
        currentUser={currentUser}
        users={publicUsers}
        initialAudioTrack={reelStudioAudioTrack}
        initialAudioUrl={reelStudioAudioUrl}
        initialStep={reelStudioInitialStep}
        onRequireAuth={requireAuth}
        onClose={() => {
          setReelStudioOpen(false);
          setReelStudioAudioTrack(null);
          setReelStudioAudioUrl(null);
          setReelStudioInitialStep(undefined);
        }}
        onNotify={showToast}
        onStartBackgroundReelUpload={startBackgroundReelUpload}
        onPublished={(reelId, details) => {
          setSelectedReelId(reelId);
          setActiveTab('reels');
          const base = details.scheduled
            ? 'Reel scheduled!'
            : details.sharedToStory
              ? 'Reel & Story published!'
              : 'Reel published!';
          showToast(
            details.rtdbSaved === false
              ? `${base} (Set Realtime DB URL to sync RTDB)`
              : base
          );
        }}
      />

      <StoryEditorModal
        open={storyEditorOpen}
        currentUser={currentUser}
        users={publicUsers}
        initialFile={storyInitialFile}
        initialUrl={storyInitialUrl}
        onRequireAuth={requireAuth}
        onClose={() => {
          setStoryEditorOpen(false);
          setStoryInitialFile(null);
          setStoryInitialUrl('');
        }}
        onNotify={showToast}
        onPublished={() => {
          setShowSavedOnly(false);
          setActiveTab('home');
        }}
      />

      <StoryViewer
        stories={allStories}
        initialIndex={activeStoryIndex}
        currentUser={currentUser}
        onClose={() => setActiveStoryIndex(null)}
        onDeleteStory={(s) => {
          void deleteStory(s).then(() => showToast('Story deleted'));
        }}
        onOpenProfile={handleOpenProfile}
      />

      <CommentsDrawer
        open={Boolean(commentTarget)}
        parentCollection={commentTarget?.collection || 'reels'}
        targetId={commentTarget?.id || ''}
        targetAuthorId={commentTarget?.authorId || ''}
        targetTitle={commentTarget?.title || ''}
        mediaURL={commentTarget?.mediaURL}
        mediaType={commentTarget?.mediaType}
        thumbnailURL={commentTarget?.thumbnailURL}
        isFeatured={commentTarget?.isFeatured}
        featuredComments={commentTarget ? featuredComments[commentTarget.id] || [] : []}
        onAddFeaturedComment={handleAddFeaturedComment}
        onDeleteFeaturedComment={handleDeleteFeaturedComment}
        onOpenProfile={(uid) => {
          setCommentTarget(null);
          handleOpenProfile(uid);
        }}
        currentUser={currentUser}
        onRequireAuth={requireAuth}
        onClose={() => setCommentTarget(null)}
      />

      <ShareSheet
        open={Boolean(shareTarget)}
        target={shareTarget}
        currentUser={currentUser}
        friends={publicUsers}
        featuredCreators={FEATURED_CREATORS}
        onClose={() => setShareTarget(null)}
        onRequireAuth={requireAuth}
        onShareToFeed={handleShareToFeed}
        onShareToStory={handleShareToStory}
        onSendToFriend={handleSendShareToFriend}
        onOpenMessenger={() => setActiveTab('chat')}
        onCopyLink={handleCopyShareLink}
        onNativeShare={handleNativeShare}
        onExternalShareCount={recordShareCount}
        onNotify={showToast}
      />

      <PhotoLightboxModal
        post={lightboxPost}
        authorProfile={lightboxAuthorProfile}
        isLiked={Boolean(lightboxPost && combinedLikedPostIds.has(lightboxPost.id))}
        isSaved={Boolean(lightboxPost && combinedSavedPostIds.has(lightboxPost.id))}
        onClose={() => setLightboxPostId(null)}
        onLike={(p) => void handleLikePost(p)}
        onComment={(p) =>
          setCommentTarget({
            collection: 'posts',
            id: p.id,
            authorId: p.authorId,
            title: p.authorName,
            isFeatured: p.isFeatured,
          })
        }
        onShare={(p) => void handleSharePost(p)}
        onSave={(p) => void handleSavePost(p)}
        onOpenProfile={handleOpenProfile}
        onDelete={async (p) => {
          if (!currentUser) {
            showToast('Please sign in to delete posts.');
            requireAuth();
            return;
          }
          if (p.isFeatured) {
            setHiddenPostIds((prev) => {
              const next = new Set(prev);
              next.add(p.id);
              return next;
            });
            showToast('Post removed from your feed.');
            return;
          }
          try {
            await deletePost(p);
            showToast('Post deleted');
          } catch (err) {
            const msg = err instanceof Error ? err.message : '';
            const isPermissionErr =
              msg.toLowerCase().includes('permission') ||
              msg.toLowerCase().includes('missing or insufficient');
            showToast(
              isPermissionErr
                ? "You don't have permission to delete this post."
                : 'Could not delete this post.'
            );
          }
        }}
      />

      <SearchOverlay
        open={mobileSearchOpen}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        onClose={() => setMobileSearchOpen(false)}
        users={allDirectoryUsers}
        posts={unfilteredPosts}
        reels={unfilteredReels}
        currentUserId={currentUser?.uid ?? null}
        followingIds={combinedFollowingIds}
        onFollow={(uid) => void handleFollow(uid)}
        onOpenProfile={handleOpenProfile}
        onSelectReel={(id) => {
          setSelectedReelId(id);
          setActiveTab('reels');
        }}
        onOpenPhoto={(post) => setLightboxPostId(post.id)}
        onApplyToFeed={(term) => {
          setSearchQuery(term);
          setShowSavedOnly(false);
          setActiveTab('home');
        }}
      />

      {/* Global Incoming Call Screen */}
      {incomingCall && !activeCall && (
        <IncomingCallModal
          call={incomingCall}
          accepting={acceptingIncoming}
          onAccept={() => void acceptIncomingCall()}
          onDecline={() => void declineIncomingCall()}
        />
      )}

      {/* Global Active Audio / Video Call Overlay */}
      {activeCall && (
        <CallOverlay
          peerName={activeCall.peerName}
          peerPhotoURL={activeCall.peerPhotoURL}
          callType={activeCall.type}
          uiState={activeCall.uiState}
          durationSec={activeCall.durationSec}
          localStream={localStream}
          remoteStream={remoteStream}
          micMuted={activeCall.micMuted}
          cameraEnabled={activeCall.cameraEnabled}
          facingMode={activeCall.facingMode}
          errorMessage={activeCall.errorMessage}
          onToggleMic={toggleMic}
          onToggleCamera={toggleCamera}
          onSwitchCamera={() => void switchCamera()}
          onEndCall={() => void endCall()}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[130] px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
