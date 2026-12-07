import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  TrendingUp, TrendingDown, Maximize2, Minimize2, BarChart2, 
  LineChart as LineChartIcon, Activity, ChevronDown, Search, RefreshCw, Check, ArrowUpRight, Play, Pause, ZoomIn, ZoomOut
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AssetLogo } from './AssetLogo';

export interface TVCandle {
  time: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ma5?: number;
  ma20?: number;
}

export interface PopularAsset {
  symbol: string;
  name: string;
  category: 'IDX' | 'CRYPTO' | 'COMMODITY' | 'INDEX';
  basePrice: number;
  currency: 'IDR' | 'USD';
  prevClose: number;
  high24h: number;
  low24h: number;
  vol24h: string;
  openPrice: number;
}

export const POPULAR_TRADINGVIEW_ASSETS: PopularAsset[] = [
  { symbol: 'XAUUSDT', name: 'Gold Spot (XAU/USD)', category: 'COMMODITY', basePrice: 4136.68, currency: 'USD', prevClose: 4138.19, high24h: 4144.12, low24h: 4135.37, vol24h: '975.53M', openPrice: 4138.98 },
  { symbol: 'BBCA', name: 'Bank Central Asia Tbk', category: 'IDX', basePrice: 10350, currency: 'IDR', prevClose: 10275, high24h: 10450, low24h: 10250, vol24h: '48.2M Lot', openPrice: 10300 },
  { symbol: 'BBRI', name: 'Bank Rakyat Indonesia Tbk', category: 'IDX', basePrice: 4620, currency: 'IDR', prevClose: 4580, high24h: 4670, low24h: 4560, vol24h: '92.5M Lot', openPrice: 4600 },
  { symbol: 'BMRI', name: 'Bank Mandiri (Persero) Tbk', category: 'IDX', basePrice: 6550, currency: 'IDR', prevClose: 6500, high24h: 6600, low24h: 6475, vol24h: '65.1M Lot', openPrice: 6525 },
  { symbol: 'BUMI', name: 'Bumi Resources Tbk', category: 'IDX', basePrice: 190, currency: 'IDR', prevClose: 188, high24h: 195, low24h: 185, vol24h: '840.5M Lot', openPrice: 189 },
  { symbol: 'CUAN', name: 'Petrindo Jaya Kreasi Tbk', category: 'IDX', basePrice: 9450, currency: 'IDR', prevClose: 9350, high24h: 9600, low24h: 9300, vol24h: '124.0M Lot', openPrice: 9400 },
  { symbol: 'BTCUSDT', name: 'Bitcoin (BTC / USD)', category: 'CRYPTO', basePrice: 65025.50, currency: 'USD', prevClose: 63800.00, high24h: 65850.00, low24h: 63400.00, vol24h: '$28.4B', openPrice: 64100.00 },
  { symbol: 'ETHUSDT', name: 'Ethereum (ETH / USD)', category: 'CRYPTO', basePrice: 1912.40, currency: 'USD', prevClose: 1880.00, high24h: 1945.00, low24h: 1870.00, vol24h: '$14.2B', openPrice: 1890.00 },
  { symbol: 'IHSG', name: 'Indeks Harga Saham Gabungan', category: 'INDEX', basePrice: 7280.50, currency: 'IDR', prevClose: 7250.10, high24h: 7310.20, low24h: 7240.00, vol24h: '383.3M Lot', openPrice: 7260.00 }
];

interface TradingViewInteractiveChartProps {
  initialSymbol?: string;
  onNavigateBuy?: (symbol: string) => void;
  className?: string;
}

export function TradingViewInteractiveChart({
  initialSymbol = 'XAUUSDT',
  onNavigateBuy,
  className
}: TradingViewInteractiveChartProps) {
  const [selectedSymbol, setSelectedSymbol] = useState<string>(initialSymbol);
  const [chartType, setChartType] = useState<'candles' | 'area' | 'line'>('candles');
  const [timeframe, setTimeframe] = useState<'1m' | '5m' | '15m' | '30m' | '1H' | '4H' | '1D' | '1W' | '1M'>('5m');
  const [showMA, setShowMA] = useState(true);
  const [showVolume, setShowVolume] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1); // 1 = normal, >1 = zoomed in
  const [hoveredCandle, setHoveredCandle] = useState<TVCandle | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [liveTickColor, setLiveTickColor] = useState<string | null>(null);

  // Active asset meta
  const activeAsset = useMemo(() => {
    return POPULAR_TRADINGVIEW_ASSETS.find(a => a.symbol === selectedSymbol) || POPULAR_TRADINGVIEW_ASSETS[0];
  }, [selectedSymbol]);

  // Dynamic live pricing state
  const [livePrice, setLivePrice] = useState<number>(activeAsset.basePrice);

  useEffect(() => {
    setLivePrice(activeAsset.basePrice);
  }, [activeAsset.symbol, activeAsset.basePrice]);

  // Real-time micro tick simulation
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      const deltaPct = (Math.random() - 0.49) * 0.002;
      setLivePrice(prev => {
        const next = prev * (1 + deltaPct);
        const rounded = activeAsset.currency === 'IDR' ? Math.round(next) : parseFloat(next.toFixed(2));
        if (rounded !== prev) {
          setLiveTickColor(rounded > prev ? '#22C55E' : '#EF4444');
          setTimeout(() => setLiveTickColor(null), 500);
        }
        return rounded;
      });
    }, 2500);

    return () => clearInterval(timer);
  }, [activeAsset, isPaused]);

  // Generate realistic candles for the chosen asset and timeframe
  const candles = useMemo(() => {
    const base = activeAsset.basePrice;
    const isIdr = activeAsset.currency === 'IDR';
    const count = Math.max(20, Math.floor(45 / zoomLevel));
    const pts: TVCandle[] = [];
    let current = activeAsset.openPrice || base * 0.98;

    const now = Date.now();
    const stepMin = timeframe === '1m' ? 1 : 
                    timeframe === '5m' ? 5 : 
                    timeframe === '15m' ? 15 : 
                    timeframe === '30m' ? 30 : 
                    timeframe === '1H' ? 60 : 
                    timeframe === '4H' ? 240 : 1440;

    for (let i = 0; i < count; i++) {
      const ptTime = new Date(now - (count - 1 - i) * stepMin * 60 * 1000);
      const timeStr = ptTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
      
      const changeRatio = (Math.sin(i * 0.35) * 0.006) + ((Math.random() - 0.48) * 0.01);
      const open = isIdr ? Math.round(current) : parseFloat(current.toFixed(2));
      let close = isIdr ? Math.round(current * (1 + changeRatio)) : parseFloat((current * (1 + changeRatio)).toFixed(2));
      if (i === count - 1) {
        close = livePrice;
      }

      const spread = Math.abs(close - open) * 0.45 + (base * 0.002);
      const high = isIdr ? Math.round(Math.max(open, close) + spread * (0.7 + Math.random() * 0.4)) : parseFloat((Math.max(open, close) + spread * 0.75).toFixed(2));
      const low = isIdr ? Math.round(Math.min(open, close) - spread * (0.7 + Math.random() * 0.4)) : parseFloat((Math.min(open, close) - spread * 0.75).toFixed(2));

      const vol = Math.floor(Math.random() * 250000000 + 45000000);

      current = close;

      pts.push({
        time: timeStr,
        timestamp: ptTime.getTime(),
        open,
        high,
        low,
        close,
        volume: vol
      });
    }

    // Compute moving averages
    for (let i = 0; i < pts.length; i++) {
      if (i >= 4) {
        const sum5 = pts.slice(i - 4, i + 1).reduce((acc, c) => acc + c.close, 0);
        pts[i].ma5 = sum5 / 5;
      }
      if (i >= 19) {
        const sum20 = pts.slice(i - 19, i + 1).reduce((acc, c) => acc + c.close, 0);
        pts[i].ma20 = sum20 / 20;
      }
    }

    return pts;
  }, [activeAsset, timeframe, livePrice, zoomLevel]);

  // Chart canvas geometry - Proportional for mobile portrait (TradingView style dark chart)
  const chartWidth = 390;
  const chartHeight = 310;
  const paddingLeft = 6;
  const paddingRight = 56; // Room for price scale on right
  const paddingTop = 12;
  const paddingBottom = showVolume ? 42 : 22;

  const innerW = chartWidth - paddingLeft - paddingRight;
  const innerH = chartHeight - paddingTop - paddingBottom;

  const { minVal, maxVal } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    candles.forEach(c => {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    });
    const pad = (max - min) * 0.06 || min * 0.01 || 1;
    return {
      minVal: Math.max(0, min - pad),
      maxVal: max + pad
    };
  }, [candles]);

  const getY = (val: number) => {
    if (!Number.isFinite(val) || maxVal === minVal) return paddingTop + innerH / 2;
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    return paddingTop + (1 - (clamped - minVal) / (maxVal - minVal)) * innerH;
  };

  const getX = (idx: number) => {
    if (candles.length <= 1) return paddingLeft;
    return paddingLeft + (idx / (candles.length - 1)) * innerW;
  };

  const candleW = Math.max(2.5, Math.min(6.5, (innerW / candles.length) * 0.72));

  // Diff calculations
  const change = livePrice - activeAsset.prevClose;
  const pctChange = activeAsset.prevClose !== 0 ? (change / activeAsset.prevClose) * 100 : 0;
  const isUp = change >= 0;

  // Active cursor display
  const activePt = hoveredCandle || candles[candles.length - 1] || {
    time: '06:25',
    open: activeAsset.openPrice,
    high: activeAsset.high24h,
    low: activeAsset.low24h,
    close: livePrice,
    volume: 503890000
  };

  const currentPriceY = getY(livePrice);

  const filteredPopularList = useMemo(() => {
    if (!searchFilter.trim()) return POPULAR_TRADINGVIEW_ASSETS;
    const q = searchFilter.toLowerCase();
    return POPULAR_TRADINGVIEW_ASSETS.filter(a => 
      a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
    );
  }, [searchFilter]);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const relX = (clientX / rect.width) * chartWidth;
    const boundedX = Math.max(paddingLeft, Math.min(chartWidth - paddingRight, relX));
    const ratio = (boundedX - paddingLeft) / innerW;
    const idx = Math.round(ratio * (candles.length - 1));
    if (idx >= 0 && idx < candles.length) {
      setHoveredCandle(candles[idx]);
    }
  };

  const handlePointerLeave = () => {
    setHoveredCandle(null);
  };

  return (
    <div className={cn("bg-[#131722] text-[#d1d4dc] select-none font-sans w-full border-b border-[#2a2e39]", className)}>
      
      {/* =================================================== */}
      {/* 2. HEADER ASSET & LIVE PRICING (Binance / TradingView style) */}
      {/* =================================================== */}
      <div className="px-3 py-2 border-b border-[#2a2e39] flex items-center justify-between bg-[#1e222d]">
        <div className="flex items-center gap-2 relative">
          <div className="w-7 h-7 rounded-full overflow-hidden border border-[#2a2e39] flex items-center justify-center shrink-0 bg-[#2a2e39]">
            <AssetLogo symbol={selectedSymbol} size="sm" />
          </div>

          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-[#2a2e39] transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-white text-sm tracking-wide">
                  {selectedSymbol}
                </span>
                <span className="text-[10px] text-[#868993] font-medium">5m</span>
                <span className="text-[10px] text-[#868993] font-medium">Binance</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#868993]" />
              </div>
            </button>

            {/* ASSET SELECTOR MODAL */}
            {dropdownOpen && (
              <div className="absolute left-0 top-10 w-72 bg-[#1e222d] rounded-xl shadow-2xl border border-[#2a2e39] z-50 p-2">
                <div className="p-1.5 mb-1.5 bg-[#131722] rounded-lg flex items-center gap-2 border border-[#2a2e39]">
                  <Search className="w-3.5 h-3.5 text-[#868993]" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Cari XAUUSDT, BBCA, BTC..."
                    className="w-full bg-transparent text-xs text-white focus:outline-none placeholder:text-[#868993]"
                    autoFocus
                  />
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1">
                  {filteredPopularList.map((item) => {
                    const isSelected = item.symbol === selectedSymbol;
                    return (
                      <div
                        key={item.symbol}
                        onClick={() => {
                          setSelectedSymbol(item.symbol);
                          setDropdownOpen(false);
                          setSearchFilter('');
                        }}
                        className={cn(
                          "flex items-center justify-between p-2 rounded-lg transition-colors cursor-pointer text-xs",
                          isSelected ? "bg-[#2a2e39] text-[#22C55E] font-bold" : "hover:bg-[#2a2e39]/60 text-[#d1d4dc]"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 bg-[#131722]">
                            <AssetLogo symbol={item.symbol} size="sm" />
                          </div>
                          <div>
                            <div className="font-bold text-white">{item.symbol}</div>
                            <div className="text-[10px] text-[#868993]">{item.name}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-white">
                            {item.currency === 'IDR' ? `Rp ${item.basePrice.toLocaleString('id-ID')}` : `$${item.basePrice.toLocaleString()}`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Header Price & Change */}
        <div className="flex items-baseline gap-2">
          <span 
            className={cn(
              "text-base font-bold font-mono tracking-tight",
              liveTickColor ? (liveTickColor === '#22C55E' ? 'text-[#22C55E]' : 'text-[#EF4444]') : 'text-white'
            )}
          >
            {activeAsset.currency === 'IDR' ? `Rp ${livePrice.toLocaleString('id-ID')}` : livePrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className={cn("text-xs font-semibold font-mono", isUp ? "text-[#22C55E]" : "text-[#EF4444]")}>
            {isUp ? '+' : ''}{change.toFixed(2)} ({isUp ? '+' : ''}{pctChange.toFixed(2)}%)
          </span>
        </div>
      </div>

      {/* =================================================== */}
      {/* 3. MARKET INFORMATION BAR */}
      {/* =================================================== */}
      <div className="px-3 py-1 bg-[#181c25] border-b border-[#2a2e39] text-[10.5px] font-mono text-[#868993] flex items-center justify-between overflow-x-auto no-scrollbar gap-3">
        <div className="flex items-center gap-3 shrink-0">
          <span>Open <strong className="text-[#d1d4dc]">{activeAsset.currency === 'IDR' ? activeAsset.openPrice.toLocaleString('id-ID') : activeAsset.openPrice.toFixed(2)}</strong></span>
          <span>High <strong className="text-[#22C55E]">{activeAsset.currency === 'IDR' ? activeAsset.high24h.toLocaleString('id-ID') : activeAsset.high24h.toFixed(2)}</strong></span>
          <span>Low <strong className="text-[#EF4444]">{activeAsset.currency === 'IDR' ? activeAsset.low24h.toLocaleString('id-ID') : activeAsset.low24h.toFixed(2)}</strong></span>
          <span>Prev <strong className="text-[#d1d4dc]">{activeAsset.currency === 'IDR' ? activeAsset.prevClose.toLocaleString('id-ID') : activeAsset.prevClose.toFixed(2)}</strong></span>
          <span>Vol <strong className="text-[#d1d4dc]">{activeAsset.vol24h}</strong></span>
        </div>
        <div className="flex items-center gap-1.5 text-[#22C55E] shrink-0 font-bold">
          <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse"></span>
          <span>LIVE FEED</span>
        </div>
      </div>

      {/* =================================================== */}
      {/* 4. TIMEFRAME BAR (1m, 5m, 15m, 30m, 1H, 4H, 1D, 1W, 1M) */}
      {/* =================================================== */}
      <div className="px-3 py-1 border-b border-[#2a2e39] flex items-center justify-between text-xs bg-[#131722]">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['1m', '5m', '15m', '30m', '1H', '4H', '1D', '1W', '1M'] as const).map(tf => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={cn(
                "px-2 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer font-mono",
                timeframe === tf
                  ? "bg-[#2a2e39] text-[#22C55E] font-bold shadow-2xs border border-[#22C55E]/30"
                  : "text-[#868993] hover:text-white hover:bg-[#1e222d]"
              )}
            >
              {tf}
            </button>
          ))}
        </div>

        {/* Chart Controls: Zoom, Pause, Type */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setZoomLevel(prev => Math.max(0.6, prev - 0.2))}
            title="Zoom Out"
            className="p-1 rounded text-[#868993] hover:text-white hover:bg-[#2a2e39] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel(prev => Math.min(2.2, prev + 0.2))}
            title="Zoom In"
            className="p-1 rounded text-[#868993] hover:text-white hover:bg-[#2a2e39] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? "Resume Live Feed" : "Pause Live Feed"}
            className={cn("p-1 rounded cursor-pointer", isPaused ? "text-amber-400 bg-amber-400/10" : "text-[#868993] hover:text-white hover:bg-[#2a2e39]")}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* =================================================== */}
      {/* 6. OHLC BAR (Above Candlestick Chart) */}
      {/* =================================================== */}
      <div className="px-3 py-1 bg-[#181c25]/80 border-b border-[#2a2e39] text-[10px] text-[#868993] font-mono flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white">{activePt.time}</span>
          <span>O <strong className="text-[#d1d4dc]">{activePt.open}</strong></span>
          <span>H <strong className="text-[#22C55E]">{activePt.high}</strong></span>
          <span>L <strong className="text-[#EF4444]">{activePt.low}</strong></span>
          <span>C <strong className="text-white">{activePt.close}</strong></span>
          <span>Vol <strong className="text-[#d1d4dc]">{(activePt.volume / 1000000).toFixed(2)}M</strong></span>
        </div>
        <div>
          {showMA && activePt.ma5 && (
            <span className="text-amber-400 mr-2">MA5: {activePt.ma5.toFixed(1)}</span>
          )}
          {showMA && activePt.ma20 && (
            <span className="text-sky-400">MA20: {activePt.ma20.toFixed(1)}</span>
          )}
        </div>
      </div>

      {/* =================================================== */}
      {/* 7. MAIN CANDLESTICK CHART CONTAINER (Dark Charcoal) */}
      {/* =================================================== */}
      <div className="relative w-full bg-[#131722] overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full touch-none cursor-crosshair"
          style={{ height: '240px' }}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <defs>
            <linearGradient id="tvAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isUp ? '#22C55E' : '#EF4444'} stopOpacity="0.25" />
              <stop offset="100%" stopColor={isUp ? '#22C55E' : '#EF4444'} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines (Subtle TradingView style) */}
          {[0.2, 0.4, 0.6, 0.8].map((ratio, i) => {
            const y = paddingTop + innerH * ratio;
            return (
              <line
                key={`grid-${i}`}
                x1={paddingLeft}
                y1={y}
                x2={chartWidth - paddingRight}
                y2={y}
                stroke="#2a2e39"
                strokeWidth="0.8"
                strokeDasharray="2 2"
              />
            );
          })}

          {/* Current Price Horizontal Dashed Line across chart */}
          {Number.isFinite(currentPriceY) && (
            <g>
              <line
                x1={paddingLeft}
                y1={currentPriceY}
                x2={chartWidth - paddingRight}
                y2={currentPriceY}
                stroke={isUp ? '#22C55E' : '#EF4444'}
                strokeWidth="0.9"
                strokeDasharray="3 3"
              />
            </g>
          )}

          {/* Volume bars at bottom */}
          {showVolume && candles.map((c, i) => {
            const x = getX(i);
            const isCandleUp = c.close >= c.open;
            const maxVol = 350000000;
            const volHeight = Math.min(28, Math.max(4, (c.volume / maxVol) * 28));
            const volY = chartHeight - paddingBottom + 22 - volHeight;
            return (
              <rect
                key={`vol-${i}`}
                x={x - candleW / 2}
                y={volY}
                width={candleW}
                height={volHeight}
                fill={isCandleUp ? '#22C55E' : '#EF4444'}
                opacity={0.35}
                rx={0.5}
              />
            );
          })}

          {/* AREA OR LINE CHART MODE */}
          {chartType !== 'candles' && (() => {
            let pathD = '';
            candles.forEach((c, i) => {
              const x = getX(i);
              const y = getY(c.close);
              if (i === 0) pathD += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
              else pathD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
            });

            const firstX = getX(0);
            const lastX = getX(candles.length - 1);
            const bottomY = chartHeight - paddingBottom;
            const areaD = `${pathD} L ${lastX.toFixed(1)} ${bottomY} L ${firstX.toFixed(1)} ${bottomY} Z`;

            return (
              <>
                {chartType === 'area' && <path d={areaD} fill="url(#tvAreaGrad)" />}
                <path
                  d={pathD}
                  fill="none"
                  stroke={isUp ? '#22C55E' : '#EF4444'}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            );
          })()}

          {/* CANDLESTICK MODE */}
          {chartType === 'candles' && candles.map((c, i) => {
            const x = getX(i);
            const openY = getY(c.open);
            const closeY = getY(c.close);
            const highY = getY(c.high);
            const lowY = getY(c.low);

            const isCandleUp = c.close >= c.open;
            const color = isCandleUp ? '#22C55E' : '#EF4444';

            const bodyTop = Math.min(openY, closeY);
            const bodyHeight = Math.max(1.8, Math.abs(closeY - openY));

            return (
              <g key={`candle-${i}`}>
                {/* Wick */}
                <line
                  x1={x}
                  y1={highY}
                  x2={x}
                  y2={lowY}
                  stroke={color}
                  strokeWidth="1.1"
                />
                {/* Body */}
                <rect
                  x={x - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyHeight}
                  fill={isCandleUp ? '#131722' : color} // Hollow green or filled red like professional charts, or solid color
                  stroke={color}
                  strokeWidth="0.8"
                  rx={0.5}
                />
              </g>
            );
          })}

          {/* Moving Averages */}
          {showMA && (() => {
            let ma5D = '';
            let ma20D = '';
            candles.forEach((c, i) => {
              const x = getX(i);
              if (c.ma5 && Number.isFinite(c.ma5)) {
                const y5 = getY(c.ma5);
                ma5D += ma5D ? ` L ${x.toFixed(1)} ${y5.toFixed(1)}` : `M ${x.toFixed(1)} ${y5.toFixed(1)}`;
              }
              if (c.ma20 && Number.isFinite(c.ma20)) {
                const y20 = getY(c.ma20);
                ma20D += ma20D ? ` L ${x.toFixed(1)} ${y20.toFixed(1)}` : `M ${x.toFixed(1)} ${y20.toFixed(1)}`;
              }
            });

            return (
              <>
                {ma5D && <path d={ma5D} fill="none" stroke="#F59E0B" strokeWidth="1.2" />}
                {ma20D && <path d={ma20D} fill="none" stroke="#38BDF8" strokeWidth="1.2" />}
              </>
            );
          })()}

          {/* =================================================== */}
          {/* PRICE SCALE (Right Y-Axis) & Current Price Badge */}
          {/* =================================================== */}
          {[1, 0.75, 0.5, 0.25, 0].map((ratio, i) => {
            const val = minVal + (maxVal - minVal) * ratio;
            const y = getY(val);
            const formatted = activeAsset.currency === 'IDR'
              ? Math.round(val).toLocaleString('id-ID')
              : val.toFixed(2);

            return (
              <text
                key={`yt-${i}`}
                x={chartWidth - paddingRight + 8}
                y={y + 3.5}
                fill="#787b86"
                fontSize="9"
                fontFamily="monospace"
              >
                {formatted}
              </text>
            );
          })}

          {/* Current Price Tag on Right Axis */}
          {Number.isFinite(currentPriceY) && (
            <g transform={`translate(${chartWidth - paddingRight + 2}, ${currentPriceY - 8})`}>
              <rect
                x="0"
                y="0"
                width="50"
                height="16"
                fill={isUp ? '#22C55E' : '#EF4444'}
                rx="2"
              />
              <text
                x="25"
                y="11.5"
                fill="#ffffff"
                fontSize="8.5"
                fontFamily="monospace"
                fontWeight="bold"
                textAnchor="middle"
              >
                {activeAsset.currency === 'IDR' ? Math.round(livePrice).toLocaleString('id-ID') : livePrice.toFixed(2)}
              </text>
            </g>
          )}

          {/* Crosshair on Hover */}
          {hoveredCandle && (() => {
            const idx = candles.findIndex(c => c.timestamp === hoveredCandle.timestamp);
            if (idx === -1) return null;
            const hx = getX(idx);
            const hy = getY(hoveredCandle.close);

            return (
              <g>
                <line
                  x1={hx}
                  y1={paddingTop}
                  x2={hx}
                  y2={chartHeight - paddingBottom}
                  stroke="#787b86"
                  strokeWidth="0.8"
                  strokeDasharray="2 2"
                />
                <line
                  x1={paddingLeft}
                  y1={hy}
                  x2={chartWidth - paddingRight}
                  y2={hy}
                  stroke="#787b86"
                  strokeWidth="0.8"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={hx}
                  cy={hy}
                  r="3.5"
                  fill="#131722"
                  stroke={isUp ? '#22C55E' : '#EF4444'}
                  strokeWidth="2"
                />
              </g>
            );
          })()}
        </svg>
      </div>

      {/* =================================================== */}
      {/* 8. BOTTOM STATS & DIRECT TRADE CALL TO ACTION */}
      {/* =================================================== */}
      <div className="p-3 bg-[#181c25] border-t border-[#2a2e39] flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-3 text-[11px] text-[#868993]">
          <div>High: <span className="text-[#22C55E]">{activeAsset.high24h}</span></div>
          <div>Low: <span className="text-[#EF4444]">{activeAsset.low24h}</span></div>
          <div>Vol: <span className="text-white">{activeAsset.vol24h}</span></div>
        </div>

        {onNavigateBuy && (
          <button
            onClick={() => onNavigateBuy(activeAsset.symbol)}
            className="px-3.5 py-1.5 rounded-lg bg-[#22C55E] hover:bg-[#16a34a] text-black font-bold text-xs flex items-center gap-1 transition-all shadow-xs cursor-pointer"
          >
            <span>Trade {activeAsset.symbol}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

    </div>
  );
}
