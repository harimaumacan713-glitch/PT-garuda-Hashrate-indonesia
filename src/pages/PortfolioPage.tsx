import React, { useState, useEffect, useRef } from 'react';
import { 
  ChevronRight, 
  RefreshCcw, 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  Activity, 
  Search, 
  ChevronDown, 
  Filter,
  MoreHorizontal,
  X,
  Wallet,
  CheckCircle2,
  Zap,
  Share2,
  Lock,
  QrCode
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { db, auth } from '../lib/firebase';
import { ref, onValue, set } from 'firebase/database';
import { BuyOrderPage } from './BuyOrderPage';
import { AssetDetailsPage } from './AssetDetailsPage';
import { PortfolioDetailPage } from './PortfolioDetailPage';
import { DepositPage } from './DepositPage';
import { StockbitPerformancePage } from './StockbitPerformancePage';
import { StockbitShareModal } from '../components/StockbitShareModal';
import { DepositLockedModal } from '../components/DepositLockedModal';
import { CryptoWalletAddressModal } from '../components/CryptoWalletAddressModal';
import { AssetLogo } from '../components/AssetLogo';
import { MyInvestmentCard } from '../components/MyInvestmentCard';
import { StockbitHoldingCard } from '../components/StockbitHoldingCard';
import { UserProfileAvatar } from '../components/UserProfileAvatar';
import { getAssetName } from '../lib/assetsData';
import { detectAssetType, getEngineForSymbol, DEFAULT_USD_TO_IDR, AssetType } from '../engines';
import { getLocalBalance, setLocalBalance, getLocalTransactions } from '../lib/depositManager';
import { 
  getLocalPositions, 
  getLocalOrders, 
  reconcileFirebasePositions, 
  reconcileFirebaseOrders, 
  PositionItem, 
  OrderItem,
  normalizeSymbol 
} from '../lib/portfolioManager';

export function PortfolioPage({ onOpenProfile }: { onOpenProfile?: () => void }) {
  const [activeTab, setActiveTab] = useState<'PORTFOLIO' | 'ORDER' | 'HISTORY'>('PORTFOLIO');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState<'ALL' | 'IDX' | 'CRYPTO' | 'US'>('ALL');
  const [showDeposit, setShowDeposit] = useState(false);
  const [showCryptoWallets, setShowCryptoWallets] = useState(false);
  const [showDepositLockedModal, setShowDepositLockedModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showPerformanceModal, setShowPerformanceModal] = useState(false);
  const [performanceInitialTab, setPerformanceInitialTab] = useState<'PORTFOLIO' | 'TRADE'>('PORTFOLIO');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const { user } = useAuth();
  const activeUid = user?.uid || 'demo_user';
  const [balance, setBalance] = useState<number>(() => getLocalBalance(activeUid));
  const [positions, setPositions] = useState<PositionItem[]>(() => getLocalPositions(activeUid));
  const [orders, setOrders] = useState<OrderItem[]>(() => getLocalOrders(activeUid));
  const [transactions, setTransactions] = useState<any[]>(() => getLocalTransactions(activeUid));

  // Initial fetch from backend /api/user/me on mount to ensure fresh server state
  useEffect(() => {
    const targetEmail = user?.email || 'dewanggamiliarder@gmail.com';
    const fetchInitialBackendState = async () => {
      try {
        const res = await fetch('/api/user/me', {
          headers: { 'X-User-Email': targetEmail }
        });
        if (res.ok) {
          const data = await res.json();
          if (data) {
            if (typeof data.balance === 'number') {
              setBalance(data.balance);
              setLocalBalance(activeUid, data.balance);
            }
            if (Array.isArray(data.portfolio) && data.portfolio.length > 0) {
              const mappedPositions: PositionItem[] = data.portfolio.map((p: any) => ({
                symbol: p.symbol,
                stockName: p.name || p.symbol,
                assetType: p.symbol === 'BTC' || p.symbol === 'ETH' || p.symbol === 'SOL' ? 'Crypto' : 'stock_id',
                market: p.symbol === 'BTC' || p.symbol === 'ETH' || p.symbol === 'SOL' ? 'Crypto' : 'IDX',
                currency: 'IDR',
                quantity: Number(p.holdings || 1),
                units: Number(p.holdings || 1),
                avgPrice: Number(p.value || 0) / Number(p.holdings || 1),
                totalCost: Number(p.value || 0),
                updatedAt: Date.now()
              }));
              setPositions(mappedPositions);
            }
          }
        }
      } catch {}
    };
    fetchInitialBackendState();
  }, [user, activeUid]);
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'REALIZED'>('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [showBuyPage, setShowBuyPage] = useState<string | null>(null);
  const [selectedPortfolioAsset, setSelectedPortfolioAsset] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  // Live price state from Firebase assetPrices and live stream
  const [assetPrices, setAssetPrices] = useState<Record<string, number>>({
    ENZO: 68,
    'ENZO.JK': 68,
    CBRE: 795,
    'CBRE.JK': 795
  });
  const prevPricesRef = useRef<Record<string, number>>({});

  // 1. Initial & Continuous Global Quote Polling (/api/quotes) for all stocks, forex, crypto
  useEffect(() => {
    let isMounted = true;
    const fetchGlobalQuotes = async () => {
      try {
        const res = await fetch('/api/quotes');
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.success && data.quotes && isMounted) {
          const quotes = data.quotes;
          const map: Record<string, number> = {};

          Object.entries(quotes).forEach(([sym, q]: [string, any]) => {
            if (q && typeof q.price === 'number') {
              map[sym] = q.price;
              const cleanSym = sym.toUpperCase().replace('USDT', '');
              map[cleanSym] = q.price;
            }
          });

          prevPricesRef.current = { ...prevPricesRef.current, ...map };
          setAssetPrices(prev => ({ ...prev, ...map }));
        }
      } catch (err) {}
    };

    fetchGlobalQuotes();
    const interval = setInterval(fetchGlobalQuotes, 1500);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Listen to tab navigation events
  useEffect(() => {
    const handleNavigate = (e: any) => {
      if (e.detail?.tab === 'portfolio') {
        setShowBuyPage(null);
        setSelectedPortfolioAsset(null);
        setShowDeposit(false);
        setActiveTab('PORTFOLIO');
        setAssetCategoryFilter('ALL');
        // Refresh local positions immediately
        setPositions(getLocalPositions(activeUid));
        setOrders(getLocalOrders(activeUid));
      }
    };
    window.addEventListener('garuda_navigate_tab' as any, handleNavigate);
    return () => {
      window.removeEventListener('garuda_navigate_tab' as any, handleNavigate);
    };
  }, [activeUid]);

  // Listen to local storage balance, positions, orders and transactions events
  useEffect(() => {
    const handleBal = (e: any) => {
      if (typeof e.detail?.balance === 'number') {
        setBalance(e.detail.balance);
      }
    };
    const handlePositions = (e: any) => {
      if (Array.isArray(e.detail?.positions) && e.detail.positions.length > 0) {
        setPositions(e.detail.positions);
      } else {
        setPositions(getLocalPositions(activeUid));
      }
    };
    const handleOrders = (e: any) => {
      if (Array.isArray(e.detail?.orders) && e.detail.orders.length > 0) {
        setOrders(e.detail.orders);
      } else {
        setOrders(getLocalOrders(activeUid));
      }
    };
    const handleTxs = (e: any) => {
      if (Array.isArray(e.detail?.transactions) && e.detail.transactions.length > 0) {
        setTransactions(e.detail.transactions);
      } else {
        setTransactions(getLocalTransactions(activeUid));
      }
    };

    window.addEventListener('garuda_balance_changed' as any, handleBal);
    window.addEventListener('garuda_positions_changed' as any, handlePositions);
    window.addEventListener('garuda_orders_changed' as any, handleOrders);
    window.addEventListener('garuda_txs_changed' as any, handleTxs);

    return () => {
      window.removeEventListener('garuda_balance_changed' as any, handleBal);
      window.removeEventListener('garuda_positions_changed' as any, handlePositions);
      window.removeEventListener('garuda_orders_changed' as any, handleOrders);
      window.removeEventListener('garuda_txs_changed' as any, handleTxs);
    };
  }, [activeUid]);

  // 2. Realtime balance, positions, orders & transactions listener from Firebase with Local Reconcile
  useEffect(() => {
    // Keep local data in sync immediately so UI never renders an empty state unexpectedly
    setPositions(getLocalPositions(activeUid));
    setOrders(getLocalOrders(activeUid));
    setTransactions(getLocalTransactions(activeUid));

    if (!activeUid) return;

    const balanceRef = ref(db, `users/${activeUid}/balance`);
    const unsubscribeBal = onValue(
      balanceRef, 
      (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          const numVal = typeof val === 'number' ? val : Number(val) || 0;
          setBalance(numVal);
          setLocalBalance(activeUid, numVal);
        } else {
          const currentLocal = getLocalBalance(activeUid);
          set(balanceRef, currentLocal).catch(() => {});
        }
      },
      (err) => {
        console.warn('[PortfolioPage] balanceRef notice:', err.message);
      }
    );

    const positionsRef = ref(db, `users/${activeUid}/positions`);
    const unsubscribePos = onValue(
      positionsRef, 
      (snapshot) => {
        const data = snapshot.exists() ? snapshot.val() : null;
        const reconciled = reconcileFirebasePositions(activeUid, data);
        setPositions(reconciled);
      },
      (err) => {
        console.warn('[PortfolioPage] positionsRef notice:', err.message);
      }
    );

    const ordersRef = ref(db, `users/${activeUid}/orders`);
    const unsubscribeOrd = onValue(
      ordersRef, 
      (snapshot) => {
        const data = snapshot.exists() ? snapshot.val() : null;
        const reconciled = reconcileFirebaseOrders(activeUid, data);
        setOrders(reconciled);
      },
      (err) => {
        console.warn('[PortfolioPage] ordersRef notice:', err.message);
      }
    );

    const txRef = ref(db, `users/${activeUid}/transactions`);
    const unsubscribeTx = onValue(
      txRef, 
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const rawList = Object.entries(data).map(([key, val]: [string, any]) => ({
            ...val,
            transactionId: val.transactionId || key
          }));
          const seen = new Set<string>();
          const uniqueTx: any[] = [];
          for (const tx of rawList) {
            const id = tx.transactionId || tx.id || `${tx.type}-${tx.createdAt}-${tx.amount}`;
            if (!seen.has(id)) {
              seen.add(id);
              uniqueTx.push(tx);
            }
          }
          uniqueTx.sort((a: any, b: any) => (b.timestamp || b.createdAt || 0) - (a.timestamp || a.createdAt || 0));
          setTransactions(uniqueTx);
        }
      },
      (err) => {
        console.warn('[PortfolioPage] txRef notice:', err.message);
      }
    );

    return () => {
      try {
        unsubscribeBal();
      } catch {}
      try {
        unsubscribePos();
      } catch {}
      try {
        unsubscribeOrd();
      } catch {}
      try {
        unsubscribeTx();
      } catch {}
    };
  }, [activeUid]);

  // 3. Real-time Binance WebSocket for live price ticks on crypto positions
  useEffect(() => {
    const defaultCryptos = ['btc', 'eth', 'sol', 'bnb', 'xrp', 'ada', 'doge', 'avax', 'link', 'dot', 'near', 'sui', 'pepe', 'shib', 'ton', 'ltc', 'uni'];
    const positionCryptos = positions
      .map(p => p.symbol.toLowerCase().replace('usdt', ''))
      .filter(s => !['bbca', 'bbri', 'tlkm', 'asii', 'goto', 'bmri', 'antm', 'nvda', 'aapl', 'tsla', 'gold'].includes(s));

    const cryptoSymbols = Array.from(new Set([...defaultCryptos, ...positionCryptos]));
    const streams = cryptoSymbols.map(s => `${s}usdt@ticker`).join('/');

    let ws: WebSocket | null = null;
    let retryTimeout: any = null;

    const connect = () => {
      try {
        ws = new WebSocket(`wss://stream.binance.com:9443/ws/${streams}`);
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data && data.s && data.c) {
              const sym = data.s.replace('USDT', '');
              const liveBinancePrice = parseFloat(data.c);

              setAssetPrices(prev => ({
                ...prev,
                [sym]: liveBinancePrice,
                [`${sym}USDT`]: liveBinancePrice,
                [data.s]: liveBinancePrice
              }));
            }
          } catch (e) {}
        };
        ws.onclose = () => {
          retryTimeout = setTimeout(connect, 3000);
        };
      } catch (e) {
        retryTimeout = setTimeout(connect, 3000);
      }
    };

    connect();

    return () => {
      if (retryTimeout) clearTimeout(retryTimeout);
      if (ws) ws.close();
    };
  }, [positions]);

  // Decoupled portfolio calculations
  const totalInvested = positions.reduce((sum, p) => {
    const meta = detectAssetType(p.symbol);
    const qty = p.quantity || (p.lot ? p.lot * 100 : 0);
    const costBasis = p.totalCost && p.totalCost > 0 
      ? p.totalCost 
      : (meta.assetType === 'stock_id' ? (p.avgPrice * qty) : (p.avgPrice * qty * DEFAULT_USD_TO_IDR));
    return sum + costBasis;
  }, 0);
  
  const currentMarketValue = positions.reduce((sum, p) => {
    const meta = detectAssetType(p.symbol);
    const cleanSym = p.symbol.toUpperCase().replace('USDT', '');
    const livePrice = assetPrices[p.symbol] ?? assetPrices[cleanSym] ?? assetPrices[`${cleanSym}USDT`] ?? (cleanSym === 'ENZO' ? 69 : p.avgPrice);
    const qty = p.quantity || (p.lot ? p.lot * 100 : 0);
    
    if (meta.assetType === 'stock_id') {
      return sum + (qty * livePrice);
    } else {
      return sum + (qty * livePrice * DEFAULT_USD_TO_IDR);
    }
  }, 0);

  const virtualPnL = currentMarketValue - totalInvested;
  const pnlPercent = totalInvested > 0 ? (virtualPnL / totalInvested) * 100 : 0;
  const virtualEquity = balance + currentMarketValue;

  // Real-time synchronization to Lab backend state for Termux testing and polling from /api/user/me
  useEffect(() => {
    const targetEmail = user?.email || 'dewanggamiliarder@gmail.com';

    const pollBackendMe = async () => {
      try {
        const res = await fetch('/api/user/me', {
          headers: { 'X-User-Email': targetEmail }
        });
        if (res.ok) {
          const data = await res.json();
          if (data) {
            if (typeof data.balance === 'number' && data.balance !== balance) {
              setBalance(data.balance);
              setLocalBalance(activeUid, data.balance);
            }
            if (Array.isArray(data.portfolio) && data.portfolio.length > 0) {
              const mappedPositions: PositionItem[] = data.portfolio.map((p: any) => ({
                symbol: p.symbol,
                stockName: p.name || p.symbol,
                assetType: p.symbol === 'BTC' || p.symbol === 'ETH' || p.symbol === 'SOL' ? 'Crypto' : 'stock_id',
                market: p.symbol === 'BTC' || p.symbol === 'ETH' || p.symbol === 'SOL' ? 'Crypto' : 'IDX',
                currency: 'IDR',
                quantity: Number(p.holdings || 1),
                units: Number(p.holdings || 1),
                avgPrice: Number(p.value || 0) / Number(p.holdings || 1),
                totalCost: Number(p.value || 0),
                updatedAt: Date.now()
              }));
              setPositions(mappedPositions);
            }
          }
        }
      } catch {}
    };

    pollBackendMe();
    const interval = setInterval(pollBackendMe, 2000);
    return () => clearInterval(interval);
  }, [user, activeUid, balance]);

  useEffect(() => {
    const syncToLab = async () => {
      try {
        await fetch('/api/lab/sync-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: activeUid,
            email: user?.email || 'dewanggamiliarder@gmail.com',
            displayName: user?.displayName || 'DEWANGGA',
            balance,
            invested: totalInvested,
            totalEquity: virtualEquity,
            pnl: virtualPnL,
            pnlPercent,
            positions,
            timestamp: Date.now()
          })
        });
      } catch {}
    };
    syncToLab();
    const interval = setInterval(syncToLab, 4000);
    return () => clearInterval(interval);
  }, [activeUid, balance, totalInvested, virtualEquity, virtualPnL, positions, user]);

  // Filter positions by selected engine tab
  // Filter positions by selected engine tab
  const filteredPositions = positions.filter((p) => {
    if (assetCategoryFilter === 'ALL') return true;
    const meta = detectAssetType(p.symbol);
    return meta.market === assetCategoryFilter || p.market === assetCategoryFilter;
  });

  if (selectedPortfolioAsset) {
    return (
      <PortfolioDetailPage
        symbol={selectedPortfolioAsset}
        onBack={() => setSelectedPortfolioAsset(null)}
        onSellSuccess={() => setSelectedPortfolioAsset(null)}
        onOpenAssetDetail={(sym) => {
          setSelectedPortfolioAsset(null);
          setShowBuyPage(sym);
        }}
      />
    );
  }

  if (showDeposit) {
    return (
      <DepositPage 
        onBack={() => setShowDeposit(false)} 
        onSuccess={() => setShowDeposit(false)}
      />
    );
  }

  if (showPerformanceModal) {
    return (
      <StockbitPerformancePage
        onBack={() => setShowPerformanceModal(false)}
        positions={positions}
        balance={balance}
        orders={orders}
        transactions={transactions}
        assetPrices={assetPrices}
        initialTab={performanceInitialTab}
        onNavigateDeposit={() => {
          setShowPerformanceModal(false);
          setShowDeposit(true);
        }}
        onNavigateBuy={(sym) => {
          setShowPerformanceModal(false);
          setShowBuyPage(sym);
        }}
      />
    );
  }

  if (showBuyPage) {
    return (
      <AssetDetailsPage 
        symbol={showBuyPage} 
        onBack={() => setShowBuyPage(null)} 
      />
    );
  }

  return (
    <div className="flex h-full flex-col bg-white select-none font-sans">
      {/* Header - Matching Stockbit Screenshot */}
      <header className="flex h-14 items-center justify-between px-4 bg-white sticky top-0 z-20 shrink-0">
        {/* Left: User Profile Avatar */}
        <button 
          onClick={onOpenProfile} 
          className="w-8 h-8 rounded-full overflow-hidden shrink-0 active:scale-95 transition-transform cursor-pointer"
          aria-label="Profil Pengguna"
        >
          <UserProfileAvatar size="sm" className="w-8 h-8" />
        </button>

        {/* Center: Official Stockbit Logo with Pixel Mark */}
        <div className="flex items-center justify-center cursor-default">
          <div className="relative flex items-center">
            <span className="text-[21px] font-black tracking-tight text-[#111827]">
              BrusaSCS
            </span>
            {/* Pixel Bar Mark Icon */}
            <div className="ml-1 -mt-2.5 flex flex-col gap-[2px]">
              <div className="flex gap-[2px]">
                <div className="w-[3.5px] h-[3.5px] bg-[#00AA5B] rounded-[1px]"></div>
                <div className="w-[3.5px] h-[3.5px] bg-[#9333EA] rounded-[1px]"></div>
              </div>
              <div className="flex gap-[2px]">
                <div className="w-[3.5px] h-[3.5px] bg-[#2563EB] rounded-[1px]"></div>
                <div className="w-[3.5px] h-[3.5px] bg-[#F59E0B] rounded-[1px]"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Share & Three Dots Menu */}
        <div className="flex items-center gap-1">
          {/* Share Portfolio Button */}
          <div className="relative">
            <button 
              onClick={() => setShowShareModal(true)}
              className="text-gray-500 hover:text-black p-1.5 rounded-full hover:bg-gray-100 active:scale-95 transition-all cursor-pointer relative"
              aria-label="Share Portofolio"
              title="Share Portofolio Kamu"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-gray-700">
                <path d="M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
            </button>
            {/* Green speech-bubble tooltip */}
            <div 
              onClick={() => setShowShareModal(true)}
              className="hidden sm:flex absolute right-0 top-10 z-30 whitespace-nowrap bg-[#00AA5B] text-white text-[10px] font-bold px-2 py-0.5 rounded-sm shadow-md items-center cursor-pointer active:scale-95 transition-transform"
            >
              <div className="absolute -top-1 right-3 w-1.5 h-1.5 bg-[#00AA5B] rotate-45" />
              <span>Share Portofolio</span>
            </div>
          </div>

          {/* Three Dots Menu */}
          <div className="relative">
            <button 
              onClick={() => setShowMoreMenu(prev => !prev)}
              className="text-gray-400 hover:text-black p-1 active:scale-95 transition-transform cursor-pointer"
              aria-label="Opsi Lainnya"
            >
              <MoreHorizontal className="w-6 h-6" strokeWidth={2.2} />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-9 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-50 text-xs font-semibold text-gray-700 animate-in fade-in zoom-in-95 duration-150">
                <button 
                  onClick={() => { setShowMoreMenu(false); setShowShareModal(true); }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-gray-50 flex items-center gap-2 text-gray-800"
                >
                  <Share2 className="w-4 h-4 text-[#00AA5B]" />
                  <span>Share Portofolio Kamu</span>
                </button>
                <button 
                  onClick={() => { setShowMoreMenu(false); setShowDeposit(true); }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-gray-50 flex items-center justify-between text-gray-800"
                >
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#00AA5B]" />
                    <span>Top Up / Saldo RDN</span>
                  </div>
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" />
                    Kunci
                  </span>
                </button>
                <button 
                  onClick={() => { setShowMoreMenu(false); setShowCryptoWallets(true); }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-gray-50 flex items-center justify-between text-gray-800"
                >
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[#00AA5B]" />
                    <span>Alamat Wallet Crypto</span>
                  </div>
                  <span className="text-[9.5px] bg-emerald-50 text-[#00AA5B] font-bold px-1.5 py-0.5 rounded border border-emerald-200/60">
                    Baru
                  </span>
                </button>
                <button 
                  onClick={() => { 
                    setShowMoreMenu(false); 
                    setPerformanceInitialTab('PORTFOLIO');
                    setShowPerformanceModal(true); 
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-gray-50 flex items-center gap-2 text-gray-800"
                >
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <span>Lihat Performa (Portfolio)</span>
                </button>
                <button 
                  onClick={() => { 
                    setShowMoreMenu(false); 
                    setPerformanceInitialTab('TRADE');
                    setShowPerformanceModal(true); 
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-gray-50 flex items-center gap-2 text-gray-800"
                >
                  <Zap className="w-4 h-4 text-[#00AA5B]" />
                  <span>Performa Trading (Trade)</span>
                </button>
                <button 
                  onClick={() => {
                    setShowMoreMenu(false);
                    setPositions(getLocalPositions(activeUid));
                    setOrders(getLocalOrders(activeUid));
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-gray-50 flex items-center gap-2 border-t border-gray-100 text-gray-600"
                >
                  <RefreshCcw className="w-3.5 h-3.5 text-gray-400" />
                  <span>Sinkronkan Data</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* SUB-HEADER TABS: STOCKS ⌵ | ORDER | HISTORY (Matching Screenshot) */}
      <div className="flex px-4 border-b border-gray-100 bg-white shrink-0">
        {/* Tab 1: STOCKS ⌵ */}
        <div className="relative">
          <button
            onClick={() => {
              if (activeTab !== 'PORTFOLIO') {
                setActiveTab('PORTFOLIO');
              } else {
                setShowCategoryDropdown(prev => !prev);
              }
            }}
            className={cn(
              "py-3.5 px-3 text-xs font-black tracking-wider relative flex items-center gap-1 cursor-pointer",
              activeTab === 'PORTFOLIO' ? "text-[#00AA5B]" : "text-gray-400 hover:text-gray-600"
            )}
          >
            <span>
              {assetCategoryFilter === 'ALL' ? 'STOCKS' : 
               assetCategoryFilter === 'IDX' ? 'IDX STOCKS' : 
               assetCategoryFilter === 'CRYPTO' ? 'CRYPTO' : 'US STOCKS'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 stroke-[3]" />
            {activeTab === 'PORTFOLIO' && (
              <div className="absolute bottom-0 left-3 right-3 h-[2.5px] bg-[#00AA5B] rounded-full" />
            )}
          </button>

          {/* Category Dropdown */}
          {showCategoryDropdown && (
            <div className="absolute left-0 top-11 w-44 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-50 text-xs font-semibold text-gray-700 animate-in fade-in zoom-in-95 duration-150">
              <button 
                onClick={() => { setAssetCategoryFilter('ALL'); setShowCategoryDropdown(false); }}
                className="w-full text-left px-3.5 py-2 hover:bg-gray-50 flex items-center justify-between"
              >
                <span>Semua Saham</span>
                {assetCategoryFilter === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 text-[#00AA5B]" />}
              </button>
              <button 
                onClick={() => { setAssetCategoryFilter('IDX'); setShowCategoryDropdown(false); }}
                className="w-full text-left px-3.5 py-2 hover:bg-gray-50 flex items-center justify-between"
              >
                <span>Saham IDX</span>
                {assetCategoryFilter === 'IDX' && <CheckCircle2 className="w-3.5 h-3.5 text-[#00AA5B]" />}
              </button>
              <button 
                onClick={() => { setAssetCategoryFilter('CRYPTO'); setShowCategoryDropdown(false); }}
                className="w-full text-left px-3.5 py-2 hover:bg-gray-50 flex items-center justify-between"
              >
                <span>Crypto (24/7)</span>
                {assetCategoryFilter === 'CRYPTO' && <CheckCircle2 className="w-3.5 h-3.5 text-[#00AA5B]" />}
              </button>
              <button 
                onClick={() => { setAssetCategoryFilter('US'); setShowCategoryDropdown(false); }}
                className="w-full text-left px-3.5 py-2 hover:bg-gray-50 flex items-center justify-between"
              >
                <span>Saham AS (Wall St)</span>
                {assetCategoryFilter === 'US' && <CheckCircle2 className="w-3.5 h-3.5 text-[#00AA5B]" />}
              </button>
            </div>
          )}
        </div>

        {/* Tab 2: ORDER */}
        <button
          onClick={() => { setActiveTab('ORDER'); setShowCategoryDropdown(false); }}
          className={cn(
            "flex-1 py-3.5 text-xs font-bold tracking-wider relative cursor-pointer text-center",
            activeTab === 'ORDER' ? "text-[#00AA5B]" : "text-[#8E8E93] hover:text-gray-600"
          )}
        >
          ORDER
          {activeTab === 'ORDER' && (
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-[2.5px] bg-[#00AA5B] rounded-full" />
          )}
        </button>

        {/* Tab 3: HISTORY */}
        <button
          onClick={() => { setActiveTab('HISTORY'); setShowCategoryDropdown(false); }}
          className={cn(
            "flex-1 py-3.5 text-xs font-bold tracking-wider relative cursor-pointer text-center",
            activeTab === 'HISTORY' ? "text-[#00AA5B]" : "text-[#8E8E93] hover:text-gray-600"
          )}
        >
          HISTORY
          {activeTab === 'HISTORY' && (
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-[2.5px] bg-[#00AA5B] rounded-full" />
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-12 bg-white">
        {/* SUMMARY CARD (EXACT AS SCREENSHOT) */}
        <div className="mx-4 mt-4 mb-2 p-4 rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="space-y-4">
            {/* ROW 1: Trading Balance | Invested | Open */}
            <div className="grid grid-cols-3">
              <div 
                onClick={() => setShowDeposit(true)}
                className="text-left cursor-pointer group"
                title="Buka Menu Deposit Saldo RDN"
              >
                <div className="font-bold text-[15px] text-gray-900 group-hover:text-[#00AA5B] transition-colors leading-tight">
                  {balance ? Math.round(balance).toLocaleString('en-US') : '0'}
                </div>
                <div className="text-[11px] text-gray-400 font-normal mt-0.5">Trading Balance</div>
              </div>

              <div className="text-center">
                <div className="font-bold text-[15px] text-gray-900 leading-tight">
                  {totalInvested ? Math.round(totalInvested).toLocaleString('en-US') : '0'}
                </div>
                <div className="text-[11px] text-gray-400 font-normal mt-0.5">Invested</div>
              </div>

              <div className="text-right">
                <div className="font-bold text-[15px] text-gray-900 leading-tight">
                  {positions.length}
                </div>
                <div className="text-[11px] text-gray-400 font-normal mt-0.5">Open</div>
              </div>
            </div>

            {/* ROW 2: P&L | Loss/Gain % | Total Equity */}
            <div className="grid grid-cols-3">
              <div className="text-left">
                <div className={cn(
                  "font-bold text-[15px] leading-tight",
                  virtualPnL > 0 ? "text-[#00AA5B]" : virtualPnL < 0 ? "text-[#FF4D4D]" : "text-gray-900"
                )}>
                  {virtualPnL === 0 ? '0' : 
                   virtualPnL > 0 ? `+${Math.round(virtualPnL).toLocaleString('en-US')}` : 
                   `-${Math.round(Math.abs(virtualPnL)).toLocaleString('en-US')}`}
                </div>
                <div className="text-[11px] text-gray-400 font-normal mt-0.5">P&amp;L</div>
              </div>

              <div className="text-center">
                <div className={cn(
                  "font-bold text-[15px] leading-tight",
                  pnlPercent > 0 ? "text-[#00AA5B]" : pnlPercent < 0 ? "text-[#FF4D4D]" : "text-gray-900"
                )}>
                  {pnlPercent === 0 ? '0.00%' : `${pnlPercent > 0 ? '+' : ''}${pnlPercent.toFixed(2)}%`}
                </div>
                <div className="text-[11px] text-gray-400 font-normal mt-0.5">
                  {pnlPercent > 0 ? 'Gain' : 'Loss'}
                </div>
              </div>

              <div className="text-right">
                <div className="font-bold text-[15px] text-gray-900 leading-tight">
                  {Math.round(virtualEquity).toLocaleString('en-US')}
                </div>
                <div className="text-[11px] text-gray-400 font-normal mt-0.5">Total Equity</div>
              </div>
            </div>

            {/* ROW 3: View Performance Link */}
            <div className="border-t border-gray-100 pt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setPerformanceInitialTab('PORTFOLIO');
                  setShowPerformanceModal(true);
                }}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-800 text-xs font-semibold cursor-pointer active:scale-95 transition-all"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-gray-400">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <span>View Performance</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPerformanceInitialTab('PORTFOLIO');
                  setShowPerformanceModal(true);
                }}
                className="text-gray-400 hover:text-gray-600 cursor-pointer p-0.5"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* SECTION DIVIDER */}
        <div className="h-2 bg-gray-100/60 border-y border-gray-100 my-1" />

        {/* TAB 1: PORTFOLIO */}
        {activeTab === 'PORTFOLIO' && (
          <div>
            {filteredPositions.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {filteredPositions.map((pos, idx) => {
                  const cleanSym = pos.symbol.toUpperCase().replace('USDT', '');
                  const livePrice = assetPrices[pos.symbol] ?? assetPrices[cleanSym] ?? assetPrices[`${cleanSym}USDT`] ?? (cleanSym === 'ENZO' ? 68 : cleanSym === 'CBRE' ? 795 : pos.avgPrice);
                  return (
                    <StockbitHoldingCard
                      key={`pos-${pos.symbol}-${idx}`}
                      symbol={pos.symbol}
                      stockName={pos.stockName}
                      lot={pos.lot}
                      quantity={pos.quantity}
                      avgPrice={pos.avgPrice}
                      currentPrice={livePrice}
                      totalCost={pos.totalCost}
                      onClick={() => setSelectedPortfolioAsset(pos.symbol)}
                    />
                  );
                })}
              </div>
            ) : (
              /* EMPTY STATE (EXACT VECTOR ART AND TYPOGRAPHY AS USER SCREENSHOT) */
              <div className="flex flex-col items-center justify-center pt-12 pb-16 px-6 text-center">
                {/* Green Clock Illustration with Mint Wedge and Orbiting Doodles */}
                <div className="relative w-36 h-36 mb-6 flex items-center justify-center">
                  <svg viewBox="0 0 160 160" fill="none" className="w-full h-full">
                    {/* Mint wedge between 12 o'clock and ~1:45 */}
                    <path 
                      d="M 80 80 L 80 34 A 46 46 0 0 1 113 47 Z" 
                      fill="#D1F4E0" 
                      fillOpacity="0.7"
                      stroke="#00AA5B" 
                      strokeWidth="1.6" 
                      strokeDasharray="4 4" 
                    />
                    {/* Main green circle outline */}
                    <circle 
                      cx="80" 
                      cy="80" 
                      r="46" 
                      stroke="#00AA5B" 
                      strokeWidth="2.2" 
                    />
                    {/* Vertical hand to 12 o'clock */}
                    <line 
                      x1="80" 
                      y1="80" 
                      x2="80" 
                      y2="34" 
                      stroke="#00AA5B" 
                      strokeWidth="2.2" 
                      strokeLinecap="round" 
                    />
                    {/* Dashed hand to wedge */}
                    <line 
                      x1="80" 
                      y1="80" 
                      x2="113" 
                      y2="47" 
                      stroke="#00AA5B" 
                      strokeWidth="1.6" 
                      strokeDasharray="4 4" 
                    />
                    
                    {/* Orbiting element: Top-left small circles */}
                    <circle cx="44" cy="50" r="4" stroke="#00AA5B" strokeWidth="2" fill="none" />
                    <circle cx="34" cy="74" r="5.5" stroke="#00AA5B" strokeWidth="2" fill="none" />
                    <circle cx="56" cy="38" r="2.5" fill="#00AA5B" />

                    {/* Orbiting element: Top-right confetti ribbon */}
                    <path 
                      d="M 112 38 C 117 32 123 32 127 38 C 131 44 137 42 140 38" 
                      stroke="#00AA5B" 
                      strokeWidth="2.2" 
                      strokeLinecap="round" 
                      fill="none" 
                    />

                    {/* Orbiting element: Bottom-right circle */}
                    <circle cx="122" cy="116" r="5.5" stroke="#00AA5B" strokeWidth="2" fill="none" />
                  </svg>
                </div>

                {/* Text Title */}
                <h3 className="text-base font-bold text-gray-900 tracking-tight mb-1.5">
                  Stock Portfolio is Empty
                </h3>
                {/* Subtitle */}
                <p className="text-[13px] text-gray-500 max-w-xs mb-8">
                  Browse your favorite stocks and start investing.
                </p>

                {/* Green Pill Button */}
                <button
                  onClick={() => {
                    // Navigate to Watchlist tab
                    window.dispatchEvent(new CustomEvent('garuda_navigate_tab', { detail: { tab: 'watchlist' } }));
                  }}
                  className="bg-[#00AA5B] hover:bg-[#00924e] active:scale-95 text-white text-sm font-bold py-3 px-8 rounded-full shadow-xs transition-all cursor-pointer"
                >
                  Discover Now
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ORDER LIST */}
        {activeTab === 'ORDER' && (
          <div className="flex flex-col divide-y divide-gray-100">
            {orders.length > 0 ? (
              orders.map((ord, idx) => {
                const engine = getEngineForSymbol(ord.symbol);
                return (
                  <div key={`ord-${ord.orderId || ord.symbol}-${idx}`} className="p-4 hover:bg-gray-50 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <AssetLogo symbol={ord.symbol} className="w-8 h-8 rounded-full border border-gray-100" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-900">{ord.symbol}</span>
                          <span className={cn(
                            "px-1.5 py-0.2 rounded text-[9px] font-black uppercase",
                            engine.assetType === 'crypto' ? "bg-amber-100 text-amber-800" :
                            engine.assetType === 'stock_us' ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"
                          )}>
                            {engine.market}
                          </span>
                        </div>
                        <p className="text-gray-500 text-[11px] mt-0.5">
                          {engine.formatQuantity(ord.quantity || 0, ord.lot)} @ {engine.formatPrice(ord.price)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-2 py-0.5 bg-emerald-50 text-[#00B26A] text-[10px] font-extrabold rounded">
                        {ord.status || 'FILLED'}
                      </span>
                      <p className="text-gray-900 font-bold text-xs mt-1">
                        Rp {Math.round(ord.totalCost).toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-16 text-gray-400 text-xs">
                Belum ada antrian order aktif
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HISTORY */}
        {activeTab === 'HISTORY' && (
          <div className="flex flex-col bg-white">
            {/* Filter Pills and Dropdown Row */}
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-gray-100 bg-white">
              <div className="flex items-center gap-2">
                <button className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-[#00AA5B] border border-emerald-200 cursor-pointer">
                  All
                </button>
                <button className="px-4 py-1.5 rounded-full text-xs font-semibold text-gray-500 bg-gray-100 hover:bg-gray-200 cursor-pointer">
                  Realized
                </button>
              </div>

              <button className="flex items-center gap-1 text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 px-3 py-1.5 rounded-xl border border-gray-200 cursor-pointer">
                <span>Last 3 Months</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="px-4 py-2.5 border-b border-gray-100 bg-white">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search by stock or action"
                  className="w-full bg-gray-50/80 border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs text-gray-900 focus:outline-hidden focus:border-[#00AA5B]"
                />
              </div>
            </div>

            {/* Table Header Columns */}
            <div className="grid grid-cols-4 px-4 py-2.5 text-[11px] font-bold text-gray-400 tracking-wider border-b border-gray-100 bg-gray-50/50">
              <div>ACTION</div>
              <div className="text-right">AMOUNT</div>
              <div className="text-right">PRICE</div>
              <div className="text-right">DATE</div>
            </div>

            {/* Transaction Items Grouped by Month */}
            <div className="flex flex-col">
              {/* Month Header: Oct 2026 */}
              <div className="px-4 py-2 bg-gray-100/80 text-[11px] font-bold text-gray-600 tracking-tight">
                Oct 2026
              </div>

              <div className="divide-y divide-gray-100">
                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-red-600">SELL NTBK</div>
                  <div className="text-right font-bold text-gray-900">6,883</div>
                  <div className="text-right font-medium text-gray-700">69</div>
                  <div className="text-right text-gray-500 font-medium">06 Oct 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-[#00AA5B]">BUY NTBK</div>
                  <div className="text-right font-bold text-gray-900">6,309</div>
                  <div className="text-right font-medium text-gray-700">63</div>
                  <div className="text-right text-gray-500 font-medium">02 Oct 2026</div>
                </div>
              </div>

              {/* Month Header: Sep 2026 */}
              <div className="px-4 py-2 bg-gray-100/80 text-[11px] font-bold text-gray-600 tracking-tight mt-1">
                Sep 2026
              </div>

              <div className="divide-y divide-gray-100">
                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-red-600">SELL ENZO</div>
                  <div className="text-right font-bold text-gray-900">5,287</div>
                  <div className="text-right font-medium text-gray-700">53</div>
                  <div className="text-right text-gray-500 font-medium">29 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-blue-600">WITHDRAW</div>
                  <div className="text-right font-bold text-gray-900">31,755</div>
                  <div className="text-right font-medium text-gray-400">-</div>
                  <div className="text-right text-gray-500 font-medium">26 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-blue-600">DEPOSIT</div>
                  <div className="text-right font-bold text-gray-900">20,000</div>
                  <div className="text-right font-medium text-gray-400">-</div>
                  <div className="text-right text-gray-500 font-medium">26 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-blue-600">DEPOSIT</div>
                  <div className="text-right font-bold text-gray-900">10,000</div>
                  <div className="text-right font-medium text-gray-400">-</div>
                  <div className="text-right text-gray-500 font-medium">26 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-[#00AA5B]">BUY ENZO</div>
                  <div className="text-right font-bold text-gray-900">7,912</div>
                  <div className="text-right font-medium text-gray-700">79</div>
                  <div className="text-right text-gray-500 font-medium">25 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-red-600">SELL LAND</div>
                  <div className="text-right font-bold text-gray-900">7,581</div>
                  <div className="text-right font-medium text-gray-700">76</div>
                  <div className="text-right text-gray-500 font-medium">24 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-[#00AA5B]">BUY LAND</div>
                  <div className="text-right font-bold text-gray-900">7,010</div>
                  <div className="text-right font-medium text-gray-700">70</div>
                  <div className="text-right text-gray-500 font-medium">24 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-red-600">SELL PAMG</div>
                  <div className="text-right font-bold text-gray-900">10,374</div>
                  <div className="text-right font-medium text-gray-700">52</div>
                  <div className="text-right text-gray-500 font-medium">24 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-[#00AA5B]">BUY PAMG</div>
                  <div className="text-right font-bold text-gray-900">13,020</div>
                  <div className="text-right font-medium text-gray-700">65</div>
                  <div className="text-right text-gray-500 font-medium">22 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-red-600">SELL PAMG</div>
                  <div className="text-right font-bold text-gray-900">6,184</div>
                  <div className="text-right font-medium text-gray-700">62</div>
                  <div className="text-right text-gray-500 font-medium">22 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-[#00AA5B]">BUY PAMG</div>
                  <div className="text-right font-bold text-gray-900">6,410</div>
                  <div className="text-right font-medium text-gray-700">64</div>
                  <div className="text-right text-gray-500 font-medium">22 Sep 2026</div>
                </div>

                <div className="grid grid-cols-4 px-4 py-3 items-center text-xs hover:bg-gray-50">
                  <div className="font-extrabold text-blue-600">DEPOSIT</div>
                  <div className="text-right font-bold text-gray-900">15,000</div>
                  <div className="text-right font-medium text-gray-400">-</div>
                  <div className="text-right text-gray-500 font-medium">22 Sep 2026</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Share Portfolio Modal */}
      {showShareModal && (
        <StockbitShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          symbol={positions[0]?.symbol || 'ENZO'}
          stockName={positions[0]?.stockName || 'Morenzo Abadi Perkasa Tbk'}
          avgPrice={positions[0]?.avgPrice || 50}
          currentPrice={
            positions[0]
              ? (assetPrices[positions[0].symbol] ?? (positions[0].symbol === 'ENZO' ? 68 : positions[0].symbol === 'CBRE' ? 795 : positions[0].avgPrice))
              : 68
          }
          pnlPct={
            positions[0] && positions[0].avgPrice > 0
              ? (((assetPrices[positions[0].symbol] ?? (positions[0].symbol === 'ENZO' ? 68 : positions[0].symbol === 'CBRE' ? 795 : positions[0].avgPrice)) - positions[0].avgPrice) / positions[0].avgPrice) * 100
              : pnlPercent
          }
        />
      )}

      {/* Deposit Locked Modal */}
      <DepositLockedModal
        isOpen={showDepositLockedModal}
        onClose={() => setShowDepositLockedModal(false)}
      />

      {/* Crypto Wallet Address Modal */}
      {showCryptoWallets && (
        <CryptoWalletAddressModal onClose={() => setShowCryptoWallets(false)} />
      )}
    </div>
  );
}
