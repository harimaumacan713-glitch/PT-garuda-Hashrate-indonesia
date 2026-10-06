import React, { useState, useRef } from 'react';
import { 
  X, 
  Share2, 
  Download, 
  MessageSquare, 
  FileText, 
  Check, 
  ArrowDownRight, 
  ArrowUpRight,
  Plus
} from 'lucide-react';
import { toPng, toBlob } from 'html-to-image';
import { cn } from '../lib/utils';
import { AssetLogo } from './AssetLogo';
import { SCSLogo } from './SCSLogo';
import { SCS_LOGO_DATA_URL } from '../assets/scsLogoData';
import { useAuth } from '../contexts/AuthContext';
import { getLocalProfile } from '../lib/profileManager';

interface StockbitShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  symbol: string;
  stockName?: string;
  avgPrice: number;
  currentPrice: number;
  pnlPct: number;
  onShareToStream?: () => void;
}

export function StockbitShareModal({
  isOpen,
  onClose,
  symbol,
  stockName,
  avgPrice,
  currentPrice,
  pnlPct,
  onShareToStream
}: StockbitShareModalProps) {
  const { user } = useAuth();
  const activeUid = user ? user.uid : 'demo_user';
  const userProfile = getLocalProfile(activeUid);

  const [showUsername, setShowUsername] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const displaySymbol = (symbol || 'ENZO').toUpperCase().replace('USDT', '').trim();
  
  // Format username matching screenshot e.g. @DewanggaTreders
  const username = userProfile?.username 
    ? `@${userProfile.username}` 
    : (user?.displayName ? `@${user.displayName.replace(/\s+/g, '')}` : '@DewanggaTreders');

  const isPositive = pnlPct >= 0;
  const returnStr = `${isPositive ? '+' : ''}${pnlPct.toFixed(2)}%`;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Helper to generate PNG data URL
  const generateCardImage = async (): Promise<string | null> => {
    if (!cardRef.current) return null;
    try {
      setIsExporting(true);
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#FFFFFF',
      });
      return dataUrl;
    } catch (err) {
      console.warn('Image capture notice, falling back:', err);
      return null;
    } finally {
      setIsExporting(false);
    }
  };

  // Handle Save / Download image
  const handleSaveImage = async () => {
    try {
      const dataUrl = await generateCardImage();
      if (dataUrl) {
        const link = document.createElement('a');
        link.download = `scsstockcrypto-return-${displaySymbol.toLowerCase()}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Gambar berhasil disimpan ke perangkat!');
      } else {
        showToast('Gagal memproses gambar');
      }
    } catch {
      showToast('Gagal memproses gambar');
    }
  };

  // Handle Native Share / Share via
  const handleShareVia = async () => {
    try {
      if (!cardRef.current) return;
      setIsExporting(true);
      const blob = await toBlob(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#FFFFFF'
      });
      setIsExporting(false);

      if (blob && navigator.share && navigator.canShare && navigator.canShare({ files: [new File([blob], 'scsstockcrypto-return.png', { type: 'image/png' })] })) {
        const file = new File([blob], `scsstockcrypto-return-${displaySymbol}.png`, { type: 'image/png' });
        await navigator.share({
          title: `Return Portofolio ${displaySymbol} - SCSStockCrypto`,
          text: `Return saya di $${displaySymbol}: ${returnStr} | SCSStockCrypto`,
          files: [file]
        });
        showToast('Berhasil dibagikan!');
        return;
      }
      
      // Fallback to direct download
      await handleSaveImage();
    } catch (err: any) {
      setIsExporting(false);
      if (err.name !== 'AbortError') {
        await handleSaveImage();
      }
    }
  };

  // Handle Social Sharing
  const handleShareWhatsApp = async () => {
    await handleSaveImage();
    const text = encodeURIComponent(`Return saya di $${displaySymbol}: ${returnStr} (Harga Sekarang: Rp${Math.round(currentPrice).toLocaleString('id-ID')}) via SCSStockCrypto`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleShareTwitter = () => {
    const text = encodeURIComponent(`Return saya di $${displaySymbol}: ${returnStr} 🚀 via SCSStockCrypto`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  };

  const handleShareTelegram = () => {
    const text = encodeURIComponent(`Return saya di $${displaySymbol}: ${returnStr} via SCSStockCrypto`);
    window.open(`https://t.me/share/url?url=https://stockbit.com&text=${text}`, '_blank');
  };

  const handleShareInstagram = async () => {
    await handleSaveImage();
    showToast('Gambar tersimpan! Buka Instagram untuk bagikan ke Story/Feed.');
  };

  const handleShareStream = () => {
    if (onShareToStream) {
      onShareToStream();
    }
    showToast('Berhasil dibagikan ke Stream SCSStockCrypto!');
    setTimeout(onClose, 800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end items-center p-0 sm:p-4 animate-in fade-in duration-200">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-60 bg-gray-900/95 text-white px-4 py-2.5 rounded-full text-xs font-semibold shadow-xl flex items-center gap-2 border border-gray-700 animate-in fade-in slide-in-from-top-4 duration-150">
          <Check className="w-4 h-4 text-[#00AA5B]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Backdrop clickable */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Bottom Sheet Modal Container */}
      <div 
        className="relative z-10 bg-white w-full max-w-md rounded-t-[28px] sm:rounded-3xl pt-2 pb-0 flex flex-col max-h-[94vh] overflow-y-auto no-scrollbar shadow-2xl animate-in slide-in-from-bottom duration-200 select-none font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gray Handle Bar */}
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mt-1 mb-2.5" />

        {/* Modal Header Title */}
        <h2 className="text-sm font-bold text-gray-900 text-center mb-3">
          Share
        </h2>

        {/* ======================================================== */}
        {/* SHARE CARD PREVIEW (EXACT SCREENSHOT LAYOUT & STYLING)   */}
        {/* ======================================================== */}
        <div className="px-5">
          <div 
            ref={cardRef}
            id="stockbit-share-card"
            className="w-full max-w-[340px] mx-auto bg-white rounded-2xl border border-gray-200 p-5 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[340px]"
          >
            {/* Top Right Decorative Dot Matrix Pattern */}
            <div className="absolute top-2 right-2 w-24 h-24 pointer-events-none opacity-45">
              <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
                <defs>
                  <pattern id="dot-matrix-pat" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                    <circle cx="8" cy="8" r="2.2" fill={isPositive ? '#00AA5B' : '#FCA5A5'} fillOpacity="0.8" />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#dot-matrix-pat)" />
              </svg>
            </div>

            <div>
              {/* TOP HEADER: SCSStockCrypto Logo + Brand Name */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#121212] overflow-hidden shrink-0 border border-gray-200 shadow-2xs flex items-center justify-center">
                    <img 
                      src={SCS_LOGO_DATA_URL} 
                      alt="SCS Logo" 
                      className="w-full h-full object-cover scale-[1.08]"
                    />
                  </div>
                  <span className="text-[19px] font-black tracking-tight text-[#111827] font-sans">
                    SCSStockCrypto
                  </span>
                </div>
              </div>

              {/* ASSET TITLE ROW: "Return Saya di [Logo] ENZO" */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-gray-900 text-sm font-medium">
                  Return Saya di
                </span>
                <div className="flex items-center gap-1.5">
                  {displaySymbol === 'ENZO' ? (
                    <div className="w-5 h-5 rounded-full bg-[#00A3E0] flex items-center justify-center text-white shrink-0 shadow-2xs">
                      <span className="font-black italic text-[8px] tracking-tighter">MAP</span>
                    </div>
                  ) : (
                    <AssetLogo symbol={displaySymbol} size="xs" className="w-5 h-5 min-w-[20px]" />
                  )}
                  <span className="font-black text-gray-900 text-base tracking-tight">
                    {displaySymbol}
                  </span>
                </div>
              </div>

              {/* BIG PERCENTAGE RETURN DISPLAY */}
              <div className="my-1">
                <span className="text-[38px] font-black tracking-tight text-gray-950 font-sans tabular-nums leading-none block">
                  {returnStr}
                </span>
              </div>

              {/* TWO-COLUMN METRICS: Harga Rata-rata & Harga Sekarang */}
              <div className="grid grid-cols-2 gap-4 mt-4 text-left">
                {/* Column 1: Harga Rata-rata */}
                <div>
                  <div className="text-[14px] font-bold text-gray-900 tabular-nums">
                    Rp{Number(avgPrice).toFixed(2)}
                  </div>
                  <div className="text-[11.5px] text-gray-400 font-normal mt-0.5">
                    Harga Rata-rata
                  </div>
                </div>

                {/* Column 2: Harga Sekarang */}
                <div>
                  <div className="text-[14px] font-bold text-gray-900 tabular-nums flex items-center gap-1">
                    {isPositive ? (
                      <ArrowUpRight className="w-4 h-4 text-[#00AA5B] stroke-[2.5]" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 text-[#EF4444] stroke-[2.5]" />
                    )}
                    <span>Rp{Math.round(currentPrice).toLocaleString('en-US')}</span>
                  </div>
                  <div className="text-[11.5px] text-gray-400 font-normal mt-0.5">
                    Harga Sekarang
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM TRENDLINE GRAPH & USERNAME */}
            <div className="relative pt-6 -mx-5 -mb-5 overflow-hidden">
              {/* SVG Trendline Graphic with gradient fill below */}
              <svg 
                viewBox="0 0 340 70" 
                preserveAspectRatio="none" 
                className="w-full h-16 pointer-events-none block"
              >
                <defs>
                  <linearGradient id="return-card-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop 
                      offset="0%" 
                      stopColor={isPositive ? '#00AA5B' : '#EF4444'} 
                      stopOpacity="0.22" 
                    />
                    <stop 
                      offset="100%" 
                      stopColor={isPositive ? '#00AA5B' : '#EF4444'} 
                      stopOpacity="0.00" 
                    />
                  </linearGradient>
                </defs>

                {/* Shaded Area */}
                <path 
                  d={isPositive 
                    ? "M 0 55 Q 60 50, 110 40 T 210 25 T 340 10 L 340 70 L 0 70 Z" 
                    : "M 0 15 Q 50 18, 90 28 T 160 48 T 240 55 T 340 52 L 340 70 L 0 70 Z"
                  } 
                  fill="url(#return-card-grad)" 
                />

                {/* Line Path */}
                <path 
                  d={isPositive 
                    ? "M 0 55 Q 60 50, 110 40 T 210 25 T 340 10" 
                    : "M 0 15 Q 50 18, 90 28 T 160 48 T 240 55 T 340 52"
                  } 
                  fill="none" 
                  stroke={isPositive ? '#00AA5B' : '#F87171'} 
                  strokeWidth="2.4" 
                  strokeLinecap="round"
                />
              </svg>

              {/* Username label overlay in bottom-left */}
              {showUsername && (
                <div className="absolute bottom-3 left-5 text-[11px] font-medium text-gray-400 select-none">
                  {username}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* TOGGLE: Show Username */}
        <div className="px-5 mt-3">
          <div className="w-full max-w-[340px] mx-auto bg-white border border-gray-200/90 rounded-xl px-4 py-3 flex items-center justify-between shadow-2xs">
            <span className="text-xs font-medium text-gray-900">
              Show Username
            </span>
            <button
              onClick={() => setShowUsername(!showUsername)}
              className={cn(
                "w-11 h-6 rounded-full transition-colors relative cursor-pointer focus:outline-hidden",
                showUsername ? "bg-[#00AA5B]" : "bg-gray-200"
              )}
              aria-label="Toggle Show Username"
            >
              <div 
                className={cn(
                  "w-5 h-5 rounded-full bg-white shadow-md absolute top-0.5 transition-transform duration-200",
                  showUsername ? "translate-x-5.5" : "translate-x-0.5"
                )} 
              />
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* "SHARE TO" SECTION WITH 2 ROWS OF CIRCULAR BUTTONS       */}
        {/* ======================================================== */}
        <div className="px-5 mt-4">
          <div className="w-full max-w-[340px] mx-auto">
            <h3 className="text-xs font-bold text-gray-900 mb-3 text-left">
              Share to
            </h3>

            {/* ROW 1: 6 Circular Share Targets */}
            <div className="grid grid-cols-6 gap-2 text-center">
              {/* 1. Share via */}
              <button 
                onClick={handleShareVia}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-[#EBF9F1] border border-[#00AA5B]/40 flex items-center justify-center text-[#00AA5B] shadow-2xs group-hover:bg-[#D5F5E3]">
                  <Share2 className="w-5 h-5 stroke-[2]" />
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal truncate w-full">
                  Share via
                </span>
              </button>

              {/* 2. Story */}
              <button 
                onClick={handleShareInstagram}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 flex items-center justify-center text-white shadow-2xs">
                  <div className="w-5 h-5 rounded-full border-2 border-white flex items-center justify-center">
                    <Plus className="w-3 h-3 stroke-[3]" />
                  </div>
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal truncate w-full">
                  Story
                </span>
              </button>

              {/* 3. Instagram */}
              <button 
                onClick={handleShareInstagram}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 flex items-center justify-center text-white shadow-2xs">
                  {/* Camera icon */}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal truncate w-full">
                  Instagram
                </span>
              </button>

              {/* 4. WhatsApp */}
              <button 
                onClick={handleShareWhatsApp}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-[#25D366] flex items-center justify-center text-white shadow-2xs">
                  {/* WhatsApp SVG Phone icon */}
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.04 20.15C10.56 20.15 9.11 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.81 13.47 3.81 11.91C3.81 7.37 7.5 3.68 12.04 3.68C14.25 3.68 16.31 4.54 17.87 6.1C19.42 7.66 20.28 9.72 20.28 11.93C20.28 16.48 16.58 20.15 12.04 20.15ZM16.56 14.41C16.31 14.29 15.1 13.69 14.88 13.61C14.65 13.53 14.49 13.49 14.33 13.73C14.16 13.98 13.7 14.53 13.56 14.69C13.42 14.86 13.28 14.88 13.04 14.76C12.79 14.63 11.99 14.37 11.05 13.53C10.31 12.87 9.81 12.06 9.67 11.81C9.53 11.57 9.65 11.44 9.78 11.31C9.89 11.2 10.02 11.02 10.15 10.88C10.27 10.74 10.31 10.63 10.39 10.47C10.47 10.31 10.43 10.17 10.37 10.04C10.31 9.92 9.82 8.71 9.61 8.21C9.41 7.72 9.21 7.79 9.06 7.78C8.92 7.78 8.75 7.77 8.59 7.77C8.42 7.77 8.16 7.84 7.93 8.08C7.71 8.33 7.07 8.92 7.07 10.14C7.07 11.36 7.96 12.53 8.08 12.7C8.21 12.86 9.83 15.36 12.31 16.43C12.9 16.69 13.36 16.84 13.72 16.95C14.31 17.14 14.85 17.11 15.28 17.05C15.75 16.98 16.74 16.45 16.95 15.86C17.15 15.27 17.15 14.76 17.09 14.65C17.03 14.54 16.88 14.48 16.56 14.41Z"/>
                  </svg>
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal truncate w-full">
                  WhatsApp
                </span>
              </button>

              {/* 5. Telegram */}
              <button 
                onClick={handleShareTelegram}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-[#24A1DE] flex items-center justify-center text-white shadow-2xs">
                  {/* Telegram paper plane icon */}
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 -ml-0.5">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                  </svg>
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal truncate w-full">
                  Telegram
                </span>
              </button>

              {/* 6. Twitter / X */}
              <button 
                onClick={handleShareTwitter}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-black flex items-center justify-center text-white shadow-2xs">
                  {/* X logo */}
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal truncate w-full">
                  Twitter
                </span>
              </button>
            </div>

            {/* ROW 2: 3 Circular Actions: Save, Stream, Chat */}
            <div className="flex items-center gap-6 mt-4 pl-1">
              {/* Save */}
              <button 
                onClick={handleSaveImage}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-emerald-50/60 border border-[#00AA5B]/40 flex items-center justify-center text-[#00AA5B] shadow-2xs group-hover:bg-emerald-100">
                  <Download className="w-5 h-5 stroke-[2]" />
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal">
                  Save
                </span>
              </button>

              {/* Stream */}
              <button 
                onClick={handleShareStream}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-emerald-50/60 border border-[#00AA5B]/40 flex items-center justify-center text-[#00AA5B] shadow-2xs group-hover:bg-emerald-100">
                  <FileText className="w-5 h-5 stroke-[2]" />
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal">
                  Stream
                </span>
              </button>

              {/* Chat */}
              <button 
                onClick={handleShareVia}
                disabled={isExporting}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-emerald-50/60 border border-[#00AA5B]/40 flex items-center justify-center text-[#00AA5B] shadow-2xs group-hover:bg-emerald-100">
                  <MessageSquare className="w-5 h-5 stroke-[2]" />
                </div>
                <span className="text-[10.5px] text-gray-600 mt-1.5 font-normal">
                  Chat
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM CANCEL BUTTON ("Batal") */}
        <div className="mt-5 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full py-3.5 text-center text-xs font-semibold text-gray-900 hover:bg-gray-50 active:bg-gray-100 transition-colors cursor-pointer"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
