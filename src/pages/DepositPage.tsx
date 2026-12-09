import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, History, Headphones, Copy, Check, Info, ChevronRight, 
  X, QrCode, CheckCircle2, AlertCircle, Clock, Landmark, ArrowRight, 
  HelpCircle, MessageSquare, PhoneCall, ShieldCheck, Sparkles, ExternalLink,
  Lock, Wallet
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { db, auth } from '../lib/firebase';
import { ref, onValue, set, push, serverTimestamp } from 'firebase/database';
import { QRCodeSVG } from 'qrcode.react';
import { CryptoWalletAddressModal } from '../components/CryptoWalletAddressModal';
import { 
  creditDepositToUser, 
  getLocalBalance, 
  setLocalBalance, 
  getLocalTransactions 
} from '../lib/depositManager';
import { 
  LOGO_JAGO, LOGO_BCA, LOGO_BRI, LOGO_BNI, LOGO_MANDIRI, 
  LOGO_BSI, LOGO_CIMB, LOGO_PERMATA,
  LOGO_GOPAY, LOGO_SHOPEEPAY, LOGO_DANA, LOGO_QRIS, LOGO_BANK_LAIN 
} from '../lib/depositLogos';

interface DepositPageProps {
  onBack: () => void;
  onSuccess?: () => void;
}

export function DepositPage({ onBack, onSuccess }: DepositPageProps) {
  const { user } = useAuth();
  const activeUid = user ? user.uid : (localStorage.getItem('pstock_active_uid') || 'demo_user');
  
  // User profile & RDN info
  const displayName = user?.displayName || (user?.email ? user.email.split('@')[0].toUpperCase() : 'DEWANGGA');
  const uppercaseName = displayName.toUpperCase();
  
  // Generate consistent 12-digit RDN number
  const rdnNumber = React.useMemo(() => {
    let hash = 0;
    const str = `RDN_JAGO_${activeUid}`;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    const num = Math.abs(hash) % 900000000000 + 100000000000;
    return num.toString();
  }, [activeUid]);

  const [copiedRdn, setCopiedRdn] = useState(false);
  const [balance, setBalance] = useState<number>(() => getLocalBalance(activeUid));

  // Active sub-modals & drawers
  const [showCryptoWallets, setShowCryptoWallets] = useState(false);
  const [activeModal, setActiveModal] = useState<
    'none' | 'qris' | 'jago_sim' | 'bank_guide' | 'wallet_guide' | 'rdn_info' | 'history' | 'help'
  >('none');
  
  const [selectedBank, setSelectedBank] = useState<{
    id: string;
    name: string;
    logo: string;
    code: string;
    fee: string;
  } | null>(null);

  const [selectedWallet, setSelectedWallet] = useState<{
    id: string;
    name: string;
    logo: string;
    fee: string;
  } | null>(null);

  // Bank guide tab: 'mbanking' | 'ibanking' | 'atm'
  const [guideTab, setGuideTab] = useState<'mbanking' | 'ibanking' | 'atm'>('mbanking');

  // Global & Custom Deposit Nominal state
  const [customNominal, setCustomNominal] = useState<number>(100000);
  const [customNominalInput, setCustomNominalInput] = useState<string>('100.000');

  // QRIS Payment state
  const [qrisAmount, setQrisAmount] = useState<number>(100000);
  const [qrisCustomInput, setQrisCustomInput] = useState<string>('100.000');
  const [qrisTx, setQrisTx] = useState<{
    txId: string;
    amount: number;
    createdAt: number;
    status: 'pending' | 'completed';
  } | null>(null);

  // Bank Jago Simulation state
  const [jagoAmount, setJagoAmount] = useState<number>(100000);
  const [jagoAmountInput, setJagoAmountInput] = useState<string>('100.000');
  const [jagoBalance, setJagoBalance] = useState<number>(15000000);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Bank Guide Custom Nominal state
  const [bankGuideAmount, setBankGuideAmount] = useState<number>(100000);
  const [bankGuideInput, setBankGuideInput] = useState<string>('100.000');

  // Wallet Guide Custom Nominal state
  const [walletGuideAmount, setWalletGuideAmount] = useState<number>(100000);
  const [walletGuideInput, setWalletGuideInput] = useState<string>('100.000');

  // Transaction history
  const [txList, setTxList] = useState<any[]>(() => getLocalTransactions(activeUid));

  // Format number to IDR string with dots (e.g. 100000 -> "100.000")
  const formatNumberInput = (num: number) => {
    return num > 0 ? num.toLocaleString('id-ID') : '';
  };

  // Parse raw text input to number
  const parseNumberInput = (val: string): number => {
    const cleanStr = val.replace(/[^0-9]/g, '');
    return cleanStr ? parseInt(cleanStr, 10) : 0;
  };

  // Sync global nominal helper
  const handleSetGlobalNominal = (val: number) => {
    const valid = Math.max(0, val);
    setCustomNominal(valid);
    setCustomNominalInput(formatNumberInput(valid));
    setQrisAmount(valid || 10000);
    setQrisCustomInput(formatNumberInput(valid || 10000));
    setJagoAmount(valid || 10000);
    setJagoAmountInput(formatNumberInput(valid || 10000));
    setBankGuideAmount(valid || 10000);
    setBankGuideInput(formatNumberInput(valid || 10000));
    setWalletGuideAmount(valid || 10000);
    setWalletGuideInput(formatNumberInput(valid || 10000));
  };

  // Listen to local state updates
  useEffect(() => {
    const handleBal = (e: any) => {
      if (e.detail?.uid === activeUid && typeof e.detail?.balance === 'number') {
        setBalance(e.detail.balance);
      }
    };
    const handleTxs = (e: any) => {
      if (e.detail?.uid === activeUid && Array.isArray(e.detail?.transactions)) {
        setTxList(e.detail.transactions);
      }
    };
    window.addEventListener('garuda_balance_changed' as any, handleBal);
    window.addEventListener('garuda_txs_changed' as any, handleTxs);
    return () => {
      window.removeEventListener('garuda_balance_changed' as any, handleBal);
      window.removeEventListener('garuda_txs_changed' as any, handleTxs);
    };
  }, [activeUid]);

  // Listen to user balance & transaction history from Firebase
  useEffect(() => {
    if (!activeUid || activeUid === 'demo_user' || !auth.currentUser) return;
    const balRef = ref(db, `users/${activeUid}/balance`);
    const unsubBal = onValue(
      balRef, 
      (snap) => {
        if (snap.exists()) {
          const val = snap.val();
          const numVal = typeof val === 'number' ? val : Number(val) || 0;
          setBalance(numVal);
          setLocalBalance(activeUid, numVal);
        }
      },
      (err) => {
        console.warn('[DepositPage] balRef notice:', err.message);
      }
    );

    const txRef = ref(db, `users/${activeUid}/transactions`);
    const unsubTx = onValue(
      txRef, 
      (snap) => {
        if (snap.exists()) {
          const data = snap.val();
          const list = Object.entries(data).map(([k, v]: [string, any]) => ({
            ...v,
            id: v?.transactionId || k
          }));
          list.sort((a, b) => (b.createdAt || b.timestamp || 0) - (a.createdAt || a.timestamp || 0));
          setTxList(list);
        }
      },
      (err) => {
        console.warn('[DepositPage] txRef notice:', err.message);
      }
    );

    return () => {
      try {
        unsubBal();
      } catch {}
      try {
        unsubTx();
      } catch {}
    };
  }, [activeUid]);

  // Real-time listener for incoming QRIS deposit settlement
  useEffect(() => {
    if (!qrisTx?.txId || qrisTx.status === 'completed' || !auth.currentUser) return;

    const qrisRef = ref(db, `depositTransactions/${qrisTx.txId}`);
    const unsub = onValue(
      qrisRef, 
      async (snap) => {
        if (snap.exists()) {
          const data = snap.val();
          if (data.status === 'completed' || data.status === 'sukses' || data.status === 'success') {
            const amt = Number(data.amount) || qrisTx.amount;
            if (!data.credited) {
              await creditDepositToUser(activeUid, qrisTx.txId, amt, {
                description: `Deposit QRIS Projek 2 - Rp ${amt.toLocaleString('id-ID')}`,
                source: 'QRIS National Standard'
              });
            }
            setQrisTx(prev => prev ? { ...prev, status: 'completed' } : null);
          }
        }
      },
      (err) => {
        console.warn('[DepositPage] qrisRef notice:', err.message);
      }
    );

    return () => {
      try {
        unsub();
      } catch {}
    };
  }, [qrisTx?.txId, qrisTx?.status, activeUid]);

  const handleCopyRdn = () => {
    navigator.clipboard.writeText(rdnNumber);
    setCopiedRdn(true);
    setTimeout(() => setCopiedRdn(false), 2000);
  };

  // Generate new QRIS Transaction
  const handleOpenQRIS = async (presetAmount?: number) => {
    const amt = presetAmount || (qrisCustomInput ? Number(qrisCustomInput) : qrisAmount) || 100000;
    const randomSuffix = Math.floor(Math.random() * 900) + 100;
    const uniqueTxId = `QRIS-${Date.now()}-${randomSuffix}`;

    const newTx = {
      txId: uniqueTxId,
      amount: amt,
      createdAt: Date.now(),
      status: 'pending' as const
    };

    try {
      await set(ref(db, `depositTransactions/${uniqueTxId}`), {
        transactionId: uniqueTxId,
        receiverUid: activeUid,
        amount: amt,
        type: 'deposit',
        source: 'QRIS_PROJEK_2',
        status: 'pending',
        createdAt: Date.now()
      }).catch(() => {});
    } catch {
      // Ignored
    }

    setQrisTx(newTx);
    setActiveModal('qris');
  };

  // Process & Confirm Instant QRIS Payment to Real Balance
  const handleConfirmQRISPayment = async () => {
    if (!qrisTx || isProcessing) return;
    setIsProcessing(true);

    try {
      const credited = await creditDepositToUser(
        activeUid,
        qrisTx.txId,
        qrisTx.amount,
        {
          description: `Deposit QRIS Masuk ke Saldo RDN - Rp ${qrisTx.amount.toLocaleString('id-ID')}`,
          source: 'QRIS National Standard'
        }
      );

      if (credited) {
        setQrisTx(prev => prev ? { ...prev, status: 'completed' } : null);
        setSuccessMessage(`Setoran QRIS sebesar Rp ${qrisTx.amount.toLocaleString('id-ID')} berhasil masuk ke Saldo Kas RDN Asli Anda!`);
        setTimeout(() => {
          setActiveModal('none');
          setSuccessMessage(null);
        }, 2000);
      }
    } catch {
      // Handled gracefully
    } finally {
      setIsProcessing(false);
    }
  };

  // Process & Confirm Bank Jago / Transfer Instant Settlement to Real Balance
  const handleConfirmTransferSuccess = async (bankName: string, amount: number) => {
    if (isProcessing) return;
    setIsProcessing(true);

    const txId = `DEP-${bankName.toUpperCase().replace(/\s+/g, '_')}-${Date.now()}`;
    try {
      const credited = await creditDepositToUser(
        activeUid,
        txId,
        amount,
        {
          description: `Deposit RDN Masuk via ${bankName} - Rp ${amount.toLocaleString('id-ID')}`,
          source: bankName
        }
      );

      if (credited) {
        setSuccessMessage(`Setoran via ${bankName} sebesar Rp ${amount.toLocaleString('id-ID')} berhasil masuk ke Saldo Kas RDN Asli Anda!`);
        setTimeout(() => {
          setActiveModal('none');
          setSuccessMessage(null);
        }, 1800);
      }
    } catch {
      // Handled gracefully
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#F8FAFC] select-none relative overflow-hidden font-sans">
      {/* 1. TOP NAVIGATION BAR */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4 bg-white border-b border-gray-100 sticky top-0 z-30">
        <button 
          onClick={onBack} 
          className="p-1 -ml-1 text-gray-700 hover:text-black active:scale-95 transition-transform cursor-pointer"
          title="Kembali"
        >
          <ChevronLeft className="h-6 w-6" strokeWidth={2} />
        </button>

        <h1 className="text-base font-bold text-gray-900 tracking-tight">
          Deposit
        </h1>

        <div className="flex items-center gap-1.5 -mr-1">
          <button 
            onClick={() => setActiveModal('history')} 
            className="p-2 text-gray-600 hover:text-gray-900 active:scale-95 transition-transform rounded-full hover:bg-gray-100 cursor-pointer"
            title="Riwayat Deposit"
          >
            <History className="h-5 w-5" strokeWidth={1.8} />
          </button>
          <button 
            onClick={() => setActiveModal('help')} 
            className="p-2 text-gray-600 hover:text-gray-900 active:scale-95 transition-transform rounded-full hover:bg-gray-100 cursor-pointer"
            title="Bantuan & CS"
          >
            <Headphones className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {/* MAIN SCROLLABLE CONTENT */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-16">
        
        {/* REAL ACTIVE BALANCE CARD */}
        <div className="mx-4 mt-3 mb-2 p-4 bg-gradient-to-br from-[#0c1626] via-[#122038] to-[#182a4a] text-white rounded-2xl shadow-sm border border-slate-700/60">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-200">
              <ShieldCheck className="w-4 h-4 text-[#00B26A]" />
              <span>Saldo Kas RDN Asli</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#00B26A] animate-pulse" />
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/30">
                REAL-TIME LIVE
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between">
            <div className="text-2xl font-black font-mono tracking-tight text-white">
              Rp {balance.toLocaleString('id-ID')}
            </div>
            <span className="text-xs text-slate-400 font-mono">IDR (Trading Cash)</span>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-700/60 flex items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1">
              <span>Kustodian:</span>
              <strong className="text-white">Bank Jago RDN</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">No. Rekening:</span>
              <strong className="font-mono text-emerald-400">{rdnNumber}</strong>
            </div>
          </div>
        </div>
        
        {/* ======================================================== */}
        {/* SECTION 1: RDN DETAILS                                    */}
        {/* ======================================================== */}
        <div className="p-4 bg-white border-b border-gray-100">
          <h2 className="text-[13px] font-bold text-gray-900 tracking-tight mb-2.5">
            RDN Details
          </h2>

          {/* RDN Card */}
          <div className="p-4 rounded-2xl border border-gray-100/90 bg-white shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Bank Jago Logo */}
              <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 shadow-2xs">
                <img src={LOGO_JAGO} alt="Bank Jago" className="w-full h-full object-cover" />
              </div>

              <div className="flex flex-col">
                <span className="text-[12px] font-bold text-gray-900 leading-snug tracking-tight">
                  {uppercaseName}
                </span>
                <span className="text-[14px] font-extrabold text-gray-900 font-mono tracking-wide mt-0.5">
                  {rdnNumber}
                </span>
              </div>
            </div>

            {/* Copy Button */}
            <button
              onClick={handleCopyRdn}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 flex items-center gap-1 cursor-pointer",
                copiedRdn 
                  ? "bg-emerald-100 text-emerald-700" 
                  : "bg-emerald-50/80 hover:bg-emerald-100/80 text-[#00AA5B]"
              )}
            >
              {copiedRdn ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Tersalin</span>
                </>
              ) : (
                <span>Copy</span>
              )}
            </button>
          </div>

          {/* Keterangan Deposit RDN Link */}
          <div 
            onClick={() => setActiveModal('rdn_info')}
            className="mt-2.5 p-3.5 rounded-xl border border-gray-100 bg-white hover:bg-gray-50/80 active:bg-gray-100 transition-colors flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2.5 text-gray-700">
              <div className="w-5 h-5 rounded-full border border-gray-300 flex items-center justify-center text-gray-500 shrink-0">
                <Info className="w-3.5 h-3.5 stroke-[2.5]" />
              </div>
              <span className="text-xs font-bold text-gray-800">Keterangan Deposit RDN</span>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
        </div>

        {/* ======================================================== */}
        {/* SECTION 1.5: CUSTOM NOMINAL DEPOSIT INPUT WIDGET        */}
        {/* ======================================================== */}
        <div className="mt-3 p-4 bg-white border-y border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-bold text-gray-900 tracking-tight">
                  Nominal Deposit
                </h2>
                <span className="bg-emerald-50 text-[#00AA5B] text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                  Kustom Sesuai Pilihan
                </span>
              </div>
              <p className="text-[12px] text-gray-400 font-medium mt-0.5">
                Ketik nominal atau pilih cepat jumlah deposit kamu
              </p>
            </div>
          </div>

          {/* Custom Input Field */}
          <div className="relative mt-2">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-black text-base">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={customNominalInput}
              onChange={(e) => {
                const raw = e.target.value;
                const num = parseNumberInput(raw);
                setCustomNominal(num);
                setCustomNominalInput(formatNumberInput(num));
                setQrisAmount(num || 10000);
                setQrisCustomInput(formatNumberInput(num || 10000));
                setJagoAmount(num || 10000);
                setJagoAmountInput(formatNumberInput(num || 10000));
                setBankGuideAmount(num || 10000);
                setBankGuideInput(formatNumberInput(num || 10000));
                setWalletGuideAmount(num || 10000);
                setWalletGuideInput(formatNumberInput(num || 10000));
              }}
              placeholder="0"
              className="w-full pl-12 pr-16 py-3.5 bg-gray-50/80 border-2 border-emerald-100 rounded-2xl text-lg font-extrabold text-gray-900 focus:outline-none focus:border-[#00AA5B] focus:bg-white transition-all shadow-inner font-mono"
            />
            {customNominal > 0 && (
              <button
                onClick={() => handleSetGlobalNominal(0)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-200 transition-colors"
                title="Hapus nominal"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Preset Nominal Chips */}
          <div className="mt-3">
            <p className="text-[11px] font-bold text-gray-500 mb-1.5">Pilihan Nominal Cepat:</p>
            <div className="grid grid-cols-4 gap-1.5">
              {[50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000].map((amt) => (
                <button
                  key={amt}
                  onClick={() => handleSetGlobalNominal(amt)}
                  className={cn(
                    "py-2 px-1 rounded-xl text-[11px] font-bold border transition-all active:scale-95 text-center cursor-pointer",
                    customNominal === amt
                      ? "bg-[#00AA5B] text-white border-[#00AA5B] shadow-xs"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-emerald-50 hover:border-emerald-200 hover:text-[#00AA5B]"
                  )}
                >
                  {amt >= 1000000 ? `Rp ${amt / 1000000} Jt` : `Rp ${amt / 1000} Rb`}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Increment buttons */}
          <div className="flex items-center gap-1.5 mt-2 overflow-x-auto no-scrollbar pb-1">
            {[50000, 100000, 500000, 1000000].map((inc) => (
              <button
                key={`inc-${inc}`}
                onClick={() => handleSetGlobalNominal((customNominal || 0) + inc)}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 text-[10.5px] font-bold border border-emerald-200/70 hover:bg-emerald-100 shrink-0 cursor-pointer active:scale-95 transition-all"
              >
                +{inc >= 1000000 ? `${inc / 1000000} Jt` : `${inc / 1000} Rb`}
              </button>
            ))}
          </div>
        </div>

        {/* ======================================================== */}
        {/* SECTION 2: BANK TRANSFER                                 */}
        {/* ======================================================== */}
        <div className="mt-3 p-4 bg-white border-y border-gray-100">
          <div>
            <h2 className="text-[14px] font-bold text-gray-900 tracking-tight">
              Bank Transfer
            </h2>
            <p className="text-[12px] text-gray-400 font-medium mt-0.5">
              Transfer dari berbagai macam bank di Indonesia
            </p>
          </div>

          {/* Bank List */}
          <div className="divide-y divide-gray-100 mt-2">
            {/* 1. BCA */}
            <BankItem
              logo={LOGO_BCA}
              name="BCA"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'bca', name: 'BCA', logo: LOGO_BCA, code: '014', fee: 'Berlaku biaya transfer (Rp 2.500 BI-FAST / Rp 6.500 Realtime)' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />

            {/* 2. Jago */}
            <BankItem
              logo={LOGO_JAGO}
              name="Jago"
              feeText="Gratis biaya transfer"
              isFreeFee={true}
              onClick={() => {
                setSelectedBank({ id: 'jago', name: 'Bank Jago', logo: LOGO_JAGO, code: '542', fee: 'Gratis 100%' });
                const targetAmt = customNominal || 100000;
                setJagoAmount(targetAmt);
                setJagoAmountInput(formatNumberInput(targetAmt));
                setActiveModal('jago_sim');
              }}
            />

            {/* 3. BRI */}
            <BankItem
              logo={LOGO_BRI}
              name="BRI"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'bri', name: 'BRI', logo: LOGO_BRI, code: '002', fee: 'Berlaku biaya transfer' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />

            {/* 4. BNI */}
            <BankItem
              logo={LOGO_BNI}
              name="BNI"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'bni', name: 'BNI', logo: LOGO_BNI, code: '009', fee: 'Berlaku biaya transfer' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />

            {/* 5. Mandiri */}
            <BankItem
              logo={LOGO_MANDIRI}
              name="Mandiri"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'mandiri', name: 'Mandiri', logo: LOGO_MANDIRI, code: '008', fee: 'Berlaku biaya transfer' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />

            {/* 6. BSI (Bank Syariah Indonesia) */}
            <BankItem
              logo={LOGO_BSI}
              name="BSI (Bank Syariah Indonesia)"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'bsi', name: 'BSI', logo: LOGO_BSI, code: '451', fee: 'Berlaku biaya transfer' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />

            {/* 7. CIMB Niaga */}
            <BankItem
              logo={LOGO_CIMB}
              name="CIMB Niaga"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'cimb', name: 'CIMB Niaga', logo: LOGO_CIMB, code: '022', fee: 'Berlaku biaya transfer' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />

            {/* 8. Bank Permata */}
            <BankItem
              logo={LOGO_PERMATA}
              name="Permata Bank"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'permata', name: 'Permata Bank', logo: LOGO_PERMATA, code: '013', fee: 'Berlaku biaya transfer' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />

            {/* 9. Transfer dari Bank Lain */}
            <BankItem
              logo={LOGO_BANK_LAIN}
              name="Transfer dari Bank Lain"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedBank({ id: 'other', name: 'Bank Lainnya', logo: LOGO_BANK_LAIN, code: '542', fee: 'Berlaku biaya transfer antar bank' });
                const targetAmt = customNominal || 100000;
                setBankGuideAmount(targetAmt);
                setBankGuideInput(formatNumberInput(targetAmt));
                setActiveModal('bank_guide');
              }}
            />
          </div>
        </div>

        {/* ======================================================== */}
        {/* SECTION 3: DIGITAL WALLET & QRIS (REPLACES OVO)          */}
        {/* ======================================================== */}
        <div className="mt-3 p-4 bg-white border-y border-gray-100">
          <div>
            <h2 className="text-[14px] font-bold text-gray-900 tracking-tight">
              Digital Wallet
            </h2>
            <p className="text-[12px] text-gray-400 font-medium mt-0.5">
              Transfer dari berbagai digital wallet dengan mudah
            </p>
          </div>

          <div className="divide-y divide-gray-100 mt-2">
            {/* 1. GoPay */}
            <BankItem
              logo={LOGO_GOPAY}
              name="GoPay"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedWallet({ id: 'gopay', name: 'GoPay', logo: LOGO_GOPAY, fee: 'Rp 2.500 via Transfer Bank Jago' });
                const targetAmt = customNominal || 100000;
                setWalletGuideAmount(targetAmt);
                setWalletGuideInput(formatNumberInput(targetAmt));
                setActiveModal('wallet_guide');
              }}
            />

            {/* 2. DANA */}
            <BankItem
              logo={LOGO_DANA}
              name="DANA"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedWallet({ id: 'dana', name: 'DANA', logo: LOGO_DANA, fee: 'Rp 2.500 via Kirim Saldo Bank Jago' });
                const targetAmt = customNominal || 100000;
                setWalletGuideAmount(targetAmt);
                setWalletGuideInput(formatNumberInput(targetAmt));
                setActiveModal('wallet_guide');
              }}
            />

            {/* 3. ShopeePay */}
            <BankItem
              logo={LOGO_SHOPEEPAY}
              name="ShopeePay"
              feeText="Berlaku biaya transfer"
              onClick={() => {
                setSelectedWallet({ id: 'shopeepay', name: 'ShopeePay', logo: LOGO_SHOPEEPAY, fee: 'Rp 2.500 via Transfer Bank' });
                const targetAmt = customNominal || 100000;
                setWalletGuideAmount(targetAmt);
                setWalletGuideInput(formatNumberInput(targetAmt));
                setActiveModal('wallet_guide');
              }}
            />

            {/* 3. QRIS (REPLACES OVO FOR PROJEK 2 AS REQUESTED) */}
            <div
              onClick={() => handleOpenQRIS(customNominal || 100000)}
              className="py-3.5 flex items-center justify-between hover:bg-emerald-50/40 active:bg-emerald-50 rounded-xl px-1.5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-white border border-red-100 p-0.5 shadow-2xs group-hover:scale-105 transition-transform">
                  <img src={LOGO_QRIS} alt="QRIS" className="w-full h-full object-contain" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-bold text-gray-900 group-hover:text-[#00AA5B] transition-colors">
                      QRIS
                    </span>
                    <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded font-mono uppercase tracking-wider">
                      Projek 2
                    </span>
                    <span className="bg-emerald-50 text-[#00AA5B] text-[9px] font-bold px-1.5 py-0.2 rounded border border-emerald-200/60">
                      Instan
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Scan dari BCA, Mandiri, BRI, GoPay, OVO, Dana, dll
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#00AA5B] font-mono">
                  Rp {(customNominal || 100000).toLocaleString('id-ID')}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#00AA5B] group-hover:translate-x-0.5 transition-all" />
              </div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* SECTION 4: CRYPTO ASSET WALLET ADDRESSES                 */}
        {/* ======================================================== */}
        <div className="mt-3 p-4 bg-white border-y border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-[14px] font-bold text-gray-900 tracking-tight">
                Deposit Aset Crypto
              </h2>
              <p className="text-[12px] text-gray-400 font-medium mt-0.5">
                Terima BTC, ETH, USDT, SOL &amp; 15+ koin lainnya ke alamat pribadi Anda
              </p>
            </div>
          </div>

          <div
            onClick={() => setShowCryptoWallets(true)}
            className="mt-2 p-3.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/40 hover:bg-emerald-50 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#00AA5B] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[13.5px] font-bold text-gray-900 group-hover:text-[#00AA5B] transition-colors">
                    Lihat Alamat Wallet Crypto Saya
                  </span>
                  <span className="bg-[#00AA5B] text-white text-[9px] font-bold px-1.5 py-0.2 rounded">
                    Multi-Chain
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Salin alamat wallet atau scan QR Code jaringan (SegWit, ERC-20, TRC-20, SPL)
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#00AA5B] shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Security & Regulatory Notice Footer */}
        <div className="p-6 text-center text-gray-400 space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Terdaftar &amp; Diawasi OJK dan Bank Indonesia</span>
          </div>
          <p className="text-[10px] text-gray-400 max-w-xs mx-auto">
            Seluruh transaksi deposit diproses secara real-time ke Rekening Dana Nasabah (RDN) resmi berlisensi.
          </p>
        </div>
      </div>

      {showCryptoWallets && (
        <CryptoWalletAddressModal onClose={() => setShowCryptoWallets(false)} />
      )}

      {/* ======================================================== */}
      {/* MODAL 1: QRIS PAYMENT (PROJEK 2)                         */}
      {/* ======================================================== */}
      {activeModal === 'qris' && qrisTx && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-red-50 to-white">
              <div className="flex items-center gap-2">
                <img src={LOGO_QRIS} alt="QRIS" className="w-7 h-7 object-contain" />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">QRIS Pembayaran</h3>
                  <p className="text-[10px] text-red-600 font-semibold">Standar Nasional Bank Indonesia</p>
                </div>
              </div>
              <button 
                onClick={() => { setActiveModal('none'); setSuccessMessage(null); }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto no-scrollbar space-y-4">
              {qrisTx.status === 'completed' ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 text-[#00AA5B] rounded-full flex items-center justify-center mx-auto animate-bounce">
                    <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-gray-900">Pembayaran Berhasil!</h4>
                    <p className="text-xs text-gray-500 mt-1">Saldo RDN kamu telah bertambah</p>
                    <p className="text-xl font-extrabold text-[#00AA5B] mt-2">
                      +Rp {qrisTx.amount.toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl text-left text-xs text-gray-600 space-y-1 font-mono">
                    <div className="flex justify-between"><span>No. Referensi:</span><span className="font-bold text-gray-900">{qrisTx.txId}</span></div>
                    <div className="flex justify-between"><span>Tujuan:</span><span className="font-bold text-gray-900">RDN BANK JAGO</span></div>
                    <div className="flex justify-between"><span>Status:</span><span className="font-bold text-emerald-600">BERHASIL / LUNAS</span></div>
                  </div>
                  <button
                    onClick={() => { setActiveModal('none'); setSuccessMessage(null); if (onSuccess) onSuccess(); }}
                    className="w-full py-3.5 bg-[#00AA5B] hover:bg-[#00924E] text-white font-extrabold rounded-2xl shadow-md transition-colors cursor-pointer"
                  >
                    Selesai &amp; Cek Saldo
                  </button>
                </div>
              ) : (
                <>
                  {/* Custom Nominal Input in QRIS */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11.5px] font-bold text-gray-800">
                        Nominal QRIS Sesuai Keinginan:
                      </label>
                      <span className="text-[10px] text-red-500 font-semibold font-mono">Bebas Nominal</span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={qrisCustomInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = parseNumberInput(val);
                          setQrisCustomInput(formatNumberInput(num));
                          setQrisAmount(num);
                          setQrisTx(prev => prev ? { ...prev, amount: num } : null);
                        }}
                        placeholder="0"
                        className="w-full pl-10 pr-3 py-2 text-base font-extrabold text-gray-900 border-2 border-red-100 rounded-xl focus:outline-none focus:border-red-500 bg-red-50/20 font-mono"
                      />
                    </div>
                  </div>

                  {/* Preset Nominal Quick Chips */}
                  <div>
                    <div className="grid grid-cols-4 gap-1">
                      {[50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000].map((amt) => (
                        <button
                          key={amt}
                          onClick={() => {
                            setQrisAmount(amt);
                            setQrisCustomInput(formatNumberInput(amt));
                            setQrisTx(prev => prev ? { ...prev, amount: amt } : null);
                          }}
                          className={cn(
                            "py-1.5 px-1 rounded-lg text-[10.5px] font-bold border transition-all active:scale-95 text-center cursor-pointer",
                            qrisTx.amount === amt 
                              ? "bg-red-500 text-white border-red-500 shadow-xs" 
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                          )}
                        >
                          {amt >= 1000000 ? `${amt / 1000000}Jt` : `${amt / 1000}K`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* QRIS Code Canvas Card */}
                  <div className="p-4 bg-white border-2 border-red-100 rounded-2xl shadow-inner text-center">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-3">
                      <div className="flex items-center gap-1.5">
                        <img src={LOGO_QRIS} alt="QRIS" className="w-5 h-5 object-contain" />
                        <span className="text-[11px] font-black tracking-wider text-gray-800">QRIS STANDAR</span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-mono">NMID: ID102026884129</span>
                    </div>

                    <div className="inline-block p-2 bg-white rounded-xl shadow-xs border border-gray-100">
                      <QRCodeSVG
                        value={`00020101021226590014ID.LINKAJA.WWW01189360091800000000000215${qrisTx.txId}520458125303360540${qrisTx.amount || 10000}5802ID5913DEWANGGA_RDN6007JAKARTA6304`}
                        size={180}
                        level="M"
                        includeMargin={true}
                      />
                    </div>

                    <p className="text-[11px] font-bold text-gray-700 mt-2">
                      {uppercaseName} - RDN BANK JAGO
                    </p>
                    <p className="text-lg font-black text-red-600 font-mono mt-0.5">
                      Rp {(qrisTx.amount || 0).toLocaleString('id-ID')}
                    </p>
                  </div>

                  {/* Status & Petunjuk Pembayaran */}
                  <div className="p-3 bg-red-50/70 border border-red-100 rounded-2xl space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-red-700 font-bold">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600"></span>
                      </span>
                      <span>Menunggu Pembayaran Masuk</span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                      Buka aplikasi m-Banking (BCA, Mandiri, BRI, BNI, Jago) atau e-wallet (GoPay, OVO, DANA, ShopeePay), lalu scan kode QR di atas. Saldo RDN kamu akan otomatis bertambah.
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      disabled={isProcessing || !qrisTx.amount}
                      onClick={handleConfirmQRISPayment}
                      className="w-full py-3 bg-[#00AA5B] hover:bg-[#00924E] text-white font-extrabold rounded-2xl shadow-xs transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-xs"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>{isProcessing ? 'Memproses Setoran...' : `Konfirmasi Pembayaran QRIS Masuk (Rp ${(qrisTx.amount || 0).toLocaleString('id-ID')})`}</span>
                    </button>

                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(qrisTx.amount.toString());
                        alert(`Nominal Rp ${qrisTx.amount.toLocaleString('id-ID')} berhasil disalin!`);
                      }}
                      className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-xs"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Nominal Rp {(qrisTx.amount || 0).toLocaleString('id-ID')}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: BANK JAGO DIRECT SIMULATOR                      */}
      {/* ======================================================== */}
      {activeModal === 'jago_sim' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-orange-100 bg-[#FFF5E6]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-2xs">
                  <img src={LOGO_JAGO} alt="Bank Jago" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Transfer via Bank Jago</h3>
                  <p className="text-[10px] text-orange-700 font-semibold">Gratis Biaya Admin 100%</p>
                </div>
              </div>
              <button 
                onClick={() => { setActiveModal('none'); setSuccessMessage(null); }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-orange-200/50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-[11px] font-medium">Rekening RDN Tujuan</p>
                  <p className="text-sm font-extrabold text-gray-900 font-mono mt-0.5">{rdnNumber}</p>
                  <p className="text-[11px] text-gray-600 font-bold">{uppercaseName}</p>
                </div>
                <button
                  onClick={handleCopyRdn}
                  className="px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-[10px] font-bold text-emerald-600 hover:bg-gray-50 cursor-pointer"
                >
                  {copiedRdn ? 'Tersalin' : 'Salin'}
                </button>
              </div>

              <div>
                <label className="text-[11.5px] font-bold text-gray-700 block mb-1">
                  Nominal Transfer Sesuai Keinginan:
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={jagoAmountInput}
                    onChange={(e) => {
                      const num = parseNumberInput(e.target.value);
                      setJagoAmount(num);
                      setJagoAmountInput(formatNumberInput(num));
                    }}
                    placeholder="0"
                    className="w-full pl-10 pr-3 py-2.5 text-base font-extrabold text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1">
                {[50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => {
                      setJagoAmount(amt);
                      setJagoAmountInput(formatNumberInput(amt));
                    }}
                    className={cn(
                      "py-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer",
                      jagoAmount === amt ? "bg-orange-500 text-white border-orange-500" : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    )}
                  >
                    {amt >= 1000000 ? `${amt / 1000000}Jt` : `${amt / 1000}K`}
                  </button>
                ))}
              </div>

              {successMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <div className="pt-2">
                <button
                  disabled={isProcessing || !jagoAmount}
                  onClick={() => handleConfirmTransferSuccess('Bank Jago', jagoAmount)}
                  className="w-full py-3.5 bg-[#FF8D00] hover:bg-[#E67E00] text-white font-extrabold rounded-2xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Landmark className="w-4 h-4" />
                  <span>{isProcessing ? 'Memproses Setoran...' : `Setor Rp ${(jagoAmount || 0).toLocaleString('id-ID')} ke Saldo RDN Asli`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: BANK TRANSFER GUIDE (BCA, BRI, BNI, Mandiri)     */}
      {/* ======================================================== */}
      {activeModal === 'bank_guide' && selectedBank && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-2xs">
                  <img src={selectedBank.logo} alt={selectedBank.name} className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Transfer via {selectedBank.name}</h3>
                  <p className="text-[10px] text-gray-400 font-medium">Petunjuk Pengiriman ke RDN</p>
                </div>
              </div>
              <button 
                onClick={() => { setActiveModal('none'); setSuccessMessage(null); }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto no-scrollbar space-y-4 text-xs">
              {/* Destination Card */}
              <div className="p-3.5 bg-gray-50/80 rounded-2xl border border-gray-100 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-[11px]">Bank Tujuan:</span>
                  <span className="font-bold text-gray-900">BANK JAGO (Kode: 542)</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-[11px]">Nama Rekening:</span>
                  <span className="font-bold text-gray-900">{uppercaseName}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-gray-200/60">
                  <div>
                    <span className="text-gray-400 text-[11px] block">No. Rekening RDN:</span>
                    <span className="text-sm font-black text-gray-900 font-mono">{rdnNumber}</span>
                  </div>
                  <button
                    onClick={handleCopyRdn}
                    className="px-3 py-1.5 bg-emerald-50 text-[#00AA5B] rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    {copiedRdn ? 'Tersalin' : 'Salin No. Rek'}
                  </button>
                </div>
              </div>

              {/* Custom Nominal Selector for Bank Guide */}
              <div>
                <label className="text-[11.5px] font-bold text-gray-700 block mb-1">
                  Nominal Rencana Transfer:
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={bankGuideInput}
                    onChange={(e) => {
                      const num = parseNumberInput(e.target.value);
                      setBankGuideAmount(num);
                      setBankGuideInput(formatNumberInput(num));
                    }}
                    placeholder="0"
                    className="w-full pl-10 pr-3 py-2 text-base font-extrabold text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00AA5B] font-mono bg-gray-50/50"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1 mt-1.5">
                  {[50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => {
                        setBankGuideAmount(amt);
                        setBankGuideInput(formatNumberInput(amt));
                      }}
                      className={cn(
                        "py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer",
                        bankGuideAmount === amt ? "bg-[#00AA5B] text-white border-[#00AA5B]" : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      )}
                    >
                      {amt >= 1000000 ? `${amt / 1000000}Jt` : `${amt / 1000}K`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transfer Steps Tabs */}
              <div className="flex border-b border-gray-100">
                {(['mbanking', 'ibanking', 'atm'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setGuideTab(tab)}
                    className={cn(
                      "flex-1 py-2 text-center text-xs font-bold transition-colors border-b-2 cursor-pointer",
                      guideTab === tab 
                        ? "border-[#00B26A] text-[#00B26A]" 
                        : "border-transparent text-gray-400 hover:text-gray-600"
                    )}
                  >
                    {tab === 'mbanking' ? 'm-Banking' : tab === 'ibanking' ? 'Internet' : 'ATM'}
                  </button>
                ))}
              </div>

              {/* Step list */}
              <ol className="list-decimal pl-4 space-y-2 text-gray-600 text-[11.5px] leading-relaxed">
                <li>Buka aplikasi <strong>{selectedBank.name}</strong> dan lakukan login.</li>
                <li>Pilih menu <strong>Transfer</strong> &gt; <strong>Transfer Antar Bank</strong> (atau BI-FAST).</li>
                <li>Pilih Bank Tujuan: <strong>Bank Jago (542)</strong>.</li>
                <li>Masukkan Nomor Rekening RDN kamu: <strong className="font-mono">{rdnNumber}</strong>.</li>
                <li>Masukkan nominal transfer: <strong className="text-emerald-700 font-mono">Rp {(bankGuideAmount || 0).toLocaleString('id-ID')}</strong> (atau nominal lain yang diinginkan).</li>
                <li>Pastikan nama penerima tertera <strong>{uppercaseName}</strong>.</li>
                <li>Konfirmasi transaksi dan masukkan PIN {selectedBank.name} kamu.</li>
              </ol>

              {successMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Confirm Transfer Button */}
              <button
                disabled={isProcessing || !bankGuideAmount}
                onClick={() => handleConfirmTransferSuccess(selectedBank.name, bankGuideAmount)}
                className="w-full py-3 bg-[#00AA5B] hover:bg-[#00924E] text-white font-extrabold rounded-2xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>{isProcessing ? 'Memverifikasi...' : `Konfirmasi Setor via ${selectedBank.name} (Rp ${(bankGuideAmount || 0).toLocaleString('id-ID')})`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 4: DIGITAL WALLET GUIDE (GoPay, ShopeePay)          */}
      {/* ======================================================== */}
      {activeModal === 'wallet_guide' && selectedWallet && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-2xs">
                  <img src={selectedWallet.logo} alt={selectedWallet.name} className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Transfer via {selectedWallet.name}</h3>
                  <p className="text-[10px] text-gray-400 font-medium">Kirim Saldo ke RDN Bank Jago</p>
                </div>
              </div>
              <button 
                onClick={() => { setActiveModal('none'); setSuccessMessage(null); }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-100 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-400 text-[11px]">Bank Penerima:</span>
                  <span className="font-bold text-gray-900">Bank Jago (542)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 text-[11px]">No. RDN:</span>
                  <span className="font-mono font-bold text-gray-900">{rdnNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 text-[11px]">Nama Akun:</span>
                  <span className="font-bold text-gray-900">{uppercaseName}</span>
                </div>
              </div>

              {/* Custom Nominal Selector for Wallet */}
              <div>
                <label className="text-[11.5px] font-bold text-gray-700 block mb-1">
                  Nominal Kirim Saldo:
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={walletGuideInput}
                    onChange={(e) => {
                      const num = parseNumberInput(e.target.value);
                      setWalletGuideAmount(num);
                      setWalletGuideInput(formatNumberInput(num));
                    }}
                    placeholder="0"
                    className="w-full pl-10 pr-3 py-2 text-base font-extrabold text-gray-900 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00AA5B] font-mono bg-gray-50/50"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1 mt-1.5">
                  {[25000, 50000, 100000, 250000, 500000, 1000000, 2500000, 5000000].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => {
                        setWalletGuideAmount(amt);
                        setWalletGuideInput(formatNumberInput(amt));
                      }}
                      className={cn(
                        "py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer",
                        walletGuideAmount === amt ? "bg-[#00AA5B] text-white border-[#00AA5B]" : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      )}
                    >
                      {amt >= 1000000 ? `${amt / 1000000}Jt` : `${amt / 1000}K`}
                    </button>
                  ))}
                </div>
              </div>

              <ol className="list-decimal pl-4 space-y-2 text-gray-600 text-[11.5px] leading-relaxed">
                <li>Buka aplikasi <strong>{selectedWallet.name}</strong>.</li>
                <li>Pilih menu <strong>Transfer / Kirim ke Rekening Bank</strong>.</li>
                <li>Pilih Bank Tujuan: <strong>Bank Jago</strong>.</li>
                <li>Ketik Nomor RDN: <strong>{rdnNumber}</strong>.</li>
                <li>Masukkan nominal yang ingin didepositkan: <strong className="text-emerald-700 font-mono">Rp {(walletGuideAmount || 0).toLocaleString('id-ID')}</strong>.</li>
                <li>Konfirmasi pengiriman. Saldo RDN kamu akan terisi otomatis.</li>
              </ol>

              {successMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <button
                disabled={isProcessing || !walletGuideAmount}
                onClick={() => handleConfirmTransferSuccess(selectedWallet.name, walletGuideAmount)}
                className="w-full py-3 bg-[#00AA5B] hover:bg-[#00924E] text-white font-extrabold rounded-2xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>{isProcessing ? 'Memproses...' : `Konfirmasi Setor ${selectedWallet.name} (Rp ${(walletGuideAmount || 0).toLocaleString('id-ID')})`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 5: KETERANGAN DEPOSIT RDN                           */}
      {/* ======================================================== */}
      {activeModal === 'rdn_info' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-[#00AA5B]" />
                <h3 className="text-sm font-bold text-gray-900">Keterangan Deposit RDN</h3>
              </div>
              <button 
                onClick={() => setActiveModal('none')}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5 text-xs text-gray-600 leading-relaxed">
              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-2xl">
                <h4 className="font-bold text-emerald-900 mb-1">Apa itu RDN?</h4>
                <p className="text-[11.5px] text-emerald-800">
                  RDN (Rekening Dana Nasabah) adalah rekening bank atas nama kamu pribadi di Bank Jago yang digunakan khusus untuk menampung dana transaksi jual beli saham.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 mb-1">Keamanan Dana Terjamin</h4>
                <p className="text-[11.5px] text-gray-500">
                  Dana tersimpan aman di bank kustodian resmi dan dilindungi oleh Lembaga Penjamin Simpanan (LPS).
                </p>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 mb-1">Waktu Proses</h4>
                <p className="text-[11.5px] text-gray-500">
                  Transfer via QRIS, Bank Jago, dan BI-FAST diproses secara <strong>real-time online (instan)</strong> 24 jam sehari, 7 hari seminggu.
                </p>
              </div>

              <button
                onClick={() => setActiveModal('none')}
                className="w-full py-3 bg-[#00AA5B] text-white font-bold rounded-xl mt-2"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 6: RIWAYAT TRANSAKSI / HISTORY                      */}
      {/* ======================================================== */}
      {activeModal === 'history' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-[#00AA5B]" />
                <h3 className="text-sm font-bold text-gray-900">Riwayat Transaksi Deposit</h3>
              </div>
              <button 
                onClick={() => setActiveModal('none')}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 flex-1 min-h-[200px]">
              {txList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-gray-400">
                  <Clock className="w-10 h-10 mb-2 stroke-1" />
                  <p className="text-xs font-medium">Belum ada riwayat deposit</p>
                </div>
              ) : (
                txList.map((tx, idx) => (
                  <div key={`dep-tx-${tx.id || idx}-${idx}`} className="p-3 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-gray-900">{tx.description || 'Deposit RDN'}</p>
                      <p className="text-[10px] text-gray-400">{tx.createdAt ? new Date(tx.createdAt).toLocaleString('id-ID') : 'Baru saja'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-extrabold text-[#00AA5B]">+Rp {Number(tx.amount || 0).toLocaleString('id-ID')}</p>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Sukses</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 7: BANTUAN & CS                                     */}
      {/* ======================================================== */}
      {activeModal === 'help' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-2">
                <Headphones className="w-5 h-5 text-[#00AA5B]" />
                <h3 className="text-sm font-bold text-gray-900">Pusat Bantuan Deposit</h3>
              </div>
              <button 
                onClick={() => setActiveModal('none')}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between cursor-pointer hover:bg-emerald-50">
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4 text-[#00AA5B]" />
                  <div>
                    <p className="font-bold text-gray-900">Live Chat Support 24/7</p>
                    <p className="text-[10px] text-gray-400">Respon dalam &lt; 2 menit</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between cursor-pointer hover:bg-emerald-50">
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="w-4 h-4 text-[#00AA5B]" />
                  <div>
                    <p className="font-bold text-gray-900">Call Center RDN</p>
                    <p className="text-[10px] text-gray-400">1500-123 (Bebas Pulsa)</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>

              <button
                onClick={() => setActiveModal('none')}
                className="w-full py-3 bg-[#00AA5B] text-white font-bold rounded-xl mt-2"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Reusable Bank / Wallet List Item component
function BankItem({
  logo,
  name,
  feeText,
  isFreeFee = false,
  onClick
}: {
  logo: string;
  name: string;
  feeText: string;
  isFreeFee?: boolean;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="py-3 flex items-center justify-between hover:bg-gray-50/80 active:bg-gray-100 rounded-xl px-1.5 transition-colors cursor-pointer group"
    >
      <div className="flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 shadow-2xs group-hover:scale-105 transition-transform bg-gray-50 flex items-center justify-center">
          <img src={logo} alt={name} className="w-full h-full object-cover" />
        </div>
        <div>
          <span className="text-[14px] font-bold text-gray-900 group-hover:text-[#00AA5B] transition-colors">
            {name}
          </span>
          <p className={cn("text-[11px] mt-0.5", isFreeFee ? "text-[#00AA5B] font-semibold" : "text-gray-400")}>
            {feeText}
          </p>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-700 group-hover:translate-x-0.5 transition-all" />
    </div>
  );
}
