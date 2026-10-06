import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  TrendingUp, TrendingDown, Maximize2, Minimize2, BarChart2, 
  LineChart as LineChartIcon, Activity, Layers, SlidersHorizontal,
  ChevronDown, Search, Sparkles, RefreshCw, Check, Info, ArrowUpRight,
  ArrowDownRight, Compass, ShieldAlert, Zap
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AssetLogo } from './AssetLogo';
import { getAssetName } from '../lib/assetsData';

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
  rsi?: number;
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
}

export const POPULAR_TRADINGVIEW_ASSETS: PopularAsset[] = [
  { symbol: 'BBCA', name: 'Bank Central Asia Tbk', category: 'IDX', basePrice: 10450, currency: 'IDR', prevClose: 10325, high24h: 10500, low24h: 10300, vol24h: '48.2M Lot' },
  { symbol: 'BBRI', name: 'Bank Rakyat Indonesia Tbk', category: 'IDX', basePrice: 3120, currency: 'IDR', prevClose: 3090, high24h: 3160, low24h: 3070, vol24h: '92.5M Lot' },
  { symbol: 'BMRI', name: 'Bank Mandiri (Persero) Tbk', category: 'IDX', basePrice: 4030, currency: 'IDR', prevClose: 4020, high24h: 4070, low24h: 3990, vol24h: '65.1M Lot' },
  { symbol: 'BUMI', name: 'Bumi Resources Tbk', category: 'IDX', basePrice: 177, currency: 'IDR', prevClose: 180, high24h: 182, low24h: 174, vol24h: '840.5M Lot' },
  { symbol: 'CUAN', name: 'Petrindo Jaya Kreasi Tbk', category: 'IDX', basePrice: 885, currency: 'IDR', prevClose: 910, high24h: 920, low24h: 870, vol24h: '124.0M Lot' },
  { symbol: 'DSSA', name: 'Dian Swastatika Sentosa Tbk', category: 'IDX', basePrice: 1090, currency: 'IDR', prevClose: 1055, high24h: 1115, low24h: 1040, vol24h: '38.4M Lot' },
  { symbol: 'PTRO', name: 'Petrosea Tbk', category: 'IDX', basePrice: 5300, currency: 'IDR', prevClose: 5300, high24h: 5450, low24h: 5250, vol24h: '18.9M Lot' },
  { symbol: 'BREN', name: 'Barito Renewables Energy Tbk', category: 'IDX', basePrice: 3570, currency: 'IDR', prevClose: 3480, high24h: 3620, low24h: 3450, vol24h: '42.8M Lot' },
  { symbol: 'TLKM', name: 'Telkom Indonesia Tbk', category: 'IDX', basePrice: 2850, currency: 'IDR', prevClose: 2820, high24h: 2880, low24h: 2810, vol24h: '56.3M Lot' },
  { symbol: 'ASII', name: 'Astra International Tbk', category: 'IDX', basePrice: 4780, currency: 'IDR', prevClose: 4740, high24h: 4830, low24h: 4710, vol24h: '28.1M Lot' },
  { symbol: 'BTCUSDT', name: 'Bitcoin (BTC / USD)', category: 'CRYPTO', basePrice: 65025.50, currency: 'USD', prevClose: 63800.00, high24h: 65850.00, low24h: 63400.00, vol24h: '$28.4B' },
  { symbol: 'ETHUSDT', name: 'Ethereum (ETH / USD)', category: 'CRYPTO', basePrice: 1912.40, currency: 'USD', prevClose: 1880.00, high24h: 1945.00, low24h: 1870.00, vol24h: '$14.2B' },
  { symbol: 'GOLD', name: 'Gold / Emas Spot (XAU/USD)', category: 'COMMODITY', basePrice: 2654.80, currency: 'USD', prevClose: 2642.00, high24h: 2662.50, low24h: 2638.00, vol24h: '$35.1B' },
  { symbol: 'IHSG', name: 'Indeks Harga Saham Gabungan', category: 'INDEX', basePrice: 6121.70, currency: 'IDR', prevClose: 6147.86, high24h: 6150.55, low24h: 6013.08, vol24h: '383.3M Lot' }
];

interface TradingViewInteractiveChartProps {
  initialSymbol?: string;
  onNavigateBuy?: (symbol: string) => void;
  className?: string;
}

export function TradingViewInteractiveChart({
  initialSymbol = 'BBCA',
  onNavigateBuy,
  className
}: TradingViewInteractiveChartProps) {
  const [selectedSymbol, setSelectedSymbol] = useState<string>(initialSymbol);
  const [chartType, setChartType] = useState<'candles' | 'area' | 'line'>('candles');
  const [timeframe, setTimeframe] = useState<'1m' | '5m' | '15m' | '1H' | '1D' | '1W'>('15m');
  const [showMA, setShowMA] = useState(true);
  const [showRSI, setShowRSI] = useState(false);
  const [showVolume, setShowVolume] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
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
    const timer = setInterval(() => {
      const deltaPct = (Math.random() - 0.49) * 0.003;
      setLivePrice(prev => {
        const next = prev * (1 + deltaPct);
        const rounded = activeAsset.currency === 'IDR' ? Math.round(next) : parseFloat(next.toFixed(2));
        if (rounded !== prev) {
          setLiveTickColor(rounded > prev ? '#00B26A' : '#E11D48');
          setTimeout(() => setLiveTickColor(null), 600);
        }
        return rounded;
      });
    }, 2800);

    return () => clearInterval(timer);
  }, [activeAsset]);

  // Generate realistic candles for the chosen asset and timeframe
  const candles = useMemo(() => {
    const base = activeAsset.basePrice;
    const isIdr = activeAsset.currency === 'IDR';
    const count = 38;
    const pts: TVCandle[] = [];
    let current = base * 0.975;

    const now = Date.now();
    const stepMin = timeframe === '1m' ? 1 : timeframe === '5m' ? 5 : timeframe === '15m' ? 15 : timeframe === '1H' ? 60 : 1440;

    for (let i = 0; i < count; i++) {
      const ptTime = new Date(now - (count - 1 - i) * stepMin * 60 * 1000);
      const timeStr = ptTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
      
      const changeRatio = (Math.sin(i * 0.4) * 0.008) + ((Math.random() - 0.48) * 0.012);
      const open = isIdr ? Math.round(current) : parseFloat(current.toFixed(2));
      let close = isIdr ? Math.round(current * (1 + changeRatio)) : parseFloat((current * (1 + changeRatio)).toFixed(2));
      if (i === count - 1) {
        close = livePrice;
      }

      const spread = Math.abs(close - open) * 0.4 + (base * 0.003);
      const high = isIdr ? Math.round(Math.max(open, close) + spread * (0.8 + Math.random() * 0.5)) : parseFloat((Math.max(open, close) + spread * 0.8).toFixed(2));
      const low = isIdr ? Math.round(Math.min(open, close) - spread * (0.8 + Math.random() * 0.5)) : parseFloat((Math.min(open, close) - spread * 0.8).toFixed(2));

      const vol = Math.floor(Math.random() * 150000 + 25000);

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
      // Simple RSI approximation
      pts[i].rsi = Math.min(85, Math.max(25, 50 + Math.sin(i * 0.6) * 22 + (Math.random() * 6 - 3)));
    }

    return pts;
  }, [activeAsset, timeframe, livePrice]);

  // Chart canvas geometry
  const chartWidth = 360;
  const chartHeight = isExpanded ? 240 : 160;
  const paddingLeft = 8;
  const paddingRight = 46;
  const paddingTop = 12;
  const paddingBottom = showVolume ? 32 : 16;

  const innerW = chartWidth - paddingLeft - paddingRight;
  const innerH = chartHeight - paddingTop - paddingBottom;

  const { minVal, maxVal } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    candles.forEach(c => {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    });
    const pad = (max - min) * 0.08 || min * 0.02 || 1;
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

  const candleW = Math.max(3.5, Math.min(7.5, (innerW / candles.length) * 0.72));

  // Diff calculations
  const change = livePrice - activeAsset.prevClose;
  const pctChange = activeAsset.prevClose !== 0 ? (change / activeAsset.prevClose) * 100 : 0;
  const isUp = change >= 0;

  // Active cursor display
  const activePt = hoveredCandle || candles[candles.length - 1];

  const filteredPopularList = useMemo(() => {
    if (!searchFilter.trim()) return POPULAR_TRADINGVIEW_ASSETS;
    const q = searchFilter.toLowerCase();
    return POPULAR_TRADINGVIEW_ASSETS.filter(a => 
      a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
    );
  }, [searchFilter]);

  // SVG pointer interaction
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
    <div className={cn("bg-white border-b border-gray-100 select-none font-sans", className)}>
      {/* 1. TRADINGVIEW TOP BAR: ASSET DROPDOWN SELECTOR & TICKER BADGES */}
      <div className="p-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-[#FAFAFA]/70">
        <div className="flex items-center gap-2 relative">
          {/* Logo */}
          <div className="w-8 h-8 rounded-full overflow-hidden shadow-2xs border border-gray-100 flex items-center justify-center shrink-0">
            <AssetLogo symbol={activeAsset.symbol} size="sm" />
          </div>

          {/* Asset Dropdown Trigger */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-gray-200/60 active:scale-95 transition-all cursor-pointer group text-left"
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-gray-900 text-sm tracking-tight group-hover:text-[#00B26A] transition-colors">
                    {activeAsset.symbol}
                  </span>
                  <span className={cn(
                    "text-[9px] font-black px-1.5 py-0.2 rounded uppercase",
                    activeAsset.category === 'IDX' ? "bg-emerald-100 text-emerald-800" :
                    activeAsset.category === 'CRYPTO' ? "bg-orange-100 text-orange-800" :
                    "bg-blue-100 text-blue-800"
                  )}>
                    {activeAsset.category}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-700 transition-transform" />
                </div>
                <div className="text-[10.5px] text-gray-500 font-medium truncate max-w-[140px]">
                  {activeAsset.name}
                </div>
              </div>
            </button>

            {/* ASSET SELECTOR POPUP MODAL */}
            {dropdownOpen && (
              <div className="absolute left-0 top-11 w-72 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 p-2 animate-in fade-in zoom-in-95 duration-150">
                <div className="p-1.5 mb-1.5 bg-gray-50 rounded-xl flex items-center gap-2 border border-gray-200/60">
                  <Search className="w-3.5 h-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Cari BBCA, BMRI, BTC, BUMI..."
                    className="w-full bg-transparent text-xs text-gray-900 focus:outline-none placeholder:text-gray-400"
                    autoFocus
                  />
                </div>

                <div className="max-h-60 overflow-y-auto no-scrollbar space-y-1">
                  {filteredPopularList.map((item) => {
                    const isSelected = item.symbol === activeAsset.symbol;
                    return (
                      <div
                        key={item.symbol}
                        onClick={() => {
                          setSelectedSymbol(item.symbol);
                          setDropdownOpen(false);
                          setSearchFilter('');
                        }}
                        className={cn(
                          "flex items-center justify-between p-2 rounded-xl transition-colors cursor-pointer",
                          isSelected ? "bg-emerald-50 text-[#00AA5B] font-bold" : "hover:bg-gray-50 text-gray-800"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-gray-100">
                            <AssetLogo symbol={item.symbol} size="sm" />
                          </div>
                          <div>
                            <div className="text-xs font-bold flex items-center gap-1">
                              <span>{item.symbol}</span>
                              <span className="text-[9px] text-gray-400 font-normal">({item.category})</span>
                            </div>
                            <div className="text-[10px] text-gray-500 truncate max-w-[130px]">
                              {item.name}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs font-bold text-gray-900">
                            {item.currency === 'IDR' ? `Rp ${item.basePrice.toLocaleString('id-ID')}` : `$${item.basePrice.toLocaleString('en-US')}`}
                          </div>
                          <div className="text-[9px] text-gray-400">
                            Vol: {item.vol24h}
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

        {/* Live Quotes Price Display with Tick Animation */}
        <div className="flex items-baseline gap-2">
          <span 
            className={cn(
              "text-lg font-black tracking-tight transition-colors duration-300 font-mono",
              liveTickColor ? (liveTickColor === '#00B26A' ? 'text-emerald-600' : 'text-rose-600') : 'text-gray-900'
            )}
          >
            {activeAsset.currency === 'IDR' ? `Rp ${livePrice.toLocaleString('id-ID')}` : `$${livePrice.toLocaleString('en-US')}`}
          </span>
          <span className={cn("text-xs font-bold tracking-tight", isUp ? "text-[#00B26A]" : "text-[#E11D48]")}>
            {isUp ? '+' : ''}{change.toFixed(2)} ({isUp ? '+' : ''}{pctChange.toFixed(2)}%)
          </span>
        </div>
      </div>

      {/* 2. TRADINGVIEW TOOLBAR: TIMEFRAMES + CHART STYLE + INDICATORS */}
      <div className="px-3 py-1.5 border-b border-gray-100 flex items-center justify-between text-xs overflow-x-auto no-scrollbar gap-2 bg-white">
        {/* Timeframes */}
        <div className="flex items-center gap-1">
          {(['1m', '5m', '15m', '1H', '1D', '1W'] as const).map(tf => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={cn(
                "px-2 py-0.5 rounded text-[11px] font-bold transition-all cursor-pointer",
                timeframe === tf
                  ? "bg-gray-900 text-white shadow-2xs"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-100"
              )}
            >
              {tf}
            </button>
          ))}
        </div>

        {/* Chart Style Switcher */}
        <div className="flex items-center gap-1 border-l border-gray-200 pl-2">
          <button
            onClick={() => setChartType('candles')}
            title="Candlestick Chart"
            className={cn(
              "p-1 rounded text-xs transition-colors cursor-pointer",
              chartType === 'candles' ? "bg-emerald-50 text-[#00AA5B] font-bold" : "text-gray-400 hover:text-gray-700"
            )}
          >
            🕯️ Candles
          </button>
          <button
            onClick={() => setChartType('area')}
            title="Area Gradient Chart"
            className={cn(
              "p-1 rounded text-xs transition-colors cursor-pointer",
              chartType === 'area' ? "bg-emerald-50 text-[#00AA5B] font-bold" : "text-gray-400 hover:text-gray-700"
            )}
          >
            🌊 Area
          </button>
          <button
            onClick={() => setChartType('line')}
            title="Line Chart"
            className={cn(
              "p-1 rounded text-xs transition-colors cursor-pointer",
              chartType === 'line' ? "bg-emerald-50 text-[#00AA5B] font-bold" : "text-gray-400 hover:text-gray-700"
            )}
          >
            📈 Line
          </button>
        </div>

        {/* Indicators & Fullscreen */}
        <div className="flex items-center gap-1.5 border-l border-gray-200 pl-2">
          <button
            onClick={() => setShowMA(!showMA)}
            className={cn(
              "px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer",
              showMA ? "border-amber-400 text-amber-700 bg-amber-50" : "border-gray-200 text-gray-400"
            )}
            title="Toggle Moving Averages (MA5 & MA20)"
          >
            MA (5/20)
          </button>
          <button
            onClick={() => setShowRSI(!showRSI)}
            className={cn(
              "px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer",
              showRSI ? "border-purple-400 text-purple-700 bg-purple-50" : "border-gray-200 text-gray-400"
            )}
            title="Toggle RSI 14"
          >
            RSI
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 text-gray-500 hover:text-black rounded hover:bg-gray-100 transition-colors cursor-pointer"
            title={isExpanded ? "Perkecil Tampilan" : "Perbesar Grafik"}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 3. OHLCV LIVE INSPECTION SUB-HEADER */}
      <div className="px-3 py-1 bg-gray-50/70 border-b border-gray-100 text-[10px] text-gray-600 font-mono flex items-center justify-between overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-gray-900">{activePt.time}</span>
          <span>O: <strong className="text-gray-900">{activePt.open}</strong></span>
          <span>H: <strong className="text-emerald-600">{activePt.high}</strong></span>
          <span>L: <strong className="text-rose-600">{activePt.low}</strong></span>
          <span>C: <strong className="text-gray-900">{activePt.close}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          {showMA && activePt.ma5 && (
            <span className="text-amber-600 font-semibold">MA5: {activePt.ma5.toFixed(1)}</span>
          )}
          {showMA && activePt.ma20 && (
            <span className="text-blue-600 font-semibold">MA20: {activePt.ma20.toFixed(1)}</span>
          )}
        </div>
      </div>

      {/* 4. MAIN INTERACTIVE SVG TRADINGVIEW CANVAS */}
      <div className="relative w-full px-2 py-1 bg-white">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full overflow-visible touch-none cursor-crosshair"
          style={{ height: isExpanded ? '250px' : '175px' }}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <defs>
            <linearGradient id="tvAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isUp ? '#00AA5B' : '#E11D48'} stopOpacity="0.22" />
              <stop offset="60%" stopColor={isUp ? '#00AA5B' : '#E11D48'} stopOpacity="0.05" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {[0.2, 0.4, 0.6, 0.8].map((ratio, i) => {
            const y = paddingTop + innerH * ratio;
            return (
              <line
                key={`grid-${i}`}
                x1={paddingLeft}
                y1={y}
                x2={chartWidth - paddingRight}
                y2={y}
                stroke="#F1F5F9"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
            );
          })}

          {/* Previous close reference line */}
          {Number.isFinite(getY(activeAsset.prevClose)) && (
            <line
              x1={paddingLeft}
              y1={getY(activeAsset.prevClose)}
              x2={chartWidth - paddingRight}
              y2={getY(activeAsset.prevClose)}
              stroke="#CBD5E1"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Volume bars at bottom if enabled */}
          {showVolume && candles.map((c, i) => {
            const x = getX(i);
            const isCandleUp = c.close >= c.open;
            const maxVol = 200000;
            const volHeight = Math.min(24, Math.max(3, (c.volume / maxVol) * 24));
            const volY = chartHeight - paddingBottom + 24 - volHeight;
            return (
              <rect
                key={`vol-${i}`}
                x={x - candleW / 2}
                y={volY}
                width={candleW}
                height={volHeight}
                fill={isCandleUp ? '#00AA5B' : '#E11D48'}
                opacity={0.35}
                rx={0.5}
              />
            );
          })}

          {/* AREA / LINE MODE */}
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
                {chartType === 'area' && (
                  <path d={areaD} fill="url(#tvAreaGrad)" />
                )}
                <path
                  d={pathD}
                  fill="none"
                  stroke={isUp ? '#00AA5B' : '#E11D48'}
                  strokeWidth="2"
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
            const color = isCandleUp ? '#00AA5B' : '#E11D48';

            const bodyTop = Math.min(openY, closeY);
            const bodyHeight = Math.max(2, Math.abs(closeY - openY));

            return (
              <g key={`candle-${i}`}>
                {/* Upper/Lower Wick */}
                <line
                  x1={x}
                  y1={highY}
                  x2={x}
                  y2={lowY}
                  stroke={color}
                  strokeWidth="1.2"
                />
                {/* Candle body */}
                <rect
                  x={x - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyHeight}
                  fill={color}
                  rx={0.8}
                />
              </g>
            );
          })}

          {/* Moving Averages lines */}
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
                {ma20D && <path d={ma20D} fill="none" stroke="#0284C7" strokeWidth="1.2" />}
              </>
            );
          })()}

          {/* Y-Axis Labels on the right */}
          {[1, 0.75, 0.5, 0.25, 0].map((ratio, i) => {
            const val = minVal + (maxVal - minVal) * ratio;
            const y = getY(val);
            const formatted = activeAsset.currency === 'IDR'
              ? Math.round(val).toLocaleString('id-ID')
              : val.toFixed(1);

            return (
              <text
                key={`yt-${i}`}
                x={chartWidth - paddingRight + 5}
                y={y + 3}
                fill="#94A3B8"
                fontSize="8.5"
                fontFamily="monospace"
                fontWeight="500"
              >
                {formatted}
              </text>
            );
          })}

          {/* Crosshair indicator on hover */}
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
                  stroke="#64748B"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <line
                  x1={paddingLeft}
                  y1={hy}
                  x2={chartWidth - paddingRight}
                  y2={hy}
                  stroke="#64748B"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={hx}
                  cy={hy}
                  r="3.5"
                  fill="#FFFFFF"
                  stroke={isUp ? '#00AA5B' : '#E11D48'}
                  strokeWidth="2"
                />
              </g>
            );
          })()}
        </svg>
      </div>

      {/* 5. BOTTOM ASSET STATS & DIRECT TRADE CALL-TO-ACTION */}
      <div className="p-3 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between text-xs">
        <div className="flex items-center gap-4 text-[11px] text-gray-500 font-medium">
          <div>
            <span className="text-gray-400">High 24h: </span>
            <strong className="text-emerald-700">
              {activeAsset.currency === 'IDR' ? `Rp ${activeAsset.high24h.toLocaleString('id-ID')}` : `$${activeAsset.high24h}`}
            </strong>
          </div>
          <div>
            <span className="text-gray-400">Low 24h: </span>
            <strong className="text-rose-700">
              {activeAsset.currency === 'IDR' ? `Rp ${activeAsset.low24h.toLocaleString('id-ID')}` : `$${activeAsset.low24h}`}
            </strong>
          </div>
          <div>
            <span className="text-gray-400">Vol: </span>
            <strong className="text-gray-800">{activeAsset.vol24h}</strong>
          </div>
        </div>

        {/* Action Button: Beli / Detail Saham */}
        {onNavigateBuy && activeAsset.category === 'IDX' && (
          <button
            onClick={() => onNavigateBuy(activeAsset.symbol)}
            className="px-3.5 py-1.5 rounded-xl bg-[#00AA5B] hover:bg-[#00924c] text-white font-bold text-xs flex items-center gap-1 active:scale-95 transition-all shadow-xs cursor-pointer"
          >
            <span>Beli / Jual {activeAsset.symbol}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
