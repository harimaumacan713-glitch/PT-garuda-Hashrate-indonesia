import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronLeft, Globe, Lock, Users, Target, BarChart2, 
  Paperclip, Image as ImageIcon, X, Plus, TrendingUp, TrendingDown,
  Smile, Check, Hash, Sparkles, AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { db, auth } from '../lib/firebase';
import { ref, push, set, get } from 'firebase/database';
import { UserProfileAvatar } from '../components/UserProfileAvatar';
import { getLocalProfile, setLocalProfile } from '../lib/profileManager';

interface CreatePostPageProps {
  onClose: () => void;
  onPostCreated?: (newPost: any) => void;
  initialText?: string;
  defaultSymbol?: string;
}

const POPULAR_TICKERS = [
  'BBCA', 'BBRI', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'GOTO', 'AMMN', 'BREN', 'UNTR', 'ICBP', 'ROTI', 'JAYA', 'BTC', 'ETH'
];

export function CreatePostPage({ 
  onClose, 
  onPostCreated, 
  initialText = '',
  defaultSymbol 
}: CreatePostPageProps) {
  const { user } = useAuth();
  const activeUid = user ? user.uid : 'demo_user';

  const [text, setText] = useState(initialText || (defaultSymbol ? `$${defaultSymbol} ` : ''));
  const [audience, setAudience] = useState<'Semua Orang' | 'Pengikut' | 'Hanya Saya'>('Semua Orang');
  const [showAudienceMenu, setShowAudienceMenu] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Profile data
  const isDewanggaUser = 
    user?.email?.toLowerCase().includes('dewanggamiliarder') || 
    activeUid === 'dewanggamiliarder' ||
    user?.displayName?.toLowerCase().includes('brusa');

  const defaultDisplayName = isDewanggaUser ? 'Brusa Sekuritas' : (user?.displayName || (user?.email ? user.email.split('@')[0] : 'Investor'));
  const defaultUsername = isDewanggaUser ? 'BrusaSekuritas' : (user?.email ? user.email.split('@')[0] : 'investor_user');
  
  const cachedProf = getLocalProfile(activeUid);
  const [username, setUsername] = useState(() => cachedProf?.username || defaultUsername);
  const [displayName, setDisplayName] = useState(() => cachedProf?.displayName || defaultDisplayName);
  const [avatarId, setAvatarId] = useState(() => cachedProf?.avatarId || 'avatar_1');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(() => cachedProf?.photoUrl || null);
  const [avatarUrl, setAvatarUrl] = useState(`https://api.dicebear.com/7.x/bottts/svg?seed=${defaultUsername}&backgroundColor=b6e3f4`);

  // Attachments state
  const [sentiment, setSentiment] = useState<'BULLISH' | 'BEARISH' | null>(null);
  const [showSentimentPicker, setShowSentimentPicker] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showTickerBar, setShowTickerBar] = useState(false);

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
        if (data.avatarUrl) setAvatarUrl(data.avatarUrl);
      }
    }).catch((err) => {
      console.warn('[CreatePostPage] get profile notice:', err.message);
    });

    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [activeUid]);

  // Image compressor to ensure lightning fast posting and avoid payload issues
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1200;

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
            resolve(img.src);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve(compressedDataUrl);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsUploadingImage(true);
        setErrorMsg(null);
        const compressed = await compressImage(file);
        setAttachedImage(compressed);
      } catch (err) {
        console.error('Image compression failed:', err);
        setErrorMsg('Gagal memproses gambar. Coba gambar lain.');
      } finally {
        setIsUploadingImage(false);
      }
    }
  };

  const insertTicker = (symbol: string) => {
    setText(prev => {
      const trimmed = prev.trimEnd();
      return trimmed.length > 0 ? `${trimmed} $${symbol} ` : `$${symbol} `;
    });
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const sampleGifs = [
    { name: 'To The Moon', url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&q=80&w=400' },
    { name: 'Bull Market', url: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=400' },
    { name: 'HODL Momentum', url: 'https://images.unsplash.com/photo-1622979135225-d2ba269bc1df?auto=format&fit=crop&q=80&w=400' },
    { name: 'Buy The Dip', url: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&q=80&w=400' }
  ];

  const handlePost = async () => {
    const cleanText = text.trim();
    if (!cleanText && !attachedImage) {
      setErrorMsg('Tulis ide postingan atau lampirkan gambar terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const isDewangga = 
        username?.toLowerCase() === 'brusasekuritas' ||
        username?.toLowerCase() === 'bursasekuritas' ||
        username?.toLowerCase() === 'dewanggamiliarder' || 
        user?.email?.toLowerCase().includes('dewangga') || 
        activeUid === 'dewanggamiliarder';

      const now = new Date();
      const timeStr = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: '2-digit' }) + ', ' + 
                      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');

      const postId = `post_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      // Extract cashtags ($BBCA, $BTC, etc.)
      const extractedTags = (cleanText.match(/\$[A-Za-z0-9]+/g) || []).map(t => t.toUpperCase());

      const finalAuthor = (username || defaultUsername).replace(/^@+/, '');
      const finalDisplayName = displayName || defaultDisplayName;
      const finalAvatarId = avatarId || 'avatar_1';
      const finalPhotoUrl = customPhotoUrl || null;

      const postData = {
        id: postId,
        author: finalAuthor,
        authorName: finalDisplayName,
        authorUid: activeUid,
        avatar: finalPhotoUrl || null,
        avatarId: finalAvatarId,
        photoUrl: finalPhotoUrl,
        isVerified: isDewangga,
        text: cleanText,
        tags: extractedTags.length > 0 ? extractedTags : null,
        audience,
        sentiment: sentiment || null,
        mediaUrl: attachedImage || null,
        poll: showPoll ? {
          question: cleanText || 'Polling Komunitas',
          options: pollOptions.filter(o => o.trim().length > 0).map(t => ({ text: t.trim(), votes: 0 })),
          totalVotes: 0
        } : null,
        time: timeStr,
        createdAt: Date.now(),
        likes: 0,
        dislikes: 0,
        comments: 0,
        commentsList: []
      };

      // 1. Optimistically store in local storage cache
      try {
        const cachedStr = localStorage.getItem('garuda_local_posts');
        const cachedList = cachedStr ? JSON.parse(cachedStr) : [];
        localStorage.setItem('garuda_local_posts', JSON.stringify([postData, ...cachedList].slice(0, 50)));
      } catch (e) {
        console.warn('Local storage cache warning:', e);
      }

      // 2. Dispatch cross-component event so StreamPage & ProfilePage update immediately
      try {
        window.dispatchEvent(
          new CustomEvent('garuda_post_created', { detail: { post: postData } })
        );
      } catch {}

      // 3. Save to Firebase Realtime Database
      try {
        const postsRef = ref(db, `posts/${postId}`);
        await set(postsRef, postData);
      } catch (fbErr) {
        console.warn('Firebase RTDB post sync note (cached locally):', fbErr);
      }

      // 4. Trigger callback for immediate UI update
      if (onPostCreated) {
        onPostCreated(postData);
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to create post:', err);
      setErrorMsg('Terjadi kendala saat mempublikasikan postingan. Silakan coba kembali.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPostActive = text.trim().length > 0 || attachedImage !== null;

  return (
    <div className="fixed inset-0 z-[100] bg-white flex flex-col justify-between overflow-hidden animate-in fade-in duration-150">
      {/* Hidden file input */}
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
          className="p-1.5 -ml-1 text-gray-700 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6 stroke-[2]" />
        </button>

        <h1 className="text-[16px] font-bold text-gray-900 tracking-tight">
          Buat Postingan
        </h1>

        <button 
          onClick={handlePost}
          disabled={!isPostActive || isSubmitting || isUploadingImage}
          className={cn(
            "text-[14px] font-bold transition-all px-3 py-1.5 rounded-lg active:scale-95",
            isPostActive && !isSubmitting && !isUploadingImage
              ? "bg-[#00B26A] text-white hover:bg-[#009659] shadow-xs cursor-pointer" 
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
          )}
        >
          {isSubmitting ? 'Posting...' : isUploadingImage ? 'Memuat Foto...' : 'Post'}
        </button>
      </header>

      {/* BODY CONTENT */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-10 no-scrollbar">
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

          <div className="flex flex-col items-start">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-bold text-gray-900 leading-tight">
                {displayName || username}
              </span>
              {(username?.toLowerCase() === 'dewanggamiliarder' || 
                username?.toLowerCase() === 'brusasekuritas' || 
                username?.toLowerCase() === 'bursasekuritas' || 
                (displayName && displayName.toLowerCase().includes('brusa')) ||
                isDewanggaUser) && (
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#1D9BF0] fill-current inline-block shrink-0" aria-label="Verified">
                  <path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.67-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91c-1.31.67-2.19 1.91-2.19 3.34s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z" fill="#1D9BF0"/>
                  <polygon points="9.5,14.8 6.7,12 7.7,11 9.5,12.8 14.8,7.5 15.8,8.5" fill="#FFFFFF"/>
                </svg>
              )}
            </div>
            <span className="text-[11px] text-gray-400 font-medium">@{username}</span>

            {/* Audience Dropdown Button */}
            <div className="relative mt-1">
              <button 
                onClick={() => setShowAudienceMenu(!showAudienceMenu)}
                className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-[11px] font-medium text-gray-600 shadow-2xs transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-gray-400" />
                <span>{audience}</span>
                <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Audience Popup Menu */}
              {showAudienceMenu && (
                <div className="absolute top-full left-0 mt-1.5 w-48 bg-white border border-gray-200 rounded-xl shadow-lg z-20 py-1 overflow-hidden animate-in fade-in zoom-in-95">
                  {[
                    { label: 'Semua Orang', desc: 'Publik, siapa saja bisa lihat', icon: Globe },
                    { label: 'Pengikut', desc: 'Hanya followers Anda', icon: Users },
                    { label: 'Hanya Saya', desc: 'Privat', icon: Lock }
                  ].map((item) => (
                    <button
                      key={item.label}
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

        {/* Text Input Area */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tulis ide trading, analisis saham, atau kripto di sini... Ketik $ untuk simbol (cth: $BBCA)"
          rows={6}
          className="w-full bg-transparent text-[15px] text-gray-900 placeholder:text-gray-400 outline-none resize-none leading-relaxed border-none p-0 focus:ring-0"
        />

        {/* Sentiment Tag Display if active */}
        {sentiment && (
          <div className="flex items-center gap-2 mb-3">
            <span className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-2xs border",
              sentiment === 'BULLISH' 
                ? "bg-emerald-50 text-[#00B26A] border-emerald-200" 
                : "bg-rose-50 text-[#e11d48] border-rose-200"
            )}>
              {sentiment === 'BULLISH' ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              <span>{sentiment === 'BULLISH' ? 'Bullish (Beli/Optimis)' : 'Bearish (Jual/Pesimis)'}</span>
              <button 
                onClick={() => setSentiment(null)}
                className="ml-1 hover:bg-black/10 rounded-full p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        )}

        {/* Attached Image Preview */}
        {attachedImage && (
          <div className="relative mb-4 rounded-2xl overflow-hidden border border-gray-200 bg-gray-50/50 shadow-xs">
            <img 
              src={attachedImage} 
              alt="Attachment" 
              className="w-full h-auto max-h-[420px] object-contain rounded-2xl mx-auto block" 
            />
            <button 
              onClick={() => setAttachedImage(null)}
              className="absolute top-3 right-3 p-1.5 bg-black/70 hover:bg-black text-white rounded-full transition-all shadow-md active:scale-95 cursor-pointer z-10"
              title="Hapus Gambar"
            >
              <X className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        )}

        {/* Poll Component Preview */}
        {showPoll && (
          <div className="mb-4 p-3.5 bg-gray-50 border border-gray-200 rounded-xl">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[12px] font-bold text-gray-700 flex items-center gap-1.5">
                <BarChart2 className="w-4 h-4 text-[#00B26A]" /> Polling Komunitas
              </span>
              <button 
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

        {/* GIF Picker Modal/Overlay */}
        {showGifPicker && (
          <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-bold text-gray-700">Pilih Trading GIF</span>
              <button onClick={() => setShowGifPicker(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {sampleGifs.map((gif) => (
                <div 
                  key={gif.name} 
                  onClick={() => {
                    setAttachedImage(gif.url);
                    setShowGifPicker(false);
                  }}
                  className="cursor-pointer group relative rounded-lg overflow-hidden border border-gray-200 bg-white hover:border-[#00B26A] transition-all"
                >
                  <img src={gif.url} alt={gif.name} className="w-full h-24 object-cover" />
                  <div className="absolute inset-0 bg-black/30 flex items-end p-1.5">
                    <span className="text-[11px] font-bold text-white drop-shadow">{gif.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sentiment Picker Dropdown */}
        {showSentimentPicker && (
          <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-bold text-gray-700">Tentukan Target Sentimen Ide</span>
              <button onClick={() => setShowSentimentPicker(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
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
        {/* Left: Quick Simbol / Cashtag Shortcut */}
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              const sym = prompt('Masukkan Kode Saham/Kripto (contoh: BBCA, BTC, GOTO):');
              if (sym) {
                insertTicker(sym.toUpperCase().replace(/^\$/, ''));
              }
            }}
            title="Tambah Simbol Saham/Kripto ($)"
            className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>$ Saham/Kripto</span>
          </button>
        </div>

        {/* Right Action Icons */}
        <div className="flex items-center gap-3">
          {/* 1. Target / Bullish-Bearish sentiment icon */}
          <button 
            onClick={() => setShowSentimentPicker(!showSentimentPicker)}
            title="Target / Sentimen"
            className={cn(
              "p-2 rounded-full transition-colors hover:bg-gray-100 cursor-pointer",
              sentiment ? "text-[#00B26A] bg-emerald-50" : "text-gray-500 hover:text-gray-800"
            )}
          >
            <Target className="w-5 h-5 stroke-[1.75]" />
          </button>

          {/* 2. Poll icon */}
          <button 
            onClick={() => setShowPoll(!showPoll)}
            title="Polling Komunitas"
            className={cn(
              "p-2 rounded-full transition-colors hover:bg-gray-100 cursor-pointer",
              showPoll ? "text-[#00B26A] bg-emerald-50" : "text-gray-500 hover:text-gray-800"
            )}
          >
            <BarChart2 className="w-5 h-5 stroke-[1.75]" />
          </button>

          {/* 3. GIF button */}
          <button 
            onClick={() => setShowGifPicker(!showGifPicker)}
            title="Pilih GIF"
            className={cn(
              "px-2 py-0.5 rounded border text-[11px] font-black tracking-wide transition-colors cursor-pointer",
              showGifPicker ? "border-[#00B26A] text-[#00B26A] bg-emerald-50" : "border-gray-300 text-gray-600 hover:text-gray-900 hover:border-gray-400"
            )}
          >
            GIF
          </button>

          {/* 4. Image / Gallery icon */}
          <button 
            onClick={() => fileInputRef.current?.click()}
            title="Unggah Foto/Gambar"
            className={cn(
              "p-2 rounded-full transition-colors hover:bg-gray-100 cursor-pointer",
              attachedImage ? "text-[#00B26A] bg-emerald-50" : "text-gray-500 hover:text-gray-800"
            )}
          >
            <ImageIcon className="w-5 h-5 stroke-[1.75]" />
          </button>
        </div>
      </footer>
    </div>
  );
}
