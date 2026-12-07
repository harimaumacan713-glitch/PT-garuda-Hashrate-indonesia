import React, { useState, useEffect } from 'react';
import { 
  SquarePen, Bell, Search, SlidersHorizontal, ThumbsUp, ThumbsDown, 
  Share2, DollarSign, MessageSquare, MoreHorizontal,
  X, Send, ArrowUpRight, Check,
  Globe, Calendar, ChevronRight, RefreshCw, Trash2, Sliders
} from 'lucide-react';
import { cn } from '../lib/utils';
import { CreatePostPage } from './CreatePostPage';
import { db } from '../lib/firebase';
import { ref, onValue, update, remove } from 'firebase/database';
import { useAuth } from '../contexts/AuthContext';
import { useNotification } from '../contexts/NotificationContext';
import { UserProfileAvatar } from '../components/UserProfileAvatar';
import { getLocalProfile, setLocalProfile } from '../lib/profileManager';
import { NotificationModal } from '../components/NotificationModal';
import { NewsReaderModal, NewsItem } from '../components/NewsReaderModal';
import { ResearchReaderModal, ResearchItem } from '../components/ResearchReaderModal';
import { AuthorProfileModal, AuthorProfileData } from '../components/AuthorProfileModal';
import { SatelliteTransactionMap } from '../components/SatelliteTransactionMap';

type NestedComment = {
  author: string;
  isVerified?: boolean;
  time: string;
  text: string;
  avatar?: string;
};

type PostItem = {
  id: string;
  author: string;
  authorName?: string;
  authorUid?: string;
  username?: string;
  avatar?: string;
  avatarId?: string;
  photoUrl?: string;
  isVerified?: boolean;
  time: string;
  text: string;
  tags?: string[];
  mediaUrl?: string;
  likes: number;
  dislikes: number;
  comments: number;
  nestedComment?: NestedComment;
  commentsList?: { id: string; user: string; text: string; time: string }[];
  category?: string;
};

// Initial default posts matching the exact user Stockbit screenshot
const DEFAULT_COMMUNITY_POSTS: PostItem[] = [
  {
    id: 'post_yads8808',
    author: 'yads8808',
    authorName: 'yads8808',
    isVerified: true,
    avatar: 'https://images.unsplash.com/photo-1548802673-380ab8ebc7b7?auto=format&fit=crop&q=80&w=200',
    time: '4 Nov 26, 13:26',
    text: '$KREN laporan keuangan blm di keluarkan gimana ini, suspend nanti',
    tags: ['$KREN'],
    likes: 0,
    dislikes: 0,
    comments: 0,
    category: 'Followed'
  },
  {
    id: 'post_dewabz3',
    author: 'Dewabz3',
    authorName: 'Dewabz3',
    isVerified: true,
    avatar: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&q=80&w=200',
    time: '4 Nov 26, 12:08',
    text: '$KREN jemput di 18 woy kebanyakan ini beli nya 😭😭',
    tags: ['$KREN'],
    likes: 4,
    dislikes: 0,
    comments: 17,
    nestedComment: {
      author: 'enggokarasatriadi',
      isVerified: true,
      time: '4 Nov 26, 13:17',
      text: '@DikMumut bknnya rdn bandar yg dibekukan',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'
    },
    commentsList: [
      {
        id: 'c1',
        user: 'enggokarasatriadi',
        time: '4 Nov 26, 13:17',
        text: '@DikMumut bknnya rdn bandar yg dibekukan'
      }
    ],
    category: 'Followed'
  },
  {
    id: 'post_algifahrix',
    author: 'AlgiFahrix',
    authorName: 'AlgiFahrix',
    isVerified: true,
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=200',
    time: '4 Nov 26, 11:59',
    text: '$KREN santai aja, masih ilmu padi ini',
    tags: ['$KREN'],
    likes: 0,
    dislikes: 0,
    comments: 2,
    nestedComment: {
      author: 'Axyzama',
      isVerified: true,
      time: '4 Nov 26, 12:05',
      text: 'Tetap tenang dan amati bid offer dengan cermat',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200'
    },
    commentsList: [
      {
        id: 'c2',
        user: 'Axyzama',
        time: '4 Nov 26, 12:05',
        text: 'Tetap tenang dan amati bid offer dengan cermat'
      }
    ],
    category: 'Followed'
  },
  {
    id: 'post_teddyed',
    author: 'teddyed',
    authorName: 'teddyed',
    isVerified: true,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    time: '3 Nov 26, 21:49',
    text: `Malam ini saya menulis untuk kalian Trader, Ingat Trader bukan Investor.

Kebanyakan Trader itu Gagal itu karena sama semua strateginya menghadapi Market Bearish, Sideways atau Bullish untuk Saham Big Cap atau Saham Lapis 1 atau Saham Gorengan.

Padahal Itu BEDA JAUH.

Ketika Market IHSG seperti sekarang Sideways, Saham akan bergerak Maju Mundur, Hari ini Koreksi, Besok bisa naik, Hari ini Naik Tinggi, Besok bisa Koreksi.

Menghadapi begini Paling aman, saat koreksi diperhatikan untuk beli, saat pasar overbought segera lakukan taking profit sebagian. Disiplin money management adalah kunci utama bertahan dalam dinamika bursa jangka panjang.`,
    tags: ['$IHSG', '$BBCA'],
    likes: 470,
    dislikes: 46,
    comments: 36,
    category: 'Trending'
  },
  {
    id: 'post_senji93',
    author: 'senji93',
    authorName: 'senji93',
    isVerified: true,
    avatar: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&q=80&w=200',
    time: '3 Nov 26, 18:30',
    text: '$IHSG $CUAN $DEWA siap-siap jemputan cuan pagi ini 🚀📈',
    tags: ['$IHSG', '$CUAN', '$DEWA'],
    mediaUrl: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=900',
    likes: 127,
    dislikes: 0,
    comments: 12,
    category: 'Trending'
  }
];

// Initial default curated Indonesian market news
const DEFAULT_LIVE_NEWS: NewsItem[] = [
  {
    id: 'news_init_1',
    title: 'BBCA Bukukan Laba Bersih Rp 48,2 Triliun Didorong Pertumbuhan Kredit Korporasi & Rasio CASA Kuat',
    summary: 'PT Bank Central Asia Tbk (BBCA) mencatatkan pertumbuhan kinerja solid dengan kenaikan laba bersih ditopang efisiensi operasional dan pertumbuhan dana murah (CASA) yang mencapai 80,4% dari total DPK.',
    keyPoints: [
      'Laba bersih konsolidasi naik 12,8% secara tahunan (YoY)',
      'Rasio CASA terjaga tinggi di level 80,4%, menekan beban bunga',
      'Rasio kredit bermasalah (NPL) gross berada di level sehat 1,8%'
    ],
    source: 'CNBC Indonesia',
    time: '12 menit lalu',
    category: 'Perbankan',
    tags: ['BBCA', 'Perbankan', 'Laba Bersih', 'CASA'],
    relatedStock: 'BBCA',
    sentiment: 'bullish',
    image: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=800',
    likes: 45,
    comments: 14,
    shares: 8,
    url: 'https://www.cnbcindonesia.com/market'
  },
  {
    id: 'news_init_2',
    title: 'IHSG Menguat Menembus Level Psikologis 7.400 Didukung Net Foreign Inflow Jumbo',
    summary: 'Indeks Harga Saham Gabungan (IHSG) bergerak reli didorong aksi beli bersih investor asing (foreign net buy) pada saham-saham perbankan big cap dan emiten komoditas energi terbarukan.',
    keyPoints: [
      'Net buy investor asing mencapai Rp 1,24 triliun di pasar reguler',
      'Sektor finansial dan energi menjadi penopang utama penguatan indeks',
      'Nilai transaksi harian bursa mencapai Rp 14,2 triliun'
    ],
    source: 'Bisnis.com',
    time: '28 menit lalu',
    category: 'IHSG & Pasar',
    tags: ['IHSG', 'Foreign Flow', 'Pasar Modal', 'BEI'],
    relatedStock: 'BBRI',
    sentiment: 'bullish',
    image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&q=80&w=800',
    likes: 38,
    comments: 9,
    shares: 4,
    url: 'https://market.bisnis.com'
  }
];

// Initial default research items
const DEFAULT_LIVE_RESEARCH: ResearchItem[] = [
  {
    id: 'res_snip_1',
    title: '🤑 Recap Pembagian Dividen Seminggu ke Depan',
    subtitle: 'Jadwal lengkap cum date, ex date, dan perkiraan yield dividen tunai emiten LQ45 untuk periode minggu kedua November 2026.',
    author: 'Snips',
    date: '06 November 2026',
    category: 'Snips',
    rating: 'DIVIDEND',
    targetPrice: 'Yield rata-rata: 4.5% - 8.2%',
    relatedTicker: 'LQ45',
    executiveSummary: 'Kalender dividen mingguan mencatat sejumlah emiten blue chip dan perbankan yang bersiap membagikan dividen interim kepada para pemegang saham.',
    investmentThesis: [
      'Momentum cum-date memberikan peluang capital gain jangka pendek',
      'Arus kas emiten tetap kuat menopang payout ratio konsisten'
    ],
    keyMetrics: { peRatio: '12.4x', pbvRatio: '2.1x', roe: '16.5%', dividendYield: '6.8%' },
    catalysts: ['Pengumuman jadwal RUPS dan cum-date resmi'],
    risks: ['Risiko koreksi harga saham setelah ex-date (dividend trap)'],
    image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=800',
    likes: 215,
    comments: 42,
    reads: '6.2k dibaca'
  }
];

export function StreamPage({ onOpenProfile }: { onOpenProfile?: () => void }) {
  const { user } = useAuth();
  const { unreadCount } = useNotification();
  const activeUid = user ? user.uid : 'demo_user';
  const defaultUsername = user?.email ? user.email.split('@')[0] : 'investor_user';
  const isDewangga = Boolean(user?.email?.toLowerCase().includes('dewanggamiliarder') || user?.email?.toLowerCase().includes('dewangga'));
  const cachedProf = getLocalProfile(activeUid);

  const [currentUsername, setCurrentUsername] = useState(() => cachedProf?.username || (isDewangga ? 'BrusaSekuritas' : defaultUsername));
  const [currentDisplayName, setCurrentDisplayName] = useState(() => cachedProf?.displayName || (isDewangga ? 'Brusa Sekuritas' : (user?.displayName || defaultUsername)));
  const [userAvatarId, setUserAvatarId] = useState(() => cachedProf?.avatarId || 'avatar_1');
  const [userCustomPhotoUrl, setUserCustomPhotoUrl] = useState<string | null>(() => cachedProf?.photoUrl || null);
  const [selectedAuthor, setSelectedAuthor] = useState<AuthorProfileData | null>(null);

  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'STREAM' | 'BERITA' | 'RISET' | 'SATELIT'>('STREAM');
  const [activeFilter, setActiveFilter] = useState('Followed'); // Default to 'Followed' matching screenshot
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreatePost, setShowCreatePost] = useState(false);

  const [streamPosts, setStreamPosts] = useState<PostItem[]>(() => {
    try {
      const cached = localStorage.getItem('garuda_local_posts');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return [...parsed, ...DEFAULT_COMMUNITY_POSTS];
        }
      }
    } catch (e) {}
    return DEFAULT_COMMUNITY_POSTS;
  });

  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
  const [dislikedPosts, setDislikedPosts] = useState<Record<string, boolean>>({});
  const [activeCommentPost, setActiveCommentPost] = useState<PostItem | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [copiedToast, setCopiedToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('Tautan stream berhasil disalin');
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);
  const [postToDelete, setPostToDelete] = useState<PostItem | null>(null);

  const [liveNews, setLiveNews] = useState<NewsItem[]>(DEFAULT_LIVE_NEWS);
  const [newsCategory, setNewsCategory] = useState('Semua');
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [likedNews, setLikedNews] = useState<Record<string | number, boolean>>({});

  const [liveResearch, setLiveResearch] = useState<ResearchItem[]>(DEFAULT_LIVE_RESEARCH);
  const [researchCategory, setResearchCategory] = useState('Semua');
  const [selectedResearch, setSelectedResearch] = useState<ResearchItem | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const filterTabs = [
    'Trending', 'Followed', 'All', 'People', 'Watchlist', 'Laporan', 'Insider'
  ];

  const newsCategories = [
    'Semua', 'IHSG & Pasar', 'Emiten', 'Perbankan', 'Komoditas', 'Teknologi'
  ];

  const researchCategories = [
    'Semua', 'Unboxing', 'Sectoral Outlook', 'Macro', 'Dividend Strategy', 'Academy', 'Snips'
  ];

  const checkIsUserAuthor = (p: any) => {
    if (!p) return false;
    if (p.authorUid && (p.authorUid === activeUid || (user?.uid && p.authorUid === user.uid))) return true;
    const cleanAuthor = (p.author || '').toLowerCase().replace(/^@+/, '');
    const cleanCur = (currentUsername || '').toLowerCase().replace(/^@+/, '');
    if (cleanAuthor && cleanCur && cleanAuthor === cleanCur) return true;
    if (isDewangga) {
      if (['dewanggamiliarder', 'brusasekuritas', 'bursasekuritas'].includes(cleanAuthor)) return true;
      if (p.authorName && p.authorName.toLowerCase().includes('brusa')) return true;
    }
    const emailPrefix = user?.email ? user.email.split('@')[0].toLowerCase() : '';
    if (emailPrefix && cleanAuthor === emailPrefix) return true;
    return false;
  };

  // Profile and Post listeners
  useEffect(() => {
    const handleProfileChange = (e: any) => {
      if ((e.detail?.uid === activeUid || e.detail?.uid === 'dewanggamiliarder') && e.detail?.profile) {
        const p = e.detail.profile;
        if (p.avatarId) setUserAvatarId(p.avatarId);
        if (p.photoUrl !== undefined) setUserCustomPhotoUrl(p.photoUrl);
        if (p.username) setCurrentUsername(p.username);
        if (p.displayName) setCurrentDisplayName(p.displayName);
      }
    };

    const handlePostCreated = (e: any) => {
      const newPost = e.detail?.post;
      if (newPost) {
        setStreamPosts(prev => [newPost, ...prev.filter(p => p.id !== newPost.id)]);
      }
    };

    window.addEventListener('garuda_profile_changed' as any, handleProfileChange);
    window.addEventListener('garuda_post_created' as any, handlePostCreated);
    return () => {
      window.removeEventListener('garuda_profile_changed' as any, handleProfileChange);
      window.removeEventListener('garuda_post_created' as any, handlePostCreated);
    };
  }, [activeUid, isDewangga, currentUsername]);

  // Real-time listener for posts from Firebase
  useEffect(() => {
    const postsRef = ref(db, 'posts');
    const unsubscribe = onValue(
      postsRef, 
      (snapshot) => {
        let firebaseList: PostItem[] = [];
        if (snapshot.exists()) {
          const data = snapshot.val();
          firebaseList = Object.entries(data).map(([key, value]: [string, any]) => ({
            ...value,
            id: key
          }));
        }

        let localPosts: PostItem[] = [];
        try {
          const cached = localStorage.getItem('garuda_local_posts');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed)) localPosts = parsed;
          }
        } catch (e) {}

        const seen = new Set<string>();
        const combined: PostItem[] = [];

        for (const p of [...localPosts, ...firebaseList]) {
          if (!seen.has(p.id)) {
            seen.add(p.id);
            combined.push(p);
          }
        }

        combined.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
        setStreamPosts(combined.length > 0 ? [...combined, ...DEFAULT_COMMUNITY_POSTS] : DEFAULT_COMMUNITY_POSTS);
      },
      (err) => {
        console.warn('[StreamPage] Posts listener notice:', err.message);
      }
    );

    return () => {
      try {
        unsubscribe();
      } catch {}
    };
  }, [activeUid]);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    setToastMessage('Data stream berhasil diperbarui');
    setCopiedToast(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setCopiedToast(false);
    }, 1500);
  };

  const handleToggleLike = (postId: string) => {
    const isLiked = likedPosts[postId];
    const isDisliked = dislikedPosts[postId];

    setLikedPosts(prev => ({ ...prev, [postId]: !isLiked }));
    if (isDisliked) {
      setDislikedPosts(prev => ({ ...prev, [postId]: false }));
    }

    setStreamPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          likes: isLiked ? Math.max(0, (p.likes || 1) - 1) : (p.likes || 0) + 1,
          dislikes: isDisliked ? Math.max(0, (p.dislikes || 1) - 1) : (p.dislikes || 0)
        };
      }
      return p;
    }));
  };

  const handleToggleDislike = (postId: string) => {
    const isDisliked = dislikedPosts[postId];
    const isLiked = likedPosts[postId];

    setDislikedPosts(prev => ({ ...prev, [postId]: !isDisliked }));
    if (isLiked) {
      setLikedPosts(prev => ({ ...prev, [postId]: false }));
    }

    setStreamPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          dislikes: isDisliked ? Math.max(0, (p.dislikes || 1) - 1) : (p.dislikes || 0) + 1,
          likes: isLiked ? Math.max(0, (p.likes || 1) - 1) : (p.likes || 0)
        };
      }
      return p;
    }));
  };

  const handleAddComment = async () => {
    if (!commentInput.trim() || !activeCommentPost) return;

    const newComment = {
      id: `comm_${Date.now()}`,
      user: currentUsername || defaultUsername,
      text: commentInput.trim(),
      time: 'Baru saja'
    };

    const updatedCommentsList = [...(activeCommentPost.commentsList || []), newComment];
    const newCommentCount = (activeCommentPost.comments || 0) + 1;

    setStreamPosts(prev => prev.map(p => {
      if (p.id === activeCommentPost.id) {
        return {
          ...p,
          comments: newCommentCount,
          commentsList: updatedCommentsList
        };
      }
      return p;
    }));

    setActiveCommentPost(prev => prev ? ({
      ...prev,
      comments: newCommentCount,
      commentsList: updatedCommentsList
    }) : null);

    if (!activeCommentPost.id.startsWith('post_')) {
      try {
        const postRef = ref(db, `posts/${activeCommentPost.id}`);
        await update(postRef, {
          comments: newCommentCount,
          commentsList: updatedCommentsList
        });
      } catch (e) {}
    }

    setCommentInput('');
  };

  const handleSharePost = (post: PostItem) => {
    navigator.clipboard?.writeText?.(`https://stockbit.com/post/${post.id}`);
    setToastMessage('Tautan stream berhasil disalin');
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2000);
  };

  const handleDeletePost = async (post: PostItem) => {
    setStreamPosts(prev => prev.filter(p => p.id !== post.id));
    if (!post.id.startsWith('post_')) {
      try {
        await remove(ref(db, `posts/${post.id}`));
      } catch (e) {}
    }
    setPostToDelete(null);
    setToastMessage('Postingan telah dihapus');
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2000);
  };

  // Helper to parse $TICKER symbols & @mentions
  const renderPostText = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(\$[A-Z0-9]+|@[A-Za-z0-9_]+)/g);
    return parts.map((part, index) => {
      if (part.startsWith('$')) {
        return (
          <span
            key={index}
            onClick={(e) => {
              e.stopPropagation();
              setSearchQuery(part);
            }}
            className="font-bold text-[#00B26A] cursor-pointer hover:underline"
          >
            {part}
          </span>
        );
      }
      if (part.startsWith('@')) {
        return (
          <span
            key={index}
            className="font-semibold text-blue-600 cursor-pointer hover:underline"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const filteredPosts = streamPosts.filter(post => {
    if (!searchQuery) {
      if (activeFilter === 'Trending') return post.category === 'Trending' || (post.likes > 20);
      if (activeFilter === 'Followed') return post.category === 'Followed' || true;
      return true;
    }
    const query = searchQuery.toLowerCase();
    return (
      post.author?.toLowerCase().includes(query) ||
      post.text?.toLowerCase().includes(query) ||
      post.tags?.some(t => t.toLowerCase().includes(query))
    );
  });

  const filteredNews = liveNews.filter(item => {
    const matchesCategory = newsCategory === 'Semua' || 
      Boolean(item.category?.toLowerCase().includes(newsCategory.toLowerCase()));
    if (!searchQuery) return matchesCategory;
    const q = searchQuery.toLowerCase();
    return matchesCategory && (
      item.title?.toLowerCase().includes(q) ||
      item.summary?.toLowerCase().includes(q)
    );
  });

  const filteredResearch = liveResearch.filter(item => {
    const matchesCategory = researchCategory === 'Semua' ||
      Boolean(item.category?.toLowerCase().includes(researchCategory.toLowerCase()));
    if (!searchQuery) return matchesCategory;
    const q = searchQuery.toLowerCase();
    return matchesCategory && item.title?.toLowerCase().includes(q);
  });

  if (showCreatePost) {
    return (
      <CreatePostPage 
        onClose={() => setShowCreatePost(false)}
        onPostCreated={(newP) => {
          setStreamPosts(prev => [newP, ...prev]);
          setActiveTab('STREAM');
        }}
      />
    );
  }

  return (
    <div className="flex h-full flex-col bg-[#f8fafc]">
      {/* Toast Notification */}
      {copiedToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-gray-900/90 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-fade-in">
          <Check className="w-3.5 h-3.5 text-[#00B26A]" />
          {toastMessage}
        </div>
      )}

      {/* Top Header - Matching Stockbit Screenshot Exactly */}
      <header className="flex h-13 items-center justify-between px-4 bg-white sticky top-0 z-20 border-b border-gray-100">
        {/* Left: User Avatar (Tapping opens Profile) */}
        <button 
          onClick={onOpenProfile} 
          className="relative shrink-0 active:scale-95 transition-transform cursor-pointer"
          title="Profil Pengguna"
        >
          <UserProfileAvatar 
            avatarId={userAvatarId} 
            customPhotoUrl={userCustomPhotoUrl} 
            size="sm" 
          />
        </button>

        {/* Center: Stockbit Wordmark Logo */}
        <div className="flex items-center justify-center">
          <div className="flex items-center gap-0.5">
            <span className="text-xl font-black tracking-tight text-gray-900 font-sans">Stockbit</span>
            {/* Iconic Stockbit speech bubble icon with mini chart bars above the 'i' */}
            <div className="relative w-4 h-4 ml-0.5 -mt-3 text-[#00B26A]">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4V4c0-1.1-.9-2-2-2zM9 13H7V9h2v4zm4 0h-2V7h2v6zm4 0h-2V5h2v8z"/>
              </svg>
            </div>
          </div>
        </div>

        {/* Right Actions: Compose Pen Icon & Bell Notification with Badge 56 */}
        <div className="flex items-center gap-3 text-gray-700">
          <button 
            onClick={() => setShowCreatePost(true)}
            className="hover:text-[#00B26A] p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
            title="Tulis Post"
          >
            <SquarePen className="h-5 w-5" strokeWidth={1.8} />
          </button>

          <div className="relative">
            <button 
              onClick={() => setShowNotificationModal(true)}
              className="hover:text-gray-900 p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
              title="Notifikasi"
            >
              <Bell className="h-5 w-5" strokeWidth={1.8} />
            </button>
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white shadow-xs">
              56
            </span>
          </div>
        </div>
      </header>

      {/* Main Navigation Sub-Tabs (STREAM, BERITA, RISET 5) */}
      <div className="flex px-4 border-b border-gray-100 bg-white sticky top-13 z-20">
        <button
          onClick={() => setActiveTab('STREAM')}
          className={cn(
            "flex-1 py-3 text-xs font-extrabold tracking-wider relative transition-colors cursor-pointer text-center",
            activeTab === 'STREAM' ? "text-[#00B26A]" : "text-gray-400 hover:text-gray-600"
          )}
        >
          STREAM
          {activeTab === 'STREAM' && (
            <div className="absolute bottom-0 left-1/2 h-[3px] w-12 -translate-x-1/2 bg-[#00B26A] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('BERITA')}
          className={cn(
            "flex-1 py-3 text-xs font-extrabold tracking-wider relative transition-colors cursor-pointer text-center",
            activeTab === 'BERITA' ? "text-[#00B26A]" : "text-gray-400 hover:text-gray-600"
          )}
        >
          BERITA
          {activeTab === 'BERITA' && (
            <div className="absolute bottom-0 left-1/2 h-[3px] w-12 -translate-x-1/2 bg-[#00B26A] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('RISET')}
          className={cn(
            "flex-1 py-3 text-xs font-extrabold tracking-wider relative flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
            activeTab === 'RISET' ? "text-[#00B26A]" : "text-gray-400 hover:text-gray-600"
          )}
        >
          <span>RISET</span>
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#00B26A] text-[10px] text-white font-bold">
            5
          </span>
          {activeTab === 'RISET' && (
            <div className="absolute bottom-0 left-1/2 h-[3px] w-12 -translate-x-1/2 bg-[#00B26A] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('SATELIT')}
          className={cn(
            "flex-1 py-3 text-xs font-extrabold tracking-wider relative flex items-center justify-center gap-1 transition-colors cursor-pointer",
            activeTab === 'SATELIT' ? "text-[#00B26A]" : "text-gray-400 hover:text-gray-600"
          )}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>SATELIT</span>
          {activeTab === 'SATELIT' && (
            <div className="absolute bottom-0 left-1/2 h-[3px] w-12 -translate-x-1/2 bg-[#00B26A] rounded-t-full" />
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. STREAM TAB CONTENT                                                    */}
      {/* ========================================================================= */}
      {activeTab === 'STREAM' && (
        <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
          {/* Class Promo Event Banner (Matching Screenshot Exactly) */}
          <div className="mx-4 my-3 rounded-2xl bg-[#4f46e5] p-3.5 text-white shadow-md hover:bg-[#4338ca] transition-all cursor-pointer flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Left circular badge icon with Stockbit Sekuritas */}
              <div className="w-11 h-11 rounded-full bg-white flex flex-col items-center justify-center shrink-0 border-2 border-white/20 shadow-xs p-1">
                <span className="text-[9px] font-black text-[#4f46e5] leading-none tracking-tighter">Stockbit</span>
                <span className="text-[6px] font-bold text-gray-500 leading-none mt-0.5">Sekuritas</span>
              </div>
              
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] text-indigo-100 font-medium mb-0.5">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>09 Nov 2026 20:00 WIB</span>
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-white truncate leading-tight">
                  Stockbit Class with Yudi Chen
                </h3>
                <p className="text-[11px] text-indigo-200 mt-0.5">Stockbit</p>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-white/90 shrink-0" />
          </div>

          {/* Search Bar (Matching Screenshot) */}
          <div className="px-4 py-1.5">
            <div className="flex h-10 w-full items-center gap-2 rounded-xl border border-gray-200/90 bg-white px-3.5 focus-within:border-[#00B26A] focus-within:ring-1 focus-within:ring-[#00B26A] transition-all shadow-2xs">
              <Search className="h-4 w-4 text-gray-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari Stream"
                className="w-full bg-transparent text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="p-0.5 text-gray-400 hover:text-gray-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Filter Chips (Matching Screenshot: Trending, Followed, All, People, Watchlist, Laporan) */}
          <div className="flex items-center gap-2 px-4 py-2.5 overflow-x-auto no-scrollbar">
            {filterTabs.map((tab) => {
              const isSelected = activeFilter === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveFilter(tab)}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0",
                    isSelected
                      ? "border border-[#00B26A] text-[#00B26A] bg-white shadow-2xs font-bold"
                      : "bg-gray-100/90 text-gray-600 border border-transparent hover:bg-gray-200/80 font-normal"
                  )}
                >
                  {tab}
                </button>
              );
            })}
            
            {/* Filter sliders icon button at the end */}
            <button 
              className="p-1.5 rounded-full border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 shrink-0 cursor-pointer ml-auto"
              title="Filter"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Stream Feed Posts List */}
          <div className="mt-1 divide-y divide-gray-100/80 bg-white border-t border-gray-100">
            {filteredPosts.length > 0 ? (
              filteredPosts.map((post, pIdx) => {
                const isLiked = likedPosts[post.id];
                const isDisliked = dislikedPosts[post.id];

                return (
                  <article key={`post-${post.id}-${pIdx}`} className="p-4 bg-white hover:bg-gray-50/40 transition-colors border-b border-gray-100/80">
                    {/* Author Header */}
                    <div className="flex items-start justify-between mb-2">
                      <div 
                        className="flex items-center gap-2.5 cursor-pointer group"
                        onClick={() => {
                          setSelectedAuthor({
                            name: post.authorName || post.author,
                            username: post.author,
                            avatarId: post.avatarId,
                            photoUrl: post.photoUrl || post.avatar,
                            bio: "Investor & Trader Komunitas Stockbit",
                            isVerified: post.isVerified
                          });
                        }}
                      >
                        <UserProfileAvatar 
                          avatarId={post.avatarId} 
                          customPhotoUrl={post.photoUrl || post.avatar} 
                          size="sm" 
                        />
                        <div>
                          <div className="flex items-center gap-1">
                            <span className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-[#00B26A] transition-colors">
                              {post.authorName || post.author}
                            </span>
                            {post.isVerified && (
                              <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-gray-200 text-gray-600 text-[9px] font-bold">
                                ✔
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-400 font-normal">
                            {post.time}
                          </div>
                        </div>
                      </div>

                      {/* Menu Options Button */}
                      <button
                        onClick={() => handleSharePost(post)}
                        className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
                        title="Opsi"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Post Content Text */}
                    <div className="text-xs sm:text-[13.5px] text-gray-800 leading-relaxed whitespace-pre-line mb-2.5">
                      {renderPostText(post.text)}
                    </div>

                    {/* Optional Media Image */}
                    {post.mediaUrl && (
                      <div 
                        onClick={() => setSelectedImagePreview(post.mediaUrl || null)}
                        className="mb-3 rounded-xl overflow-hidden border border-gray-100 cursor-pointer max-h-72"
                      >
                        <img src={post.mediaUrl} alt="Post Attachment" className="w-full h-full object-cover" />
                      </div>
                    )}

                    {/* Reactions Counter Line (e.g. 👍 4) */}
                    {post.likes > 0 && (
                      <div className="flex items-center gap-1 text-[11px] text-gray-500 mb-2 font-medium">
                        <span>👍</span>
                        <span>{post.likes}</span>
                      </div>
                    )}

                    {/* Action Buttons Line */}
                    <div className="flex items-center justify-between text-gray-400 pt-1 text-xs">
                      <div className="flex items-center gap-6">
                        {/* Thumbs Up Like */}
                        <button
                          onClick={() => handleToggleLike(post.id)}
                          className={cn(
                            "flex items-center gap-1 transition-colors p-1 -m-1 cursor-pointer",
                            isLiked ? "text-[#00B26A] font-bold" : "hover:text-gray-700"
                          )}
                        >
                          <ThumbsUp className={cn("w-4 h-4", isLiked && "fill-current text-[#00B26A]")} />
                        </button>

                        {/* Thumbs Down Dislike */}
                        <button
                          onClick={() => handleToggleDislike(post.id)}
                          className={cn(
                            "flex items-center gap-1 transition-colors p-1 -m-1 cursor-pointer",
                            isDisliked ? "text-rose-500 font-bold" : "hover:text-gray-700"
                          )}
                        >
                          <ThumbsDown className={cn("w-4 h-4", isDisliked && "fill-current text-rose-500")} />
                        </button>

                        {/* Export / Share */}
                        <button
                          onClick={() => handleSharePost(post)}
                          className="flex items-center gap-1 hover:text-gray-700 transition-colors p-1 -m-1 cursor-pointer"
                          title="Bagikan"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        {/* Tip / Coin ($) */}
                        <button
                          onClick={() => {
                            setToastMessage('Fitur Tip Saldo RDN Aktif');
                            setCopiedToast(true);
                            setTimeout(() => setCopiedToast(false), 2000);
                          }}
                          className="flex items-center gap-1 hover:text-gray-700 transition-colors p-1 -m-1 cursor-pointer"
                          title="Tip Coin"
                        >
                          <DollarSign className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Right aligned Comment Counter + Speech Bubble Icon */}
                      <button
                        onClick={() => setActiveCommentPost(post)}
                        className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors p-1 -m-1 cursor-pointer font-medium text-xs"
                      >
                        {post.comments > 0 && <span>{post.comments}</span>}
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Nested Comment Container (Matching Screenshot Dewabz3 & AlgiFahrix posts) */}
                    {post.nestedComment && (
                      <div className="mt-3 p-3 bg-[#f8fafc] rounded-xl border border-gray-100 text-xs space-y-1">
                        <div className="flex items-center gap-2 mb-1">
                          <UserProfileAvatar 
                            customPhotoUrl={post.nestedComment.avatar} 
                            size="xs" 
                          />
                          <span className="font-bold text-gray-900 text-xs">{post.nestedComment.author}</span>
                          {post.nestedComment.isVerified && (
                            <span className="inline-flex items-center justify-center w-3 h-3 rounded-full bg-gray-200 text-gray-600 text-[8px] font-bold">
                              ✔
                            </span>
                          )}
                          <span className="text-[10px] text-gray-400 ml-auto">{post.nestedComment.time}</span>
                        </div>
                        <p className="text-gray-700 text-xs pl-7 leading-relaxed">
                          {renderPostText(post.nestedComment.text)}
                        </p>
                        
                        <button
                          onClick={() => setActiveCommentPost(post)}
                          className="text-[11px] font-semibold text-gray-400 hover:text-[#00B26A] pt-1 pl-7 cursor-pointer block"
                        >
                          Lihat komentar lainnya
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-semibold text-gray-500 mb-3">Tidak ada postingan stream</p>
                <button
                  onClick={() => setShowCreatePost(true)}
                  className="px-4 py-2 bg-[#00B26A] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Tulis Postingan Pertama
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. BERITA TAB CONTENT                                                     */}
      {/* ========================================================================= */}
      {activeTab === 'BERITA' && (
        <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
          <div className="p-3 bg-white border-b border-gray-100 space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 focus-within:border-[#00B26A] focus-within:bg-white transition-all">
                <Search className="h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari berita bursa, IHSG, emiten..."
                  className="w-full bg-transparent text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none"
                />
              </div>
              <button
                onClick={handleRefreshAll}
                className="p-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 cursor-pointer"
                title="Segarkan Berita"
              >
                <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin text-[#00B26A]")} />
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1">
              {newsCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setNewsCategory(cat)}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                    newsCategory === cat
                      ? "bg-[#00B26A] text-white shadow-xs"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200/80"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-gray-100 bg-white">
            {filteredNews.map((item, nIdx) => (
              <div
                key={`news-${item.id}-${nIdx}`}
                onClick={() => setSelectedNews(item)}
                className="p-4 hover:bg-gray-50/70 transition-colors cursor-pointer flex gap-3.5"
              >
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px] text-gray-400">
                    <span className="font-bold text-[#00B26A]">{item.source}</span>
                    <span>·</span>
                    <span>{item.date || 'Baru saja'}</span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-gray-500 line-clamp-2">
                    {item.summary}
                  </p>
                </div>
                {item.imageUrl && (
                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-gray-100 bg-gray-50">
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. RISET TAB CONTENT                                                      */}
      {/* ========================================================================= */}
      {activeTab === 'RISET' && (
        <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
          <div className="p-3 bg-white border-b border-gray-100 flex gap-2 overflow-x-auto no-scrollbar">
            {researchCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setResearchCategory(cat)}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                  researchCategory === cat
                    ? "bg-[#00B26A] text-white shadow-xs"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200/80"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="divide-y divide-gray-100 p-3 sm:p-4 space-y-3">
            {filteredResearch.map((item, rIdx) => (
              <div
                key={`research-${item.id}-${rIdx}`}
                onClick={() => setSelectedResearch(item)}
                className="p-4 bg-white rounded-2xl border border-gray-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-50 text-[#00B26A] border border-emerald-200">
                    {item.category || 'RISET PASAR'}
                  </span>
                  <span className="text-[10.5px] text-gray-400 font-medium">
                    {item.author || 'Stockbit Research'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-gray-900 leading-snug">
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-xs text-gray-500">{item.subtitle}</p>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs font-semibold text-[#00B26A]">
                  <span>Baca Analisis Lengkap</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. SATELIT TRANSAKSI TAB CONTENT                                          */}
      {/* ========================================================================= */}
      {activeTab === 'SATELIT' && (
        <div className="w-full flex-1 p-0 m-0 overflow-hidden bg-black flex flex-col min-h-0">
          <SatelliteTransactionMap />
        </div>
      )}

      {/* COMMENTS MODAL / DRAWER */}
      {activeCommentPost && (
        <div className="fixed inset-0 z-50 bg-black/50 flex flex-col justify-end animate-fade-in">
          <div className="bg-white rounded-t-2xl max-h-[85vh] flex flex-col shadow-2xl animate-slide-up">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Komentar</h3>
                <p className="text-[11px] text-gray-500 mt-0.5">Postingan oleh @{activeCommentPost.author}</p>
              </div>
              <button 
                onClick={() => setActiveCommentPost(null)}
                className="p-1 rounded-full text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[160px] max-h-[50vh]">
              {activeCommentPost.commentsList && activeCommentPost.commentsList.length > 0 ? (
                activeCommentPost.commentsList.map((comm, idx) => (
                  <div key={`comm-${comm.id || idx}-${idx}`} className="flex gap-2.5 items-start">
                    <div className="w-7 h-7 rounded-full bg-emerald-50 text-[#00B26A] font-bold text-xs flex items-center justify-center shrink-0">
                      {comm.user?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 bg-gray-50 rounded-xl p-2.5 text-xs space-y-0.5">
                      <div className="flex items-center justify-between text-gray-500 text-[10.5px]">
                        <span className="font-bold text-gray-900">@{comm.user}</span>
                        <span>{comm.time || 'Baru saja'}</span>
                      </div>
                      <p className="text-gray-800">{comm.text}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-gray-400">
                  Belum ada komentar. Jadilah yang pertama berkomentar!
                </div>
              )}
            </div>

            <div className="p-3 border-t border-gray-100 flex items-center gap-2 bg-gray-50">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                placeholder="Tulis balasan atau komentar..."
                className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#00B26A]"
              />
              <button
                onClick={handleAddComment}
                disabled={!commentInput.trim()}
                className="p-2 bg-[#00B26A] text-white rounded-xl disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Image Preview */}
      {selectedImagePreview && (
        <div 
          onClick={() => setSelectedImagePreview(null)}
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-3"
        >
          <div className="relative max-w-5xl w-full max-h-[96vh] flex items-center justify-center">
            <button
              onClick={() => setSelectedImagePreview(null)}
              className="absolute top-2 right-2 p-2 bg-black/70 text-white rounded-full transition-all cursor-pointer z-20"
            >
              <X className="w-6 h-6" />
            </button>
            <img 
              src={selectedImagePreview} 
              alt="Preview" 
              className="max-w-full max-h-[92vh] object-contain rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* News Reader Detail Modal */}
      <NewsReaderModal
        news={selectedNews}
        onClose={() => setSelectedNews(null)}
        isLiked={selectedNews ? Boolean(likedNews[selectedNews.id]) : false}
        onToggleLike={(id) => setLikedNews(prev => ({ ...prev, [id]: !prev[id] }))}
      />

      {/* Research Reader Detail Modal */}
      <ResearchReaderModal
        research={selectedResearch}
        onClose={() => setSelectedResearch(null)}
      />

      {/* Notification Modal */}
      <NotificationModal 
        isOpen={showNotificationModal} 
        onClose={() => setShowNotificationModal(false)} 
      />

      {/* Author Profile Modal */}
      {selectedAuthor && (
        <AuthorProfileModal 
          authorData={selectedAuthor} 
          onClose={() => setSelectedAuthor(null)} 
          posts={streamPosts} 
        />
      )}
    </div>
  );
}
