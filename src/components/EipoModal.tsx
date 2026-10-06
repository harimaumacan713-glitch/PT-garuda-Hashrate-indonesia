import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Info, 
  Play, 
  ChevronRight, 
  FileText, 
  Download, 
  Check, 
  AlertTriangle, 
  X, 
  ShieldCheck, 
  Building2, 
  ExternalLink,
  Ban,
  AlertCircle,
  CheckCircle2,
  Share2
} from 'lucide-react';
import { EIPOCandidate, EIPO_DATA } from '../data/eIpoData';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { ref, get, set, runTransaction, push, serverTimestamp } from 'firebase/database';
import { getLocalBalance, setLocalBalance, addLocalTransaction } from '../lib/depositManager';
import { cn } from '../lib/utils';

interface EipoDetailModalProps {
  candidate: EIPOCandidate | null;
  isOpen: boolean;
  onClose: () => void;
}

// Rocket / Satellite blueprint technical illustration matching screenshot
function RocketBlueprintIllustration() {
  return (
    <div className="w-26 h-26 rounded-2xl border-2 border-emerald-300/80 bg-emerald-50/20 flex items-center justify-center p-1.5 relative overflow-hidden shrink-0">
      {/* Blueprint grid lines */}
      <div className="absolute inset-0 opacity-25 bg-[linear-gradient(to_right,#00AA5B15_1px,transparent_1px),linear-gradient(to_bottom,#00AA5B15_1px,transparent_1px)] bg-[size:8px_8px]" />
      
      {/* Technical corner coordinate markings */}
      <span className="absolute top-1 left-1.5 text-[8px] font-mono font-bold text-emerald-600/70">┌</span>
      <span className="absolute top-1 right-1.5 text-[9px] font-mono italic font-bold text-emerald-600/80">r</span>
      <span className="absolute bottom-1 left-1.5 text-[8px] font-mono font-bold text-emerald-600/70">└</span>
      <span className="absolute bottom-1 right-1.5 text-[8px] font-mono font-bold text-emerald-600/70">┘</span>

      {/* Center Technical Shuttle / Rocket Drawing */}
      <svg viewBox="0 0 100 120" className="w-full h-full text-emerald-800 relative z-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {/* Main Fuselage */}
        <path d="M50 15 C42 30 38 60 38 90 L62 90 C62 60 58 30 50 15 Z" fill="#FFFFFF" fillOpacity="0.9" />
        
        {/* Nose cone tip */}
        <path d="M50 15 L50 30" stroke="#00AA5B" strokeWidth="1.5" />
        <path d="M46 30 Q50 25 54 30" stroke="#00AA5B" strokeWidth="1.5" />
        
        {/* Cockpit / Crew Cabin */}
        <ellipse cx="50" cy="45" rx="5" ry="8" fill="#E8F8F0" stroke="#00AA5B" strokeWidth="1.5" />
        
        {/* Left Delta Wing */}
        <path d="M38 65 L22 88 L38 88" fill="#FFFFFF" fillOpacity="0.85" stroke="#00AA5B" strokeWidth="1.8" />
        
        {/* Right Delta Wing */}
        <path d="M62 65 L78 88 L62 88" fill="#FFFFFF" fillOpacity="0.85" stroke="#00AA5B" strokeWidth="1.8" />
        
        {/* Vertical Stabilizer & Thrusters */}
        <line x1="50" y1="62" x2="50" y2="88" stroke="#00AA5B" strokeWidth="1.5" />
        <rect x="42" y="90" width="16" height="5" rx="1" fill="#00AA5B" stroke="#00AA5B" />
        
        {/* Engine Exhaust Nozzles */}
        <path d="M44 95 L42 102 L48 102 L46 95" fill="#34D399" />
        <path d="M54 95 L52 102 L58 102 L56 95" fill="#34D399" />
        
        {/* Dimension Line & Measurement Guide */}
        <line x1="16" y1="20" x2="16" y2="95" stroke="#00AA5B" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.6" />
        <line x1="13" y1="20" x2="19" y2="20" stroke="#00AA5B" strokeWidth="1" opacity="0.6" />
        <line x1="13" y1="95" x2="19" y2="95" stroke="#00AA5B" strokeWidth="1" opacity="0.6" />
      </svg>
    </div>
  );
}

export function EipoDetailModal({
  candidate,
  isOpen,
  onClose
}: EipoDetailModalProps) {
  const { user } = useAuth();
  const activeUid = user ? user.uid : (localStorage.getItem('pstock_active_uid') || 'default_user');

  // Modals & States
  const [showOrderSheet, setShowOrderSheet] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showUnboxingModal, setShowUnboxingModal] = useState(false);
  const [showProspectusModal, setShowProspectusModal] = useState(false);
  const [prospectusType, setProspectusType] = useState<'full' | 'summary'>('full');

  // Order State
  const [orderPrice, setOrderPrice] = useState<number>(candidate?.minPrice || 130);
  const [lotCount, setLotCount] = useState<number>(10);
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [userBalance, setUserBalance] = useState<number>(() => getLocalBalance(activeUid));

  React.useEffect(() => {
    if (!candidate) return;
    setOrderPrice(candidate.finalPrice || candidate.minPrice || 130);
    setLotCount(10);
    setOrderSuccess(false);
    setErrorMessage('');
    setShowOrderSheet(false);

    // Synchronize user balance from local storage first
    if (activeUid) {
      setUserBalance(getLocalBalance(activeUid));
      // Gracefully check RTDB if authenticated and accessible
      get(ref(db, `users/${activeUid}/balance`)).then(snapshot => {
        if (snapshot.exists()) {
          const val = Number(snapshot.val());
          if (Number.isFinite(val)) {
            setUserBalance(val);
          }
        }
      }).catch((err) => {
        // Silently fall back to local balance without throwing console.error
        console.warn('[EipoModal] RTDB balance notice (using local balance):', err?.message || err);
      });
    }
  }, [candidate, activeUid]);

  // Listen to live balance update events across tabs & components
  React.useEffect(() => {
    const handleBalChanged = (e: any) => {
      if (e?.detail?.uid === activeUid && typeof e.detail?.balance === 'number') {
        setUserBalance(e.detail.balance);
      }
    };
    window.addEventListener('garuda_balance_changed' as any, handleBalChanged);
    return () => {
      window.removeEventListener('garuda_balance_changed' as any, handleBalChanged);
    };
  }, [activeUid]);

  if (!isOpen || !candidate) return null;

  const totalShares = lotCount * candidate.lotSize;
  const estimatedTotalCost = totalShares * orderPrice;

  // Handle placing e-IPO order
  const handlePlaceOrder = async () => {
    if (candidate.isSuspended) {
      setErrorMessage('Pemesanan dibatalkan: Saham SWAP sedang di-suspend / dibekukan oleh Bursa Efek Indonesia.');
      return;
    }
    if (lotCount <= 0) {
      setErrorMessage('Jumlah pesanan minimal 1 lot.');
      return;
    }
    if (orderPrice < candidate.minPrice || orderPrice > candidate.maxPrice) {
      setErrorMessage(`Harga pesanan harus berada dalam rentang Rp ${candidate.minPrice.toLocaleString('id-ID')} - Rp ${candidate.maxPrice.toLocaleString('id-ID')}.`);
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage('');

      // Check current available balance
      const currentBal = Math.max(userBalance, getLocalBalance(activeUid));

      if (currentBal < estimatedTotalCost) {
        setErrorMessage(`Saldo RDN tidak mencukupi. Dibutuhkan Rp ${estimatedTotalCost.toLocaleString('id-ID')}, saldo Anda saat ini Rp ${currentBal.toLocaleString('id-ID')}.`);
        setSubmitting(false);
        return;
      }

      // Deduct balance locally immediately
      const newBal = Math.max(0, currentBal - estimatedTotalCost);
      setLocalBalance(activeUid, newBal);
      setUserBalance(newBal);

      // Record transaction locally
      addLocalTransaction(activeUid, {
        id: `TX-EIPO-${Date.now()}`,
        type: 'eIPO',
        description: `Pemesanan e-IPO ${candidate.ticker} (${lotCount} lot @ Rp ${orderPrice.toLocaleString('id-ID')})`,
        amount: -estimatedTotalCost,
        status: 'success'
      });

      // Best-effort async synchronization to RTDB
      if (activeUid) {
        try {
          const balanceRef = ref(db, `users/${activeUid}/balance`);
          runTransaction(balanceRef, (prev) => {
            const val = typeof prev === 'number' ? prev : newBal;
            return Math.max(0, val - estimatedTotalCost);
          }).catch(() => {});

          const orderRef = push(ref(db, `users/${activeUid}/eipo_orders`));
          set(orderRef, {
            orderId: `EIPO-${candidate.ticker}-${Date.now().toString().slice(-6)}`,
            ticker: candidate.ticker,
            companyName: candidate.name,
            phase: candidate.status,
            price: orderPrice,
            lots: lotCount,
            shares: totalShares,
            totalAmount: estimatedTotalCost,
            status: 'Submitted (Menunggu Penjatahan)',
            createdAt: serverTimestamp()
          }).catch(() => {});

          const txRef = push(ref(db, `users/${activeUid}/transactions`));
          set(txRef, {
            id: `TX-EIPO-${Date.now()}`,
            type: 'eIPO',
            description: `Pemesanan e-IPO ${candidate.ticker} (${lotCount} lot @ Rp ${orderPrice.toLocaleString('id-ID')})`,
            amount: -estimatedTotalCost,
            timestamp: serverTimestamp(),
            status: 'success'
          }).catch(() => {});
        } catch {
          // RTDB background sync fallback handled gracefully
        }
      }

      setOrderSuccess(true);
    } catch (err: any) {
      console.warn('e-IPO order process notice:', err?.message || err);
      setErrorMessage('Terjadi kesalahan saat memproses pesanan e-IPO.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white overflow-hidden animate-in fade-in duration-200">
      {/* ========================================================= */}
      {/* 1. TOP BAR HEADER (Matching Screenshot) */}
      {/* ========================================================= */}
      <header className="h-14 px-4 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white sticky top-0 z-20">
        <button
          onClick={onClose}
          className="p-1 -ml-1 text-gray-700 hover:text-black rounded-full hover:bg-gray-100 active:scale-95 transition-all cursor-pointer"
          aria-label="Kembali"
        >
          <ChevronLeft className="w-6 h-6 stroke-[2.2]" />
        </button>

        <div className="text-center flex flex-col items-center justify-center">
          <h1 className="text-[14.5px] font-black text-gray-900 tracking-tight leading-tight">
            e-IPO {candidate.ticker}
          </h1>
          <span className="text-[11px] text-gray-500 font-medium leading-none mt-0.5">
            {candidate.statusPhaseText || 'Penawaran Awal'}
          </span>
        </div>

        <button
          onClick={() => setShowInfoModal(true)}
          className="p-1 -mr-1 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
          aria-label="Informasi IPO"
        >
          <Info className="w-5 h-5 stroke-[1.8]" />
        </button>
      </header>

      {/* ========================================================= */}
      {/* 2. SCROLLABLE MAIN CONTENT (Exact 1:1 Layout & Typography) */}
      {/* ========================================================= */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 no-scrollbar pb-24">
        
        {/* 2.1 COMPANY IDENTITY CARD + ROCKET ILLUSTRATION */}
        <div className="flex items-start justify-between gap-3 pt-1">
          <div className="flex-1 pr-2">
            {/* Logo */}
            <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 flex items-center justify-center mb-2">
              <img 
                src={candidate.logo} 
                alt={candidate.ticker} 
                className="w-full h-full object-contain" 
              />
            </div>

            {/* Ticker & Full Name */}
            <h2 className="text-[19px] font-black text-gray-900 tracking-tight">
              {candidate.ticker}
            </h2>
            <p className="text-[13px] text-gray-600 font-medium leading-snug mt-0.5">
              {candidate.name}
            </p>

            {/* Syariah Pill Badge */}
            {candidate.syariah && (
              <div className="mt-2.5">
                <span className="inline-block px-2.5 py-0.5 rounded-md border border-[#00AA5B] text-[#00AA5B] text-[11px] font-semibold tracking-wide">
                  Syariah
                </span>
              </div>
            )}
          </div>

          {/* Right Blueprint Technical Illustration */}
          <RocketBlueprintIllustration />
        </div>

        {/* ========================================================= */}
        {/* 2.2 SPECIAL PROMINENT SUSPENSION BANNER (USER REQUEST FOR SWAP) */}
        {/* ========================================================= */}
        {candidate.isSuspended && (
          <div className="rounded-2xl p-4 bg-gradient-to-br from-red-600 via-rose-700 to-red-800 text-white shadow-lg border-2 border-red-500 relative overflow-hidden animate-pulse">
            {/* Background warning pattern */}
            <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-10 pointer-events-none">
              <Ban className="w-36 h-36" />
            </div>

            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-1 bg-white text-red-700 font-black text-[11px] uppercase tracking-wider rounded-md shadow-xs flex items-center gap-1.5">
                  <Ban className="w-3.5 h-3.5 stroke-[3]" />
                  STATUS: DIBEKUKAN / DI-SUSPEND
                </span>
                <span className="text-[10px] bg-red-900/60 px-2 py-0.5 rounded-full font-mono text-red-100 font-bold">
                  BANNED OLEH BEI
                </span>
              </div>

              <h3 className="text-base font-black tracking-tight text-white leading-tight">
                PERINGATAN: SAHAM SWAP TELAH DIBEKUKAN / DI-SUSPEND SEMENTARA
              </h3>

              <p className="text-xs text-red-50 mt-1.5 leading-relaxed font-medium">
                Sesuai pengumuman resmi Bursa Efek Indonesia (BEI) &amp; Otoritas Jasa Keuangan (OJK), seluruh aktivitas penawaran awal (Book Building), pemesanan, dan transaksi saham <strong>{candidate.ticker} ({candidate.name})</strong> saat ini berstatus <strong>DI-SUSPEND / DIBEKUKAN SEMENTARA (DI-BANNED)</strong> guna pemantauan kepatuhan dan keterbukaan informasi.
              </p>

              <div className="mt-3 pt-2.5 border-t border-red-400/40 flex items-center justify-between text-[11px] text-red-100">
                <span>Pemesanan Tidak Dapat Dilakukan</span>
                <span className="font-mono font-bold bg-black/20 px-2 py-0.5 rounded">Kode: SUSP-BEI-SWAP</span>
              </div>
            </div>
          </div>
        )}

        {/* 2.3 UNBOXING CARD (Matching Mint Green Card in Screenshot) */}
        <div 
          onClick={() => setShowUnboxingModal(true)}
          className="rounded-2xl p-3.5 bg-[#E8F8F0] hover:bg-[#DEF5E9] border border-[#C6F0DB] flex items-center justify-between transition-all cursor-pointer active:scale-[0.99] group shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-[#00AA5B]/10 text-[#00AA5B] flex items-center justify-center group-hover:scale-110 transition-transform shrink-0">
              <Play className="w-3.5 h-3.5 fill-[#00AA5B] text-[#00AA5B] ml-0.5" />
            </div>
            <div>
              <h4 className="text-[12.5px] font-extrabold text-[#008246] leading-tight">
                Unboxing {candidate.ticker}
              </h4>
              <p className="text-[11px] text-gray-600 font-medium mt-0.5">
                Pelajari prospek IPO {candidate.ticker} di sini
              </p>
            </div>
          </div>

          <ChevronRight className="w-4 h-4 text-emerald-700 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>

        {/* 2.4 CASH ON HAND ROW */}
        <div className="bg-white border border-gray-200/90 rounded-2xl px-4 py-3.5 flex items-center justify-between shadow-2xs">
          <span className="text-[13px] font-medium text-gray-700">
            Cash On Hand
          </span>
          <span className="text-[14px] font-black text-gray-900 font-mono">
            Rp{userBalance.toLocaleString('id-ID')}
          </span>
        </div>

        {/* 2.5 TAHAPAN IPO (STEPPER TIMELINE) */}
        <div className="pt-1">
          <h3 className="text-[14px] font-bold text-gray-900 tracking-tight mb-3">
            Tahapan IPO
          </h3>

          <div className="border border-gray-100/90 rounded-2xl p-4 bg-white shadow-2xs">
            <div className="space-y-4 relative">
              {/* STEP 1: Penawaran Awal */}
              <div className="flex items-start gap-3.5 relative">
                {/* Connector Line down to Step 2 */}
                <div className="absolute left-[9px] top-5 bottom-[-16px] w-[1.5px] bg-gray-200"></div>

                {/* Circle Icon */}
                <div className="w-5 h-5 rounded-full bg-[#00AA5B] text-white flex items-center justify-center shrink-0 z-10 ring-4 ring-white">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>

                <div className="flex-1 pb-1">
                  <h4 className="text-[12.5px] font-bold text-gray-900 leading-tight">
                    Penawaran Awal
                  </h4>
                  <p className="text-[11.5px] text-gray-500 font-medium mt-0.5">
                    {candidate.priceRange} • {candidate.bookBuildingPeriod}
                  </p>
                </div>
              </div>

              {/* STEP 2: Penawaran Umum */}
              <div className="flex items-start gap-3.5 relative">
                <div className="absolute left-[9px] top-5 bottom-[-16px] w-[1.5px] bg-gray-200"></div>

                <div className="w-5 h-5 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center shrink-0 z-10">
                  <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                </div>

                <div className="flex-1 pb-1">
                  <h4 className="text-[12.5px] font-bold text-gray-700 leading-tight">
                    Penawaran Umum
                  </h4>
                  <p className="text-[11.5px] text-gray-400 font-medium mt-0.5">
                    {candidate.offeringPeriod}
                  </p>
                </div>
              </div>

              {/* STEP 3: Penjatahan Efek */}
              <div className="flex items-start gap-3.5 relative">
                <div className="absolute left-[9px] top-5 bottom-[-16px] w-[1.5px] bg-gray-200"></div>

                <div className="w-5 h-5 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center shrink-0 z-10">
                  <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                </div>

                <div className="flex-1 pb-1">
                  <h4 className="text-[12.5px] font-bold text-gray-700 leading-tight">
                    Penjatahan Efek
                  </h4>
                  <p className="text-[11.5px] text-gray-400 font-medium mt-0.5">
                    {candidate.allotmentDate}
                  </p>
                </div>
              </div>

              {/* STEP 4: Distribusi Saham */}
              <div className="flex items-start gap-3.5 relative">
                <div className="absolute left-[9px] top-5 bottom-[-16px] w-[1.5px] bg-gray-200"></div>

                <div className="w-5 h-5 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center shrink-0 z-10">
                  <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                </div>

                <div className="flex-1 pb-1">
                  <h4 className="text-[12.5px] font-bold text-gray-700 leading-tight">
                    Distribusi Saham
                  </h4>
                  <p className="text-[11.5px] text-gray-400 font-medium mt-0.5">
                    {candidate.distributionDate}
                  </p>
                </div>
              </div>

              {/* STEP 5: IPO Listing */}
              <div className="flex items-start gap-3.5 relative">
                <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center shrink-0 z-10 text-xs">
                  🎉
                </div>

                <div className="flex-1">
                  <h4 className="text-[12.5px] font-bold text-gray-700 leading-tight">
                    IPO
                  </h4>
                  <p className="text-[11.5px] text-gray-400 font-medium mt-0.5">
                    {candidate.listingDate}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2.6 TENTANG PERUSAHAAN (About Section) */}
        <div className="pt-1">
          <h3 className="text-[14px] font-bold text-gray-900 tracking-tight mb-2.5">
            Tentang {candidate.ticker}
          </h3>

          <div className="space-y-3 text-[12px] text-gray-700 leading-[1.65] font-normal text-justify">
            {candidate.descriptionParagraphs && candidate.descriptionParagraphs.length > 0 ? (
              candidate.descriptionParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))
            ) : (
              <p>{candidate.description}</p>
            )}
          </div>
        </div>

        {/* 2.7 METADATA KEY-VALUE TABLE (Matching screenshot rows exactly) */}
        <div className="border-t border-gray-100 pt-2 divide-y divide-gray-100 text-[12px]">
          {/* Kode Saham */}
          <div className="py-3 flex items-center justify-between">
            <span className="text-gray-500 font-medium">Kode Saham</span>
            <span className="font-bold text-gray-900">{candidate.ticker}</span>
          </div>

          {/* Sektor */}
          <div className="py-3 flex items-center justify-between">
            <span className="text-gray-500 font-medium">Sektor</span>
            <span className="font-bold text-gray-900">{candidate.sector}</span>
          </div>

          {/* Sub-Sektor */}
          {candidate.subSector && (
            <div className="py-3 flex items-center justify-between">
              <span className="text-gray-500 font-medium">Sub-Sektor</span>
              <span className="font-bold text-gray-900">{candidate.subSector}</span>
            </div>
          )}

          {/* Bidang Usaha */}
          {candidate.lineOfBusiness && (
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="text-gray-500 font-medium shrink-0">Bidang Usaha</span>
              <span className="font-bold text-gray-900 text-right">{candidate.lineOfBusiness}</span>
            </div>
          )}

          {/* Alamat */}
          {candidate.address && (
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="text-gray-500 font-medium shrink-0">Alamat</span>
              <span className="font-bold text-gray-900 text-right leading-relaxed max-w-[240px]">
                {candidate.address}
              </span>
            </div>
          )}

          {/* Website */}
          {candidate.website && (
            <div className="py-3 flex items-center justify-between">
              <span className="text-gray-500 font-medium">Website</span>
              <a 
                href={candidate.website} 
                target="_blank" 
                rel="noreferrer"
                className="font-bold text-[#00AA5B] hover:underline flex items-center gap-1"
              >
                <span>{candidate.website}</span>
              </a>
            </div>
          )}

          {/* Jumlah Saham yang Ditawarkan */}
          <div className="py-3 flex items-center justify-between">
            <span className="text-gray-500 font-medium">Jumlah Saham yang Ditawarkan</span>
            <span className="font-bold text-gray-900 font-mono">
              {candidate.sharesOfferedLot || candidate.totalSharesOffered}
            </span>
          </div>

          {/* Persenan Total Saham */}
          <div className="py-3 flex items-center justify-between">
            <span className="text-gray-500 font-medium">Persenan Total Saham</span>
            <span className="font-bold text-gray-900">{candidate.percentageShares}</span>
          </div>

          {/* Admin Partisipan */}
          {candidate.adminParticipant && (
            <div className="py-3 flex items-center justify-between cursor-pointer group">
              <span className="text-gray-500 font-medium">Admin Partisipan</span>
              <div className="flex items-center gap-1.5 text-right">
                <span className="font-bold text-[#00AA5B] group-hover:underline">
                  {candidate.adminParticipant}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#00AA5B]" />
              </div>
            </div>
          )}

          {/* Penjamin Emisi */}
          <div className="py-3 flex items-center justify-between cursor-pointer group">
            <span className="text-gray-500 font-medium">Penjamin Emisi</span>
            <div className="flex items-center gap-1.5 text-right">
              <span className="font-bold text-[#00AA5B] group-hover:underline">
                {candidate.underwriters[0] || 'AD - SUKADANA PRIMA SEKURITAS'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#00AA5B]" />
            </div>
          </div>
        </div>

        {/* 2.8 PROSPEKTUS SECTION (Matching Download Cards in Screenshot) */}
        <div className="border-t border-gray-100 pt-3">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[13px] font-bold text-gray-900">Prospektus</span>
          </div>

          <div className="space-y-2">
            {/* Download Full Prospectus */}
            <button
              onClick={() => {
                setProspectusType('full');
                setShowProspectusModal(true);
              }}
              className="w-full bg-white border border-gray-200 hover:border-gray-300 rounded-xl px-4 py-3 flex items-center justify-between transition-colors text-left cursor-pointer group shadow-2xs"
            >
              <div className="flex items-center gap-2.5 text-gray-800">
                <FileText className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
                <span className="text-xs font-bold">Prospektus</span>
              </div>
              <Download className="w-4 h-4 text-gray-400 group-hover:text-[#00AA5B] transition-colors" />
            </button>

            {/* Download Summary Prospectus */}
            <button
              onClick={() => {
                setProspectusType('summary');
                setShowProspectusModal(true);
              }}
              className="w-full bg-white border border-gray-200 hover:border-gray-300 rounded-xl px-4 py-3 flex items-center justify-between transition-colors text-left cursor-pointer group shadow-2xs"
            >
              <div className="flex items-center gap-2.5 text-gray-800">
                <FileText className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
                <span className="text-xs font-bold">Ringkasan Prospektus</span>
              </div>
              <Download className="w-4 h-4 text-gray-400 group-hover:text-[#00AA5B] transition-colors" />
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================= */}
      {/* 3. BOTTOM FLOATING ACTION BAR */}
      {/* ========================================================= */}
      <div className="fixed bottom-0 left-0 right-0 p-3.5 bg-white border-t border-gray-100 z-30 shadow-lg">
        {candidate.isSuspended ? (
          <button
            disabled
            className="w-full py-3.5 bg-red-100 border border-red-300 text-red-700 font-extrabold rounded-2xl text-xs flex items-center justify-center gap-2 cursor-not-allowed opacity-90 shadow-2xs"
          >
            <Ban className="w-4 h-4 stroke-[2.5]" />
            <span>Pemesanan Dibekukan (Saham SWAP di-Suspend / Banned)</span>
          </button>
        ) : (
          <button
            onClick={() => setShowOrderSheet(true)}
            className="w-full py-3.5 bg-[#00AA5B] hover:bg-[#00924E] text-white font-extrabold rounded-2xl text-sm shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Pesan Saham e-IPO ({candidate.ticker})</span>
          </button>
        )}
      </div>

      {/* ========================================================= */}
      {/* 4. MODAL: UNBOXING IPO RESEARCH ARTICLE */}
      {/* ========================================================= */}
      {showUnboxingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95">
            {/* Header */}
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#00AA5B]/10 text-[#00AA5B] text-[10px] font-extrabold">
                  UNBOXING
                </span>
                <span className="text-xs font-bold text-gray-900">${candidate.ticker}</span>
              </div>
              <button 
                onClick={() => setShowUnboxingModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs text-gray-700 leading-relaxed no-scrollbar">
              <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl">
                <h3 className="text-sm font-black text-gray-900 mb-1">
                  Prospek IPO {candidate.ticker}: {candidate.name}
                </h3>
                <p className="text-[11.5px] text-gray-600">
                  {candidate.description}
                </p>
              </div>

              {candidate.isSuspended && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Status Suspensi:</strong> Perdagangan efek ini sedang dibekukan oleh bursa efek sehubungan penelaahan kepatuhan emisi.
                  </span>
                </div>
              )}

              <div>
                <h4 className="font-bold text-gray-900 uppercase tracking-wider text-[11px] mb-2">
                  Rencana Penggunaan Dana IPO
                </h4>
                <div className="space-y-2">
                  {candidate.useOfFunds.map((item, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="flex justify-between font-bold text-gray-900 mb-1">
                        <span>Alokasi #{idx + 1}</span>
                        <span className="text-[#00AA5B]">{item.percentage}</span>
                      </div>
                      <p className="text-[11px] text-gray-600">{item.purpose}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 uppercase tracking-wider text-[11px] mb-2">
                  Ringkasan Valuasi &amp; Kinerja
                </h4>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2.5 bg-gray-50 rounded-xl">
                    <span className="text-[10px] text-gray-400 block font-semibold">Pendapatan</span>
                    <strong className="text-gray-900 font-mono">{candidate.financialHighlights.revenue}</strong>
                  </div>
                  <div className="p-2.5 bg-gray-50 rounded-xl">
                    <span className="text-[10px] text-gray-400 block font-semibold">Laba Bersih</span>
                    <strong className="text-[#00AA5B] font-mono">{candidate.financialHighlights.netProfit}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={() => setShowUnboxingModal(false)}
                className="w-full py-2.5 bg-gray-900 hover:bg-black text-white font-bold rounded-xl text-xs"
              >
                Tutup Ringkasan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MODAL: PROSPEKTUS VIEWER */}
      {/* ========================================================= */}
      {showProspectusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#00AA5B]" />
                <h3 className="text-xs font-bold text-gray-900">
                  {prospectusType === 'full' ? 'Dokumen Prospektus Lengkap' : 'Ringkasan Prospektus Ringkas'}
                </h3>
              </div>
              <button 
                onClick={() => setShowProspectusModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-gray-700 leading-relaxed no-scrollbar text-center">
              <div className="w-16 h-16 bg-emerald-50 text-[#00AA5B] rounded-2xl flex items-center justify-center mx-auto mb-2 border border-emerald-100">
                <FileText className="w-8 h-8" />
              </div>
              <h4 className="text-sm font-black text-gray-900">
                {candidate.name} ({candidate.ticker})
              </h4>
              <p className="text-[11.5px] text-gray-500 max-w-xs mx-auto">
                Dokumen resmi keterbukaan informasi penawaran umum perdana saham seri A telah diverifikasi OJK &amp; BEI.
              </p>

              <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200 text-left space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-gray-500">Penjamin Emisi:</span>
                  <span className="font-bold text-gray-900">{candidate.underwriters[0]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Jumlah Saham:</span>
                  <span className="font-bold text-gray-900">{candidate.sharesOfferedLot || candidate.totalSharesOffered}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Rentang Harga:</span>
                  <span className="font-bold text-[#00AA5B] font-mono">{candidate.priceRange}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  onClick={() => {
                    alert(`Mengunduh dokumen prospektus ${candidate.ticker}... File berhasil disimpan.`);
                    setShowProspectusModal(false);
                  }}
                  className="w-full py-3 bg-[#00AA5B] hover:bg-[#00924E] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Dokumen PDF ({prospectusType === 'full' ? '4.8 MB' : '1.2 MB'})</span>
                </button>
                <button
                  onClick={() => setShowProspectusModal(false)}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. MODAL: E-IPO GENERAL INFO */}
      {/* ========================================================= */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#00AA5B]" />
                Petunjuk e-IPO BEI
              </h3>
              <button 
                onClick={() => setShowInfoModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600 leading-relaxed">
              <strong>e-IPO</strong> adalah sarana penyampaian penawaran umum perdana saham secara elektronik yang diselenggarakan oleh PT Bursa Efek Indonesia.
            </p>
            <ul className="list-disc pl-4 space-y-1.5 text-gray-600">
              <li><strong>Book Building</strong>: Masa penentuan minat harga dalam rentang yang ditentukan emiten.</li>
              <li><strong>Offering</strong>: Masa penawaran umum dengan harga final yang telah ditetapkan.</li>
              <li><strong>Allotment</strong>: Penjatahan porsi saham berdasarkan proporsi permintaan pasar.</li>
              <li><strong>Distribusi &amp; Listing</strong>: Saham didistribusikan ke portofolio RDN dan mulai dapat diperdagangkan di bursa.</li>
            </ul>
            <button
              onClick={() => setShowInfoModal(false)}
              className="w-full mt-3 py-2.5 bg-[#00AA5B] hover:bg-[#00924E] text-white font-bold rounded-xl text-xs"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. ORDER DRAWER SHEET (When ordering is allowed) */}
      {/* ========================================================= */}
      {showOrderSheet && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-250">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">Pesan Saham e-IPO</h3>
                <p className="text-[11px] text-gray-500">${candidate.ticker} • {candidate.name}</p>
              </div>
              <button 
                onClick={() => setShowOrderSheet(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-4 no-scrollbar">
              {orderSuccess ? (
                <div className="py-6 text-center bg-emerald-50/80 border border-emerald-200 rounded-2xl p-6">
                  <div className="w-14 h-14 bg-[#00AA5B] text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-md">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-gray-900">Pemesanan e-IPO Berhasil!</h3>
                  <p className="text-xs text-gray-600 mt-1 max-w-xs mx-auto leading-relaxed">
                    Pesanan Anda untuk <strong>{lotCount} lot (${candidate.ticker})</strong> telah tersimpan di sistem e-IPO.
                  </p>

                  <div className="bg-white p-3.5 rounded-xl border border-emerald-200 mt-4 text-left max-w-xs mx-auto text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Emiten</span>
                      <strong className="text-gray-900">${candidate.ticker}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Harga Pesanan</span>
                      <strong className="text-gray-900 font-mono">Rp {orderPrice.toLocaleString('id-ID')} / saham</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Jumlah Lot</span>
                      <strong className="text-gray-900">{lotCount} Lot ({totalShares.toLocaleString('id-ID')} lbr)</strong>
                    </div>
                    <div className="flex justify-between border-t border-gray-100 pt-1.5">
                      <span className="text-gray-700 font-bold">Total Dana Dikunci</span>
                      <strong className="text-[#00AA5B] font-mono">Rp {estimatedTotalCost.toLocaleString('id-ID')}</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setShowOrderSheet(false);
                      onClose();
                    }}
                    className="mt-5 w-full max-w-xs bg-[#00AA5B] hover:bg-[#009650] text-white font-bold py-2.5 rounded-xl text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    Selesai
                  </button>
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  {/* Price input */}
                  <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200">
                    <div className="flex justify-between mb-1 font-bold text-gray-700">
                      <label>Harga Penawaran (IDR)</label>
                      <span className="text-gray-500 font-mono">Rentang: {candidate.priceRange}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-bold text-gray-400">Rp</span>
                      <input
                        type="number"
                        min={candidate.minPrice}
                        max={candidate.maxPrice}
                        step={1}
                        value={orderPrice}
                        onChange={(e) => setOrderPrice(Number(e.target.value))}
                        className="flex-1 bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm font-bold text-gray-900 outline-none focus:border-[#00AA5B]"
                      />
                    </div>
                  </div>

                  {/* Lot input */}
                  <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200">
                    <div className="flex justify-between mb-1 font-bold text-gray-700">
                      <label>Jumlah Lot Pesanan</label>
                      <span className="text-gray-500">1 Lot = 100 Lembar</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        onClick={() => setLotCount(prev => Math.max(1, prev - 10))}
                        className="w-10 h-10 bg-white border border-gray-300 rounded-xl font-bold text-base hover:bg-gray-100 flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={lotCount}
                        onChange={(e) => setLotCount(Math.max(1, Number(e.target.value)))}
                        className="flex-1 bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm font-bold text-gray-900 text-center outline-none focus:border-[#00AA5B]"
                      />
                      <button
                        onClick={() => setLotCount(prev => prev + 10)}
                        className="w-10 h-10 bg-white border border-gray-300 rounded-xl font-bold text-base hover:bg-gray-100 flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="grid grid-cols-5 gap-1 mt-2">
                      {[5, 10, 50, 100, 500].map(val => (
                        <button
                          key={val}
                          onClick={() => setLotCount(val)}
                          className={cn(
                            "py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer text-center",
                            lotCount === val 
                              ? "bg-[#00AA5B] text-white border-[#00AA5B]" 
                              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                          )}
                        >
                          {val} Lot
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="p-3.5 bg-white border border-gray-200 rounded-2xl space-y-1.5">
                    <div className="flex justify-between text-gray-500">
                      <span>Total Lembar Saham</span>
                      <strong className="text-gray-900 font-mono">{totalShares.toLocaleString('id-ID')} Lembar</strong>
                    </div>
                    <div className="flex justify-between text-gray-500">
                      <span>Saldo RDN Anda</span>
                      <strong className="text-gray-900 font-mono">Rp {userBalance.toLocaleString('id-ID')}</strong>
                    </div>
                    <div className="flex justify-between border-t border-gray-100 pt-2 text-sm font-bold">
                      <span className="text-gray-900">Total Biaya Pemesanan</span>
                      <span className="text-[#00AA5B] font-mono">Rp {estimatedTotalCost.toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  {errorMessage && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    onClick={handlePlaceOrder}
                    disabled={submitting}
                    className="w-full bg-[#00AA5B] hover:bg-[#00924E] text-white font-extrabold py-3.5 rounded-2xl shadow-md transition-all active:scale-95 text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{submitting ? 'Memproses Pesanan...' : `Konfirmasi Pesanan Rp ${estimatedTotalCost.toLocaleString('id-ID')}`}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Hub Modal for all IPO candidates list
export function EipoHubModal({
  isOpen,
  onClose,
  onSelectCandidate
}: {
  isOpen: boolean;
  onClose: () => void;
  onSelectCandidate: (candidate: EIPOCandidate) => void;
}) {
  const [filterStatus, setFilterStatus] = useState<string>('All');

  if (!isOpen) return null;

  const filteredList = EIPO_DATA.filter(item => {
    if (filterStatus === 'All') return true;
    return item.status === filterStatus;
  });

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-t-3xl max-h-[90vh] h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-250">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-black text-gray-900 tracking-tight">Daftar Semua e-IPO</h2>
            <p className="text-[11px] text-gray-500">Peluang investasi saham perdana di Bursa Efek Indonesia</p>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Badges */}
        <div className="px-5 py-2.5 border-b border-gray-100 bg-gray-50/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {['All', 'Book Building', 'Offering', 'Closed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer",
                filterStatus === status 
                  ? "bg-[#00AA5B] text-white shadow-2xs" 
                  : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-100"
              )}
            >
              {status === 'All' ? 'Semua Status' : status}
            </button>
          ))}
        </div>

        {/* Candidate List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
          {filteredList.map((candidate) => (
            <div
              key={candidate.id}
              onClick={() => {
                onClose();
                onSelectCandidate(candidate);
              }}
              className="bg-white border border-gray-200/80 hover:border-emerald-300 rounded-2xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-gray-100 shadow-2xs shrink-0 bg-white flex items-center justify-center p-1 group-hover:scale-105 transition-transform">
                    <img src={candidate.logo} alt={candidate.ticker} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-gray-900">${candidate.ticker}</h3>
                      {candidate.isSuspended ? (
                        <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                          DI-SUSPEND
                        </span>
                      ) : (
                        <span className={cn("text-[9px] font-extrabold px-2 py-0.5 rounded-full border", candidate.statusColor)}>
                          {candidate.status}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 font-medium line-clamp-1">{candidate.name}</p>
                    <span className="text-[10px] text-gray-400">{candidate.sector}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-gray-400 font-semibold block">Harga</span>
                  <span className="text-xs font-black text-[#00AA5B] font-mono">{candidate.priceRange}</span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                <div className="flex items-center gap-1">
                  <span>Periode: <strong>{candidate.bookBuildingPeriod}</strong></span>
                </div>
                <div className="flex items-center gap-0.5 text-[#00AA5B] font-bold group-hover:translate-x-0.5 transition-transform">
                  <span>Lihat Detail</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
