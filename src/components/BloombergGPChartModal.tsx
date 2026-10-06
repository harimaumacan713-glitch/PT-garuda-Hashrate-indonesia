import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, RefreshCw, TrendingUp, TrendingDown, ZoomIn, ZoomOut, 
  Clock, BarChart2, Layers, Shield, Settings, Play, Pause, Activity
} from 'lucide-react';
import { cn } from '../lib/utils';

interface BloombergGPChartModalProps {
  asset: {
    code: string;
    symbol?: string;
    name: string;
    flag?: string;
    price: number;
    change: number;
    changePercent: number;
    volume?: string;
    volatility?: string;
    high?: number;
    low?: number;
    open?: number;
    intradayChart?: { time: string; value: number }[];
    historicalChart?: { date: string; value: number }[];
    unit?: string;
    prefix?: string;
  };
  onClose: () => void;
}

export function BloombergGPChartModal({ asset, onClose }: BloombergGPChartModalProps) {
  const [timeframe, setTimeframe] = useState<'1D' | '3D' | '1M' | '6M' | 'YTD' | '1Y' | '5Y' | 'MAX'>('1Y');
  const [livePrice, setLivePrice] = useState(asset.price || 100);
  const [liveChange, setLiveChange] = useState(asset.change || 0);
  const [livePct, setLivePct] = useState(asset.changePercent || 0);
  const [isLivePaused, setIsLivePaused] = useState(false);
  const [chartTicks, setChartTicks] = useState<number[]>(() => {
    if (asset.historicalChart && asset.historicalChart.length > 0) {
      return asset.historicalChart.map(p => p.value);
    }
    if (asset.intradayChart && asset.intradayChart.length > 0) {
      return asset.intradayChart.map(p => p.value);
    }
    // Fallback pseudo-random walk
    const base = asset.price || 100;
    const series = [];
    let p = base * 0.92;
    for (let i = 0; i < 40; i++) {
      p += (Math.random() - 0.48) * (base * 0.012);
      series.push(Number(p.toFixed(2)));
    }
    series[series.length - 1] = base;
    return series;
  });

  // Real-Time Live Price Ticking Effect
  useEffect(() => {
    if (isLivePaused) return;

    const interval = setInterval(() => {
      setLivePrice(prev => {
        const delta = (Math.random() - 0.49) * (prev * 0.0015);
        const newPrice = Number((prev + delta).toFixed(2));
        const diff = newPrice - (asset.price - asset.change);
        const newPct = Number(((diff / (asset.price - asset.change)) * 100).toFixed(2));

        setLiveChange(Number(diff.toFixed(2)));
        setLivePct(newPct);

        // Append to chart ticks
        setChartTicks(currentTicks => {
          const next = [...currentTicks];
          next[next.length - 1] = newPrice;
          if (Math.random() > 0.6) {
            next.push(newPrice);
            if (next.length > 60) next.shift();
          }
          return next;
        });

        return newPrice;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [isLivePaused, asset.price, asset.change]);

  const isUp = livePct >= 0;
  const highVal = Math.max(...chartTicks, asset.high || livePrice * 1.02);
  const lowVal = Math.min(...chartTicks, asset.low || livePrice * 0.98);
  const avgVal = Number((chartTicks.reduce((a, b) => a + b, 0) / chartTicks.length).toFixed(2));

  return (
    <div className="fixed inset-0 z-50 bg-black/9nd backdrop-blur-xs flex items-center justify-center p-1 sm:p-2 font-mono text-xs select-none">
      <div className="bg-[#000000] border border-[#232936] w-full max-w-5xl h-[95vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* 1. TOP BLOOMBERG COMMAND & FUNCTION BAR */}
        <div className="bg-[#111827] border-b border-[#232936] px-2 py-1 flex items-center justify-between text-[11px] shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="bg-[#FF9E0B] text-black font-black px-2 py-0.5 text-[10px]">GP</span>
            <span className="text-white font-bold">{asset.code || asset.symbol} Equity</span>
            <span className="text-[#64748B]">×</span>
            <span className="bg-[#1E2533] text-[#94A3B8] px-2 py-0.5 rounded-none text-[10px]">+</span>
          </div>

          <div className="flex items-center gap-1">
            {['GO', 'F1', 'F2', 'F3', 'F4', 'PRINT', 'HELP', 'SEARCH', 'QUOT', 'MONI', 'NEWS', 'MENU'].map((btn, i) => (
              <button
                key={i}
                className={cn(
                  "px-1.5 py-0.5 text-[9.5px] font-bold border border-[#232936]",
                  btn === 'GO' ? "bg-[#00E676] text-black" : "bg-[#1E2533] text-[#94A3B8] hover:text-white"
                )}
              >
                {btn}
              </button>
            ))}
            <button
              onClick={onClose}
              className="ml-2 px-2.5 py-0.5 bg-[#FF3B30] text-white font-black hover:bg-red-700 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 2. RED TICKER HEADER BAR (EXACT BLOOMBERG GP STYLE) */}
        <div className="bg-[#990000] text-white px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-black text-sm tracking-wide text-yellow-300">
              {asset.code || asset.symbol} LN Equity
            </span>
            <span className="text-xs font-bold text-white">
              {asset.unit || 'IDR'}
            </span>
            <span className={cn("text-sm font-black flex items-center gap-1", isUp ? "text-[#00E676]" : "text-[#FF3B30] animate-pulse")}>
              {isUp ? '↑' : '↓'} {asset.prefix || ''}{livePrice.toLocaleString('id-ID', { maximumFractionDigits: 3 })}
            </span>
            <span className={cn("text-xs font-bold", isUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
              {isUp ? '+' : ''}{liveChange.toFixed(2)} ({isUp ? '+' : ''}{livePct.toFixed(2)}%)
            </span>
          </div>

          <div className="flex items-center gap-3 text-[10.5px] font-mono text-gray-200">
            <span>Vol: <strong className="text-white">{asset.volume || '1.507M'}</strong></span>
            <span>High: <strong className="text-white">{highVal}</strong></span>
            <span>Low: <strong className="text-white">{lowVal}</strong></span>
            <span className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-none text-[#00E676]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00E676] animate-ping" />
              LIVE TICK
            </span>
          </div>
        </div>

        {/* 3. RANGE & TOOLBAR BAR */}
        <div className="bg-[#0A0E17] border-b border-[#232936] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="text-yellow-400 font-bold">09/06/2023 - 09/05/2024</span>
            <span className="text-[#64748B]">|</span>
            {/* Timeframe selector */}
            <div className="flex items-center bg-[#121824] border border-[#232936]">
              {['1D', '3D', '1M', '6M', 'YTD', '1Y', '5Y', 'MAX'].map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf as any)}
                  className={cn(
                    "px-2 py-0.5 text-[10.5px] font-bold transition-colors cursor-pointer",
                    timeframe === tf ? "bg-[#FF9E0B] text-black" : "text-[#94A3B8] hover:text-white"
                  )}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-[10.5px]">
            <button
              onClick={() => setIsLivePaused(!isLivePaused)}
              className="px-2 py-0.5 bg-[#1E2533] text-white font-bold flex items-center gap-1 cursor-pointer"
            >
              {isLivePaused ? <Play className="w-3 h-3 text-[#00E676]" /> : <Pause className="w-3 h-3 text-[#FF9E0B]" />}
              <span>{isLivePaused ? 'RESUME' : 'PAUSE TICK'}</span>
            </button>
            <span className="text-[#64748B]">Table</span>
            <span className="text-[#64748B]">Track</span>
            <span className="text-[#64748B]">Zoom</span>
          </div>
        </div>

        {/* 4. MAIN CHART WORKSPACE (EXACT BLOOMBERG GP VIZ) */}
        <div className="flex-1 bg-[#02060B] relative flex flex-col p-3 overflow-hidden">
          
          {/* Left Statistical Table Overlay */}
          <div className="absolute left-4 top-4 bg-[#08101E]/90 border border-[#232936] p-2 text-[10.5px] space-y-1 z-10 font-mono shadow-xl w-48">
            <div className="text-yellow-400 font-bold border-b border-[#232936] pb-1 flex justify-between">
              <span>Last Price</span>
              <span className="text-white">{livePrice}</span>
            </div>
            <div className="flex justify-between text-gray-300">
              <span>High (52W)</span>
              <span className="text-[#00E676]">{highVal}</span>
            </div>
            <div className="flex justify-between text-gray-300">
              <span>Average</span>
              <span className="text-cyan-400">{avgVal}</span>
            </div>
            <div className="flex justify-between text-gray-300">
              <span>Low (52W)</span>
              <span className="text-[#FF3B30]">{lowVal}</span>
            </div>
          </div>

          {/* Right Price Axis Overlay */}
          <div className="absolute right-3 top-4 bottom-16 flex flex-col justify-between text-[10px] text-gray-400 text-right pointer-events-none font-mono pr-1">
            <span>{(highVal * 1.05).toFixed(0)}</span>
            <span>{(highVal * 1.02).toFixed(0)}</span>
            <span className="bg-[#FF9E0B] text-black px-1 font-bold">{livePrice}</span>
            <span>{avgVal}</span>
            <span>{(lowVal * 0.98).toFixed(0)}</span>
            <span>{(lowVal * 0.95).toFixed(0)}</span>
          </div>

          {/* SVG Price Line Chart */}
          <div className="flex-1 relative w-full h-full">
            <svg viewBox="0 0 800 300" className="w-full h-full overflow-visible" preserveAspectRatio="none">
              {/* Grid lines */}
              {[50, 100, 150, 200, 250].map((y, i) => (
                <line key={i} x1="0" y1={y} x2="800" y2={y} stroke="#121D31" strokeWidth="1" strokeDasharray="3 3" />
              ))}

              {/* Price Area Gradient Fill */}
              <defs>
                <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0088FF" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#0088FF" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Area path */}
              <path
                d={`M 0,300 ${chartTicks.map((v, i) => {
                  const min = Math.min(...chartTicks) * 0.95;
                  const max = Math.max(...chartTicks) * 1.05;
                  const range = max - min || 1;
                  const x = (i / (chartTicks.length - 1)) * 800;
                  const y = 280 - ((v - min) / range) * 260;
                  return `L ${x},${y}`;
                }).join(' ')} L 800,300 Z`}
                fill="url(#priceGrad)"
              />

              {/* Main Price Line */}
              <path
                d={chartTicks.map((v, i) => {
                  const min = Math.min(...chartTicks) * 0.95;
                  const max = Math.max(...chartTicks) * 1.05;
                  const range = max - min || 1;
                  const x = (i / (chartTicks.length - 1)) * 800;
                  const y = 280 - ((v - min) / range) * 260;
                  return `${i === 0 ? 'M' : 'L'} ${x},${y}`;
                }).join(' ')}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </svg>
          </div>

          {/* Bottom Volume Subplot */}
          <div className="h-14 border-t border-[#232936] mt-2 pt-1 flex items-end justify-between px-1 relative">
            <div className="absolute left-2 top-1 text-[10px] text-gray-400 font-mono">
              Volume {asset.volume || '1.507M'}
            </div>
            <div className="w-full flex items-end gap-0.5 h-10">
              {chartTicks.map((_, i) => {
                const h = Math.floor(Math.sin(i * 1.5) * 20 + 25);
                return (
                  <div
                    key={i}
                    style={{ height: `${h}px` }}
                    className={cn("flex-1", i % 2 === 0 ? "bg-[#00E676]/60" : "bg-[#FF3B30]/60")}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* 5. FOOTER SUGGESTED FUNCTIONS BAR */}
        <div className="bg-[#0A0E17] border-t border-[#232936] px-3 py-1.5 flex items-center justify-between text-[11px] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-[#FF9E0B] font-bold">Suggested Functions</span>
            <span className="text-white"><strong className="text-cyan-400">GIP</strong> Chart intraday price movements</span>
            <span className="text-white"><strong className="text-cyan-400">OMON</strong> Monitor live prices for options</span>
          </div>
          <span className="text-[#64748B] text-[10px]">BLOOMBERG TERMINAL V3 // REALTIME DATA FEED</span>
        </div>

      </div>
    </div>
  );
}
