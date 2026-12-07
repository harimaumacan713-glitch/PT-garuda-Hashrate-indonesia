import React, { useState } from 'react';
import { 
  ChevronLeft, History, Headphones, ChevronRight, Info, Landmark, 
  ArrowRightLeft, ShieldCheck, Bell, ExternalLink, AlertCircle, 
  CheckCircle, Volume2, Settings, Smartphone, RefreshCw, Copy, Check, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { useNotification } from '../contexts/NotificationContext';
import { db, firestore, auth } from '../lib/firebase';
import { ref, get, set, onValue, serverTimestamp, runTransaction, push } from 'firebase/database';
import { doc, setDoc, serverTimestamp as firestoreServerTimestamp, increment } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { 
  LOGO_JAGO, LOGO_BCA, LOGO_BRI, LOGO_BNI, LOGO_MANDIRI, 
  LOGO_BSI, LOGO_CIMB, LOGO_PERMATA, LOGO_BANK_LAIN 
} from '../lib/depositLogos';
import { getLocalBalance, setLocalBalance, getLocalTransactions, addLocalTransaction } from '../lib/depositManager';
import { sendWithdrawalToBankJago, checkBankJagoLiveBalance, BANK_JAGO_CONFIG } from '../lib/bankJagoService';

type WithdrawPageProps = {
  onBack: () => void;
};

export function WithdrawPage({ onBack }: WithdrawPageProps) {
  const { user } = useAuth();
  const { showPushNotification, permissionStatus, requestNotificationPermission } = useNotification();
  const activeUid = user?.uid || 'demo_user';
  const [amount, setAmount] = useState('');
  const [withdrawAll, setWithdrawAll] = useState(false);
  const [step, setStep] = useState<'input' | 'confirm' | 'process'>('input');
  const [withdrawableBalance, setWithdrawableBalance] = useState<number>(() => getLocalBalance(activeUid));
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Transfer destination type: 'project2' (default) or 'bank'
  const [withdrawDestination, setWithdrawDestination] = useState<'project2' | 'bank'>('project2');

  // Bank account state with local persistence fallback
  const [bankAccount, setBankAccount] = useState(() => {
    try {
      const saved = localStorage.getItem(`garuda_bank_${activeUid}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      bankName: 'JAGO',
      accountNumber: '103653847791',
      accountHolder: 'DEWANGGA MILIARDER'
    };
  });
  const [showEditBank, setShowEditBank] = useState(false);
  const [editBankName, setEditBankName] = useState('JAGO');
  const [editAccNum, setEditAccNum] = useState('');
  const [editAccHolder, setEditAccHolder] = useState('');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>(() => {
    return getLocalTransactions(activeUid).filter(
      (tx) => tx.type === 'withdraw' || tx.type === 'withdrawal' || tx.type === 'withdraw_project2'
    );
  });
  const [showPermissionGuideModal, setShowPermissionGuideModal] = useState(false);
  const [isRequestingPerm, setIsRequestingPerm] = useState(false);

  // Bank Jago Live Database Status & Realtime Balance
  const [jagoLiveBalance, setJagoLiveBalance] = useState<number | null>(null);
  const [isCheckingJago, setIsCheckingJago] = useState<boolean>(false);
  const [lastJagoCheckTime, setLastJagoCheckTime] = useState<number>(Date.now());
  const [showPromptModal, setShowPromptModal] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [lastWithdrawResult, setLastWithdrawResult] = useState<{ id: string; amount: number; newJagoBalance?: number } | null>(null);

  // Fetch live balance from Bank Jago Firestore
  const fetchJagoStatus = React.useCallback(async () => {
    setIsCheckingJago(true);
    try {
      const res = await checkBankJagoLiveBalance();
      if (res.connected) {
        setJagoLiveBalance(res.saldo);
        setLastJagoCheckTime(Date.now());
      }
    } finally {
      setIsCheckingJago(false);
    }
  }, []);

  // Poll live Bank Jago Firestore balance periodically
  React.useEffect(() => {
    fetchJagoStatus();
    const interval = setInterval(fetchJagoStatus, 10000);
    return () => clearInterval(interval);
  }, [fetchJagoStatus]);

  const handleEnableNotification = async () => {
    setIsRequestingPerm(true);
    try {
      const result = await requestNotificationPermission();
      if (result === 'granted') {
        showPushNotification({
          title: 'Penarikan Berhasil',
          message: 'Notifikasi HP berhasil aktif! Anda akan menerima update transaksi langsung di status bar.',
          type: 'withdraw',
          amount: 500000,
          destination: 'Bank Jago'
        });
      } else {
        // If not granted (iframe restriction, denied, or prompt not shown), open guide modal
        setShowPermissionGuideModal(true);
      }
    } catch (e) {
      setShowPermissionGuideModal(true);
    } finally {
      setIsRequestingPerm(false);
    }
  };

  // Helper to get official bank logo based on bank name
  const getOfficialBankLogo = (name: string) => {
    const n = (name || '').toUpperCase();
    if (n.includes('BCA')) return LOGO_BCA;
    if (n.includes('JAGO')) return LOGO_JAGO;
    if (n.includes('BRI')) return LOGO_BRI;
    if (n.includes('BNI')) return LOGO_BNI;
    if (n.includes('MANDIRI')) return LOGO_MANDIRI;
    if (n.includes('BSI') || n.includes('SYARIAH')) return LOGO_BSI;
    if (n.includes('CIMB')) return LOGO_CIMB;
    if (n.includes('PERMATA')) return LOGO_PERMATA;
    return LOGO_BANK_LAIN;
  };

  // Listen to local balance & transaction events
  React.useEffect(() => {
    const handleBal = (e: any) => {
      if (e.detail?.uid === activeUid && typeof e.detail?.balance === 'number') {
        setWithdrawableBalance(e.detail.balance);
      }
    };
    const handleTxs = (e: any) => {
      if (e.detail?.uid === activeUid && Array.isArray(e.detail?.transactions)) {
        const withdrawTxs = e.detail.transactions.filter(
          (tx: any) => tx.type === 'withdraw' || tx.type === 'withdrawal' || tx.type === 'withdraw_project2'
        );
        setHistoryList(withdrawTxs);
      }
    };
    window.addEventListener('garuda_balance_changed' as any, handleBal);
    window.addEventListener('garuda_txs_changed' as any, handleTxs);
    return () => {
      window.removeEventListener('garuda_balance_changed' as any, handleBal);
      window.removeEventListener('garuda_txs_changed' as any, handleTxs);
    };
  }, [activeUid]);

  React.useEffect(() => {
    if (!activeUid || activeUid === 'demo_user' || !auth.currentUser) return;

    // 1. Fetch balance in realtime
    const balanceRef = ref(db, `users/${activeUid}/balance`);
    const unsubscribeBal = onValue(
      balanceRef, 
      (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          const numVal = typeof val === 'number' ? val : Number(val) || 0;
          setWithdrawableBalance(numVal);
          setLocalBalance(activeUid, numVal);
        } else {
          const initialBalance = getLocalBalance(activeUid);
          set(balanceRef, initialBalance).catch((err) => console.warn('[WithdrawPage] balance init notice:', err.message));
          setWithdrawableBalance(initialBalance);
        }
      },
      (err) => {
        console.warn('[WithdrawPage] balanceRef notice:', err.message);
      }
    );

    // 2. Fetch or initialize Bank Account
    const bankRef = ref(db, `users/${activeUid}/bankAccount`);
    get(bankRef).then((snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setBankAccount(data);
        try {
          localStorage.setItem(`garuda_bank_${activeUid}`, JSON.stringify(data));
        } catch {}
        setEditBankName(data.bankName || 'JAGO');
        setEditAccNum(data.accountNumber || '');
        setEditAccHolder(data.accountHolder || '');
      } else {
        const defaultHolder = 'DEWANGGA MILIARDER';
        const defaultAccNum = '103653847791';
        const defaultBank = {
          bankName: 'JAGO',
          accountNumber: defaultAccNum,
          accountHolder: defaultHolder
        };
        set(bankRef, defaultBank).catch((err) => console.warn('[WithdrawPage] bank init notice:', err.message));
        setBankAccount(defaultBank);
        try {
          localStorage.setItem(`garuda_bank_${activeUid}`, JSON.stringify(defaultBank));
        } catch {}
        setEditBankName('JAGO');
        setEditAccNum(defaultAccNum);
        setEditAccHolder(defaultHolder);
      }
    }).catch((err) => console.warn('[WithdrawPage] get bank notice:', err.message));

    // 3. Fetch withdrawal history
    const historyRef = ref(db, `users/${activeUid}/withdrawals`);
    const unsubscribeHistory = onValue(
      historyRef, 
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const rtdbList = Object.entries(data).map(([k, v]: [string, any]) => ({
            id: k,
            ...v
          }));
          const localList = getLocalTransactions(activeUid).filter(
            (tx) => tx.type === 'withdraw' || tx.type === 'withdrawal' || tx.type === 'withdraw_project2'
          );
          const map = new Map<string, any>();
          for (const item of [...rtdbList, ...localList]) {
            const id = item.id || item.transactionId;
            if (id && !map.has(id)) {
              map.set(id, item);
            }
          }
          const merged = Array.from(map.values()).sort((a, b) => (b.timestamp || b.createdAt || 0) - (a.timestamp || a.createdAt || 0));
          setHistoryList(merged);
        }
      },
      (err) => {
        console.warn('[WithdrawPage] historyRef notice:', err.message);
      }
    );

    return () => {
      try {
        unsubscribeBal();
      } catch {}
      try {
        unsubscribeHistory();
      } catch {}
    };
  }, [activeUid, user]);

  const handleSaveBank = async () => {
    if (!user) return;
    if (!editAccNum.trim() || !editAccHolder.trim()) return;
    const updated = {
      bankName: editBankName.trim().toUpperCase() || 'JAGO',
      accountNumber: editAccNum.trim(),
      accountHolder: editAccHolder.trim().toUpperCase()
    };
    try {
      localStorage.setItem(`garuda_bank_${activeUid}`, JSON.stringify(updated));
    } catch {}
    setBankAccount(updated);
    setShowEditBank(false);

    if (auth.currentUser && auth.currentUser.uid === activeUid) {
      set(ref(db, `users/${user.uid}/bankAccount`), updated).catch((e) => {
        console.warn('[WithdrawPage] Bank account RTDB update notice:', e?.message || e);
      });
    }
  };
  
  const handleToggle = () => {
    setWithdrawAll(!withdrawAll);
    if (!withdrawAll) {
      setAmount(withdrawableBalance.toLocaleString('en-US'));
    } else {
      setAmount('');
    }
  };

  const handleLanjut = () => {
    const numericAmount = parseInt(amount.replace(/,/g, ''), 10);
    if (!user) {
      setErrorMsg('Anda harus login terlebih dahulu.');
      return;
    }
    if (amount && numericAmount >= 10000 && numericAmount <= withdrawableBalance) {
      setStep('confirm');
      setErrorMsg(null);
    } else if (numericAmount > withdrawableBalance) {
      setErrorMsg('Saldo tidak mencukupi.');
    } else if (numericAmount < 10000) {
      setErrorMsg('Nominal penarikan minimal Rp 10.000.');
    }
  };

  const handleWithdraw = async () => {
    if (!user || isProcessing) return;
    const numericAmount = parseInt(amount.replace(/,/g, ''), 10);
    if (isNaN(numericAmount) || numericAmount > withdrawableBalance || numericAmount < 10000) {
      setErrorMsg('Nominal penarikan tidak valid.');
      return;
    }
    
    setIsProcessing(true);
    setErrorMsg(null);
    
    try {
      const newP1Balance = Math.max(0, withdrawableBalance - numericAmount);
      setWithdrawableBalance(newP1Balance);
      setLocalBalance(activeUid, newP1Balance);

      // Unique transaction ID sesuai format Bank Jago Projek 2: "WD-" + Date.now()
      const txKey = `WD-${Date.now()}`;

      const destTitle = withdrawDestination === 'project2' 
        ? 'Bank Jago (Kantong Utama)' 
        : `${bankAccount.bankName} (${bankAccount.accountNumber})`;

      const isProject2 = withdrawDestination === 'project2';
      const localTxData = {
        userId: activeUid,
        transactionId: txKey,
        id: txKey,
        type: isProject2 ? 'withdraw_project2' : 'withdraw',
        source: 'Brusa Stock Crypto Sekuritas',
        destination: isProject2 ? 'Bank Jago (Project 2)' : bankAccount.bankName,
        accountNumber: isProject2 ? undefined : bankAccount.accountNumber,
        accountHolder: isProject2 ? undefined : bankAccount.accountHolder,
        amount: numericAmount,
        status: 'completed',
        createdAt: Date.now(),
        timestamp: Date.now(),
        description: isProject2 ? 'Transfer ke Bank Jago (Project 2)' : `Penarikan ke ${bankAccount.bankName}`
      };

      // 1. Immediately store to local transaction history & dispatch event
      addLocalTransaction(activeUid, localTxData);
      setHistoryList((prev) => [localTxData, ...prev.filter(item => (item.id || item.transactionId) !== txKey)]);

      // 2. Asynchronous sync to Firebase Firestore (non-blocking, graceful permission handling)
      try {
        const firestoreTxData = {
          transactionId: txKey,
          userId: activeUid,
          type: 'withdrawal',
          source: 'Brusa Stock Crypto Sekuritas',
          destination: destTitle,
          amount: numericAmount,
          status: 'success',
          createdAt: firestoreServerTimestamp()
        };
        setDoc(doc(firestore, 'transactions', txKey), firestoreTxData).catch((err) => {
          console.warn('[WithdrawPage] Firestore transactions sync notice:', err?.message || err);
        });
        setDoc(doc(firestore, `users/${activeUid}/withdrawals`, txKey), firestoreTxData).catch((err) => {
          console.warn('[WithdrawPage] Firestore user withdrawal sync notice:', err?.message || err);
        });
      } catch (fErr: any) {
        console.warn('[WithdrawPage] Firestore write warning:', fErr?.message || fErr);
      }

      // 2. Direct Sync ke Firestore Bank Jago Projek 2 & BroadcastChannel
      const isJagoTarget = isProject2 || bankAccount.bankName?.toUpperCase().includes('JAGO') || bankAccount.accountNumber?.includes('103653847791');
      if (isJagoTarget) {
        sendWithdrawalToBankJago({
          amount: numericAmount,
          docId: txKey,
          userId: 'dewanggamiliarder',
          userEmail: 'dewanggamiliarder@gmail.com',
          accountNumber: '103653847791'
        }).then(async (res) => {
          console.log('[WithdrawPage] Direct Bank Jago sync success:', res);
          const live = await checkBankJagoLiveBalance();
          if (live.connected) {
            setJagoLiveBalance(live.saldo);
          }
        }).catch((err) => {
          console.warn('[WithdrawPage] Direct Bank Jago sync notice:', err);
        });

        if (typeof BroadcastChannel !== 'undefined') {
          try {
            new BroadcastChannel('brusa_withdrawal_channel').postMessage({
              amount: numericAmount,
              source: 'Brusa Stock Crypto Sekuritas',
              id: txKey
            });
          } catch (bcErr) {
            console.warn('[WithdrawPage] BroadcastChannel notice:', bcErr);
          }
        }
        window.dispatchEvent(new CustomEvent('jago_balance_changed', { detail: { amount: numericAmount } }));
      }

      setLastWithdrawResult({
        id: txKey,
        amount: numericAmount,
        newJagoBalance: (jagoLiveBalance || 165663959) + numericAmount
      });

      // 3. Asynchronous sync to Firebase Realtime Database (non-blocking)
      (async () => {
        try {
          // 2.a: Kurangi saldo/aset di Projek 1
          const userBalanceRef = ref(db, `users/${activeUid}/balance`);
          await set(userBalanceRef, newP1Balance).catch(() => {});
          if (!isProject2) {
            await set(ref(db, `wallets/${activeUid}/balance`), newP1Balance).catch(() => {});
          }

          // Save to Project 1 RTDB transaction history
          await set(ref(db, `users/${activeUid}/transactions/${txKey}`), localTxData).catch(() => {});
          await set(ref(db, `users/${activeUid}/withdrawals/${txKey}`), localTxData).catch(() => {});

          // If destination is Project 2 (Bank Jago), send saldo and mutasi to Project 2 (Bank Jago)
          if (isProject2 || isJagoTarget) {
            const targetEmail = user?.email || 'dewanggamiliarder@gmail.com';
            const targetUids = Array.from(new Set([
              activeUid,
              auth.currentUser?.uid,
              user?.uid,
              'dewanggamiliarder',
              'primary'
            ].filter(Boolean))) as string[];

            for (const targetUid of targetUids) {
              try {
                // 4. KEAMANAN DATA:
                // Ambil data saldo Bank Jago sebelumnya dari RTDB & Local Storage agar tidak menimpa menjadi 0
                let currentJagoBalance = 0;
                try {
                  const localVal = Number(localStorage.getItem(`jago_balance_${targetUid}`)) ||
                                   Number(localStorage.getItem(`bank_jago_balance_${targetUid}`)) ||
                                   Number(localStorage.getItem(`jago_saldo_${targetUid}`)) || 0;

                  const snapSaldo = await get(ref(db, `pengguna/${targetUid}/saldo`)).catch(() => null);
                  const snapWallet = await get(ref(db, `wallets/${targetUid}/balance`)).catch(() => null);
                  const snapKantong = await get(ref(db, `pengguna/${targetUid}/kantongUtama/saldo`)).catch(() => null);

                  const rtdbVal = Number(snapSaldo?.val()) || Number(snapKantong?.val()) || Number(snapWallet?.val()) || 0;
                  currentJagoBalance = Math.max(localVal, rtdbVal);
                } catch {
                  currentJagoBalance = Number(localStorage.getItem(`jago_balance_${targetUid}`)) || 0;
                }

                const newJagoBalance = currentJagoBalance + numericAmount;

                // 2.b: Tambahkan / perbarui saldo akun Bank Jago di RTDB pada path yang ditentukan:
                // - pengguna/${activeUid}/saldo -> (Saldo Jago saat ini + nominal withdraw)
                const p2SaldoRef = ref(db, `pengguna/${targetUid}/saldo`);
                await runTransaction(p2SaldoRef, (curr) => {
                  return (Number(curr) || 0) + numericAmount;
                }).catch(async () => {
                  await set(p2SaldoRef, newJagoBalance).catch(() => {});
                });

                // - pengguna/${activeUid}/kantongUtama/saldo -> (Saldo Jago saat ini + nominal withdraw)
                const p2KantongRef = ref(db, `pengguna/${targetUid}/kantongUtama/saldo`);
                await runTransaction(p2KantongRef, (curr) => {
                  return (Number(curr) || 0) + numericAmount;
                }).catch(async () => {
                  await set(p2KantongRef, newJagoBalance).catch(() => {});
                });
                await set(ref(db, `pengguna/${targetUid}/kantongUtama/balance`), newJagoBalance).catch(() => {});

                // - pengguna/${activeUid}/balance -> (Saldo Jago saat ini + nominal withdraw)
                const p2BalRef = ref(db, `pengguna/${targetUid}/balance`);
                await runTransaction(p2BalRef, (curr) => {
                  return (Number(curr) || 0) + numericAmount;
                }).catch(async () => {
                  await set(p2BalRef, newJagoBalance).catch(() => {});
                });

                // - wallets/${activeUid}/balance -> (Saldo Jago saat ini + nominal withdraw)
                const p2WalletRef = ref(db, `wallets/${targetUid}/balance`);
                await runTransaction(p2WalletRef, (curr) => {
                  return (Number(curr) || 0) + numericAmount;
                }).catch(async () => {
                  await set(p2WalletRef, newJagoBalance).catch(() => {});
                });

                // - pengguna/${activeUid}/rekeningUtama/saldo
                const p2RekRef = ref(db, `pengguna/${targetUid}/rekeningUtama/saldo`);
                await runTransaction(p2RekRef, (curr) => (Number(curr) || 0) + numericAmount).catch(() => {});

                // 2.c: Buat rekaman transaksi masuk (mutasi) di RTDB
                // Path: pengguna/${activeUid}/transaksi/${txId} dan withdrawTransactions/${txId}
                const project2TxData = {
                  id: txKey,
                  transactionId: txKey,
                  type: 'deposit',
                  tipe: 'masuk',
                  kategori: 'pemasukan',
                  sumber: 'Brusa Stock Crypto Sekuritas',
                  source: 'Brusa Stock Crypto Sekuritas',
                  tujuan: 'Bank Jago (Kantong Utama)',
                  destination: 'Bank Jago (Kantong Utama)',
                  bank: 'Bank Jago',
                  accountNumber: '103653847791',
                  rekening: '1036 5384 7791',
                  userEmail: targetEmail,
                  userId: targetUid,
                  amount: numericAmount,
                  nominal: numericAmount,
                  jumlah: numericAmount,
                  status: 'completed',
                  statusLabel: 'Berhasil',
                  keterangan: 'Transfer Masuk dari Brusa Stock Crypto Sekuritas',
                  deskripsi: 'Transfer Masuk dari Brusa Stock Crypto Sekuritas',
                  creditedToJago: true,
                  creditedToGaruda: true,
                  createdAt: Date.now(),
                  timestamp: Date.now(),
                  waktu: new Date().toISOString()
                };

                // Tulis ke pengguna/${targetUid}/transaksi/${txKey}
                await set(ref(db, `pengguna/${targetUid}/transaksi/${txKey}`), project2TxData).catch(() => {});
                // Tulis ke withdrawTransactions/${txKey}
                await set(ref(db, `withdrawTransactions/${txKey}`), project2TxData).catch(() => {});
                // Tulis ke riwayat dan depositTransactions untuk kompatibilitas listener
                await set(ref(db, `pengguna/${targetUid}/riwayat/${txKey}`), project2TxData).catch(() => {});
                await set(ref(db, `depositTransactions/${txKey}`), project2TxData).catch(() => {});

                // Sinkronisasi Firestore untuk Project 2
                try {
                  await setDoc(doc(firestore, 'pengguna', targetUid), {
                    saldo: increment(numericAmount),
                    balance: increment(numericAmount),
                    updatedAt: firestoreServerTimestamp()
                  }, { merge: true }).catch(() => {});

                  await setDoc(doc(firestore, `pengguna/${targetUid}/transaksi`, txKey), project2TxData, { merge: true }).catch(() => {});
                } catch (fsErr) {
                  console.warn('[WithdrawPage] Firestore Project 2 notice:', fsErr);
                }

                // 3. SINKRONISASI BROWSER & LOCAL STORAGE
                try {
                  localStorage.setItem(`jago_balance_${targetUid}`, String(newJagoBalance));
                  localStorage.setItem(`bank_jago_balance_${targetUid}`, String(newJagoBalance));
                  localStorage.setItem(`jago_saldo_${targetUid}`, String(newJagoBalance));
                  localStorage.setItem(`project2_balance_${targetUid}`, String(newJagoBalance));
                  localStorage.setItem('jago_balance', String(newJagoBalance));
                  localStorage.setItem('bank_jago_balance', String(newJagoBalance));
                  localStorage.setItem('jago_wallet_balance', String(newJagoBalance));
                  localStorage.setItem('jago_saldo', String(newJagoBalance));

                  const jagoTxKey = `jago_transactions_${targetUid}`;
                  try {
                    const existingTxs = JSON.parse(localStorage.getItem(jagoTxKey) || '[]');
                    localStorage.setItem(jagoTxKey, JSON.stringify([project2TxData, ...existingTxs]));
                  } catch {}

                  // Dispatch events dengan detail balance dan amount
                  window.dispatchEvent(new CustomEvent('jago_balance_changed', {
                    detail: { balance: newJagoBalance, amount: numericAmount, uid: targetUid }
                  }));
                  window.dispatchEvent(new CustomEvent('project2_balance_changed', {
                    detail: { balance: newJagoBalance, amount: numericAmount, uid: targetUid }
                  }));
                } catch {}
              } catch (p2Err: any) {
                console.warn('[WithdrawPage] Project 2 sync item notice:', p2Err?.message || p2Err);
              }
            }
          }
        } catch (rtdbErr: any) {
          console.warn('[WithdrawPage] RTDB sync notice:', rtdbErr?.message || rtdbErr);
        }
      })().catch(() => {});

      setWithdrawableBalance(newP1Balance);
      setStep('process');

      // Trigger Phone Push Notification in exact requested format:
      // Judul: "Penarikan Berhasil"
      // Isi: "Penarikan Berhasil Rp500.000 dari Brusa Stock Crypto Sekuritas ."
      const formattedAmount = `Rp${numericAmount.toLocaleString('id-ID')}`;
      showPushNotification({
        title: 'Penarikan Berhasil',
        message: `Penarikan Berhasil ${formattedAmount} dari Brusa Stock Crypto Sekuritas .`,
        type: 'withdraw',
        amount: numericAmount,
        destination: destTitle
      });
    } catch (e: any) {
      console.warn('[WithdrawPage] Handled withdrawal exception:', e?.message || e);
      setErrorMsg('Terjadi kesalahan sistem/jaringan.');
      setStep('input');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSelesai = () => {
    onBack();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4 bg-white sticky top-0 z-10 border-b border-transparent">
        <button onClick={onBack} className="p-1 -ml-1 text-gray-500 hover:text-gray-900 transition-colors">
          <ChevronLeft className="h-6 w-6" strokeWidth={1.5} />
        </button>
        <h1 className="text-[15px] font-bold text-gray-900">Withdrawal</h1>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowHistoryModal(true)}
            className="p-1 -mr-1 text-gray-500 hover:text-gray-900 transition-colors"
            title="Riwayat Penarikan"
          >
            <History className="h-5 w-5" strokeWidth={1.5} />
          </button>
          <button className="p-1 -mr-1 text-gray-500 hover:text-gray-900 transition-colors">
            <Headphones className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {/* Balance */}
        <div className="flex flex-col items-center pt-6 pb-4">
          <span className="text-[13px] font-bold text-gray-900 mb-1.5">Saldo yang Dapat Ditarik</span>
          <span className="text-[11px] text-gray-400 mb-2">Google Auth UID: {user?.uid ? `${user.uid.substring(0, 10)}...` : 'Not Logged In'}</span>
          <div className="flex items-center gap-1 cursor-pointer">
            <span className="text-lg font-bold text-[#00B26A]">Rp{withdrawableBalance.toLocaleString('en-US')}</span>
            <ChevronRight className="w-4 h-4 text-[#00B26A] mt-0.5" strokeWidth={2.5} />
          </div>
        </div>

        {/* Amount Input */}
        <div className="px-4 mb-4">
          <label className="block text-[13px] font-bold text-gray-900 mb-2">
            Nominal Penarikan
          </label>
          <div className="flex items-center border border-gray-200 rounded-lg px-4 py-3 focus-within:border-[#00B26A] transition-colors">
            <span className="text-[14px] text-gray-900 font-medium mr-2">Rp</span>
            <input 
              type="text"
              value={amount}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                if (val) {
                  setAmount(parseInt(val, 10).toLocaleString('en-US'));
                } else {
                  setAmount('');
                }
                if (val !== withdrawableBalance.toString()) {
                  setWithdrawAll(false);
                }
              }}
              placeholder="Minimum Rp 10,000"
              className="flex-1 text-[15px] outline-none placeholder:text-gray-400 font-medium text-gray-900 bg-transparent w-full"
            />
          </div>
        </div>
        {errorMsg && (
          <div className="px-4 mb-4 -mt-2">
            <p className="text-xs text-red-500 font-medium">{errorMsg}</p>
          </div>
        )}

        {/* Toggle All */}
        <div className="px-4 flex justify-end items-center mb-6">
          <span className="text-[13px] text-gray-500 mr-3">Tarik Semua Saldo</span>
          <button 
            onClick={handleToggle}
            className={`w-[42px] h-6 rounded-full relative transition-colors duration-200 ease-in-out ${withdrawAll ? 'bg-[#00B26A]' : 'bg-gray-300'}`}
          >
            <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ease-in-out ${withdrawAll ? 'transform translate-x-[18px]' : ''}`} />
          </button>
        </div>

        {/* Destination Option Tabs */}
        <div className="px-4 mb-6">
          <label className="block text-[13px] font-bold text-gray-900 mb-2">
            Tujuan Withdraw / Transfer
          </label>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button
              type="button"
              onClick={() => setWithdrawDestination('project2')}
              className={cn(
                "p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all text-center",
                withdrawDestination === 'project2' 
                  ? "border-[#f58220] bg-orange-50/60 text-orange-800 shadow-sm ring-1 ring-[#f58220]" 
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              )}
            >
              <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 shadow-xs border border-orange-200/50">
                <img src={LOGO_JAGO} alt="Bank Jago" className="w-full h-full object-cover" />
              </div>
              <span>Bank Jago (Project 2)</span>
            </button>

            <button
              type="button"
              onClick={() => setWithdrawDestination('bank')}
              className={cn(
                "p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all text-center",
                withdrawDestination === 'bank' 
                  ? "border-[#00B26A] bg-emerald-50/60 text-[#00B26A] shadow-sm ring-1 ring-[#00B26A]" 
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              )}
            >
              <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs shadow-sm">
                <Landmark className="w-4 h-4" />
              </div>
              <span>Rekening Bank</span>
            </button>
          </div>

          {/* Destination Card Detail */}
          {withdrawDestination === 'project2' ? (
            <div className="border border-orange-200 rounded-xl p-4 flex items-center justify-between bg-orange-50/30">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 shadow-2xs">
                  <img src={LOGO_JAGO} alt="Bank Jago" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[13px] font-bold text-gray-900">Bank Jago (Kantong Utama)</span>
                    <span className="bg-orange-100 text-orange-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">Realtime Auto</span>
                  </div>
                  <span className="text-[12px] font-mono font-bold text-gray-800 tracking-tight">1036 5384 7791</span>
                  <span className="text-[10px] text-gray-600">a.n. Dewangga Miliarder (dewanggamiliarder@gmail.com)</span>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-gray-500">Rekening Tujuan</span>
                <button 
                  onClick={() => setShowEditBank(true)}
                  className="text-[11px] font-bold text-[#00B26A] hover:underline cursor-pointer"
                >
                  Ubah Rekening
                </button>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 flex items-center justify-between bg-white shadow-2xs">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 shadow-2xs bg-gray-50 border border-gray-100 flex items-center justify-center">
                    <img 
                      src={getOfficialBankLogo(bankAccount.bankName)} 
                      alt={bankAccount.bankName} 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[12px] text-gray-500 mb-0.5 font-medium">{bankAccount.bankName}</span>
                    <span className="text-[14px] font-bold text-gray-900 mb-0.5 tracking-tight">{bankAccount.accountNumber}</span>
                    <span className="text-[11px] text-gray-400 uppercase">{bankAccount.accountHolder}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Ubah Rekening */}
        {showEditBank && (
          <div className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-sm w-full p-5 space-y-4 shadow-xl">
              <h3 className="text-base font-bold text-gray-900">Ubah Rekening Bank</h3>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nama Bank</label>
                <input 
                  type="text" 
                  value={editBankName}
                  onChange={(e) => setEditBankName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#00B26A]"
                  placeholder="Contoh: BANK JAGO / BCA / MANDIRI"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nomor Rekening</label>
                <input 
                  type="text" 
                  value={editAccNum}
                  onChange={(e) => setEditAccNum(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#00B26A]"
                  placeholder="Masukkan nomor rekening"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nama Pemilik Rekening</label>
                <input 
                  type="text" 
                  value={editAccHolder}
                  onChange={(e) => setEditAccHolder(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#00B26A]"
                  placeholder="Nama sesuai buku tabungan"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button 
                  onClick={() => setShowEditBank(false)}
                  className="flex-1 py-2.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button 
                  onClick={handleSaveBank}
                  className="flex-1 py-2.5 bg-[#00B26A] rounded-lg text-xs font-bold text-white hover:bg-[#00995c]"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Info Banner */}
        <div className="px-4 mb-8">
          <div className="bg-[#f0f4ff] rounded-lg p-3.5 flex items-start gap-3">
            <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" strokeWidth={2.5} />
            <p className="text-[11px] text-gray-700 leading-relaxed pr-2">
              {withdrawDestination === 'project2' ? (
                <>Withdrawal ke <span className="font-bold text-gray-900">Project 2</span> diproses secara otomatis & instan menggunakan UID akun Firebase Anda.</>
              ) : (
                <>Dana dari penjualan saham akan masuk ke <span className="font-bold text-gray-900">Saldo yang Dapat Ditarik</span> maksimal dalam 3 hari kerja.</>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Footer Button */}
      <div className="p-4 border-t border-gray-100 bg-white sticky bottom-0">
        <button 
          onClick={handleLanjut}
          className={`w-full py-3.5 rounded-lg text-[13px] font-bold transition-colors ${
            amount && parseInt(amount.replace(/,/g, ''), 10) >= 10000 
              ? 'bg-[#00B26A] text-white hover:bg-[#00995c]' 
              : 'bg-[#c3ecd7] text-white cursor-not-allowed'
          }`}
        >
          Lanjut
        </button>
      </div>

      {/* Bottom Sheet Overlay */}
      <AnimatePresence>
        {step !== 'input' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/50 flex flex-col justify-end"
            onClick={() => setStep('input')}
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-t-2xl w-full flex flex-col max-h-[90vh]"
            >
              <div className="flex justify-center pt-3 pb-2">
                <div className="w-10 h-1.5 bg-gray-300 rounded-full"></div>
              </div>
              
              <div className="flex-1 overflow-y-auto px-4 pb-4 no-scrollbar">
                {step === 'confirm' ? (
                  <>
                    <div className="flex flex-col items-center pt-2 pb-6">
                      <span className="text-[12px] font-medium text-gray-600 mb-2">
                        {withdrawDestination === 'project2' ? 'Nominal Transfer ke Project 2' : 'Nominal Penarikan'}
                      </span>
                      <span className="text-[26px] font-bold text-[#00B26A]">Rp{amount}</span>
                    </div>

                    {/* Transfer ke */}
                    <div className="mb-6">
                      <label className="block text-[13px] font-bold text-gray-900 mb-3">
                        Transfer ke
                      </label>
                      {withdrawDestination === 'project2' ? (
                        <div className="border border-orange-200 rounded-lg p-4 flex items-center gap-4 bg-orange-50/40 shadow-2xs">
                          <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 shadow-2xs">
                            <img src={LOGO_JAGO} alt="Bank Jago" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[14px] font-bold text-gray-900">Bank Jago (Kantong Utama)</span>
                              <span className="bg-orange-100 text-orange-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">Realtime Auto</span>
                            </div>
                            <span className="text-[13px] font-mono font-bold text-gray-800 tracking-tight">1036 5384 7791</span>
                            <span className="text-[11px] text-gray-600">Penerima: Dewangga Miliarder (Kantong Utama)</span>
                            <span className="text-[10px] text-gray-400">UID: {user?.uid || 'dewanggamiliarder'} • dewanggamiliarder@gmail.com</span>
                          </div>
                        </div>
                      ) : (
                        <div className="border border-gray-100 rounded-lg p-4 flex items-center gap-4 bg-white shadow-2xs">
                          <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 shadow-2xs bg-gray-50 border border-gray-100 flex items-center justify-center">
                            <img 
                              src={getOfficialBankLogo(bankAccount.bankName)} 
                              alt={bankAccount.bankName} 
                              className="w-full h-full object-cover" 
                            />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[12px] text-gray-500 mb-0.5 font-medium">{bankAccount.bankName}</span>
                            <span className="text-[14px] font-bold text-gray-900 mb-0.5 tracking-tight">{bankAccount.accountNumber}</span>
                            <span className="text-[11px] text-gray-400 uppercase">{bankAccount.accountHolder}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Detail Penarikan */}
                    <div className="mb-6">
                      <label className="block text-[13px] font-bold text-gray-900 mb-3">
                        Detail Penarikan
                      </label>
                      <div className="border border-gray-100 rounded-lg bg-white shadow-sm overflow-hidden text-[13px]">
                        <div className="flex justify-between p-3.5 border-b border-gray-50">
                          <span className="text-gray-600">Nominal Transfer</span>
                          <span className="text-gray-900 font-medium">Rp{amount}</span>
                        </div>
                        <div className="flex justify-between p-3.5 border-b border-gray-50">
                          <span className="text-gray-600">Biaya Transfer</span>
                          <span className="text-[#00B26A] font-bold">Gratis</span>
                        </div>
                        <div className="flex justify-between p-3.5 bg-gray-50/30">
                          <span className="text-gray-700">Total Diterima</span>
                          <span className="text-gray-900 font-bold">Rp{amount}</span>
                        </div>
                      </div>
                    </div>

                    {/* Info Banner */}
                    <div className="mb-8">
                      <div className="bg-[#f0f4ff] rounded-lg p-3.5 flex items-start gap-3">
                        <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" strokeWidth={2.5} />
                        <p className="text-[11px] text-gray-700 leading-relaxed pr-2">
                          {withdrawDestination === 'project2' ? (
                            <>Saldo sebesar <span className="font-bold text-gray-900">Rp{amount}</span> akan langsung ditransfer ke saldo Project 2 milik UID Anda secara instan.</>
                          ) : (
                            <>Dana akan ditransfer maksimal dalam <span className="font-bold text-gray-900">2 hari kerja.</span></>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="pb-4">
                      <button 
                        onClick={handleWithdraw}
                        disabled={isProcessing}
                        className={cn(
                          "w-full py-3.5 rounded-lg text-[14px] font-bold transition-colors bg-[#00B26A] text-white hover:bg-[#00995c]",
                          isProcessing && "opacity-60 cursor-not-allowed"
                        )}
                      >
                        {isProcessing ? "Memproses Transfer..." : "Withdraw / Transfer"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10">
                    <div className="relative mb-8 w-28 h-28 flex items-center justify-center">
                      <svg viewBox="0 0 100 100" fill="none" className="w-full h-full text-[#00B26A]">
                        {/* Top rectangle */}
                        <rect x="25" y="25" width="50" height="20" stroke="currentColor" strokeWidth="2.5" />
                        {/* Slot line */}
                        <line x1="35" y1="35" x2="65" y2="35" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        {/* Bottom rectangle (paper) */}
                        <path d="M35 45 V75 H65 V45" stroke="currentColor" strokeWidth="2.5" />
                        <line x1="35" y1="45" x2="65" y2="45" stroke="white" strokeWidth="4" />
                        {/* Arrow pointing down on the paper */}
                        <line x1="50" y1="50" x2="50" y2="62" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        <polyline points="44,56 50,62 56,56" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        {/* Paper horizontal line at bottom */}
                        <line x1="40" y1="68" x2="60" y2="68" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      </svg>
                      {/* Checkmark icon overlay */}
                      <div className="absolute bottom-1 right-1 w-10 h-10 bg-[#00B26A] text-white rounded-full flex items-center justify-center shadow-md">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                    </div>
                    <span className="text-[13px] font-medium text-gray-700 mb-1.5">
                      {withdrawDestination === 'project2' || bankAccount.bankName?.toUpperCase().includes('JAGO') 
                        ? 'Transfer ke Bank Jago Berhasil' 
                        : 'Penarikan Berhasil Diproses'}
                    </span>
                    <span className="text-[26px] font-bold text-[#00B26A] mb-2">Rp{amount}</span>
                    
                    {/* Transaction Confirmation Card */}
                    <div className="w-full bg-gray-50 border border-gray-200/80 rounded-xl p-3.5 mb-5 text-left">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-gray-900 flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-[#00B26A]" />
                          Transaksi Berhasil
                        </span>
                        <span className="bg-emerald-100 text-[#00B26A] text-[9px] font-bold px-1.5 py-0.5 rounded">
                          Berhasil
                        </span>
                      </div>
                      <div className="space-y-1.5 text-[11px] text-gray-600">
                        <p className="flex justify-between">
                          <span className="text-gray-400">ID Transaksi:</span>
                          <span className="font-mono font-bold text-gray-800">{lastWithdrawResult?.id || `WD-${Date.now()}`}</span>
                        </p>
                        <p className="flex justify-between">
                          <span className="text-gray-400">Tujuan:</span>
                          <span className="font-semibold text-gray-800">Bank Jago • 103653847791</span>
                        </p>
                        <p className="flex justify-between">
                          <span className="text-gray-400">Penerima:</span>
                          <span className="font-semibold text-gray-800">DEWANGGA MILIARDER</span>
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-gray-500 mb-6 text-center max-w-xs leading-relaxed">
                      Dana penarikan telah berhasil dikirimkan ke rekening Bank Jago Kantong Utama Anda.
                    </p>
                    
                    <div className="w-full pb-4">
                      <button 
                        onClick={handleSelesai}
                        className="w-full py-3.5 rounded-lg text-[14px] font-bold transition-colors bg-[#00B26A] text-white hover:bg-[#00995c] cursor-pointer"
                      >
                        Selesai
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Modal Riwayat Penarikan */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-[80] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-[#00B26A] rounded-full">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Riwayat Penarikan</h3>
                  <p className="text-[11px] text-gray-400">Daftar transaksi penarikan saldo</p>
                </div>
              </div>
              <button 
                onClick={() => setShowHistoryModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <ChevronLeft className="w-5 h-5 rotate-180" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
              {historyList.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 mb-2">
                    <History className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-bold text-gray-700">Belum Ada Riwayat Penarikan</p>
                  <p className="text-xs text-gray-400 max-w-xs mt-1">
                    Transaksi penarikan yang Anda lakukan akan tercatat di sini secara real-time.
                  </p>
                </div>
              ) : (
                historyList.map((tx, idx) => (
                  <div 
                    key={`wd-tx-${tx.id || tx.transactionId || idx}-${idx}`}
                    className="p-3.5 bg-gray-50/80 rounded-xl border border-gray-100 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 text-[#00B26A] flex items-center justify-center shrink-0 mt-0.5">
                        <ArrowRightLeft className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-gray-900">
                            {tx.destination ? `Ke ${tx.destination}` : 'Penarikan Saldo'}
                          </span>
                          <span className="bg-emerald-100 text-[#00B26A] text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                            Berhasil
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {tx.timestamp ? new Date(tx.timestamp).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Baru saja'}
                        </p>
                        <span className="text-[10px] text-gray-500 font-mono">
                          ID: {tx.transactionId || tx.id}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-bold text-[#00B26A]">
                        -Rp{(tx.amount || tx.jumlah || 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-gray-50 border-t border-gray-100 text-center">
              <button 
                onClick={() => setShowHistoryModal(false)}
                className="w-full py-2.5 bg-gray-200 hover:bg-gray-300 rounded-lg text-xs font-bold text-gray-700 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Panduan Izin Notifikasi HP & Pengujian */}
      {showPermissionGuideModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-emerald-100 text-[#00B26A] flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Pengaturan Notifikasi HP</h3>
                  <p className="text-[11px] text-gray-500">Panduan mengaktifkan notifikasi di bilah status</p>
                </div>
              </div>
              <button 
                onClick={() => setShowPermissionGuideModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors"
              >
                <ChevronLeft className="w-5 h-5 rotate-180" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 no-scrollbar text-xs text-gray-700">
              {/* Status Badge */}
              <div className={cn(
                "p-3 rounded-xl border flex items-center justify-between",
                permissionStatus === 'granted'
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : permissionStatus === 'denied'
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-blue-50 border-blue-200 text-blue-800"
              )}>
                <div className="flex items-center gap-2">
                  {permissionStatus === 'granted' ? (
                    <CheckCircle className="w-4 h-4 text-[#00B26A]" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                  )}
                  <div>
                    <span className="font-bold block">Status Izin Browser:</span>
                    <span className="text-[11px] capitalize font-medium">
                      {permissionStatus === 'granted' 
                        ? 'Diizinkan (Aktif)' 
                        : permissionStatus === 'denied' 
                        ? 'Diblokir oleh Browser' 
                        : 'Belum Diizinkan / Butuh Konfirmasi'}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider bg-white/80 border border-current/20">
                  {permissionStatus}
                </span>
              </div>

              {/* Action Steps */}
              <div className="space-y-2.5">
                <p className="font-bold text-gray-900 text-xs">Cara Mengaktifkan Notifikasi Status Bar:</p>

                {/* Step 1: Buka Tab Penuh */}
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#00B26A] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    1
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 text-xs">Buka di Tab Baru Browser</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Browser Android membatasi izin notifikasi jika dibuka di dalam jendela preview / iframe. Buka langsung di Google Chrome atau browser utama.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        window.open(window.location.href, '_blank');
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00B26A] hover:bg-[#009659] text-white font-bold rounded-lg text-xs transition-colors shadow-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka di Tab Baru
                    </button>
                  </div>
                </div>

                {/* Step 2: Buka Izin Gembok URL */}
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-xs">Buka Setelan Izin Situs</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Klik ikon <strong>Gembok 🔒</strong> atau <strong>Setelan</strong> di sebelah kiri bilah URL browser Anda &rarr; Pilih <strong>Izin / Permissions</strong> &rarr; Ubah <strong>Notifikasi</strong> menjadi <strong>Izinkan (Allow)</strong>.
                    </p>
                  </div>
                </div>

                {/* Step 3: Matikan Jangan Ganggu */}
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-xs">Nonaktifkan Mode "Jangan Ganggu" (DND)</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Mode "Jangan Ganggu" di HP menyembunyikan banner dan membisukan bunyi notifikasi baru secara otomatis.
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Test Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    showPushNotification({
                      title: 'Penarikan Berhasil',
                      message: 'Penarikan Berhasil Rp500.000 dari Brusa Stock Crypto Sekuritas .',
                      type: 'withdraw',
                      amount: 500000,
                      destination: 'Bank Jago (Project 2)'
                    });
                  }}
                  className="w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-[#00B26A] font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-xs"
                >
                  <Volume2 className="w-4 h-4" />
                  Tes Notifikasi & Bunyi Sekarang
                </button>
              </div>
            </div>

            <div className="p-3.5 bg-gray-50 border-t border-gray-100 flex gap-2">
              <button 
                type="button"
                onClick={async () => {
                  await requestNotificationPermission();
                }}
                className="flex-1 py-2.5 bg-[#00B26A] hover:bg-[#009659] rounded-xl text-xs font-bold text-white transition-colors"
              >
                Minta Izin Ulang
              </button>
              <button 
                type="button"
                onClick={() => setShowPermissionGuideModal(false)}
                className="px-4 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-xl text-xs font-bold text-gray-700 transition-colors"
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

