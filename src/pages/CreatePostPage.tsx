import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronLeft, Globe, Lock, Users, Target, BarChart2, 
  X, Plus, TrendingUp, TrendingDown, Check, Hash, AlertCircle,
  Camera, Newspaper, SquarePen, Image as ImageIcon, Trash2, Sparkles
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { db, auth } from '../lib/firebase';
import { ref, set, get } from 'firebase/database';
import { UserProfileAvatar } from '../components/UserProfileAvatar';
import { getLocalProfile, setLocalProfile } from '../lib/profileManager';
import { MetaVerifiedBadge, isMetaVerifiedUser } from '../components/MetaVerifiedBadge';

export type PostComposerMode = 'TEXT' | 'PHOTO' | 'NEWS';

interface CreatePostPageProps {
  onClose: () => void;
  onPostCreated?: (newPost: any) => void;
  onNewsCreated?: (newNews: any) => void;
  initialText?: string;
  defaultSymbol?: string;
  initialMode?: PostComposerMode;
}

const POPULAR_TICKERS = [
  'KREN', 'BBCA', 'BBRI', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'GOTO', 'AMMN', 'BREN', 'CUAN', 'BTC', 'ETH'
];

const NEWS_CATEGORIES = [
  'Kepemilikan Saham',
  'IHSG & Pasar',
  'Aksi Korporasi',
  'Perbankan',
  'Komoditas',
  'Teknologi',
  'Kripto & Web3'
];

export function CreatePostPage({ 
  onClose, 
  onPostCreated, 
  onNewsCreated,
  initialText = '',
  defaultSymbol,
  initialMode = 'TEXT'
}: CreatePostPageProps) {
  const { user } = useAuth();
  const activeUid = user ? user.uid : 'demo_user';

  // Strictly restrict Photo & News publishing to Superadmin dewanggamiliarder@gmail.com
  const isSuperadmin =
    user?.email?.toLowerCase().trim() === 'dewanggamiliarder@gmail.com' ||
    activeUid === 'dewanggamiliarder';

  const isDewanggaUser = 
    isSuperadmin ||
    Boolean(user?.email?.toLowerCase().includes('dewanggamiliarder')) || 
    Boolean(user?.displayName?.toLowerCase().includes('brusa'));

  const [postMode, setPostMode] = useState<PostComposerMode>(() => {
    if (isSuperadmin && (initialMode === 'PHOTO' || initialMode === 'NEWS' || initialMode === 'TEXT')) {
      return initialMode;
    }
    return 'TEXT';
  });

  useEffect(() => {
    if (!isSuperadmin && postMode !== 'TEXT') {
      setPostMode('TEXT');
    }
  }, [isSuperadmin, postMode]);

  const [text, setText] = useState(initialText || (defaultSymbol ? `$${defaultSymbol} ` : ''));
  const [audience, setAudience] = useState<'Semua Orang' | 'Pengikut' | 'Hanya Saya'>('Semua Orang');
  const [showAudienceMenu, setShowAudienceMenu] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Profile data
  const defaultDisplayName = isDewanggaUser ? 'Brusa Sekuritas' : (user?.displayName || (user?.email ? user.email.split('@')[0] : 'Investor'));
  const defaultUsername = isDewanggaUser ? 'BrusaSekuritas' : (user?.email ? user.email.split('@')[0] : 'investor_user');
  
  const cachedProf = getLocalProfile(activeUid);
  const [username, setUsername] = useState(() => cachedProf?.username || defaultUsername);
  const [displayName, setDisplayName] = useState(() => cachedProf?.displayName || defaultDisplayName);
  const [avatarId, setAvatarId] = useState(() => cachedProf?.avatarId || 'avatar_1');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(() => cachedProf?.photoUrl || null);

  // Attachments & Text Idea state
  const [sentiment, setSentiment] = useState<'BULLISH' | 'BEARISH' | null>(null);
  const [showSentimentPicker, setShowSentimentPicker] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  // Superadmin NEWS / Laporan state (matches Stockbit Report + AI Summary card design)
  const [newsTicker, setNewsTicker] = useState(defaultSymbol || 'KREN');
  const [newsTitle, setNewsTitle] = useState('');
  const [newsSubtitle, setNewsSubtitle] = useState('Kepemilikan Saham');
  const [summaryHeading, setSummaryHeading] = useState('');
  const [summaryBody, setSummaryBody] = useState('');
  const [summaryPoints, setSummaryPoints] = useState<string[]>(['', '']);
  const [keyTakeaway, setKeyTakeaway] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync profile changes from other components
  useEffect(() => {
    const handleProfileChange = (e: any) => {
      if (e.detail?.uid === activeUid && e.detail?.profile) {
        const p = e.detail.profile;
        if (p.avatarId) setAvatarId(p.avatarId);
        if (p.photoUrl !== undefined) setCustomPhotoUrl(p.photoUrl);
        if (p.username) setUsername(p.username);
        if (p.displayName) setDisplayName(p.displayName);
      }
    };
    window.addEventListener('garuda_profile_changed' as any, handleProfileChange);
    return () => {
      window.removeEventListener('garuda_profile_changed' as any, handleProfileChange);
    };
  }, [activeUid]);

  // Fetch profile details
  useEffect(() => {
    if (!activeUid || activeUid === 'demo_user' || !auth.currentUser) return;
    const profileRef = ref(db, `users/${activeUid}/profileData`);
    get(profileRef).then((snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setLocalProfile(activeUid, data);
        if (data.username) setUsername(data.username);
        if (data.displayName) setDisplayName(data.displayName);
        if (data.avatarId) setAvatarId(data.avatarId);
        if (data.photoUrl) setCustomPhotoUrl(data.photoUrl);
        else if (data.customPhotoUrl) setCustomPhotoUrl(data.customPhotoUrl);
      }
    }).catch((err) => {
      console.warn('[CreatePostPage] get profile notice:', err.message);
    });

    if (textareaRef.current && postMode === 'TEXT') {
      textareaRef.current.focus();
    }
  }, [activeUid, postMode]);

  // Preserve exact uploaded dimensions/aspect ratio; only scale oversized (>1.8MB) files gently
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const rawDataUrl = event.target?.result as string;
        if (!rawDataUrl) {
          reject(new Error('Empty image data'));
          return;
        }
        // Keep exact original image file when size is reasonable
        if (file.size <= 1.8 * 1024 * 1024) {
          resolve(rawDataUrl);
          return;
        }

        const img = new Image();
        img.src = rawDataUrl;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1920;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const compressedDataUrl = canvas.toDataURL(mimeType, 0.92);
          resolve(compressedDataUrl);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isSuperadmin) {
      setErrorMsg('Unggah foto hanya tersedia khusus untuk akun Superadmin.');
      return;
    }
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsUploadingImage(true);
        setErrorMsg(null);
        const compressed = await compressImage(file);
        setAttachedImage(compressed);
        setPhotoUrlInput('');
      } catch (err) {
        console.error('Image compression failed:', err);
        setErrorMsg('Gagal memproses gambar. Coba gambar lain.');
      } finally {
        setIsUploadingImage(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const handleApplyPhotoUrl = () => {
    const clean = photoUrlInput.trim();
    if (!clean) return;
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('data:image/')) {
      setErrorMsg('Masukkan URL gambar yang valid (https://...).');
      return;
    }
    setErrorMsg(null);
    setAttachedImage(clean);
  };

  const insertTicker = (symbol: string) => {
    if (postMode === 'NEWS') {
      setNewsTicker(symbol.toUpperCase());
      return;
    }
    setText(prev => {
      const trimmed = prev.trimEnd();
      return trimmed.length > 0 ? `${trimmed} $${symbol} ` : `$${symbol} `;
    });
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleUpdatePoint = (index: number, value: string) => {
    setSummaryPoints(prev => prev.map((pt, i) => (i === index ? value : pt)));
  };

  const handleRemovePoint = (index: number) => {
    setSummaryPoints(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddPoint = () => {
    if (summaryPoints.length < 6) {
      setSummaryPoints(prev => [...prev, '']);
    }
  };

  const handlePost = async () => {
    setErrorMsg(null);

    if ((postMode === 'PHOTO' || postMode === 'NEWS') && !isSuperadmin) {
      setErrorMsg('Menu posting foto dan berita hanya tersedia untuk akun Superadmin (dewanggamiliarder@gmail.com).');
      return;
    }

    const cleanText = text.trim();
    const cleanNewsTitle = newsTitle.trim();
    const cleanSummaryBody = summaryBody.trim();
    const cleanPoints = summaryPoints.map(p => p.trim()).filter(Boolean);
    const cleanTicker = (newsTicker || 'IHSG').trim().toUpperCase().replace(/^\$/, '');

    if (postMode === 'PHOTO') {
      if (!attachedImage) {
        setErrorMsg('Pilih atau unggah foto terlebih dahulu untuk postingan foto.');
        return;
      }
    } else if (postMode === 'NEWS') {
      if (!cleanNewsTitle) {
        setErrorMsg('Judul berita wajib diisi.');
        return;
      }
      if (!cleanSummaryBody && cleanPoints.length === 0 && !cleanText) {
        setErrorMsg('Isi ringkasan berita atau poin penting terlebih dahulu.');
        return;
      }
    } else {
      if (!cleanText) {
        setErrorMsg('Tulis ide atau analisis pasar terlebih dahulu.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const isDewangga =
        isSuperadmin ||
        username?.toLowerCase() === 'brusasekuritas' ||
        username?.toLowerCase() === 'bursasekuritas' ||
        username?.toLowerCase() === 'dewanggamiliarder' ||
        user?.email?.toLowerCase().includes('dewangga') ||
        activeUid === 'dewanggamiliarder';

      const now = new Date();
      const timeStr =
        now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: '2-digit' }) +
        ', ' +
        now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');

      const postId = `post_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      // Extract cashtags ($BBCA, $BTC, etc.)
      const extractedTags = (cleanText.match(/\$[A-Za-z0-9]+/g) || []).map(t => t.toUpperCase());
      if (postMode === 'NEWS' && cleanTicker && !extractedTags.includes(`$${cleanTicker}`)) {
        extractedTags.unshift(`$${cleanTicker}`);
      }

      const finalAuthor = (username || defaultUsername).replace(/^@+/, '');
      const finalDisplayName = displayName || defaultDisplayName;
      const finalAvatarId = avatarId || 'avatar_1';
      const finalPhotoUrl = customPhotoUrl || null;
      const isVerifiedAuthor = isDewangga || isMetaVerifiedUser(finalAuthor, finalDisplayName, activeUid);

      let finalPostData: any = {
        id: postId,
        postType: postMode,
        isSuperadminPost: isSuperadmin,
        author: finalAuthor,
        authorName: finalDisplayName,
        authorUid: activeUid,
        authorEmail: user?.email || (isSuperadmin ? 'dewanggamiliarder@gmail.com' : null),
        avatar: finalPhotoUrl || null,
        avatarId: finalAvatarId,
        photoUrl: finalPhotoUrl,
        isVerified: isVerifiedAuthor,
        text: cleanText,
        tags: extractedTags.length > 0 ? extractedTags : null,
        audience,
        sentiment: sentiment || null,
        mediaUrl: isSuperadmin ? (attachedImage || null) : null,
        category: postMode === 'NEWS' ? 'Laporan' : 'Followed',
        poll: postMode === 'TEXT' && showPoll ? {
          question: cleanText || 'Polling Komunitas',
          options: pollOptions.filter(o => o.trim().length > 0).map(t => ({ text: t.trim(), votes: 0 })),
          totalVotes: 0
        } : null,
        newsReport: postMode === 'NEWS' ? {
          ticker: cleanTicker,
          title: cleanNewsTitle,
          subtitle: newsSubtitle.trim() || 'Berita Pasar & Emiten',
          source: finalDisplayName || 'Brusa Sekuritas'
        } : null,
        aiSummary: postMode === 'NEWS' ? {
          heading: summaryHeading.trim() || cleanNewsTitle,
          summary: cleanSummaryBody || cleanText,
          points: cleanPoints,
          keyTakeaway: keyTakeaway.trim() || null,
          footnote: 'Publikasi berita resmi Superadmin Garuda Invest.'
        } : null,
        time: timeStr,
        createdAt: Date.now(),
        likes: 0,
        dislikes: 0,
        comments: 0,
        commentsList: []
      };

      // 0. Persist globally on Express server (saves exact image file & ensures all users see post until Superadmin deletes)
      try {
        const res = await fetch('/api/stream/posts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(user?.email ? { 'x-user-email': user.email } : {}),
            ...(activeUid ? { 'x-user-uid': activeUid } : {})
          },
          body: JSON.stringify({ post: finalPostData })
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.post) {
            finalPostData = data.post;
          }
        }
      } catch (serverErr) {
        console.warn('Server post sync warning:', serverErr);
      }

      // 1. Optimistically store in local storage cache (uses lightweight mediaUrl from server when saved)
      try {
        const cachedStr = localStorage.getItem('garuda_local_posts');
        const cachedList = cachedStr ? JSON.parse(cachedStr) : [];
        localStorage.setItem('garuda_local_posts', JSON.stringify([finalPostData, ...cachedList.filter((p: any) => p.id !== finalPostData.id)].slice(0, 50)));
      } catch (e) {
        console.warn('Local storage cache warning:', e);
      }

      // 2. Dispatch cross-component event so StreamPage & ProfilePage update immediately
      try {
        window.dispatchEvent(
          new CustomEvent('garuda_post_created', { detail: { post: finalPostData } })
        );
      } catch {}

      // 3. If NEWS mode, also publish into the BERITA feed
      if (postMode === 'NEWS') {
        let newsItem: any = {
          id: `news_${postId}`,
          title: cleanNewsTitle,
          summary: cleanSummaryBody || keyTakeaway.trim() || cleanText || cleanNewsTitle,
          keyPoints: cleanPoints.length > 0 ? cleanPoints : undefined,
          source: `${finalDisplayName} (Superadmin)`,
          time: timeStr,
          category: newsSubtitle.trim() || 'Emiten',
          tags: [cleanTicker, newsSubtitle.trim() || 'Berita'],
          relatedStock: cleanTicker,
          sentiment: sentiment === 'BEARISH' ? 'bearish' : 'bullish',
          image: finalPostData.mediaUrl || attachedImage || '',
          likes: 0,
          comments: 0,
          shares: 0,
          url: '',
          authorEmail: user?.email || 'dewanggamiliarder@gmail.com',
          authorUid: activeUid
        };

        try {
          const newsRes = await fetch('/api/stream/news', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(user?.email ? { 'x-user-email': user.email } : {}),
              ...(activeUid ? { 'x-user-uid': activeUid } : {})
            },
            body: JSON.stringify({ news: newsItem })
          });
          if (newsRes.ok) {
            const newsData = await newsRes.json();
            if (newsData?.news) {
              newsItem = newsData.news;
            }
          }
        } catch {}

        try {
          const cachedNewsStr = localStorage.getItem('garuda_local_news');
          const cachedNewsList = cachedNewsStr ? JSON.parse(cachedNewsStr) : [];
          localStorage.setItem('garuda_local_news', JSON.stringify([newsItem, ...cachedNewsList.filter((n: any) => n.id !== newsItem.id)].slice(0, 30)));
        } catch {}

        try {
          window.dispatchEvent(
            new CustomEvent('garuda_news_created', { detail: { news: newsItem } })
          );
        } catch {}

        try {
          await set(ref(db, `news/${newsItem.id}`), newsItem);
        } catch {}

        if (onNewsCreated) {
          onNewsCreated(newsItem);
        }
      }

      // 4. Save post to Firebase Realtime Database as secondary sync
      try {
        const postsRef = ref(db, `posts/${postId}`);
        await set(postsRef, finalPostData);
      } catch (fbErr) {
        console.warn('Firebase RTDB post sync note (persisted on server):', fbErr);
      }

      // 5. Trigger callback for immediate UI update
      if (onPostCreated) {
        onPostCreated(finalPostData);
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to create post:', err);
      setErrorMsg('Terjadi kendala saat mempublikasikan postingan. Silakan coba kembali.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPostActive =
    postMode === 'PHOTO'
      ? attachedImage !== null
      : postMode === 'NEWS'
        ? newsTitle.trim().length > 0 &&
          (summaryBody.trim().length > 0 || summaryPoints.some(p => p.trim().length > 0) || text.trim().length > 0)
        : text.trim().length > 0;

  return (
    <div className="fixed inset-0 z-[100] bg-white flex flex-col justify-between overflow-hidden animate-in fade-in duration-150">
      {/* Hidden file input (Superadmin only) */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />

      {/* TOP HEADER */}
      <header className="flex h-14 items-center justify-between px-4 border-b border-gray-100 bg-white shrink-0">
        <button 
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-gray-700 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
          aria-label="Kembali"
        >
          <ChevronLeft className="w-6 h-6 stroke-[2]" />
        </button>

        <h1 className="text-[15px] font-bold text-gray-900 tracking-tight truncate">
          {isSuperadmin ? 'Menu Postingan Superadmin' : 'Buat Postingan'}
        </h1>

        <button 
          onClick={handlePost}
          disabled={!isPostActive || isSubmitting || isUploadingImage}
          className={cn(
            "min-h-[40px] text-[13px] font-bold transition-all px-4 py-2 rounded-lg active:scale-95 whitespace-nowrap shrink-0",
            isPostActive && !isSubmitting && !isUploadingImage
              ? "bg-[#00B26A] text-white hover:bg-[#009659] shadow-xs cursor-pointer" 
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
          )}
        >
          {isSubmitting
            ? 'Posting...'
            : isUploadingImage
              ? 'Memuat...'
              : postMode === 'NEWS'
                ? 'Terbitkan Berita'
                : postMode === 'PHOTO'
                  ? 'Posting Foto'
                  : 'Post'}
        </button>
      </header>

      {/* BODY CONTENT */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-10 no-scrollbar">
        {/* Superadmin Exclusive Mode Switcher */}
        {isSuperadmin ? (
          <div className="mb-4">
            <div className="grid grid-cols-3 gap-1 p-1 bg-gray-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setPostMode('PHOTO');
                  setErrorMsg(null);
                }}
                className={cn(
                  "min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap",
                  postMode === 'PHOTO'
                    ? "bg-white text-[#00B26A] shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Posting Foto</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPostMode('NEWS');
                  setErrorMsg(null);
                }}
                className={cn(
                  "min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap",
                  postMode === 'NEWS'
                    ? "bg-white text-[#00B26A] shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                <Newspaper className="w-4 h-4 shrink-0" />
                <span>Posting Berita</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPostMode('TEXT');
                  setErrorMsg(null);
                }}
                className={cn(
                  "min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap",
                  postMode === 'TEXT'
                    ? "bg-white text-[#00B26A] shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                <SquarePen className="w-4 h-4 shrink-0" />
                <span>Tulis Ide</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200/80 text-[11.5px] text-gray-600">
            Posting foto dan berita resmi tersedia khusus untuk akun Superadmin (<span className="font-semibold text-gray-800">dewanggamiliarder@gmail.com</span>).
          </div>
        )}

        {/* Error Notification if any */}
        {errorMsg && (
          <div className="mb-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* User Info & Audience Row */}
        <div className="flex items-center gap-3 mb-4">
          <UserProfileAvatar avatarId={avatarId} customPhotoUrl={customPhotoUrl} size="md" />

          <div className="flex flex-col items-start min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-bold text-gray-900 leading-tight truncate">
                {displayName || username}
              </span>
              {(isMetaVerifiedUser(username, displayName, activeUid) || isDewanggaUser) && (
                <MetaVerifiedBadge className="w-4 h-4" />
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
              <span>@{username}</span>
              {isSuperadmin && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#00B26A] font-semibold">Superadmin</span>
                </>
              )}
            </div>

            {/* Audience Dropdown Button */}
            <div className="relative mt-1.5">
              <button 
                type="button"
                onClick={() => setShowAudienceMenu(!showAudienceMenu)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-[11px] font-medium text-gray-600 shadow-2xs transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-gray-400" />
                <span>{audience}</span>
                <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showAudienceMenu && (
                <div className="absolute top-full left-0 mt-1.5 w-48 bg-white border border-gray-200 rounded-xl shadow-lg z-20 py-1 overflow-hidden animate-in fade-in zoom-in-95">
                  {[
                    { label: 'Semua Orang', desc: 'Publik, siapa saja bisa lihat', icon: Globe },
                    { label: 'Pengikut', desc: 'Hanya followers Anda', icon: Users },
                    { label: 'Hanya Saya', desc: 'Privat', icon: Lock }
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setAudience(item.label as any);
                        setShowAudienceMenu(false);
                      }}
                      className={cn(
                        "w-full px-3 py-2 text-left flex items-start gap-2.5 hover:bg-gray-50 transition-colors cursor-pointer",
                        audience === item.label && "bg-green-50/50"
                      )}
                    >
                      <item.icon className={cn("w-4 h-4 mt-0.5 shrink-0", audience === item.label ? "text-[#00B26A]" : "text-gray-400")} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className={cn("text-[12px] font-bold", audience === item.label ? "text-[#00B26A]" : "text-gray-800")}>
                            {item.label}
                          </span>
                          {audience === item.label && <Check className="w-3.5 h-3.5 text-[#00B26A]" />}
                        </div>
                        <p className="text-[10px] text-gray-400">{item.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* MODE 1: POSTING FOTO (KHUSUS SUPERADMIN)                          */}
        {/* ================================================================= */}
        {isSuperadmin && postMode === 'PHOTO' && (
          <div className="space-y-4">
            {!attachedImage ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[168px] rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#00B26A] bg-gray-50/70 hover:bg-emerald-50/30 flex flex-col items-center justify-center p-6 text-center transition-all cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#00B26A] flex items-center justify-center mb-3">
                    <Camera className="w-6 h-6" />
                  </div>
                  <span className="text-sm font-bold text-gray-900">Pilih Foto dari Galeri / Perangkat</span>
                  <span className="text-xs text-gray-500 mt-1">Mendukung JPG, PNG, WebP untuk publikasi Stream Superadmin</span>
                </button>

                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="Atau tempel tautan foto langsung (https://...)"
                    className="flex-1 h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPhotoUrl}
                    className="h-11 px-4 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 transition-colors cursor-pointer shrink-0"
                  >
                    Pakai URL
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50/40 shadow-xs">
                <img 
                  src={attachedImage} 
                  alt="Pratinjau foto postingan Superadmin" 
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block" 
                />
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-black/75 hover:bg-black text-white text-xs font-bold rounded-full transition-all cursor-pointer"
                  >
                    Ganti Foto
                  </button>
                  <button 
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="p-2 bg-black/75 hover:bg-black text-white rounded-full transition-all cursor-pointer"
                    title="Hapus Foto"
                  >
                    <X className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis keterangan foto atau komentar pasar... Ketik $ untuk simbol saham/kripto (cth: $BBCA)"
              rows={4}
              className="w-full bg-white rounded-xl border border-gray-200 p-3.5 text-[14px] text-gray-900 placeholder:text-gray-400 outline-none resize-none leading-relaxed focus:border-[#00B26A]"
            />
          </div>
        )}

        {/* ================================================================= */}
        {/* MODE 2: POSTING BERITA & RINGKASAN LAPORAN (KHUSUS SUPERADMIN)    */}
        {/* ================================================================= */}
        {isSuperadmin && postMode === 'NEWS' && (
          <div className="space-y-4">
            {/* Ticker & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Kode Emiten / Aset
                </label>
                <input
                  type="text"
                  value={newsTicker}
                  onChange={(e) => setNewsTicker(e.target.value.toUpperCase())}
                  placeholder="cth: KREN, BBCA, BTC"
                  maxLength={10}
                  className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Subjudul / Kategori Berita
                </label>
                <select
                  value={newsSubtitle}
                  onChange={(e) => setNewsSubtitle(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#00B26A]"
                >
                  {NEWS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Headline Berita */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Judul Berita / Laporan
              </label>
              <input
                type="text"
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="cth: Laporan Bulanan Registrasi Pemegang Efek [KREN]"
                className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A]"
              />
            </div>

            {/* Optional Cover Photo for News */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-gray-700">
                  Foto Berita (Opsional — jika kosong tampil kartu kode {newsTicker || 'TICKER'})
                </label>
                {attachedImage && (
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>

              {!attachedImage ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-12 rounded-xl border border-dashed border-gray-300 hover:border-[#00B26A] bg-gray-50/70 flex items-center justify-center gap-2 text-xs font-semibold text-gray-600 hover:text-[#00B26A] transition-colors cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Tambahkan Foto Sampul Berita</span>
                </button>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50/40">
                  <img
                    src={attachedImage}
                    alt="Foto berita"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto block"
                  />
                </div>
              )}
            </div>

            {/* AI Summary Section Fields (Matching Screenshot) */}
            <div className="rounded-xl border border-emerald-200/80 overflow-hidden bg-white">
              <div className="bg-[#ebf9f1] px-3.5 py-2.5 flex items-center gap-2 border-b border-emerald-100">
                <Sparkles className="w-4 h-4 text-[#00B26A]" />
                <span className="text-xs font-bold text-[#00B26A]">Ringkasan Berita & Poin Utama</span>
              </div>

              <div className="p-3.5 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Tajuk Ringkasan
                  </label>
                  <input
                    type="text"
                    value={summaryHeading}
                    onChange={(e) => setSummaryHeading(e.target.value)}
                    placeholder="cth: Perubahan Struktur Pemegang Saham"
                    className="w-full h-10 px-3 rounded-lg border border-gray-200 text-xs font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Paragraf Isi Berita
                  </label>
                  <textarea
                    value={summaryBody}
                    onChange={(e) => setSummaryBody(e.target.value)}
                    rows={3}
                    placeholder="Tulis ringkasan fakta berita utama..."
                    className="w-full p-3 rounded-lg border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A] resize-none leading-relaxed"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-gray-600">
                      Poin Penting (01, 02, dst.)
                    </label>
                    {summaryPoints.length < 6 && (
                      <button
                        type="button"
                        onClick={handleAddPoint}
                        className="text-xs font-bold text-[#00B26A] flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Poin
                      </button>
                    )}
                  </div>

                  {summaryPoints.map((point, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md border border-[#a7f3d0] bg-[#f0fdf4] text-[#00B26A] font-semibold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <input
                        type="text"
                        value={point}
                        onChange={(e) => handleUpdatePoint(idx, e.target.value)}
                        placeholder={`Poin penting ${idx + 1}...`}
                        className="flex-1 h-9 px-3 rounded-lg border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A]"
                      />
                      {summaryPoints.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePoint(idx)}
                          className="p-1.5 text-gray-400 hover:text-rose-500 cursor-pointer"
                          title="Hapus poin"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    KEY TAKEAWAY (Kesimpulan Utama)
                  </label>
                  <input
                    type="text"
                    value={keyTakeaway}
                    onChange={(e) => setKeyTakeaway(e.target.value)}
                    placeholder="cth: Porsi kepemilikan pemegang saham utama relatif stabil..."
                    className="w-full h-10 px-3 rounded-lg border border-gray-200 bg-[#f8faf9] text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A]"
                  />
                </div>
              </div>
            </div>

            {/* Optional Intro Caption */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Catatan Tambahan Stream (Opsional)
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={2}
                placeholder="Tambahkan komentar singkat atau cashtag ($KREN)..."
                className="w-full p-3 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#00B26A] resize-none"
              />
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* MODE 3: STANDARD TEXT IDEA POST                                   */}
        {/* ================================================================= */}
        {postMode === 'TEXT' && (
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tulis ide trading, analisis saham, atau kripto di sini... Ketik $ untuk simbol (cth: $BBCA)"
            rows={6}
            className="w-full bg-transparent text-[15px] text-gray-900 placeholder:text-gray-400 outline-none resize-none leading-relaxed border-none p-0 focus:ring-0"
          />
        )}

        {/* Sentiment Tag Display if active */}
        {sentiment && (
          <div className="flex items-center gap-2 mt-3 mb-3">
            <span className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-2xs border",
              sentiment === 'BULLISH' 
                ? "bg-emerald-50 text-[#00B26A] border-emerald-200" 
                : "bg-rose-50 text-[#e11d48] border-rose-200"
            )}>
              {sentiment === 'BULLISH' ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              <span>{sentiment === 'BULLISH' ? 'Bullish (Beli/Optimis)' : 'Bearish (Jual/Pesimis)'}</span>
              <button 
                type="button"
                onClick={() => setSentiment(null)}
                className="ml-1 hover:bg-black/10 rounded-full p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        )}

        {/* Poll Component Preview (TEXT mode) */}
        {postMode === 'TEXT' && showPoll && (
          <div className="mt-3 mb-4 p-3.5 bg-gray-50 border border-gray-200 rounded-xl">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[12px] font-bold text-gray-700 flex items-center gap-1.5">
                <BarChart2 className="w-4 h-4 text-[#00B26A]" /> Polling Komunitas
              </span>
              <button 
                type="button"
                onClick={() => setShowPoll(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {pollOptions.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`Pilihan ${idx + 1}`}
                  value={opt}
                  onChange={(e) => {
                    const newOpts = [...pollOptions];
                    newOpts[idx] = e.target.value;
                    setPollOptions(newOpts);
                  }}
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-[#00B26A]"
                />
              ))}
              {pollOptions.length < 4 && (
                <button
                  type="button"
                  onClick={() => setPollOptions([...pollOptions, ''])}
                  className="text-xs text-[#00B26A] font-semibold flex items-center gap-1 mt-1 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Pilihan
                </button>
              )}
            </div>
          </div>
        )}

        {/* Sentiment Picker Dropdown */}
        {showSentimentPicker && (
          <div className="mt-3 mb-4 p-3 bg-gray-50 border border-gray-200 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-bold text-gray-700">Tentukan Target Sentimen Ide</span>
              <button type="button" onClick={() => setShowSentimentPicker(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSentiment('BULLISH');
                  setShowSentimentPicker(false);
                }}
                className={cn(
                  "p-2.5 rounded-lg border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer",
                  sentiment === 'BULLISH' 
                    ? "bg-emerald-50 border-emerald-400 text-[#00B26A]" 
                    : "bg-white border-gray-200 text-gray-700 hover:bg-emerald-50/50"
                )}
              >
                <TrendingUp className="w-4 h-4 text-[#00B26A]" /> Bullish (Optimis)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSentiment('BEARISH');
                  setShowSentimentPicker(false);
                }}
                className={cn(
                  "p-2.5 rounded-lg border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer",
                  sentiment === 'BEARISH' 
                    ? "bg-rose-50 border-rose-400 text-[#e11d48]" 
                    : "bg-white border-gray-200 text-gray-700 hover:bg-rose-50/50"
                )}
              >
                <TrendingDown className="w-4 h-4 text-[#e11d48]" /> Bearish (Pesimis)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* POPULAR CASHTAGS QUICK CHIPS (SCROLLABLE BAR) */}
      <div className="px-3 py-2 bg-gray-50/80 border-t border-gray-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1 mr-1 shrink-0">
          <Hash className="w-3 h-3 text-[#00B26A]" /> Ticker:
        </span>
        {POPULAR_TICKERS.map((ticker) => (
          <button
            key={ticker}
            type="button"
            onClick={() => insertTicker(ticker)}
            className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 hover:border-[#00B26A] hover:bg-emerald-50/50 text-[11px] font-bold text-gray-700 hover:text-[#00B26A] transition-all shrink-0 active:scale-95 cursor-pointer shadow-2xs"
          >
            ${ticker}
          </button>
        ))}
      </div>

      {/* FOOTER TOOLBAR */}
      <footer className="h-14 border-t border-gray-100 bg-white flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <button 
            type="button"
            onClick={() => {
              const sym = prompt('Masukkan Kode Saham/Kripto (contoh: BBCA, BTC, KREN):');
              if (sym) {
                insertTicker(sym.toUpperCase().replace(/^\$/, ''));
              }
            }}
            title="Tambah Simbol Saham/Kripto ($)"
            className="px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>$ Saham/Kripto</span>
          </button>
        </div>

        {/* Right Action Icons */}
        <div className="flex items-center gap-2">
          <button 
            type="button"
            onClick={() => setShowSentimentPicker(!showSentimentPicker)}
            title="Target / Sentimen"
            className={cn(
              "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition-colors hover:bg-gray-100 cursor-pointer",
              sentiment ? "text-[#00B26A] bg-emerald-50" : "text-gray-500 hover:text-gray-800"
            )}
          >
            <Target className="w-5 h-5 stroke-[1.75]" />
          </button>

          {postMode === 'TEXT' && (
            <button 
              type="button"
              onClick={() => setShowPoll(!showPoll)}
              title="Polling Komunitas"
              className={cn(
                "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition-colors hover:bg-gray-100 cursor-pointer",
                showPoll ? "text-[#00B26A] bg-emerald-50" : "text-gray-500 hover:text-gray-800"
              )}
            >
              <BarChart2 className="w-5 h-5 stroke-[1.75]" />
            </button>
          )}

          {isSuperadmin && (
            <>
              <button 
                type="button"
                onClick={() => {
                  setPostMode('NEWS');
                  setErrorMsg(null);
                }}
                title="Menu Posting Berita (Superadmin)"
                className={cn(
                  "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition-colors hover:bg-gray-100 cursor-pointer",
                  postMode === 'NEWS' ? "text-[#00B26A] bg-emerald-50" : "text-gray-500 hover:text-gray-800"
                )}
              >
                <Newspaper className="w-5 h-5 stroke-[1.75]" />
              </button>

              <button 
                type="button"
                onClick={() => {
                  if (postMode !== 'PHOTO' && postMode !== 'NEWS') {
                    setPostMode('PHOTO');
                  }
                  fileInputRef.current?.click();
                }}
                title="Unggah Foto (Khusus Superadmin)"
                className={cn(
                  "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition-colors hover:bg-gray-100 cursor-pointer",
                  attachedImage || postMode === 'PHOTO' ? "text-[#00B26A] bg-emerald-50" : "text-gray-500 hover:text-gray-800"
                )}
              >
                <Camera className="w-5 h-5 stroke-[1.75]" />
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
