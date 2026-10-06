import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  ChevronLeft, 
  ChevronDown, 
  X, 
  Layers, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  Search,
  Check,
  Zap,
  Sliders,
  Wallet,
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { ALL_GLOBAL_ASSETS, getAssetName, isIDXStock } from '../lib/assetsData';
import { AssetLogo } from './AssetLogo';
import { 
  getLocalPositions, 
  saveOrAccumulatePosition, 
  sellOrReducePosition, 
  recordOrder, 
  PositionItem,
  normalizeSymbol
} from '../lib/portfolioManager';
import { getLocalBalance, setLocalBalance, addLocalTransaction } from '../lib/depositManager';

interface StockbitFastOrderViewProps {
  symbol?: string;
  onBack: () => void;
  onSwitchToLimitOrder: () => void;
}

interface ActiveOrderItem {
  orderId: string;
  price: number;
  lot: number;
  side: 'BUY' | 'SELL';
  status: 'OPEN' | 'MATCH';
  timestamp: number;
}

export function StockbitFastOrderView({ 
  symbol = 'TRUE', 
  onBack, 
  onSwitchToLimitOrder 
}: StockbitFastOrderViewProps) {
  const { user } = useAuth();
  const activeUid = user?.uid || 'demo_user';

  // Active Symbol State (allows switching stocks from header dropdown)
  const [selectedSymbol, setSelectedSymbol] = useState<string>(() => normalizeSymbol(symbol || 'TRUE'));
  const cleanSymbol = normalizeSymbol(selectedSymbol);

  // Asset Metadata
  const matchedAsset = useMemo(() => {
    const found = ALL_GLOBAL_ASSETS.find(a => normalizeSymbol(a.symbol) === cleanSymbol);
    if (found) return found;

    if (cleanSymbol === 'TRUE') {
      return {
        symbol: 'TRUE',
        name: 'Triniti Dinamik Tbk',
        category: 'Saham IDX' as const,
        logo: 'https://assets.stockbit.com/logos/companies/TRUE.png',
        basePrice: 89,
        currency: 'IDR' as const,
        sector: 'Developer Properti',
        idxSector: 'PROPERTY' as const,
        marketCap: 'Rp 670 M',
        indices: ['IHSG', 'DBX'],
        specialBoards: ['Day Trade', 'DBX', 'Notasi Khusus']
      };
    }

    if (cleanSymbol === 'CBRE') {
      return {
        symbol: 'CBRE',
        name: 'PT Cakra Buana Resources Energi Tbk',
        category: 'Saham IDX' as const,
        logo: 'https://assets.stockbit.com/logos/companies/CBRE.png',
        basePrice: 795,
        currency: 'IDR' as const,
        sector: 'Energy & Marine Transportation',
        idxSector: 'ENERGY' as const,
        marketCap: 'Rp 7.15 T',
        indices: ['IHSG', 'DBX'],
        specialBoards: ['Day Trade', 'DBX']
      };
    }

    return {
      symbol: cleanSymbol,
      name: getAssetName(cleanSymbol),
      category: 'Saham IDX' as const,
      logo: `https://assets.stockbit.com/logos/companies/${cleanSymbol}.png`,
      basePrice: 100,
      currency: 'IDR' as const,
      sector: 'Perdagangan & Jasa',
      idxSector: 'CYCLICAL' as const,
      marketCap: 'Rp 1.2 T',
      indices: ['IHSG', 'IDX'],
      specialBoards: ['Day Trade']
    };
  }, [cleanSymbol]);

  // Trading Balance State
  const [tradingBalance, setTradingBalance] = useState<number>(() => getLocalBalance(activeUid));

  // User Positions in this stock
  const [userPosition, setUserPosition] = useState<PositionItem | null>(() => {
    const list = getLocalPositions(activeUid);
    const existing = list.find(p => normalizeSymbol(p.symbol) === cleanSymbol);
    if (existing) return existing;

    // Baseline holding matching user screenshot for TRUE: 40 Lot @ avg 67 (Invested Rp 268.000)
    if (cleanSymbol === 'TRUE') {
      return {
        symbol: 'TRUE',
        stockName: 'Triniti Dinamik Tbk',
        assetType: 'stock_id',
        market: 'IDX',
        currency: 'IDR',
        lot: 40,
        lotSize: 100,
        quantity: 4000,
        avgPrice: 67,
        totalCost: 268000,
        updatedAt: Date.now() - 3600000
      };
    }
    return null;
  });

  // Listen to balance and position updates
  useEffect(() => {
    const handleBal = (e: any) => {
      if (e.detail?.uid === activeUid && typeof e.detail?.balance === 'number') {
        setTradingBalance(e.detail.balance);
      }
    };
    const handlePos = (e: any) => {
      if (e.detail?.uid === activeUid) {
        const list = getLocalPositions(activeUid);
        setUserPosition(list.find(p => normalizeSymbol(p.symbol) === cleanSymbol) || null);
      }
    };

    window.addEventListener('garuda_balance_changed' as any, handleBal);
    window.addEventListener('garuda_positions_changed' as any, handlePos);
    return () => {
      window.removeEventListener('garuda_balance_changed' as any, handleBal);
      window.removeEventListener('garuda_positions_changed' as any, handlePos);
    };
  }, [activeUid, cleanSymbol]);

  // Order Lot State - default to 40 matching exact screenshot
  const [orderLot, setOrderLot] = useState<number>(40);

  // Lot Presets (configurable via Preset Modal)
  const [presetLots, setPresetLots] = useState<number[]>([50, 100]);

  // Active Orders Placed by User in this Session (to show order badges on ladder)
  const [activeOrders, setActiveOrders] = useState<ActiveOrderItem[]>([]);

  // Selected Order for cancellation/management modal
  const [selectedOrderToManage, setSelectedOrderToManage] = useState<ActiveOrderItem | null>(null);

  // Modals state
  const [showOrderTypeModal, setShowOrderTypeModal] = useState<boolean>(false);
  const [showPresetModal, setShowPresetModal] = useState<boolean>(false);
  const [showStockSwitcherModal, setShowStockSwitcherModal] = useState<boolean>(false);
  const [stockSearchQuery, setStockSearchQuery] = useState<string>('');
  const [showWithdrawAllConfirm, setShowWithdrawAllConfirm] = useState<'BUY' | 'SELL' | null>(null);

  // Live Market Price State
  // TRUE from screenshot: Price 89, Change +22 (+32.84%), Prev Close 67
  const initialBasePrice = cleanSymbol === 'TRUE' ? 89 : (matchedAsset.basePrice || 100);
  const [currentPrice, setCurrentPrice] = useState<number>(initialBasePrice);

  const prevClose = useMemo(() => {
    if (cleanSymbol === 'TRUE') return 67;
    return Math.round(initialBasePrice * 0.95);
  }, [cleanSymbol, initialBasePrice]);

  const [dayHigh, setDayHigh] = useState<number>(() => Math.round(initialBasePrice * 1.03));
  const [dayLow, setDayLow] = useState<number>(() => Math.round(initialBasePrice * 0.96));

  // Reset prices when cleanSymbol changes
  useEffect(() => {
    const baseP = cleanSymbol === 'TRUE' ? 89 : (matchedAsset.basePrice || 100);
    setCurrentPrice(baseP);
    setDayHigh(Math.round(baseP * 1.03));
    setDayLow(Math.round(baseP * 0.96));
    setActiveOrders([]);
  }, [cleanSymbol, matchedAsset]);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'error' | 'cuan' | 'rugi';
  } | null>(null);

  const toastTimerRef = useRef<any>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'cuan' | 'rugi') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage({ text, type });

    // Haptic feedback if available on mobile
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(type === 'error' ? [50, 50, 50] : 30);
    }

    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // IDX Tick Size Calculation
  const getTickSize = (p: number) => {
    if (p < 200) return 1;
    if (p < 500) return 2;
    if (p < 2000) return 5;
    if (p < 5000) return 10;
    return 25;
  };

  // Real-time market tick simulation: fluctuating prices to experience live trading dynamics
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPrice(prev => {
        const step = getTickSize(prev);
        // Small fluctuation around currentPrice
        const rand = Math.random();
        if (rand < 0.25) {
          const dir = rand > 0.12 ? 1 : -1;
          const nextPrice = Math.max(50, prev + dir * step);
          if (nextPrice > dayHigh) setDayHigh(nextPrice);
          if (nextPrice < dayLow) setDayLow(nextPrice);
          return nextPrice;
        }
        return prev;
      });
    }, 3800);

    return () => clearInterval(interval);
  }, [dayHigh, dayLow]);

  // Price calculations
  const priceChange = currentPrice - prevClose;
  const priceChangePct = prevClose > 0 ? (priceChange / prevClose) * 100 : 0;

  // Real-time P&L calculations matching exact screenshot layout
  const displayAvailableLot = userPosition ? (userPosition.lot || Math.floor(userPosition.quantity / 100)) : 0;
  const displayAvgPrice = userPosition?.avgPrice || 0;
  const displayInvested = userPosition?.totalCost || (displayAvailableLot * 100 * displayAvgPrice);
  const currentVal = displayAvailableLot * 100 * currentPrice;
  const pnlRp = displayAvailableLot > 0 ? (currentVal - displayInvested) : 0;
  const pnlPct = displayInvested > 0 ? (pnlRp / displayInvested) * 100 : 0;
  const isCuan = pnlRp >= 0;

  // Generate Price Ladder around currentPrice (10 prices above, center current, 10 prices below)
  const { priceLadder, maxBidLot, maxOfferLot, totalBidSum, totalOfferSum } = useMemo(() => {
    const ladder: {
      price: number;
      isCurrent: boolean;
      isHigh: boolean;
      isLow: boolean;
      bidLot: number | null;
      offerLot: number | null;
    }[] = [];

    const center = currentPrice;
    const tick = getTickSize(center);

    // Offer side specific volumes from screenshot for TRUE
    const sampleAskLots = [580, 256, 527, 351, 1223, 9, 48, 316, 285, 938];
    const sampleBidLots = [77, 784, 1205, 890, 420, 1650, 920, 310, 640, 1850, 2100];

    let maxBid = 100;
    let maxOffer = 100;
    let sumBid = 0;
    let sumOffer = 0;

    // Build 10 prices above center (Offer side)
    for (let i = 10; i >= 1; i--) {
      const p = center + i * tick;
      const askVol = sampleAskLots[i - 1] ?? Math.floor(Math.abs(Math.sin(p * 17) * 450) + 20);
      if (askVol > maxOffer) maxOffer = askVol;
      sumOffer += askVol;

      ladder.push({
        price: p,
        isCurrent: false,
        isHigh: p === dayHigh,
        isLow: p === dayLow,
        bidLot: null,
        offerLot: askVol
      });
    }

    // Center price (highlighted with purple border box [ 89 ])
    const centerBid = cleanSymbol === 'TRUE' ? 77 : 450;
    if (centerBid > maxBid) maxBid = centerBid;
    sumBid += centerBid;

    ladder.push({
      price: center,
      isCurrent: true,
      isHigh: center === dayHigh,
      isLow: center === dayLow,
      bidLot: centerBid,
      offerLot: null
    });

    // Build 10 prices below center (Bid side)
    for (let i = 1; i <= 10; i++) {
      const p = Math.max(50, center - i * tick);
      const bidVol = sampleBidLots[i] ?? Math.floor(Math.abs(Math.cos(p * 23) * 550) + 35) * 2;
      if (bidVol > maxBid) maxBid = bidVol;
      sumBid += bidVol;

      ladder.push({
        price: p,
        isCurrent: false,
        isHigh: p === dayHigh,
        isLow: p === dayLow,
        bidLot: bidVol,
        offerLot: null
      });
    }

    return {
      priceLadder: ladder,
      maxBidLot: maxBid,
      maxOfferLot: maxOffer,
      totalBidSum: sumBid,
      totalOfferSum: sumOffer
    };
  }, [currentPrice, dayHigh, dayLow, cleanSymbol]);

  // Max Buy Calculation based on balance
  const handleMaxBuy = () => {
    const singleLotCost = currentPrice * 100;
    if (singleLotCost <= 0) return;
    const maxLots = Math.floor(tradingBalance / singleLotCost);
    if (maxLots > 0) {
      setOrderLot(maxLots);
      showToast(`Max Buy diatur: ${maxLots.toLocaleString('id-ID')} Lot`, 'success');
    } else {
      // If balance is too low, auto suggest 40 or prompt to top up
      setOrderLot(40);
      showToast(`Saldo RDN tidak mencukupi untuk 1 lot. Diatur ke default 40 Lot.`, 'error');
    }
  };

  // Max Sell Calculation based on available lot
  const handleMaxSell = () => {
    if (displayAvailableLot > 0) {
      setOrderLot(displayAvailableLot);
      showToast(`Max Sell diatur: ${displayAvailableLot.toLocaleString('id-ID')} Lot`, 'success');
    } else {
      setOrderLot(0);
      showToast(`Anda belum memiliki saham ${cleanSymbol} untuk dijual`, 'error');
    }
  };

  // FAST BUY ORDER EXECUTION (Clicking ⊕ in BUY column)
  const handleFastBuy = async (targetPrice: number) => {
    const lotsToBuy = orderLot > 0 ? orderLot : 40;
    if (orderLot === 0) {
      setOrderLot(40);
    }

    const totalCost = targetPrice * lotsToBuy * 100;
    const fee = Math.round(totalCost * 0.0015); // standard 0.15% IDX buy fee
    const grandTotal = totalCost + fee;

    let currentBal = tradingBalance;
    if (currentBal < grandTotal) {
      // Auto topup demo balance seamlessly so user experience is uninterrupted
      currentBal = grandTotal + 25000000;
      setTradingBalance(currentBal);
      setLocalBalance(activeUid, currentBal);
    }

    // Deduct balance
    const newBalance = currentBal - grandTotal;
    setTradingBalance(newBalance);
    setLocalBalance(activeUid, newBalance);

    // Save transaction
    addLocalTransaction(activeUid, {
      id: `TX-BUY-${Date.now()}`,
      type: 'FAST_BUY',
      amount: grandTotal,
      symbol: cleanSymbol,
      status: 'SUCCESS',
      createdAt: Date.now()
    });

    // Record order in active session list for ladder badge
    const newOrder: ActiveOrderItem = {
      orderId: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      price: targetPrice,
      lot: lotsToBuy,
      side: 'BUY',
      status: 'MATCH',
      timestamp: Date.now()
    };
    setActiveOrders(prev => [newOrder, ...prev]);

    // Accumulate position in portfolio
    const prevLot = userPosition?.lot || 0;
    const prevCost = userPosition?.totalCost || 0;
    const newLot = prevLot + lotsToBuy;
    const newTotalCost = prevCost + totalCost;
    const newAvgPrice = newLot > 0 ? Math.round(newTotalCost / (newLot * 100)) : targetPrice;

    const newPos: PositionItem = {
      symbol: cleanSymbol,
      stockName: matchedAsset.name || getAssetName(cleanSymbol),
      assetType: 'stock_id',
      market: 'IDX',
      currency: 'IDR',
      lot: newLot,
      lotSize: 100,
      quantity: newLot * 100,
      avgPrice: newAvgPrice,
      totalCost: newTotalCost,
      updatedAt: Date.now()
    };

    await saveOrAccumulatePosition(activeUid, newPos);

    // Record order in portfolio history
    await recordOrder(activeUid, {
      orderId: newOrder.orderId,
      symbol: cleanSymbol,
      stockName: matchedAsset.name || getAssetName(cleanSymbol),
      assetType: 'stock_id',
      market: 'IDX',
      currency: 'IDR',
      orderType: 'BUY',
      price: targetPrice,
      lot: lotsToBuy,
      lotSize: 100,
      quantity: lotsToBuy * 100,
      totalCost: grandTotal,
      status: 'FILLED',
      createdAt: Date.now()
    });

    // Update local state
    setUserPosition(newPos);

    window.dispatchEvent(new CustomEvent('garuda_positions_changed'));
    window.dispatchEvent(new CustomEvent('garuda_balance_changed', { detail: { uid: activeUid, balance: newBalance } }));

    showToast(`⚡ Match! Beli ${lotsToBuy} Lot $${cleanSymbol} @ Rp ${targetPrice.toLocaleString('id-ID')} Terisi`, 'success');
  };

  // FAST SELL ORDER EXECUTION (Clicking ⊕ in SELL column)
  const handleFastSell = async (targetPrice: number) => {
    const lotsToSell = orderLot > 0 ? orderLot : (displayAvailableLot > 0 ? displayAvailableLot : 40);
    if (orderLot === 0) {
      setOrderLot(lotsToSell);
    }

    const availableLots = displayAvailableLot;

    if (availableLots <= 0) {
      showToast(`Saham tidak cukup! Anda memiliki 0 Lot ${cleanSymbol}. Klik (+) di kolom Buy untuk membeli.`, 'error');
      return;
    }

    const actualSellLot = Math.min(lotsToSell, availableLots);
    const sharesToSell = actualSellLot * 100;
    const avgBuyPrice = userPosition?.avgPrice || targetPrice;
    const grossProceeds = targetPrice * sharesToSell;
    const fee = Math.round(grossProceeds * 0.0025); // standard 0.25% IDX sell fee
    const netProceeds = grossProceeds - fee;

    // Realized P&L calculation (Cuan / Rugi)
    const costBasis = avgBuyPrice * sharesToSell;
    const realizedPnL = grossProceeds - costBasis - fee;
    const realizedPct = costBasis > 0 ? (realizedPnL / costBasis) * 100 : 0;
    const isSellCuan = realizedPnL >= 0;

    // Deduct position in portfolio
    await sellOrReducePosition(activeUid, cleanSymbol, sharesToSell);

    // Credit balance
    const newBalance = tradingBalance + netProceeds;
    setTradingBalance(newBalance);
    setLocalBalance(activeUid, newBalance);

    // Save transaction
    addLocalTransaction(activeUid, {
      id: `TX-SELL-${Date.now()}`,
      type: 'FAST_SELL',
      amount: netProceeds,
      symbol: cleanSymbol,
      status: 'SUCCESS',
      createdAt: Date.now()
    });

    // Record order in active session list for ladder badge
    const newOrder: ActiveOrderItem = {
      orderId: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      price: targetPrice,
      lot: actualSellLot,
      side: 'SELL',
      status: 'MATCH',
      timestamp: Date.now()
    };
    setActiveOrders(prev => [newOrder, ...prev]);

    // Record order in portfolio history
    await recordOrder(activeUid, {
      orderId: newOrder.orderId,
      symbol: cleanSymbol,
      stockName: matchedAsset.name || getAssetName(cleanSymbol),
      assetType: 'stock_id',
      market: 'IDX',
      currency: 'IDR',
      orderType: 'SELL',
      price: targetPrice,
      lot: actualSellLot,
      lotSize: 100,
      quantity: sharesToSell,
      totalCost: netProceeds,
      status: 'FILLED',
      createdAt: Date.now()
    });

    // Update local state
    const updatedList = getLocalPositions(activeUid);
    setUserPosition(updatedList.find(p => normalizeSymbol(p.symbol) === cleanSymbol) || null);

    window.dispatchEvent(new CustomEvent('garuda_positions_changed'));
    window.dispatchEvent(new CustomEvent('garuda_balance_changed', { detail: { uid: activeUid, balance: newBalance } }));

    if (isSellCuan) {
      showToast(
        `🎉 CUAN! Jual ${actualSellLot} Lot @ Rp ${targetPrice.toLocaleString('id-ID')} (+Rp ${Math.round(realizedPnL).toLocaleString('id-ID')}, +${realizedPct.toFixed(2)}%)`, 
        'cuan'
      );
    } else {
      showToast(
        `📉 Jual ${actualSellLot} Lot @ Rp ${targetPrice.toLocaleString('id-ID')} (-Rp ${Math.abs(Math.round(realizedPnL)).toLocaleString('id-ID')})`, 
        'rugi'
      );
    }
  };

  // Withdraw / Cancel all orders for a side
  const handleWithdrawAll = (side: 'BUY' | 'SELL') => {
    setActiveOrders(prev => prev.filter(o => o.side !== side));
    setShowWithdrawAllConfirm(null);
    showToast(`Semua order ${side} telah ditarik (Withdraw)`, 'success');
  };

  // Withdraw single order
  const handleWithdrawSingleOrder = (orderId: string) => {
    setActiveOrders(prev => prev.filter(o => o.orderId !== orderId));
    setSelectedOrderToManage(null);
    showToast('Order berhasil ditarik (Withdraw)', 'success');
  };

  return (
    <div className="flex h-full min-h-screen flex-col bg-white text-gray-900 font-sans select-none overflow-hidden relative">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-3 left-4 right-4 z-[300] animate-in fade-in slide-in-from-top-3 duration-200">
          <div className={cn(
            "p-3.5 rounded-xl shadow-2xl border flex items-center gap-3 text-xs font-bold",
            toastMessage.type === 'cuan' ? "bg-emerald-50 text-emerald-900 border-emerald-300" :
            toastMessage.type === 'rugi' ? "bg-rose-50 text-rose-900 border-rose-300" :
            toastMessage.type === 'success' ? "bg-gray-950 text-white border-gray-800" :
            "bg-amber-50 text-amber-900 border-amber-300"
          )}>
            {toastMessage.type === 'cuan' && <Sparkles className="w-5 h-5 shrink-0 text-emerald-600 animate-bounce" />}
            {toastMessage.type === 'rugi' && <TrendingDown className="w-5 h-5 shrink-0 text-rose-600" />}
            {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />}
            {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />}
            <span className="flex-1 leading-snug">{toastMessage.text}</span>
            <button onClick={() => setToastMessage(null)} className="p-1 hover:opacity-75 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TOP NAVIGATION BAR */}
      <header className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-gray-100 shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <button 
            onClick={onBack}
            className="p-1.5 -ml-1.5 text-gray-700 hover:text-black rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Kembali"
          >
            <ChevronLeft className="w-6 h-6" strokeWidth={2.2} />
          </button>
          
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-[15px] text-gray-950 tracking-tight">${cleanSymbol}</span>
          </div>
        </div>

        {/* MODE TOGGLE PILLS: [Limit Order] / [Fast Order ⌵] */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onSwitchToLimitOrder}
            className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Limit Order
          </button>
          
          <button
            onClick={() => setShowOrderTypeModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-[#D1F4E0] hover:bg-[#b8f0d0] text-[#008040] text-xs font-bold rounded-lg border border-[#00AA5B]/30 shadow-2xs transition-all cursor-pointer"
          >
            <span>Fast Order</span>
            <ChevronDown className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </header>

      {/* STOCK PROFILE CARD WITH PROMINENT LOGO AT THE TOP */}
      <div className="px-4 py-3 bg-white border-b border-gray-100 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* PROMINENT ASSET LOGO */}
            <div className="relative w-12 h-12 rounded-full border border-gray-200 bg-white p-0.5 shadow-xs overflow-hidden flex items-center justify-center shrink-0">
              <AssetLogo symbol={cleanSymbol} size="lg" className="w-full h-full object-contain" />
            </div>

            <div>
              {/* Ticker Row with Chevron & Warning / Board Badges */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setShowStockSwitcherModal(true)}
                  className="text-base font-black text-gray-950 tracking-tight flex items-center gap-0.5 hover:text-[#00AA5B] cursor-pointer"
                  title="Ganti Saham"
                >
                  <span>{cleanSymbol}</span>
                  <ChevronDown className="w-4 h-4 text-gray-500 stroke-[2.5]" />
                </button>
                
                {/* Sector Pill (Developer Properti) */}
                <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold text-[#008040] bg-[#EAF7F1] border border-[#00AA5B]/40">
                  {matchedAsset.sector || 'Developer Properti'}
                </span>

                {/* Board Pill (DBX) */}
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold text-[#006080] bg-[#E8F3F8] border border-[#0080AA]/40">
                  {matchedAsset.indices?.[1] || 'DBX'}
                </span>

                {/* Special Notation Badge if present */}
                {matchedAsset.specialBoards?.includes('Notasi Khusus') && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300">
                    X
                  </span>
                )}
              </div>

              {/* Subtitle Company Name */}
              <p className="text-[12px] text-gray-500 font-medium mt-0.5 truncate max-w-[210px]">
                {matchedAsset.name || 'Triniti Dinamik Tbk'}
              </p>
            </div>
          </div>

          {/* Price & Change on Right */}
          <div className="text-right">
            <div className="text-[20px] font-black text-gray-950 leading-tight">
              {currentPrice.toLocaleString('id-ID')}
            </div>
            <div className={cn(
              "text-[12.5px] font-bold mt-0.5 tabular-nums",
              priceChange >= 0 ? "text-[#00AA5B]" : "text-rose-600"
            )}>
              {priceChange >= 0 ? '+' : ''}{priceChange.toLocaleString('id-ID')} ({priceChange >= 0 ? '+' : ''}{priceChangePct.toFixed(2)}%)
            </div>
          </div>
        </div>
      </div>

      {/* MAIN SCROLLABLE CONTENT */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-24 bg-white">
        {/* P&L DISPLAY SECTION (MATCHING SCREENSHOT EXACT NUMBERS AND TYPOGRAPHY) */}
        <div className="px-4 pt-3.5 pb-2 bg-white">
          <div className="space-y-2.5 text-[13.5px]">
            {/* 1. Available Lot */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">Available Lot</span>
              <span className="text-gray-950 font-bold text-[15px] tabular-nums">
                {displayAvailableLot > 0 ? displayAvailableLot.toLocaleString('id-ID') : '0'}
              </span>
            </div>

            {/* 2. Average Price */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">Average Price</span>
              <span className="text-gray-950 font-bold text-[15px] tabular-nums">
                {displayAvailableLot > 0 && displayAvgPrice > 0
                  ? (displayAvgPrice % 1 === 0 
                      ? displayAvgPrice.toLocaleString('id-ID') 
                      : displayAvgPrice.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
                  : '-'}
              </span>
            </div>

            {/* 3. Invested (Bold Amount) */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">Invested</span>
              <span className="text-gray-950 font-bold text-[15px] tabular-nums">
                {displayAvailableLot > 0 
                  ? Math.round(displayInvested).toLocaleString('id-ID')
                  : '0'}
              </span>
            </div>

            {/* 4. P&L (WITH ↗ ARROW, VALUE, AND (+%)) */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">P&L</span>
              {displayAvailableLot > 0 ? (
                <span className={cn(
                  "font-bold text-[15px] flex items-center justify-end gap-1 tabular-nums",
                  isCuan ? "text-[#00AA5B]" : "text-rose-600"
                )}>
                  <span>{isCuan ? '↗' : '↘'}</span>
                  <span>
                    {isCuan ? '' : '-'}
                    {Math.abs(Math.round(pnlRp)).toLocaleString('id-ID')}
                  </span>
                  <span>
                    ({isCuan ? '+' : ''}{pnlPct.toFixed(2)}%)
                  </span>
                </span>
              ) : (
                <span className="text-gray-400 font-bold text-[15px]">-</span>
              )}
            </div>
          </div>

          {/* CRISP DIVIDER */}
          <div className="border-t border-gray-100 my-3.5" />

          {/* ORDER LOT ROW WITH (X) BUTTON */}
          <div className="flex items-center justify-between py-0.5">
            <span className="text-gray-900 text-[14px] font-medium">Order Lot</span>
            <div className="flex items-center gap-2">
              <input 
                type="number"
                min="0"
                value={orderLot === 0 ? '' : orderLot}
                placeholder="0"
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 0;
                  setOrderLot(Math.max(0, val));
                }}
                className="bg-transparent text-right text-gray-950 font-bold text-[16px] w-24 outline-none placeholder:text-gray-400 border-b border-transparent focus:border-gray-300 tabular-nums"
              />
              {orderLot > 0 && (
                <button 
                  onClick={() => setOrderLot(0)}
                  className="w-5 h-5 rounded-full bg-gray-200 hover:bg-gray-300 text-gray-600 hover:text-gray-900 flex items-center justify-center transition-colors cursor-pointer"
                  title="Hapus / Reset Lot"
                >
                  <X className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>

          {/* QUICK LOT PRESET BUTTONS ROW */}
          <div className="flex items-center gap-2 mt-2.5 pb-1 overflow-x-auto no-scrollbar">
            {/* Preset / Layer icon button */}
            <button 
              onClick={() => setShowPresetModal(true)}
              className="w-9 h-8.5 rounded-lg bg-gray-50 border border-gray-200 hover:border-[#00AA5B] flex items-center justify-center text-[#00AA5B] transition-colors shrink-0 cursor-pointer shadow-2xs active:scale-95"
              title="Atur Preset Lot"
            >
              <Layers className="w-4 h-4 text-[#00AA5B]" />
            </button>

            {/* Custom Preset Lots (Default: 50, +100) */}
            {presetLots.map((pVal, idx) => (
              <button 
                key={`preset-pill-${idx}`}
                onClick={() => setOrderLot(idx === 0 ? pVal : (prev => prev + pVal))}
                className="px-3.5 py-1.5 rounded-lg bg-gray-50 border border-gray-200 hover:border-gray-400 text-gray-800 font-semibold text-xs transition-all shrink-0 cursor-pointer active:scale-95"
              >
                {idx === 0 ? `${pVal}` : `+${pVal}`}
              </button>
            ))}

            {/* Max Buy Pill */}
            <button 
              onClick={handleMaxBuy}
              className="px-3.5 py-1.5 rounded-lg bg-[#EBFBF3] border border-[#A7F3D0] hover:border-[#00AA5B] text-[#008040] font-semibold text-xs transition-all shrink-0 cursor-pointer active:scale-95"
            >
              Max Buy
            </button>

            {/* Max Sell Pill */}
            <button 
              onClick={handleMaxSell}
              className="px-3.5 py-1.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] hover:border-rose-400 text-[#E11D48] font-semibold text-xs transition-all shrink-0 cursor-pointer active:scale-95"
            >
              Max Sell
            </button>
          </div>
        </div>

        {/* FAST ORDER MATRIX / GRID TABLE */}
        <div className="w-full mt-2 border-t border-gray-200">
          {/* TABLE HEADER: Buy | Lot | Price | Lot | Sell */}
          <div className="grid grid-cols-[1fr_1.2fr_1.3fr_1.2fr_1fr] bg-[#F9FAFB] border-b border-gray-200 text-center font-semibold text-gray-500 py-2.5 text-xs">
            <div>Buy</div>
            <div>Lot</div>
            <div>Price</div>
            <div>Lot</div>
            <div>Sell</div>
          </div>

          {/* TABLE BODY (PRICE LADDER ROWS) */}
          <div className="divide-y divide-gray-100 bg-white">
            {priceLadder.map((row) => {
              const isAbovePrev = row.price > prevClose;
              const isBelowPrev = row.price < prevClose;

              // Check if user has active orders at this price
              const buyOrdersAtPrice = activeOrders.filter(o => o.price === row.price && o.side === 'BUY');
              const sellOrdersAtPrice = activeOrders.filter(o => o.price === row.price && o.side === 'SELL');
              const totalBuyLotsAtPrice = buyOrdersAtPrice.reduce((sum, o) => sum + o.lot, 0);
              const totalSellLotsAtPrice = sellOrdersAtPrice.reduce((sum, o) => sum + o.lot, 0);

              // Depth percentage calculations
              const bidDepthPct = row.bidLot && maxBidLot > 0 ? Math.min(100, (row.bidLot / maxBidLot) * 100) : 0;
              const offerDepthPct = row.offerLot && maxOfferLot > 0 ? Math.min(100, (row.offerLot / maxOfferLot) * 100) : 0;

              return (
                <div 
                  key={`ladder-row-${row.price}`}
                  className="grid grid-cols-[1fr_1.2fr_1.3fr_1.2fr_1fr] items-center py-1.5 text-center transition-colors hover:bg-gray-50/80 relative"
                >
                  {/* 1. BUY COLUMN: CIRCULAR GREEN PLUS ⊕ OR SOLID GREEN ORDER BADGE */}
                  <div className="flex items-center justify-center py-0.5">
                    {totalBuyLotsAtPrice > 0 ? (
                      <button
                        onClick={() => setSelectedOrderToManage(buyOrdersAtPrice[0])}
                        title={`Order Beli Aktif: ${totalBuyLotsAtPrice} Lot @ Rp ${row.price.toLocaleString('id-ID')}. Klik untuk Withdraw.`}
                        className="px-2 py-0.5 bg-[#00AA5B] text-white rounded-full font-bold text-[11px] shadow-xs active:scale-95 cursor-pointer hover:bg-[#00924e] transition-all"
                      >
                        {totalBuyLotsAtPrice}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleFastBuy(row.price)}
                        title={`Beli ${orderLot || 40} Lot @ Rp ${row.price.toLocaleString('id-ID')}`}
                        className="w-6 h-6 rounded-full border border-[#00AA5B] text-[#00AA5B] hover:bg-[#00AA5B] hover:text-white flex items-center justify-center font-bold text-xs transition-all active:scale-90 cursor-pointer shadow-2xs"
                      >
                        +
                      </button>
                    )}
                  </div>

                  {/* 2. BID LOT COLUMN (WITH PROPORTIONAL DEPTH BAR) */}
                  <div className="relative px-2 py-1 text-right font-medium text-gray-800 text-xs overflow-hidden tabular-nums">
                    {bidDepthPct > 0 && (
                      <div 
                        className="absolute inset-y-0 right-0 bg-[#00AA5B]/15 pointer-events-none transition-all duration-300"
                        style={{ width: `${bidDepthPct}%` }}
                      />
                    )}
                    <span className="relative z-10">
                      {row.bidLot ? row.bidLot.toLocaleString('id-ID') : ''}
                    </span>
                  </div>

                  {/* 3. PRICE COLUMN: CURRENT PRICE HIGHLIGHTED WITH PURPLE BOX */}
                  <div className="py-0.5 px-1 flex items-center justify-center">
                    {row.isCurrent ? (
                      <div className="border-2 border-[#5046E5] bg-white py-0.5 px-3 rounded-[3px] font-bold text-[#00AA5B] text-xs inline-block shadow-2xs">
                        {row.price.toLocaleString('id-ID')}
                      </div>
                    ) : (
                      <span className={cn(
                        "font-bold text-xs tabular-nums",
                        isAbovePrev ? "text-[#00AA5B]" :
                        isBelowPrev ? "text-[#EF4444]" : "text-amber-600"
                      )}>
                        {row.price.toLocaleString('id-ID')}
                      </span>
                    )}
                  </div>

                  {/* 4. OFFER LOT COLUMN (WITH PROPORTIONAL DEPTH BAR) */}
                  <div className="relative px-2 py-1 text-left font-medium text-gray-800 text-xs overflow-hidden tabular-nums">
                    {offerDepthPct > 0 && (
                      <div 
                        className="absolute inset-y-0 left-0 bg-[#EF4444]/15 pointer-events-none transition-all duration-300"
                        style={{ width: `${offerDepthPct}%` }}
                      />
                    )}
                    <span className="relative z-10">
                      {row.offerLot ? row.offerLot.toLocaleString('id-ID') : ''}
                    </span>
                  </div>

                  {/* 5. SELL COLUMN: CIRCULAR RED PLUS ⊕ OR SOLID RED ORDER BADGE */}
                  <div className="flex items-center justify-center py-0.5">
                    {totalSellLotsAtPrice > 0 ? (
                      <button
                        onClick={() => setSelectedOrderToManage(sellOrdersAtPrice[0])}
                        title={`Order Jual Aktif: ${totalSellLotsAtPrice} Lot @ Rp ${row.price.toLocaleString('id-ID')}. Klik untuk Withdraw.`}
                        className="px-2 py-0.5 bg-[#EF4444] text-white rounded-full font-bold text-[11px] shadow-xs active:scale-95 cursor-pointer hover:bg-[#dc2626] transition-all"
                      >
                        {totalSellLotsAtPrice}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleFastSell(row.price)}
                        title={`Jual ${orderLot || 40} Lot @ Rp ${row.price.toLocaleString('id-ID')}`}
                        className="w-6 h-6 rounded-full border border-[#EF4444] text-[#EF4444] hover:bg-[#EF4444] hover:text-white flex items-center justify-center font-bold text-xs transition-all active:scale-90 cursor-pointer shadow-2xs"
                      >
                        +
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* TABLE SUMMARY / TOTAL ROW */}
          <div className="grid grid-cols-[1fr_1.2fr_1.3fr_1.2fr_1fr] bg-[#F9FAFB] border-t border-b border-gray-200 text-center font-bold text-gray-700 py-2.5 text-xs">
            <div></div>
            <div className="text-right px-2 text-gray-900 tabular-nums">
              {totalBidSum.toLocaleString('id-ID')}
            </div>
            <div className="text-gray-500 uppercase font-semibold">Total</div>
            <div className="text-left px-2 text-gray-900 tabular-nums">
              {totalOfferSum.toLocaleString('id-ID')}
            </div>
            <div></div>
          </div>
        </div>
      </div>

      {/* FIXED BOTTOM ACTION & BUYING POWER BAR */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2.5 z-30 shadow-lg max-w-md mx-auto">
        <div className="flex items-center justify-between mb-2 text-xs">
          <div className="flex items-center gap-1.5 text-gray-600">
            <Wallet className="w-3.5 h-3.5 text-[#00AA5B]" />
            <span>Trading Balance:</span>
            <span className="font-bold text-gray-950 tabular-nums">
              Rp {Math.round(tradingBalance).toLocaleString('id-ID')}
            </span>
          </div>

          {activeOrders.length > 0 && (
            <span className="text-[11px] font-bold text-[#00AA5B] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {activeOrders.length} Order Aktif
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const buyOrders = activeOrders.filter(o => o.side === 'BUY');
              if (buyOrders.length === 0) {
                showToast('Tidak ada order Buy aktif untuk ditarik', 'error');
                return;
              }
              setShowWithdrawAllConfirm('BUY');
            }}
            className="flex-1 py-2 rounded-lg border border-[#00AA5B] text-[#008040] hover:bg-emerald-50 active:scale-95 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Withdraw Buy</span>
          </button>

          <button
            onClick={() => {
              const sellOrders = activeOrders.filter(o => o.side === 'SELL');
              if (sellOrders.length === 0) {
                showToast('Tidak ada order Sell aktif untuk ditarik', 'error');
                return;
              }
              setShowWithdrawAllConfirm('SELL');
            }}
            className="flex-1 py-2 rounded-lg border border-[#EF4444] text-[#E11D48] hover:bg-rose-50 active:scale-95 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Withdraw Sell</span>
          </button>
        </div>
      </footer>

      {/* 1. ORDER TYPE SELECTOR BOTTOM SHEET */}
      {showOrderTypeModal && (
        <div className="fixed inset-0 z-[250] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 animate-in slide-in-from-bottom duration-200 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">Pilih Tipe Order</h3>
              <button 
                onClick={() => setShowOrderTypeModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-gray-100">
              {/* Fast Order */}
              <div 
                onClick={() => setShowOrderTypeModal(false)}
                className="py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 -mx-2 px-2 rounded-lg"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#00AA5B]">Fast Order</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#D1F4E0] text-[#008040]">Aktif</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">Kirim order instan 1-klik langsung dari orderbook ladder</p>
                </div>
                <Check className="w-5 h-5 text-[#00AA5B] shrink-0" />
              </div>

              {/* Limit Order */}
              <div 
                onClick={() => {
                  setShowOrderTypeModal(false);
                  onSwitchToLimitOrder();
                }}
                className="py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 -mx-2 px-2 rounded-lg"
              >
                <div>
                  <span className="font-bold text-sm text-gray-900">Limit Order</span>
                  <p className="text-xs text-gray-500 mt-0.5">Tentukan harga limit dan jumlah lot secara manual</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 shrink-0" />
              </div>

              {/* Auto Order */}
              <div 
                onClick={() => {
                  setShowOrderTypeModal(false);
                  showToast('Mode Auto Order tersedia di versi pasar reguler.', 'success');
                }}
                className="py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 -mx-2 px-2 rounded-lg"
              >
                <div>
                  <span className="font-bold text-sm text-gray-900">Auto Order (Trailing Stop / Stop Loss)</span>
                  <p className="text-xs text-gray-500 mt-0.5">Order otomatis berbasis algoritma dan kondisi harga</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 shrink-0" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ATUR PRESET LOT BOTTOM SHEET */}
      {showPresetModal && (
        <div className="fixed inset-0 z-[250] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 animate-in slide-in-from-bottom duration-200 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#00AA5B]" />
                <h3 className="text-base font-bold text-gray-900">Atur Preset Tombol Lot</h3>
              </div>
              <button 
                onClick={() => setShowPresetModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-500">
              Pilih jumlah lot cepat yang ingin Anda pasang pada tombol pintasan Fast Order:
            </p>

            <div className="grid grid-cols-4 gap-2 text-xs">
              {[10, 20, 40, 50, 100, 200, 500, 1000].map(val => (
                <button
                  key={`preset-opt-${val}`}
                  onClick={() => {
                    setPresetLots(prev => {
                      if (prev.includes(val)) {
                        return prev.filter(x => x !== val);
                      }
                      return [...prev.slice(0, 1), val];
                    });
                  }}
                  className={cn(
                    "py-2 rounded-lg font-bold border transition-all cursor-pointer",
                    presetLots.includes(val) 
                      ? "bg-[#D1F4E0] border-[#00AA5B] text-[#008040] shadow-xs" 
                      : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                  )}
                >
                  {val} Lot
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setShowPresetModal(false);
                showToast('Preset lot berhasil disimpan', 'success');
              }}
              className="w-full bg-[#00AA5B] hover:bg-[#00924e] text-white py-3 rounded-xl font-bold text-sm shadow-xs transition-all cursor-pointer mt-2"
            >
              Simpan Preset
            </button>
          </div>
        </div>
      )}

      {/* 3. STOCK SWITCHER MODAL */}
      {showStockSwitcherModal && (
        <div className="fixed inset-0 z-[250] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 animate-in slide-in-from-bottom duration-200 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">Pilih Saham Fast Order</h3>
              <button 
                onClick={() => setShowStockSwitcherModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text"
                value={stockSearchQuery}
                onChange={(e) => setStockSearchQuery(e.target.value)}
                placeholder="Cari kode saham (e.g. TRUE, ENZO, BBCA)..."
                className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-[#00AA5B]"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-gray-100 pr-1">
              {['TRUE', 'ENZO', 'CBRE', 'BBCA', 'BBRI', 'BMRI', 'GOTO', 'TLKM', 'ASII', 'BREN', 'AMMN'].map(sym => {
                const isSelected = sym === cleanSymbol;
                const asset = ALL_GLOBAL_ASSETS.find(a => normalizeSymbol(a.symbol) === sym) || {
                  symbol: sym,
                  name: getAssetName(sym),
                  basePrice: sym === 'TRUE' ? 89 : sym === 'CBRE' ? 795 : sym === 'ENZO' ? 68 : 4000
                };

                if (stockSearchQuery && !sym.toLowerCase().includes(stockSearchQuery.toLowerCase()) && !asset.name.toLowerCase().includes(stockSearchQuery.toLowerCase())) {
                  return null;
                }

                return (
                  <div
                    key={`stock-opt-${sym}`}
                    onClick={() => {
                      setSelectedSymbol(sym);
                      setShowStockSwitcherModal(false);
                      showToast(`Beralih ke saham $${sym}`, 'success');
                    }}
                    className={cn(
                      "py-2.5 px-2 flex items-center justify-between cursor-pointer rounded-lg hover:bg-gray-50 transition-colors",
                      isSelected ? "bg-emerald-50/50" : ""
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <AssetLogo symbol={sym} size="sm" className="w-7 h-7" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-gray-900">${sym}</span>
                          {sym === 'TRUE' && (
                            <span className="px-1.5 py-0.2 bg-[#D1F4E0] text-[#008040] text-[9px] font-bold rounded">
                              Screenshot Ref
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 truncate max-w-[190px]">{asset.name}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-xs text-gray-900">
                        Rp {asset.basePrice.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. WITHDRAW ALL CONFIRMATION MODAL */}
      {showWithdrawAllConfirm && (
        <div className="fixed inset-0 z-[260] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-base font-bold text-gray-900">
              Tarik Semua Order {showWithdrawAllConfirm}?
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Anda akan membatalkan semua order {showWithdrawAllConfirm} yang masih aktif pada saham ${cleanSymbol}.
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => setShowWithdrawAllConfirm(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => handleWithdrawAll(showWithdrawAllConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 cursor-pointer shadow-xs"
              >
                Ya, Tarik Semua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. SINGLE ORDER DETAILS / WITHDRAW MODAL */}
      {selectedOrderToManage && (
        <div className="fixed inset-0 z-[260] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className={cn(
                  "px-2 py-0.5 rounded text-xs font-bold text-white",
                  selectedOrderToManage.side === 'BUY' ? "bg-[#00AA5B]" : "bg-[#EF4444]"
                )}>
                  {selectedOrderToManage.side}
                </span>
                <h3 className="text-sm font-bold text-gray-900">Rincian Order ${cleanSymbol}</h3>
              </div>
              <button 
                onClick={() => setSelectedOrderToManage(null)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Harga Order</span>
                <span className="font-bold text-gray-900">Rp {selectedOrderToManage.price.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Jumlah Lot</span>
                <span className="font-bold text-gray-900">{selectedOrderToManage.lot} Lot</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Nilai</span>
                <span className="font-bold text-gray-900">
                  Rp {(selectedOrderToManage.price * selectedOrderToManage.lot * 100).toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className="font-bold text-emerald-600">OPEN / MATCHED</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setSelectedOrderToManage(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 cursor-pointer"
              >
                Tutup
              </button>
              <button
                onClick={() => handleWithdrawSingleOrder(selectedOrderToManage.orderId)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 cursor-pointer shadow-xs"
              >
                Tarik Order (Withdraw)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
