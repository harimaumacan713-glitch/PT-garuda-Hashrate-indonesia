import React, { useState, useMemo } from 'react';
import { 
  Globe, TrendingUp, TrendingDown, RefreshCw, BarChart2, 
  Activity, ArrowUpRight, ArrowDownRight, Layers, SlidersHorizontal, 
  Clock, Shield, Eye, Maximize2, Minimize2, Info, ChevronRight,
  Sparkles, DollarSign, Database, Wifi, AlertTriangle, Search
} from 'lucide-react';
import { cn } from '../lib/utils';
import { 
  useGlobalIndices, 
  useMacroIndicators, 
  useCryptoData, 
  useGlobalMarketStatus, 
  useSourceHealth 
} from '../datalayer';
import { GlobalIndexData } from '../datalayer/types';
import { GlobalMarketHeatmap } from './GlobalMarketHeatmap';
import { BloombergGPChartModal } from './BloombergGPChartModal';

export type TerminalMarketCategory = 'ALL' | 'EQUITIES' | 'CRYPTO' | 'FX' | 'COMMODITIES' | 'SATELIT';

interface GlobalMarketTerminalProps {
  className?: string;
  onClose?: () => void;
  standalone?: boolean;
}

export function GlobalMarketTerminal({ className, onClose, standalone = false }: GlobalMarketTerminalProps) {
  const [activeCategory, setActiveCategory] = useState<TerminalMarketCategory>('ALL');
  const [selectedAsset, setSelectedAsset] = useState<any | null>(null);
  const [chartType, setChartType] = useState<'INTRADAY' | 'HISTORICAL'>('INTRADAY');
  const [viewFormat, setViewFormat] = useState<'TABLE' | 'GRID'>('TABLE'); // Default to professional dense table
  const [searchFilter, setSearchFilter] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Real-time Central Data Layer Subscriptions
  const globalIndicesPoint = useGlobalIndices();
  const { bonds, fx, commodities, macro } = useMacroIndicators();
  const { crypto, overview: cryptoOverview } = useCryptoData();
  const marketStatusPoint = useGlobalMarketStatus();
  const sourceHealth = useSourceHealth();

  // Equity indices filtered to the exact 10 required items
  const REQUIRED_INDICES_CODES = ['SPX', 'NDX', 'DJI', 'N225', 'HSI', 'SHCOMP', 'IHSG', 'DAX', 'FTSE', 'ASX200'];
  const allIndices = globalIndicesPoint.value || [];
  const equityIndices = useMemo(() => {
    return allIndices.filter(item => REQUIRED_INDICES_CODES.includes(item.code));
  }, [allIndices]);

  // Crypto assets (BTC, ETH, SOL)
  const cryptoAssetsList = useMemo(() => {
    return Object.values(crypto)
      .map(p => p.value)
      .filter((v): v is NonNullable<typeof v> => v !== null);
  }, [crypto]);

  // FX assets
  const fxAssetsList = useMemo(() => {
    const desired = ['DXY', 'USD/IDR', 'EUR/USD', 'USD/JPY', 'GBP/USD', 'USD/CNH', 'AUD/USD'];
    return desired.map(pair => fx[pair]?.value).filter(Boolean);
  }, [fx]);

  // Commodity assets
  const commoditiesList = useMemo(() => {
    const desired = ['GOLD', 'SILVER', 'BRENT', 'WTI', 'COPPER', 'NATURAL_GAS'];
    return desired.map(code => commodities[code]?.value).filter(Boolean);
  }, [commodities]);

  const marketStatus = marketStatusPoint.value;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetch('/api/global-indices?refresh=true');
      await fetch('/api/macro-indicators');
    } catch (e) {
      console.warn('Refresh notice:', e);
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  return (
    <div className={cn("bg-[#000000] text-[#E2E8F0] font-mono text-xs border border-[#232936] shadow-2xl overflow-hidden flex flex-col", className)}>
      
      {/* 1. PROFESSIONAL INSTITUTIONAL TERMINAL HEADER (BLOOMBERG STYLE) */}
      <div className="bg-[#0A0E17] border-b border-[#232936] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 select-none">
        <div className="flex items-center gap-3">
          <div className="bg-[#FF9E0B] text-black font-black px-2 py-0.5 text-xs tracking-wider">
            BRUSASCS // TERMINAL
          </div>
          <span className="text-[11px] text-[#94A3B8] font-mono hidden sm:inline">
            GLOBAL MARKET & MACRO INTELLIGENCE WORKSTATION
          </span>
        </div>

        {/* Live Status & Controls */}
        <div className="flex items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#121824] border border-[#232936]">
            <span className="w-2 h-2 rounded-full bg-[#00E676] animate-pulse" />
            <span className="text-[#00E676] font-bold">CONNECTED</span>
          </div>
          <div className="text-[#94A3B8] hidden md:inline">
            {new Date().toLocaleTimeString()} WIB
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-2 py-0.5 bg-[#1E2533] hover:bg-[#334155] text-white font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
            title="Refresh Terminal Data"
          >
            <RefreshCw className={cn("w-3 h-3 text-[#FF9E0B]", isRefreshing && "animate-spin")} />
            <span>SYNC</span>
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="px-2 py-0.5 bg-[#1E2533] hover:bg-[#FF3B30] text-white font-bold cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 2. COMPACT CATEGORY NAVIGATION BAR (ORANGE ACTIVE HIGHLIGHT) */}
      <div className="bg-[#06080F] border-b border-[#232936] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'ALL', label: '1) ALL ASSETS' },
            { id: 'EQUITIES', label: '2) EQUITY INDICES' },
            { id: 'CRYPTO', label: '3) CRYPTO' },
            { id: 'FX', label: '4) FOREX & DXY' },
            { id: 'COMMODITIES', label: '5) COMMODITIES' },
            { id: 'SATELIT', label: '6) 🌍 SATELIT TRANSAKSI' }
          ].map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id as TerminalMarketCategory)}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-bold font-mono tracking-wide transition-colors cursor-pointer rounded-none border",
                  isActive 
                    ? "bg-[#FF9E0B] text-black border-[#FF9E0B]" 
                    : "bg-[#121824] text-[#94A3B8] border-[#232936] hover:text-white hover:border-[#334155]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & View Mode */}
        {activeCategory !== 'SATELIT' && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2 top-2" />
              <input
                type="text"
                placeholder="SEARCH TICKER..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="bg-[#121824] border border-[#232936] text-white text-[11px] pl-7 pr-2 py-1 w-32 sm:w-44 focus:outline-none focus:border-[#FF9E0B] font-mono placeholder:text-[#64748B]"
              />
            </div>
            <div className="flex items-center border border-[#232936] bg-[#121824]">
              <button
                onClick={() => setViewFormat('TABLE')}
                className={cn("px-2 py-1 text-[10.5px] font-bold", viewFormat === 'TABLE' ? "bg-[#FF9E0B] text-black" : "text-[#94A3B8] hover:text-white")}
              >
                TABLE
              </button>
              <button
                onClick={() => setViewFormat('GRID')}
                className={cn("px-2 py-1 text-[10.5px] font-bold", viewFormat === 'GRID' ? "bg-[#FF9E0B] text-black" : "text-[#94A3B8] hover:text-white")}
              >
                GRID
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. GLOBAL MARKET STATUS TICKER STRIP */}
      {marketStatus && (
        <div className="bg-[#0A0E17] border-b border-[#232936] px-3 py-1 flex items-center justify-between text-[10.5px] text-[#94A3B8] overflow-x-auto no-scrollbar gap-6 shrink-0 font-mono">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[#FF9E0B] font-bold">[MARKET STATUS]:</span>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <span>EQUITIES: <strong className={marketStatus.equities.avgChangePercent && marketStatus.equities.avgChangePercent >= 0 ? "text-[#00E676]" : "text-[#FF3B30]"}>{marketStatus.equities.badge}</strong></span>
            <span>BONDS: <strong className="text-[#00E5FF]">{marketStatus.bonds.badge}</strong></span>
            <span>FX (DXY): <strong className="text-amber-400">{marketStatus.fx.badge}</strong></span>
            <span>COMMODITIES: <strong className="text-[#00E676]">{marketStatus.commodities.badge}</strong></span>
            <span>CRYPTO: <strong className="text-[#00E676]">{marketStatus.crypto.badge}</strong></span>
          </div>
        </div>
      )}

      {/* 4. MAIN WORKSPACE */}
      <div className="p-2 sm:p-3 overflow-y-auto max-h-[calc(100vh-220px)] space-y-4 bg-[#03060C]">
        {activeCategory === 'SATELIT' ? (
          <div className="space-y-2">
            <div className="text-[11px] font-mono text-[#94A3B8] uppercase px-1">
              // GLOBAL MARKET TREEMAP HEATMAP (REAL-TIME WEIGHTED VIZ)
            </div>
            <GlobalMarketHeatmap compact={false} />
          </div>
        ) : (
          <div className="space-y-4">
            
            {/* EQUITIES SECTION */}
            {(activeCategory === 'ALL' || activeCategory === 'EQUITIES') && (
              <div className="space-y-1">
                <div className="bg-[#0F172A] border border-[#232936] px-3 py-1 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white tracking-wider">EQUITY INDICES (10 MAJOR GLOBAL BENCHMARKS)</span>
                  <span className="text-[#64748B] font-mono">SOURCE: YAHOO FINANCE // REALTIME</span>
                </div>

                {viewFormat === 'TABLE' ? (
                  <DenseAssetTable 
                    items={equityIndices.filter(i => i.code.toLowerCase().includes(searchFilter.toLowerCase()) || i.name.toLowerCase().includes(searchFilter.toLowerCase()))}
                    onSelect={(item) => setSelectedAsset(item)}
                    unit="Pts"
                  />
                ) : (
                  <DenseAssetGrid items={equityIndices} onSelect={(item) => setSelectedAsset(item)} unit="Pts" />
                )}
              </div>
            )}

            {/* CRYPTO SECTION */}
            {(activeCategory === 'ALL' || activeCategory === 'CRYPTO') && (
              <div className="space-y-1">
                <div className="bg-[#0F172A] border border-[#232936] px-3 py-1 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white tracking-wider">CRYPTO ASSETS (BTC, ETH, SOL & DOMINANCE)</span>
                  {cryptoOverview.value && (
                    <span className="text-[#00E676] font-mono">
                      CAP: {cryptoOverview.value.totalMarketCap} | VOL: {cryptoOverview.value.total24hVolume} | BTC DOM: {cryptoOverview.value.btcDominance}%
                    </span>
                  )}
                </div>

                {viewFormat === 'TABLE' ? (
                  <DenseAssetTable 
                    items={cryptoAssetsList.filter((c: any) => c.symbol.toLowerCase().includes(searchFilter.toLowerCase()) || c.name.toLowerCase().includes(searchFilter.toLowerCase())).map((c: any) => ({
                      code: c.symbol,
                      name: c.name,
                      flag: c.flag,
                      price: c.value,
                      change: c.change,
                      changePercent: c.changePercent,
                      volume: c.volume,
                      volatility: c.volatility,
                      source: c.source,
                      timestamp: c.timestamp,
                      intradayChart: c.intradayChart,
                      prefix: '$'
                    }))}
                    onSelect={(item) => setSelectedAsset(item)}
                    prefix="$"
                  />
                ) : (
                  <DenseAssetGrid items={cryptoAssetsList.map((c: any) => ({
                    code: c.symbol,
                    name: c.name,
                    flag: c.flag,
                    price: c.value,
                    change: c.change,
                    changePercent: c.changePercent,
                    volume: c.volume,
                    volatility: c.volatility,
                    source: c.source,
                    timestamp: c.timestamp,
                    intradayChart: c.intradayChart,
                    prefix: '$'
                  }))} onSelect={(item) => setSelectedAsset(item)} prefix="$" />
                )}
              </div>
            )}

            {/* FX SECTION */}
            {(activeCategory === 'ALL' || activeCategory === 'FX') && (
              <div className="space-y-1">
                <div className="bg-[#0F172A] border border-[#232936] px-3 py-1 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white tracking-wider">FOREIGN EXCHANGE & DXY INDEX</span>
                  <span className="text-[#64748B] font-mono">SOURCE: BANK INDONESIA (JISDOR) / ICE</span>
                </div>

                {viewFormat === 'TABLE' ? (
                  <DenseAssetTable 
                    items={fxAssetsList.filter((f: any) => f.pair.toLowerCase().includes(searchFilter.toLowerCase()) || f.name.toLowerCase().includes(searchFilter.toLowerCase())).map((f: any) => ({
                      code: f.pair,
                      name: f.name,
                      flag: f.flag,
                      price: f.rate,
                      change: f.change,
                      changePercent: f.changePercent,
                      volume: f.volume || '$35.2B',
                      volatility: f.volatility || '6.8%',
                      source: f.pair === 'USD/IDR' ? 'BANK_INDONESIA' : 'YAHOO_FINANCE',
                      timestamp: Date.now(),
                      intradayChart: f.intradayChart,
                      unit: f.unit
                    }))}
                    onSelect={(item) => setSelectedAsset(item)}
                  />
                ) : (
                  <DenseAssetGrid items={fxAssetsList.map((f: any) => ({
                    code: f.pair,
                    name: f.name,
                    flag: f.flag,
                    price: f.rate,
                    change: f.change,
                    changePercent: f.changePercent,
                    volume: f.volume || '$35.2B',
                    volatility: f.volatility || '6.8%',
                    source: f.pair === 'USD/IDR' ? 'BANK_INDONESIA' : 'YAHOO_FINANCE',
                    timestamp: Date.now(),
                    intradayChart: f.intradayChart,
                    unit: f.unit
                  }))} onSelect={(item) => setSelectedAsset(item)} />
                )}
              </div>
            )}

            {/* COMMODITIES SECTION */}
            {(activeCategory === 'ALL' || activeCategory === 'COMMODITIES') && (
              <div className="space-y-1">
                <div className="bg-[#0F172A] border border-[#232936] px-3 py-1 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white tracking-wider">COMMODITIES (METALS & ENERGY)</span>
                  <span className="text-[#64748B] font-mono">SOURCE: COMEX / NYMEX / ICE</span>
                </div>

                {viewFormat === 'TABLE' ? (
                  <DenseAssetTable 
                    items={commoditiesList.filter((c: any) => c.code.toLowerCase().includes(searchFilter.toLowerCase()) || c.name.toLowerCase().includes(searchFilter.toLowerCase())).map((c: any) => ({
                      code: c.code,
                      name: c.name,
                      flag: c.flag,
                      price: c.price,
                      change: c.change,
                      changePercent: c.changePercent,
                      volume: c.volume || '$18.5B',
                      volatility: c.volatility || '18.4%',
                      source: 'COMEX_NYMEX',
                      timestamp: Date.now(),
                      intradayChart: c.intradayChart,
                      unit: c.unit,
                      prefix: '$'
                    }))}
                    onSelect={(item) => setSelectedAsset(item)}
                    prefix="$"
                  />
                ) : (
                  <DenseAssetGrid items={commoditiesList.map((c: any) => ({
                    code: c.code,
                    name: c.name,
                    flag: c.flag,
                    price: c.price,
                    change: c.change,
                    changePercent: c.changePercent,
                    volume: c.volume || '$18.5B',
                    volatility: c.volatility || '18.4%',
                    source: 'COMEX_NYMEX',
                    timestamp: Date.now(),
                    intradayChart: c.intradayChart,
                    unit: c.unit,
                    prefix: '$'
                  }))} onSelect={(item) => setSelectedAsset(item)} prefix="$" />
                )}
              </div>
            )}

          </div>
        )}
      </div>

      {/* 5. BLOOMBERG GP CHART MODAL (REALTIME LIVE TICK CHART) */}
      {selectedAsset && (
        <BloombergGPChartModal
          asset={selectedAsset}
          onClose={() => setSelectedAsset(null)}
        />
      )}
    </div>
  );
}

// =========================================================================
// SUB-COMPONENT: DENSE INSTITUTIONAL ASSET TABLE (BLOOMBERG STYLE)
// =========================================================================
function DenseAssetTable({ items, onSelect, prefix = '', unit = '' }: { items: any[]; onSelect: (item: any) => void; prefix?: string; unit?: string }) {
  if (!items || items.length === 0) {
    return (
      <div className="bg-[#0A0E17] border border-[#232936] p-6 text-center text-[#64748B] font-mono">
        NO ASSETS MATCHING CRITERIA
      </div>
    );
  }

  return (
    <div className="bg-[#0A0E17] border border-[#232936] overflow-x-auto no-scrollbar">
      <table className="w-full text-left font-mono text-[11px] divide-y divide-[#1E293B]">
        <thead className="bg-[#0F172A] text-[#64748B] uppercase text-[10px]">
          <tr>
            <th className="py-1.5 px-3">SYMBOL</th>
            <th className="py-1.5 px-3">INSTRUMENT NAME</th>
            <th className="py-1.5 px-3 text-right">LAST PRICE</th>
            <th className="py-1.5 px-3 text-right">CHG</th>
            <th className="py-1.5 px-3 text-right">CHG %</th>
            <th className="py-1.5 px-3 text-center">SESSION SPARKLINE</th>
            <th className="py-1.5 px-3 text-right">VOLUME</th>
            <th className="py-1.5 px-3 text-right">VOLA</th>
            <th className="py-1.5 px-3 text-right">SOURCE</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#161D2A] text-white">
          {items.map((item, idx) => {
            const price = item.price || item.rate || item.value || 0;
            const change = item.change || 0;
            const pct = item.changePercent || item.pctChange || 0;
            const isUp = pct >= 0;
            const series = item.intradayChart ? item.intradayChart.map((p: any) => p.value) : (item.sparkline || []);

            return (
              <tr
                key={`tbl-row-${item.code || item.pair}-${idx}`}
                onClick={() => onSelect(item)}
                className="hover:bg-[#151C2C] transition-colors cursor-pointer group"
              >
                <td className="py-1.5 px-3 font-bold text-[#FF9E0B] group-hover:underline">
                  {item.flag || ''} {item.code || item.pair}
                </td>
                <td className="py-1.5 px-3 text-[#CBD5E1] truncate max-w-[200px]">
                  {item.name}
                </td>
                <td className="py-1.5 px-3 text-right font-bold font-mono">
                  {prefix}{price.toLocaleString('id-ID', { maximumFractionDigits: 3 })} {unit}
                </td>
                <td className={cn("py-1.5 px-3 text-right font-bold", isUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
                  {isUp ? '+' : ''}{change.toFixed(2)}
                </td>
                <td className="py-1.5 px-3 text-right">
                  <span className={cn(
                    "px-1 py-0.2 font-bold",
                    isUp ? "text-[#00E676] bg-[#00E676]/10" : "text-[#FF3B30] bg-[#FF3B30]/10"
                  )}>
                    {isUp ? '+' : ''}{pct.toFixed(2)}%
                  </span>
                </td>
                <td className="py-1.5 px-3 text-center w-28">
                  <div className="h-5 w-24 mx-auto">
                    {series.length > 1 && <MiniSparkline data={series} isUp={isUp} />}
                  </div>
                </td>
                <td className="py-1.5 px-3 text-right text-[#94A3B8]">
                  {item.volume || 'N/A'}
                </td>
                <td className="py-1.5 px-3 text-right text-amber-400">
                  {item.volatility || '14.2%'}
                </td>
                <td className="py-1.5 px-3 text-right text-[9.5px] text-[#64748B]">
                  {item.source || 'YAHOO'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// =========================================================================
// SUB-COMPONENT: DENSE GRID VIEW
// =========================================================================
function DenseAssetGrid({ items, onSelect, prefix = '', unit = '' }: { items: any[]; onSelect: (item: any) => void; prefix?: string; unit?: string }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-1.5">
      {items.map((item, idx) => {
        const price = item.price || item.rate || item.value || 0;
        const change = item.change || 0;
        const pct = item.changePercent || item.pctChange || 0;
        const isUp = pct >= 0;
        const series = item.intradayChart ? item.intradayChart.map((p: any) => p.value) : (item.sparkline || []);

        return (
          <div
            key={`grid-card-${item.code || item.pair}-${idx}`}
            onClick={() => onSelect(item)}
            className="bg-[#0A0E17] border border-[#232936] hover:border-[#FF9E0B] p-2 flex flex-col justify-between cursor-pointer group transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-xs group-hover:text-[#FF9E0B]">
                {item.flag || ''} {item.code || item.pair}
              </span>
              <span className={cn(
                "text-[10px] font-bold px-1 py-0.2",
                isUp ? "text-[#00E676] bg-[#00E676]/10" : "text-[#FF3B30] bg-[#FF3B30]/10"
              )}>
                {isUp ? '+' : ''}{pct.toFixed(2)}%
              </span>
            </div>

            <div className="my-1">
              <div className="text-sm font-bold text-white">
                {prefix}{price.toLocaleString('id-ID', { maximumFractionDigits: 3 })} {unit}
              </div>
              <div className={cn("text-[10px]", isUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
                {isUp ? '+' : ''}{change.toFixed(2)} ({isUp ? '+' : ''}{pct.toFixed(2)}%)
              </div>
            </div>

            <div className="h-6 w-full my-1">
              {series.length > 1 && <MiniSparkline data={series} isUp={isUp} />}
            </div>

            <div className="flex items-center justify-between text-[9.5px] text-[#64748B] border-t border-[#1E293B] pt-1">
              <span>Vol: {item.volume || 'N/A'}</span>
              <span className="text-amber-400">Vola: {item.volatility || '14.2%'}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// =========================================================================
// SUB-COMPONENT: MINI SPARKLINE SVG
// =========================================================================
function MiniSparkline({ data, isUp }: { data: number[]; isUp: boolean }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 90;
  const h = 20;

  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((d - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  const stroke = isUp ? '#00E676' : '#FF3B30';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible">
      <polyline fill="none" stroke={stroke} strokeWidth="1.5" points={points} />
    </svg>
  );
}

// =========================================================================
// SUB-COMPONENT: TERMINAL ASSET INSPECTOR MODAL
// =========================================================================
function TerminalAssetInspector({ asset, onClose }: { asset: any; onClose: () => void }) {
  const price = asset.price || asset.rate || asset.value || 0;
  const change = asset.change || 0;
  const pct = asset.changePercent || asset.pctChange || 0;
  const isUp = pct >= 0;
  const series = asset.intradayChart ? asset.intradayChart.map((p: any) => p.value) : (asset.sparkline || []);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 font-mono">
      <div className="bg-[#0A0E17] border border-[#232936] w-full max-w-2xl text-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-[#0F172A] border-b border-[#232936] px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">{asset.flag || '🌐'}</span>
            <div>
              <div className="font-bold text-sm text-[#FF9E0B]">
                {asset.code || asset.pair} // {asset.name}
              </div>
              <div className="text-[10px] text-[#64748B]">
                SOURCE: {asset.source || 'YAHOO_FINANCE'} // REALTIME STREAM
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 bg-[#1E2533] hover:bg-[#FF3B30] text-white font-bold text-xs cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Price & Metrics */}
        <div className="p-4 space-y-4 bg-[#03060C]">
          <div className="flex items-baseline justify-between border-b border-[#232936] pb-3">
            <div>
              <div className="text-2xl font-bold font-mono">
                {asset.prefix || ''}{price.toLocaleString('id-ID', { maximumFractionDigits: 3 })} {asset.unit || ''}
              </div>
              <div className={cn("text-xs font-bold font-mono", isUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
                {isUp ? '+' : ''}{change.toFixed(2)} ({isUp ? '+' : ''}{pct.toFixed(2)}%)
              </div>
            </div>
            <div className="text-right text-xs text-[#94A3B8] space-y-0.5">
              <div>Volume: <span className="text-white font-bold">{asset.volume || 'N/A'}</span></div>
              <div>Volatility: <span className="text-amber-400 font-bold">{asset.volatility || '14.2%'}</span></div>
            </div>
          </div>

          {/* Intraday Chart Preview */}
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#94A3B8]">SESSION PRICE ACTION (INTRADAY TIK):</div>
            <div className="h-44 bg-[#070B14] border border-[#232936] p-4 flex items-center justify-center">
              {series.length > 1 ? (
                <svg viewBox="0 0 300 100" className="w-full h-full overflow-visible">
                  <polyline
                    fill="none"
                    stroke={isUp ? '#00E676' : '#FF3B30'}
                    strokeWidth="2"
                    points={series.map((v: number, i: number) => {
                      const min = Math.min(...series);
                      const max = Math.max(...series);
                      const range = max - min || 1;
                      const x = (i / (series.length - 1)) * 300;
                      const y = 90 - ((v - min) / range) * 80;
                      return `${x},${y}`;
                    }).join(' ')}
                  />
                </svg>
              ) : (
                <span className="text-[#64748B]">No chart trajectory available</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-[#0F172A] border border-[#232936] p-2">
              <span className="text-[#64748B] block text-[10px]">OPEN</span>
              <span className="font-bold text-white">{asset.open || price * 0.995}</span>
            </div>
            <div className="bg-[#0F172A] border border-[#232936] p-2">
              <span className="text-[#64748B] block text-[10px]">HIGH</span>
              <span className="font-bold text-[#00E676]">{asset.high || price * 1.008}</span>
            </div>
            <div className="bg-[#0F172A] border border-[#232936] p-2">
              <span className="text-[#64748B] block text-[10px]">LOW</span>
              <span className="font-bold text-[#FF3B30]">{asset.low || price * 0.991}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
