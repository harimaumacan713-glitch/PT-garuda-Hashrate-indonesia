import React, { useState, useEffect, useRef } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Zap, 
  ArrowUpRight, 
  ArrowDownRight, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Layers,
  Flame,
  ChevronRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import { getLocalBalance, setLocalBalance } from '../lib/depositManager';
import { getLocalPositions, setLocalPositions, getLocalPosition, PositionItem } from '../lib/portfolioManager';
import { auth } from '../lib/firebase';

interface OrderBookRow {
  freqBid: string;
  lotBid: number;
  bidPrice: number;
  askPrice: number;
  lotAsk: number;
  freqAsk: string;
}

interface RunningTrade {
  id: string;
  time: string;
  price: number;
  lot: number;
  action: 'BUY' | 'SELL';
  buyerBroker: string;
  sellerBroker: string;
}

interface RealTimeScalpingOrderbookProps {
  symbol: string;
  displaySymbol: string;
  currentPrice: number;
  previousClose: number;
  isIdr?: boolean;
  onPriceSelect?: (price: number) => void;
  onOrderSuccess?: () => void;
}

const BROKER_CODES = ['YP', 'PD', 'CC', 'XC', 'XL', 'NI', 'SQ', 'GR', 'CP', 'BK', 'CS', 'KZ', 'AK', 'DR', 'EP', 'OD', 'KK'];

export const RealTimeScalpingOrderbook: React.FC<RealTimeScalpingOrderbookProps> = ({
  symbol,
  displaySymbol,
  currentPrice: initialCurrentPrice,
  previousClose,
  isIdr = true,
  onPriceSelect,
  onOrderSuccess
}) => {
  const [livePrice, setLivePrice] = useState<number>(initialCurrentPrice);
  const [orderRows, setOrderRows] = useState<OrderBookRow[]>([]);
  const [runningTrades, setRunningTrades] = useState<RunningTrade[]>([]);
  const [orderLot, setOrderLot] = useState<number>(10);
  const [activeTab, setActiveTab] = useState<'orderbook' | 'trades'>('orderbook');
  const [scalpToast, setScalpToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // User position & balance
  const activeUid = auth.currentUser?.uid || 'demo_user';
  const [userPos, setUserPos] = useState<PositionItem | null>(() => getLocalPosition(activeUid, symbol) || getLocalPosition(activeUid, displaySymbol));
  const [balance, setBalance] = useState<number>(() => getLocalBalance(activeUid) || 50000000);

  // Calculate step based on IDX fractional rules
  const getStep = (p: number) => {
    if (!isIdr) return p > 100 ? 0.25 : 0.01;
    if (p >= 5000) return 25;
    if (p >= 2000) return 10;
    if (p >= 500) return 5;
    if (p >= 200) return 2;
    return 1;
  };

  // Generate initial rows
  const generateLadder = (centerPrice: number): OrderBookRow[] => {
    const step = getStep(centerPrice);
    return Array.from({ length: 8 }, (_, i) => {
      const bidP = Math.max(1, centerPrice - i * step);
      const askP = centerPrice + (i + 1) * step;
      const baseBidLot = Math.floor(Math.random() * 35000) + 12000 + (8 - i) * 6000;
      const baseAskLot = Math.floor(Math.random() * 32000) + 11000 + (8 - i) * 5500;
      return {
        freqBid: (Math.floor(Math.random() * 400) + 80).toString(),
        lotBid: baseBidLot,
        bidPrice: bidP,
        askPrice: askP,
        lotAsk: baseAskLot,
        freqAsk: (Math.floor(Math.random() * 400) + 80).toString()
      };
    });
  };

  // Initialize ladder and seed running trades
  useEffect(() => {
    setLivePrice(initialCurrentPrice);
    setOrderRows(generateLadder(initialCurrentPrice));

    // Seed 10 recent running trades
    const step = getStep(initialCurrentPrice);
    const now = new Date();
    const seeded: RunningTrade[] = Array.from({ length: 8 }, (_, i) => {
      const t = new Date(now.getTime() - (8 - i) * 2000);
      const isBuy = Math.random() > 0.45;
      const p = isBuy ? initialCurrentPrice + (Math.random() > 0.6 ? step : 0) : initialCurrentPrice;
      const bBroker = BROKER_CODES[Math.floor(Math.random() * BROKER_CODES.length)];
      let sBroker = BROKER_CODES[Math.floor(Math.random() * BROKER_CODES.length)];
      while (sBroker === bBroker) {
        sBroker = BROKER_CODES[Math.floor(Math.random() * BROKER_CODES.length)];
      }
      return {
        id: `trade_init_${i}`,
        time: t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace('.', ':'),
        price: p,
        lot: (Math.floor(Math.random() * 25) + 1) * 50,
        action: (isBuy ? 'BUY' : 'SELL') as 'BUY' | 'SELL',
        buyerBroker: bBroker,
        sellerBroker: sBroker
      };
    }).reverse();

    setRunningTrades(seeded);
  }, [initialCurrentPrice, symbol]);

  // LIVE TICK ENGINE: Organic scalping movement
  useEffect(() => {
    const timer = setInterval(() => {
      // 1. Chance to shift price by 1 tick (scalping volatility)
      const step = getStep(livePrice);
      const rand = Math.random();
      let nextPrice = livePrice;
      let newTradeAction: 'BUY' | 'SELL' = 'BUY';

      if (rand < 0.28) {
        // Uptick (buyer agressively lifts offer)
        nextPrice = livePrice + step;
        newTradeAction = 'BUY';
      } else if (rand > 0.74) {
        // Downtick (seller dumps on bid)
        nextPrice = Math.max(1, livePrice - step);
        newTradeAction = 'SELL';
      } else {
        newTradeAction = Math.random() > 0.5 ? 'BUY' : 'SELL';
      }

      setLivePrice(nextPrice);

      // 2. Add running trade tick
      const now = new Date();
      const bBroker = BROKER_CODES[Math.floor(Math.random() * BROKER_CODES.length)];
      let sBroker = BROKER_CODES[Math.floor(Math.random() * BROKER_CODES.length)];
      while (sBroker === bBroker) {
        sBroker = BROKER_CODES[Math.floor(Math.random() * BROKER_CODES.length)];
      }
      const tradeLot = (Math.floor(Math.random() * 40) + 1) * (displaySymbol === 'TRUE' ? 100 : 25);

      const newTrade: RunningTrade = {
        id: `trade_${Date.now()}`,
        time: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace('.', ':'),
        price: nextPrice,
        lot: tradeLot,
        action: newTradeAction,
        buyerBroker: bBroker,
        sellerBroker: sBroker
      };

      setRunningTrades(prev => [newTrade, ...prev.slice(0, 35)]);

      // 3. Fluctuate orderbook lots dynamically
      setOrderRows(prevRows => {
        return prevRows.map((row) => {
          const deltaBid = (Math.random() - 0.48) * 1500;
          const deltaAsk = (Math.random() - 0.48) * 1500;
          return {
            ...row,
            lotBid: Math.max(500, Math.round(row.lotBid + deltaBid)),
            lotAsk: Math.max(500, Math.round(row.lotAsk + deltaAsk)),
            freqBid: (Math.max(10, parseInt(row.freqBid) + Math.floor((Math.random() - 0.45) * 8))).toString(),
            freqAsk: (Math.max(10, parseInt(row.freqAsk) + Math.floor((Math.random() - 0.45) * 8))).toString()
          };
        });
      });
    }, 1200);

    return () => clearInterval(timer);
  }, [livePrice, displaySymbol]);

  // Totals for Buy vs Sell pressure
  const totalBidLots = orderRows.reduce((acc, r) => acc + r.lotBid, 0);
  const totalAskLots = orderRows.reduce((acc, r) => acc + r.lotAsk, 0);
  const totalVol = totalBidLots + totalAskLots || 1;
  const bidPct = Math.round((totalBidLots / totalVol) * 100);
  const askPct = 100 - bidPct;

  // Real-time floating P&L calculations
  const hasPosition = Boolean(userPos && (userPos.lot || 0) > 0);
  const posLot = userPos?.lot || 0;
  const posAvg = userPos?.avgPrice || 0;
  const totalShares = posLot * (isIdr ? 100 : 1);
  const currentValue = totalShares * livePrice;
  const totalCost = userPos?.totalCost || (totalShares * posAvg);
  const floatingPnL = hasPosition ? (currentValue - totalCost) : 0;
  const floatingPnLPct = hasPosition && totalCost > 0 ? (floatingPnL / totalCost) * 100 : 0;
  const isProfitable = floatingPnL >= 0;

  // Execute instant Scalp Buy (HAKA)
  const handleInstantBuy = (execPrice?: number) => {
    const targetP = execPrice || (orderRows[0]?.askPrice || livePrice);
    const shares = orderLot * (isIdr ? 100 : 1);
    const cost = shares * targetP;
    const fee = cost * 0.0015;
    const totalRequired = cost + fee;

    if (balance < totalRequired) {
      setScalpToast({ msg: `Saldo trading tidak mencukupi! Butuh Rp ${Math.round(totalRequired).toLocaleString('id-ID')}`, type: 'error' });
      setTimeout(() => setScalpToast(null), 3000);
      return;
    }

    // Deduct balance
    const newBal = balance - totalRequired;
    setLocalBalance(activeUid, newBal);
    setBalance(newBal);

    // Update position
    const currentLot = userPos?.lot || 0;
    const currentShares = currentLot * (isIdr ? 100 : 1);
    const existingCost = userPos?.totalCost || (currentShares * (userPos?.avgPrice || 0));
    const newTotalShares = currentShares + shares;
    const newTotalCost = existingCost + cost;
    const newAvg = newTotalShares > 0 ? (newTotalCost / newTotalShares) : targetP;

    const newPos: PositionItem = {
      symbol,
      stockName: displaySymbol,
      lot: currentLot + orderLot,
      quantity: newTotalShares,
      avgPrice: Math.round(newAvg),
      totalCost: newTotalCost,
      assetType: isIdr ? 'stock_id' : 'stock_us',
      currency: isIdr ? 'IDR' : 'USD',
      updatedAt: Date.now()
    };

    const currentPositions = getLocalPositions(activeUid);
    const existingIdx = currentPositions.findIndex(p => p.symbol === symbol || p.symbol === displaySymbol);
    if (existingIdx >= 0) {
      currentPositions[existingIdx] = newPos;
    } else {
      currentPositions.push(newPos);
    }
    setLocalPositions(activeUid, currentPositions);
    setUserPos(newPos);
    window.dispatchEvent(new CustomEvent('garuda_positions_changed'));
    window.dispatchEvent(new CustomEvent('garuda_balance_changed', { detail: { uid: activeUid, balance: newBal } }));

    setScalpToast({ 
      msg: `⚡ Scalp BUY ${orderLot} Lot $${displaySymbol} di Rp ${targetP.toLocaleString('id-ID')} Berhasil!`, 
      type: 'success' 
    });
    setTimeout(() => setScalpToast(null), 3000);
    onOrderSuccess?.();
  };

  // Execute instant Scalp Sell (HAKI)
  const handleInstantSell = (execPrice?: number) => {
    if (!hasPosition) {
      setScalpToast({ msg: `Anda belum memiliki saham $${displaySymbol} untuk dijual!`, type: 'error' });
      setTimeout(() => setScalpToast(null), 3000);
      return;
    }

    const sellLot = Math.min(orderLot, posLot);
    const targetP = execPrice || (orderRows[0]?.bidPrice || livePrice);
    const shares = sellLot * (isIdr ? 100 : 1);
    const revenue = shares * targetP;
    const fee = revenue * 0.0025;
    const netProceeds = revenue - fee;

    // Add to balance
    const newBal = balance + netProceeds;
    setLocalBalance(activeUid, newBal);
    setBalance(newBal);

    // Update position
    const currentPositions = getLocalPositions(activeUid);
    const remainingLot = posLot - sellLot;
    if (remainingLot <= 0) {
      const filtered = currentPositions.filter(p => p.symbol !== symbol && p.symbol !== displaySymbol);
      setLocalPositions(activeUid, filtered);
      setUserPos(null);
    } else {
      const remainingShares = remainingLot * (isIdr ? 100 : 1);
      const remainingCost = remainingShares * posAvg;
      const updatedPos: PositionItem = {
        ...userPos!,
        lot: remainingLot,
        quantity: remainingShares,
        totalCost: remainingCost,
        updatedAt: Date.now()
      };
      const existingIdx = currentPositions.findIndex(p => p.symbol === symbol || p.symbol === displaySymbol);
      if (existingIdx >= 0) {
        currentPositions[existingIdx] = updatedPos;
      }
      setLocalPositions(activeUid, currentPositions);
      setUserPos(updatedPos);
    }

    window.dispatchEvent(new CustomEvent('garuda_positions_changed'));
    window.dispatchEvent(new CustomEvent('garuda_balance_changed', { detail: { uid: activeUid, balance: newBal } }));

    const realized = revenue - (shares * posAvg) - fee;
    setScalpToast({ 
      msg: `⚡ Scalp SELL ${sellLot} Lot $${displaySymbol} di Rp ${targetP.toLocaleString('id-ID')} Berhasil! Realized: ${realized >= 0 ? '+' : ''}Rp ${Math.round(realized).toLocaleString('id-ID')}`, 
      type: 'success' 
    });
    setTimeout(() => setScalpToast(null), 3500);
    onOrderSuccess?.();
  };

  return (
    <div className="bg-white">
      {/* TOAST FEEDBACK */}
      {scalpToast && (
        <div className={cn(
          "mx-4 my-2 px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 shadow-md transition-all animate-bounce",
          scalpToast.type === 'success' 
            ? "bg-[#00AA5B] text-white" 
            : "bg-rose-600 text-white"
        )}>
          {scalpToast.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{scalpToast.msg}</span>
        </div>
      )}

      {/* STOCKBIT PRO P&L DISPLAY (MATCHING FAST ORDER SCREENSHOT IN WHITE THEME) */}
      {hasPosition && (
        <div className="mx-4 my-2 p-3.5 rounded-xl bg-gray-50 text-gray-900 border border-gray-200 shadow-xs">
          <div className="space-y-2 text-[13px]">
            {/* Available Lot */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">Available Lot</span>
              <span className="text-gray-950 font-bold text-sm">
                {posLot.toLocaleString('id-ID')}
              </span>
            </div>

            {/* Average Price */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">Average Price</span>
              <span className="text-gray-950 font-bold text-sm">
                {posAvg % 1 === 0 
                  ? posAvg.toLocaleString('id-ID') 
                  : posAvg.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {/* Invested */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">Invested</span>
              <span className="text-gray-950 font-bold text-sm">
                Rp {Math.round(posLot * (isIdr ? 100 : 1) * posAvg).toLocaleString('id-ID')}
              </span>
            </div>

            {/* P&L with ↗ or ↘ */}
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-normal">P&L</span>
              <span className={cn(
                "font-bold text-sm flex items-center gap-1",
                isProfitable ? "text-[#00AA5B]" : "text-rose-600"
              )}>
                <span>{isProfitable ? '↗' : '↘'}</span>
                <span>{isProfitable ? '' : '-'}{Math.abs(Math.round(floatingPnL)).toLocaleString('id-ID')}</span>
                <span>({isProfitable ? '+' : ''}{floatingPnLPct.toFixed(2)}%)</span>
              </span>
            </div>
          </div>

          {/* Quick Take Profit Button */}
          <div className="mt-3 pt-2.5 border-t border-gray-200 flex items-center gap-2">
            <button
              onClick={() => handleInstantSell(orderRows[0]?.bidPrice || livePrice)}
              className="w-full bg-[#EAF7F1] hover:bg-[#D1F4E0] text-[#008040] border border-[#00AA5B]/40 text-xs font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Zap className="w-3.5 h-3.5 fill-[#008040]" />
              <span>Ambil Cuan / Jual Semua ({posLot} Lot) di Rp {(orderRows[0]?.bidPrice || livePrice).toLocaleString('id-ID')}</span>
            </button>
          </div>
        </div>
      )}

      {/* QUICK SCALPING CONTROLS ROW */}
      <div className="px-4 py-2.5 bg-gray-50/80 border-b border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#00AA5B] fill-[#00AA5B]" />
            <span className="text-xs font-extrabold text-gray-900">SCALPING 1-KLIK</span>
          </div>
          <div className="text-[11px] text-gray-500">
            Saldo: <strong className="text-gray-900 font-mono">Rp {Math.round(balance).toLocaleString('id-ID')}</strong>
          </div>
        </div>

        {/* Lot Presets & Instant HAKA / HAKI Buttons */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-0.5">
            {[1, 5, 10, 50, 100].map(amt => (
              <button
                key={amt}
                onClick={() => setOrderLot(amt)}
                className={cn(
                  "px-2 py-1 rounded text-[11px] font-bold transition-all cursor-pointer",
                  orderLot === amt ? "bg-[#00AA5B] text-white" : "text-gray-600 hover:bg-gray-100"
                )}
              >
                {amt}
              </button>
            ))}
          </div>

          {/* Instant HAKA Button */}
          <button
            onClick={() => handleInstantBuy()}
            className="flex-1 bg-[#00AA5B] hover:bg-[#009650] text-white font-extrabold text-xs py-2 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>HAKA (Beli)</span>
            <span className="font-mono text-[11px] opacity-90">@{orderRows[0]?.askPrice || livePrice}</span>
          </button>

          {/* Instant HAKI Button */}
          <button
            onClick={() => handleInstantSell()}
            className="flex-1 bg-[#e11d48] hover:bg-[#be123c] text-white font-extrabold text-xs py-2 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>HAKI (Jual)</span>
            <span className="font-mono text-[11px] opacity-90">@{orderRows[0]?.bidPrice || livePrice}</span>
          </button>
        </div>
      </div>

      {/* SUB-TABS: ORDERBOOK VS RUNNING TRADES TAPE */}
      <div className="flex items-center border-b border-gray-100 bg-white">
        <button
          onClick={() => setActiveTab('orderbook')}
          className={cn(
            "flex-1 py-2.5 text-xs font-extrabold text-center transition-colors relative cursor-pointer",
            activeTab === 'orderbook' ? "text-[#00AA5B]" : "text-gray-400 hover:text-gray-700"
          )}
        >
          <span>Orderbook Ladder (Bid / Ask)</span>
          {activeTab === 'orderbook' && (
            <div className="absolute bottom-0 left-6 right-6 h-[2.5px] bg-[#00AA5B] rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('trades')}
          className={cn(
            "flex-1 py-2.5 text-xs font-extrabold text-center transition-colors relative cursor-pointer flex items-center justify-center gap-1",
            activeTab === 'trades' ? "text-[#00AA5B]" : "text-gray-400 hover:text-gray-700"
          )}
        >
          <span className="w-2 h-2 rounded-full bg-[#00AA5B] animate-ping" />
          <span>Running Trade Tape ({runningTrades.length})</span>
          {activeTab === 'trades' && (
            <div className="absolute bottom-0 left-6 right-6 h-[2.5px] bg-[#00AA5B] rounded-full" />
          )}
        </button>
      </div>

      {/* VIEW: ORDERBOOK LADDER */}
      {activeTab === 'orderbook' && (
        <div>
          {/* BUY VS SELL PRESSURE BAR */}
          <div className="px-4 py-2 border-b border-gray-100 bg-gray-50/50">
            <div className="flex justify-between items-center text-[10.5px] font-bold mb-1">
              <span className="text-[#00AA5B]">Buyer {bidPct}% ({totalBidLots.toLocaleString('id-ID')} Lot)</span>
              <span className="text-[#e11d48]">Seller {askPct}% ({totalAskLots.toLocaleString('id-ID')} Lot)</span>
            </div>
            <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden flex">
              <div className="bg-[#00AA5B] h-full transition-all duration-500" style={{ width: `${bidPct}%` }} />
              <div className="bg-[#e11d48] h-full transition-all duration-500" style={{ width: `${askPct}%` }} />
            </div>
          </div>

          {/* TABLE HEADER */}
          <div className="grid grid-cols-[0.8fr_1.8fr_1.4fr_1.4fr_1.8fr_0.8fr] gap-1 px-3 py-2 text-[11px] font-bold text-gray-500 border-b border-gray-100 text-center bg-gray-50">
            <div className="text-left">Freq</div>
            <div className="text-right pr-2">Lot (Bid)</div>
            <div>Bid Price</div>
            <div>Ask Price</div>
            <div className="text-left pl-2">Lot (Ask)</div>
            <div className="text-right">Freq</div>
          </div>

          {/* LADDER ROWS */}
          <div className="divide-y divide-gray-100">
            {orderRows.map((row, idx) => {
              const maxLot = 70000;
              const bidFill = Math.min(100, Math.round((row.lotBid / maxLot) * 100));
              const askFill = Math.min(100, Math.round((row.lotAsk / maxLot) * 100));
              const isBestBid = idx === 0;
              const isBestAsk = idx === 0;

              return (
                <div 
                  key={`ladder-row-${idx}`}
                  className="grid grid-cols-[0.8fr_1.8fr_1.4fr_1.4fr_1.8fr_0.8fr] gap-1 px-3 py-2 text-[11px] text-center items-center relative hover:bg-emerald-50/40 transition-colors"
                >
                  {/* Freq Bid */}
                  <div className="text-left text-gray-400 font-mono text-[10px]">{row.freqBid}</div>

                  {/* Lot Bid with Depth Bar */}
                  <div 
                    onClick={() => {
                      onPriceSelect?.(row.bidPrice);
                      handleInstantBuy(row.bidPrice);
                    }}
                    className="relative text-right pr-2 font-mono font-bold text-gray-800 cursor-pointer group"
                    title={`Klik untuk Beli di ${row.bidPrice}`}
                  >
                    <div 
                      className="absolute right-0 top-0 bottom-0 bg-[#00AA5B]/15 rounded-xs pointer-events-none" 
                      style={{ width: `${bidFill}%` }} 
                    />
                    <span className="relative z-10 group-hover:text-[#00AA5B]">{row.lotBid.toLocaleString('id-ID')}</span>
                  </div>

                  {/* Bid Price */}
                  <div 
                    onClick={() => {
                      onPriceSelect?.(row.bidPrice);
                      handleInstantBuy(row.bidPrice);
                    }}
                    className={cn(
                      "font-mono font-extrabold cursor-pointer py-0.5 rounded transition-all",
                      isBestBid ? "text-[#00AA5B] bg-emerald-50 border border-emerald-200" : "text-[#00AA5B] hover:bg-emerald-50"
                    )}
                  >
                    {row.bidPrice}
                  </div>

                  {/* Ask Price */}
                  <div 
                    onClick={() => {
                      onPriceSelect?.(row.askPrice);
                      handleInstantSell(row.askPrice);
                    }}
                    className={cn(
                      "font-mono font-extrabold cursor-pointer py-0.5 rounded transition-all",
                      isBestAsk ? "text-[#e11d48] bg-rose-50 border border-rose-200" : "text-[#e11d48] hover:bg-rose-50"
                    )}
                  >
                    {row.askPrice}
                  </div>

                  {/* Lot Ask with Depth Bar */}
                  <div 
                    onClick={() => {
                      onPriceSelect?.(row.askPrice);
                      handleInstantSell(row.askPrice);
                    }}
                    className="relative text-left pl-2 font-mono font-bold text-gray-800 cursor-pointer group"
                    title={`Klik untuk Jual di ${row.askPrice}`}
                  >
                    <div 
                      className="absolute left-0 top-0 bottom-0 bg-[#e11d48]/15 rounded-xs pointer-events-none" 
                      style={{ width: `${askFill}%` }} 
                    />
                    <span className="relative z-10 group-hover:text-[#e11d48]">{row.lotAsk.toLocaleString('id-ID')}</span>
                  </div>

                  {/* Freq Ask */}
                  <div className="text-right text-gray-400 font-mono text-[10px]">{row.freqAsk}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW: LIVE RUNNING TRADES (TAPE FEED) */}
      {activeTab === 'trades' && (
        <div className="pb-8">
          <div className="grid grid-cols-[1.2fr_1fr_1.2fr_1.2fr_1fr] gap-1 px-3 py-2 text-[10.5px] font-bold text-gray-500 border-b border-gray-100 text-center bg-gray-50">
            <div className="text-left">Waktu</div>
            <div>Harga</div>
            <div className="text-right">Vol (Lot)</div>
            <div>Buyer / Seller</div>
            <div className="text-right">Aksi</div>
          </div>

          <div className="divide-y divide-gray-100 max-h-[360px] overflow-y-auto font-mono text-xs">
            {runningTrades.map(trade => {
              const isBuy = trade.action === 'BUY';
              return (
                <div 
                  key={trade.id} 
                  className="grid grid-cols-[1.2fr_1fr_1.2fr_1.2fr_1fr] gap-1 px-3 py-2 text-center items-center hover:bg-gray-50 transition-colors"
                >
                  <div className="text-left text-gray-400 text-[10px]">{trade.time}</div>
                  <div className={cn("font-bold", isBuy ? "text-[#00AA5B]" : "text-[#e11d48]")}>
                    {trade.price}
                  </div>
                  <div className="text-right font-semibold text-gray-800">
                    {trade.lot.toLocaleString('id-ID')}
                  </div>
                  <div className="text-gray-600 text-[11px] font-bold">
                    <span className="text-[#00AA5B]">{trade.buyerBroker}</span>
                    <span className="text-gray-300 mx-1">/</span>
                    <span className="text-[#e11d48]">{trade.sellerBroker}</span>
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      "px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase",
                      isBuy ? "bg-emerald-50 text-[#00AA5B]" : "bg-rose-50 text-rose-600"
                    )}>
                      {isBuy ? 'HAKA' : 'HAKI'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
