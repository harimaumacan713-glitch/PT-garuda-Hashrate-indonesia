import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  Globe, TrendingUp, TrendingDown, RefreshCw, ZoomIn, ZoomOut, 
  Maximize2, Minimize2, Eye, Filter, ArrowUpRight, ArrowDownRight,
  Activity, Play, Pause, Layers, SlidersHorizontal, Info, X, ExternalLink,
  ChevronRight, Sparkles, BarChart3, Clock, Search
} from 'lucide-react';
import { cn } from '../lib/utils';
import { ProfessionalTradingChartModal, ChartAssetItem } from './ProfessionalTradingChartModal';

export interface GlobalIndexItem {
  code: string;
  symbol: string;
  name: string;
  region: 'Americas' | 'Asia-Pacific' | 'Europe & Middle East';
  country: string;
  flag: string;
  price: number;
  previousClose: number;
  change: number;
  pctChange: number;
  dayHigh: number;
  dayLow: number;
  open: number;
  marketCapTrillion: number;
  weight: number;
  volume: string;
  status: 'OPEN' | 'CLOSED';
  sparkline: number[];
  updatedAt: number;
}

interface GlobalMarketHeatmapProps {
  onSelectIndex?: (indexItem: GlobalIndexItem) => void;
  className?: string;
  compact?: boolean;
}

const DEFAULT_GLOBAL_INDICES: GlobalIndexItem[] = [
  // Americas
  { code: 'SPX', symbol: '^GSPC', name: 'S&P 500', region: 'Americas', country: 'United States', flag: '🇺🇸', price: 5864.67, previousClose: 5815.24, change: 49.43, pctChange: 0.85, dayHigh: 5878.10, dayLow: 5812.30, open: 5820.10, marketCapTrillion: 48.5, weight: 48.5, volume: '3.82B', status: 'CLOSED', sparkline: [5815, 5820, 5835, 5828, 5845, 5850, 5862, 5858, 5870, 5878, 5860, 5864.67], updatedAt: Date.now() },
  { code: 'NDX', symbol: '^IXIC', name: 'Nasdaq Composite', region: 'Americas', country: 'United States', flag: '🇺🇸', price: 18456.20, previousClose: 18197.80, change: 258.40, pctChange: 1.42, dayHigh: 18510.40, dayLow: 18210.00, open: 18225.50, marketCapTrillion: 26.8, weight: 26.8, volume: '5.14B', status: 'CLOSED', sparkline: [18197, 18230, 18280, 18340, 18390, 18410, 18480, 18460, 18500, 18510, 18440, 18456.20], updatedAt: Date.now() },
  { code: 'DJI', symbol: '^DJI', name: 'Dow Jones Industrial', region: 'Americas', country: 'United States', flag: '🇺🇸', price: 42312.45, previousClose: 42152.20, change: 160.25, pctChange: 0.38, dayHigh: 42380.00, dayLow: 42140.10, open: 42160.00, marketCapTrillion: 15.2, weight: 15.2, volume: '410M', status: 'CLOSED', sparkline: [42152, 42180, 42210, 42190, 42250, 42280, 42340, 42310, 42350, 42380, 42300, 42312.45], updatedAt: Date.now() },
  { code: 'TSX', symbol: '^GSPTSE', name: 'S&P/TSX Composite', region: 'Americas', country: 'Canada', flag: '🇨🇦', price: 24723.10, previousClose: 24668.80, change: 54.30, pctChange: 0.22, dayHigh: 24760.00, dayLow: 24650.00, open: 24670.00, marketCapTrillion: 3.4, weight: 3.4, volume: '280M', status: 'CLOSED', sparkline: [24668, 24680, 24700, 24690, 24715, 24730, 24740, 24720, 24750, 24760, 24710, 24723.10], updatedAt: Date.now() },
  { code: 'IBOV', symbol: '^BVSP', name: 'Bovespa Index', region: 'Americas', country: 'Brazil', flag: '🇧🇷', price: 131840.00, previousClose: 132702.50, change: -862.50, pctChange: -0.65, dayHigh: 132900.00, dayLow: 131500.00, open: 132650.00, marketCapTrillion: 0.95, weight: 0.95, volume: '1.4B', status: 'CLOSED', sparkline: [132702, 132600, 132400, 132100, 132300, 132000, 131800, 131650, 131550, 131500, 131750, 131840], updatedAt: Date.now() },

  // Asia-Pacific
  { code: 'IHSG', symbol: '^JKSE', name: 'IDX Composite (IHSG)', region: 'Asia-Pacific', country: 'Indonesia', flag: '🇮🇩', price: 7382.40, previousClose: 7336.90, change: 45.50, pctChange: 0.62, dayHigh: 7410.20, dayLow: 7330.10, open: 7345.50, marketCapTrillion: 0.78, weight: 0.78, volume: '18.4B Lot', status: 'OPEN', sparkline: [7336, 7345, 7360, 7352, 7378, 7385, 7402, 7395, 7410, 7390, 7375, 7382.40], updatedAt: Date.now() },
  { code: 'N225', symbol: '^N225', name: 'Nikkei 225', region: 'Asia-Pacific', country: 'Japan', flag: '🇯🇵', price: 38920.15, previousClose: 38216.95, change: 703.20, pctChange: 1.84, dayHigh: 39050.00, dayLow: 38300.00, open: 38320.00, marketCapTrillion: 6.5, weight: 6.5, volume: '1.92B', status: 'OPEN', sparkline: [38216, 38340, 38450, 38580, 38700, 38820, 38950, 38900, 39050, 38980, 38900, 38920.15], updatedAt: Date.now() },
  { code: 'HSI', symbol: '^HSI', name: 'Hang Seng Index', region: 'Asia-Pacific', country: 'Hong Kong', flag: '🇭🇰', price: 20638.70, previousClose: 20204.30, change: 434.40, pctChange: 2.15, dayHigh: 20780.00, dayLow: 20250.00, open: 20280.00, marketCapTrillion: 4.3, weight: 4.3, volume: '2.85B', status: 'OPEN', sparkline: [20204, 20300, 20420, 20510, 20480, 20600, 20710, 20680, 20780, 20720, 20610, 20638.70], updatedAt: Date.now() },
  { code: 'SHCOMP', symbol: '000001.SS', name: 'Shanghai Composite', region: 'Asia-Pacific', country: 'China', flag: '🇨🇳', price: 3279.80, previousClose: 3255.70, change: 24.10, pctChange: 0.74, dayHigh: 3295.40, dayLow: 3250.00, open: 3260.00, marketCapTrillion: 7.8, weight: 7.8, volume: '38.5B', status: 'OPEN', sparkline: [3255, 3262, 3270, 3265, 3280, 3288, 3295, 3290, 3285, 3282, 3276, 3279.80], updatedAt: Date.now() },
  { code: 'KOSPI', symbol: '^KS11', name: 'KOSPI Index', region: 'Asia-Pacific', country: 'South Korea', flag: '🇰🇷', price: 2598.60, previousClose: 2609.56, change: -10.96, pctChange: -0.42, dayHigh: 2615.00, dayLow: 2588.00, open: 2605.00, marketCapTrillion: 1.85, weight: 1.85, volume: '580M', status: 'OPEN', sparkline: [2609, 2605, 2595, 2590, 2602, 2612, 2608, 2594, 2588, 2592, 2601, 2598.60], updatedAt: Date.now() },
  { code: 'TWII', symbol: '^TWII', name: 'Taiwan Weighted (TAIEX)', region: 'Asia-Pacific', country: 'Taiwan', flag: '🇹🇼', price: 23215.30, previousClose: 22838.50, change: 376.80, pctChange: 1.65, dayHigh: 23300.00, dayLow: 22880.00, open: 22910.00, marketCapTrillion: 2.2, weight: 2.2, volume: '1.25B', status: 'OPEN', sparkline: [22838, 22920, 23010, 23090, 23150, 23200, 23280, 23240, 23300, 23270, 23190, 23215.30], updatedAt: Date.now() },
  { code: 'NIFTY', symbol: '^NSEI', name: 'Nifty 50', region: 'Asia-Pacific', country: 'India', flag: '🇮🇳', price: 24781.10, previousClose: 24670.08, change: 111.02, pctChange: 0.45, dayHigh: 24840.00, dayLow: 24650.00, open: 24680.00, marketCapTrillion: 4.25, weight: 4.25, volume: '460M', status: 'OPEN', sparkline: [24670, 24690, 24720, 24705, 24750, 24775, 24810, 24790, 24840, 24820, 24760, 24781.10], updatedAt: Date.now() },
  { code: 'STI', symbol: '^STI', name: 'Straits Times Index', region: 'Asia-Pacific', country: 'Singapore', flag: '🇸🇬', price: 3615.40, previousClose: 3604.23, change: 11.17, pctChange: 0.31, dayHigh: 3624.00, dayLow: 3600.00, open: 3605.00, marketCapTrillion: 0.58, weight: 0.58, volume: '190M', status: 'OPEN', sparkline: [3604, 3608, 3612, 3610, 3618, 3620, 3624, 3621, 3619, 3616, 3614, 3615.40], updatedAt: Date.now() },
  { code: 'ASX200', symbol: '^AXJO', name: 'S&P/ASX 200', region: 'Asia-Pacific', country: 'Australia', flag: '🇦🇺', price: 8225.80, previousClose: 8240.63, change: -14.83, pctChange: -0.18, dayHigh: 8255.00, dayLow: 8210.00, open: 8238.00, marketCapTrillion: 1.75, weight: 1.75, volume: '620M', status: 'CLOSED', sparkline: [8240, 8235, 8228, 8245, 8250, 8230, 8218, 8210, 8215, 8222, 8230, 8225.80], updatedAt: Date.now() },
  { code: 'KLCI', symbol: '^KLSE', name: 'FTSE Bursa Malaysia KLCI', region: 'Asia-Pacific', country: 'Malaysia', flag: '🇲🇾', price: 1642.50, previousClose: 1640.04, change: 2.46, pctChange: 0.15, dayHigh: 1648.00, dayLow: 1638.00, open: 1641.00, marketCapTrillion: 0.38, weight: 0.38, volume: '140M', status: 'OPEN', sparkline: [1640, 1642, 1644, 1643, 1646, 1648, 1645, 1643, 1644, 1641, 1643, 1642.50], updatedAt: Date.now() },
  { code: 'SET', symbol: '^SET.BK', name: 'SET Index', region: 'Asia-Pacific', country: 'Thailand', flag: '🇹🇭', price: 1485.20, previousClose: 1493.41, change: -8.21, pctChange: -0.55, dayHigh: 1498.00, dayLow: 1480.00, open: 1492.00, marketCapTrillion: 0.49, weight: 0.49, volume: '310M', status: 'OPEN', sparkline: [1493, 1490, 1488, 1495, 1492, 1486, 1482, 1480, 1483, 1487, 1484, 1485.20], updatedAt: Date.now() },

  // Europe & Middle East
  { code: 'DAX', symbol: '^GDAXI', name: 'DAX 40 Germany', region: 'Europe & Middle East', country: 'Germany', flag: '🇩🇪', price: 19465.90, previousClose: 19353.65, change: 112.25, pctChange: 0.58, dayHigh: 19520.00, dayLow: 19340.00, open: 19360.00, marketCapTrillion: 2.35, weight: 2.35, volume: '75M', status: 'OPEN', sparkline: [19353, 19370, 19400, 19390, 19430, 19470, 19510, 19490, 19520, 19480, 19450, 19465.90], updatedAt: Date.now() },
  { code: 'FTSE', symbol: '^FTSE', name: 'FTSE 100 UK', region: 'Europe & Middle East', country: 'United Kingdom', flag: '🇬🇧', price: 8243.20, previousClose: 8266.35, change: -23.15, pctChange: -0.28, dayHigh: 8280.00, dayLow: 8230.00, open: 8265.00, marketCapTrillion: 2.7, weight: 2.7, volume: '580M', status: 'OPEN', sparkline: [8266, 8272, 8265, 8255, 8248, 8260, 8250, 8238, 8230, 8235, 8240, 8243.20], updatedAt: Date.now() },
  { code: 'CAC40', symbol: '^FCHI', name: 'CAC 40 France', region: 'Europe & Middle East', country: 'France', flag: '🇫🇷', price: 7528.50, previousClose: 7502.99, change: 25.51, pctChange: 0.34, dayHigh: 7560.00, dayLow: 7490.00, open: 7510.00, marketCapTrillion: 2.45, weight: 2.45, volume: '88M', status: 'OPEN', sparkline: [7502, 7515, 7525, 7520, 7540, 7555, 7550, 7535, 7560, 7545, 7520, 7528.50], updatedAt: Date.now() },
  { code: 'SX5E', symbol: '^STOXX50E', name: 'Euro Stoxx 50', region: 'Europe & Middle East', country: 'Eurozone', flag: '🇪🇺', price: 4945.30, previousClose: 4914.83, change: 30.47, pctChange: 0.62, dayHigh: 4965.00, dayLow: 4910.00, open: 4920.00, marketCapTrillion: 4.9, weight: 4.9, volume: '620M', status: 'OPEN', sparkline: [4914, 4925, 4935, 4930, 4950, 4960, 4965, 4955, 4958, 4950, 4942, 4945.30], updatedAt: Date.now() },
  { code: 'SMI', symbol: '^SSMI', name: 'Swiss Market Index', region: 'Europe & Middle East', country: 'Switzerland', flag: '🇨🇭', price: 12210.80, previousClose: 12196.16, change: 14.64, pctChange: 0.12, dayHigh: 12240.00, dayLow: 12180.00, open: 12200.00, marketCapTrillion: 1.6, weight: 1.6, volume: '45M', status: 'OPEN', sparkline: [12196, 12205, 12215, 12210, 12225, 12235, 12240, 12230, 12220, 12215, 12208, 12210.80], updatedAt: Date.now() },
  { code: 'TASI', symbol: '^TASI.SR', name: 'Tadawul All Share', region: 'Europe & Middle East', country: 'Saudi Arabia', flag: '🇸🇦', price: 11985.40, previousClose: 12023.88, change: -38.48, pctChange: -0.32, dayHigh: 12050.00, dayLow: 11960.00, open: 12020.00, marketCapTrillion: 2.9, weight: 2.9, volume: '180M', status: 'OPEN', sparkline: [12023, 12015, 12000, 12030, 12040, 12010, 11980, 11965, 11960, 11975, 11980, 11985.40], updatedAt: Date.now() },
];

// Color scale mapping for percentage change
export function getHeatmapColor(pctChange: number): string {
  if (pctChange >= 2.0) return '#15803d'; // Strong green
  if (pctChange >= 1.0) return '#16a34a'; // Vibrant green
  if (pctChange >= 0.3) return '#22c55e'; // Green
  if (pctChange >= 0.0) return '#10b981'; // Mild emerald
  if (pctChange > -0.3) return '#475569'; // Muted dark slate
  if (pctChange > -1.0) return '#f43f5e'; // Coral red
  if (pctChange > -2.0) return '#e11d48'; // Bright crimson
  return '#be123c'; // Deep dark red
}

export function getHeatmapBgStyle(pctChange: number): string {
  if (pctChange >= 2.0) return 'from-emerald-700 to-green-800 text-white';
  if (pctChange >= 1.0) return 'from-emerald-600 to-green-700 text-white';
  if (pctChange >= 0.3) return 'from-green-600 to-emerald-600 text-white';
  if (pctChange >= 0.0) return 'from-emerald-500/90 to-green-600/90 text-white';
  if (pctChange > -0.3) return 'from-slate-600 to-slate-700 text-white';
  if (pctChange > -1.0) return 'from-rose-500 to-red-600 text-white';
  if (pctChange > -2.0) return 'from-rose-600 to-red-700 text-white';
  return 'from-red-700 to-rose-900 text-white';
}

export function GlobalMarketHeatmap({ onSelectIndex, className, compact = false }: GlobalMarketHeatmapProps) {
  const [indices, setIndices] = useState<GlobalIndexItem[]>(DEFAULT_GLOBAL_INDICES);
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [sizingMetric, setSizingMetric] = useState<'cap' | 'equal' | 'volume'>('cap');
  const [viewMode, setViewMode] = useState<'treemap' | 'grid'>('treemap');
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [inspectedIndex, setInspectedIndex] = useState<GlobalIndexItem | null>(null);
  const [selectedChartAsset, setSelectedChartAsset] = useState<ChartAssetItem | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredIndex, setHoveredIndex] = useState<GlobalIndexItem | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [lastTickCode, setLastTickCode] = useState<string | null>(null);

  // Dynamic Market Instruments Service State
  const [marketInstruments, setMarketInstruments] = useState<any[]>([]);
  const [searchedInstruments, setSearchedInstruments] = useState<any[]>([]);
  const [isSearchingAssets, setIsSearchingAssets] = useState<boolean>(false);
  const [showInstrumentExplorer, setShowInstrumentExplorer] = useState<boolean>(false);
  const [instrumentSearch, setInstrumentSearch] = useState<string>('');
  const [selectedAssetType, setSelectedAssetType] = useState<string>('All');
  const [apiErrorBanner, setApiErrorBanner] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Convert any dynamic instrument to GlobalIndexItem for unified Asset Information modal
  const toInspectedAssetItem = (inst: any): GlobalIndexItem => {
    const price = typeof inst.price === 'number' && !isNaN(inst.price) ? inst.price : 0;
    const change = typeof inst.change === 'number' && !isNaN(inst.change) ? inst.change : 0;
    const pctChange = typeof inst.changePercent === 'number' && !isNaN(inst.changePercent)
      ? inst.changePercent
      : (typeof inst.pctChange === 'number' && !isNaN(inst.pctChange) ? inst.pctChange : 0);
    const prevClose = typeof inst.prevClose === 'number' && !isNaN(inst.prevClose) ? inst.prevClose : (price - change);
    const dayHigh = typeof inst.dayHigh === 'number' && !isNaN(inst.dayHigh) ? inst.dayHigh : Math.max(price, prevClose);
    const dayLow = typeof inst.dayLow === 'number' && !isNaN(inst.dayLow) ? inst.dayLow : Math.min(price, prevClose);
    const open = typeof inst.open === 'number' && !isNaN(inst.open) ? inst.open : prevClose;

    return {
      code: inst.symbol || inst.code,
      symbol: inst.yahooSymbol || inst.symbol || inst.code,
      name: inst.name || inst.symbol,
      region: (inst.region === 'Americas' || inst.region === 'Asia-Pacific' || inst.region === 'Europe & Middle East') ? inst.region : 'Asia-Pacific',
      country: `${inst.assetType || inst.market || 'Market'} · ${inst.exchange || inst.currency || 'Global'}`,
      flag: inst.flag || '📊',
      price,
      previousClose: prevClose,
      change,
      pctChange,
      dayHigh,
      dayLow,
      open,
      marketCapTrillion: 1.0,
      weight: 1.0,
      volume: inst.volume ? String(inst.volume) : '-',
      status: 'OPEN',
      sparkline: [prevClose, open, dayLow, (dayHigh + dayLow) / 2, dayHigh, price].filter(v => typeof v === 'number' && !isNaN(v) && v > 0),
      updatedAt: Date.now()
    };
  };

  // Fetch real-time quotes from API with fallback
  const fetchGlobalIndices = async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/global-indices${manual ? '?refresh=true' : ''}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && Array.isArray(data.indices) && data.indices.length > 0) {
          setIndices(data.indices);
          setApiErrorBanner(false);
        }
      } else {
        setApiErrorBanner(true);
      }
    } catch (err) {
      setApiErrorBanner(true);
    } finally {
      if (manual) setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  useEffect(() => {
    fetchGlobalIndices();
    fetch('/api/market-instruments')
      .then(res => res.json())
      .then(data => {
        if (data && data.success && Array.isArray(data.instruments)) {
          setMarketInstruments(data.instruments);
        }
      })
      .catch(() => {});
  }, []);

  // Dynamic live search against provider when user types in either search bar
  const activeQuery = (showInstrumentExplorer ? instrumentSearch : searchQuery).trim();
  useEffect(() => {
    if (!activeQuery) {
      setSearchedInstruments([]);
      setIsSearchingAssets(false);
      return;
    }
    let active = true;
    setIsSearchingAssets(true);
    const timer = setTimeout(() => {
      fetch(`/api/market-instruments?q=${encodeURIComponent(activeQuery)}`)
        .then(res => res.json())
        .then(data => {
          if (active && data && data.success && Array.isArray(data.instruments)) {
            setSearchedInstruments(data.instruments);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setIsSearchingAssets(false);
        });
    }, 260);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activeQuery]);

  const filteredInstruments = useMemo(() => {
    const q = instrumentSearch.trim().toLowerCase();
    let list = q && searchedInstruments.length > 0 ? searchedInstruments : marketInstruments;
    if (selectedAssetType !== 'All') {
      list = list.filter(item =>
        String(item.assetType || '').toLowerCase() === selectedAssetType.toLowerCase() ||
        String(item.market || '').toLowerCase() === selectedAssetType.toLowerCase()
      );
    }
    if (q) {
      list = list.filter(item =>
        String(item.symbol || '').toLowerCase().includes(q) ||
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.market || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [marketInstruments, searchedInstruments, selectedAssetType, instrumentSearch]);

  // Inline search matches for any asset typed in the main Heatmap search bar
  const inlineMatchedAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const base = searchedInstruments.length > 0 ? searchedInstruments : marketInstruments;
    return base.filter(item =>
      String(item.symbol || '').toLowerCase().includes(q) ||
      String(item.name || '').toLowerCase().includes(q)
    ).slice(0, 8);
  }, [searchQuery, searchedInstruments, marketInstruments]);

  // Real-time provider updates when live streaming is enabled (no random prices)
  useEffect(() => {
    if (!isLiveStreaming) return;

    const interval = setInterval(() => {
      fetchGlobalIndices(false);
      fetch('/api/market-instruments')
        .then(res => res.json())
        .then(data => {
          if (data && data.success && Array.isArray(data.instruments)) {
            setMarketInstruments(data.instruments);
          }
        })
        .catch(() => {});
    }, 8000);

    return () => clearInterval(interval);
  }, [isLiveStreaming]);

  // Filter indices by selected region and search query
  const filteredIndices = useMemo(() => {
    let list = indices;
    if (selectedRegion !== 'All') {
      list = list.filter(item => item.region === selectedRegion);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(item => 
        item.code.toLowerCase().includes(q) || 
        item.name.toLowerCase().includes(q) || 
        item.symbol.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q)
      );
    }
    return list;
  }, [indices, selectedRegion, searchQuery]);

  // Summary statistics
  const summary = useMemo(() => {
    const total = filteredIndices.length;
    const advancing = filteredIndices.filter(i => i.pctChange > 0).length;
    const declining = filteredIndices.filter(i => i.pctChange < 0).length;
    const unchanged = filteredIndices.filter(i => i.pctChange === 0).length;
    const avgChange = total > 0 ? (filteredIndices.reduce((acc, curr) => acc + curr.pctChange, 0) / total).toFixed(2) : '0.00';
    return { total, advancing, declining, unchanged, avgChange };
  }, [filteredIndices]);

  // D3 Treemap Render Engine
  useEffect(() => {
    if (viewMode !== 'treemap' || !svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const rect = containerRef.current.getBoundingClientRect();
    const width = Math.max(320, rect.width || 400);
    const height = compact ? 260 : Math.max(340, Math.min(520, window.innerHeight * 0.5));

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    // Group items by region for clean hierarchical grouping
    const regions = Array.from(new Set(filteredIndices.map(d => d.region)));
    const rootData = {
      name: 'World',
      children: regions.map(regName => ({
        name: regName,
        children: filteredIndices
          .filter(d => d.region === regName)
          .map(item => {
            let weightVal = item.marketCapTrillion;
            if (sizingMetric === 'equal') weightVal = 1;
            if (sizingMetric === 'volume') {
              const num = parseFloat(item.volume.replace(/[^0-9.]/g, '')) || 1;
              weightVal = item.volume.includes('B') ? num * 1000 : num;
            }
            return {
              ...item,
              value: Math.max(0.2, weightVal)
            };
          })
      }))
    };

    const root = d3.hierarchy<any>(rootData)
      .sum(d => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    const treemapLayout = d3.treemap<any>()
      .size([width, height])
      .paddingTop(selectedRegion === 'All' ? 20 : 4)
      .paddingRight(3)
      .paddingBottom(3)
      .paddingLeft(3)
      .paddingInner(3)
      .round(true);

    treemapLayout(root);

    // Create defs for subtle linear gradients
    const defs = svg.append('defs');
    
    // Region groups
    if (selectedRegion === 'All') {
      const regionNodes = root.children || [];
      const regionGroups = svg.selectAll('.region-group')
        .data(regionNodes)
        .enter()
        .append('g')
        .attr('class', 'region-group');

      // Region header label
      regionGroups.append('text')
        .attr('x', d => (d as any).x0 + 6)
        .attr('y', d => (d as any).y0 + 13)
        .attr('font-size', '10px')
        .attr('font-weight', '700')
        .attr('fill', '#64748b')
        .attr('letter-spacing', '0.04em')
        .text(d => {
          const name = d.data.name;
          const icon = name === 'Americas' ? '🌎' : name === 'Asia-Pacific' ? '🌏' : '🌍';
          return `${icon} ${name.toUpperCase()}`;
        });
    }

    // Leaf nodes (individual stock indices)
    const leaves = root.leaves();
    const leafNodes = svg.selectAll('.leaf-node')
      .data(leaves)
      .enter()
      .append('g')
      .attr('class', 'leaf-node')
      .attr('transform', d => `translate(${(d as any).x0}, ${(d as any).y0})`)
      .style('cursor', 'pointer');

    // Tile Rectangle
    leafNodes.append('rect')
      .attr('width', d => Math.max(0, (d as any).x1 - (d as any).x0))
      .attr('height', d => Math.max(0, (d as any).y1 - (d as any).y0))
      .attr('rx', 4)
      .attr('ry', 4)
      .attr('fill', d => getHeatmapColor(d.data.pctChange))
      .attr('stroke', d => d.data.code === lastTickCode ? '#ffffff' : 'rgba(255,255,255,0.15)')
      .attr('stroke-width', d => d.data.code === lastTickCode ? 2.5 : 1)
      .attr('filter', 'drop-shadow(0 1px 2px rgba(0,0,0,0.15))')
      .style('transition', 'fill 0.4s ease, stroke 0.3s ease');

    // Interactive Hover & Touch
    leafNodes
      .on('mouseenter', function(event, d) {
        d3.select(this).select('rect')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2)
          .attr('opacity', 0.92);
        setHoveredIndex(d.data);
        const [mx, my] = d3.pointer(event, containerRef.current);
        setTooltipPos({ x: mx, y: my });
      })
      .on('mousemove', function(event) {
        const [mx, my] = d3.pointer(event, containerRef.current);
        setTooltipPos({ x: mx, y: my });
      })
      .on('mouseleave', function() {
        d3.select(this).select('rect')
          .attr('stroke', 'rgba(255,255,255,0.15)')
          .attr('stroke-width', 1)
          .attr('opacity', 1);
        setHoveredIndex(null);
        setTooltipPos(null);
      })
      .on('click', function(event, d) {
        event.stopPropagation();
        setInspectedIndex(d.data);
        if (onSelectIndex) onSelectIndex(d.data);
      });

    // Content container inside each tile
    leafNodes.each(function(d) {
      const g = d3.select(this);
      const w = (d as any).x1 - (d as any).x0;
      const h = (d as any).y1 - (d as any).y0;

      if (w < 38 || h < 26) {
        // Ultra small tile: show tiny code only
        g.append('text')
          .attr('x', w / 2)
          .attr('y', h / 2 + 3)
          .attr('text-anchor', 'middle')
          .attr('font-size', '8px')
          .attr('font-weight', '700')
          .attr('fill', '#ffffff')
          .text(d.data.code);
        return;
      }

      if (w < 70 || h < 45) {
        // Small tile: 2 lines (Code & Change)
        g.append('text')
          .attr('x', w / 2)
          .attr('y', h / 2 - 2)
          .attr('text-anchor', 'middle')
          .attr('font-size', '10px')
          .attr('font-weight', '800')
          .attr('fill', '#ffffff')
          .text(d.data.code);

        g.append('text')
          .attr('x', w / 2)
          .attr('y', h / 2 + 11)
          .attr('text-anchor', 'middle')
          .attr('font-size', '9px')
          .attr('font-weight', '700')
          .attr('fill', '#ffffff')
          .text(`${(d.data.pctChange || 0) > 0 ? '+' : ''}${Number(d.data.pctChange || 0).toFixed(2)}%`);
        return;
      }

      // Medium to Large tiles: Rich presentation
      const isLarge = w > 110 && h > 75;
      const fontSizeCode = isLarge ? '13px' : '11px';
      const fontSizePrice = isLarge ? '12px' : '10px';
      const fontSizePct = isLarge ? '11px' : '10px';

      // Line 1: Flag + Symbol Code
      const topGroup = g.append('g')
        .attr('transform', `translate(8, ${isLarge ? 18 : 15})`);

      topGroup.append('text')
        .attr('font-size', isLarge ? '12px' : '10px')
        .text(d.data.flag || '');

      topGroup.append('text')
        .attr('x', isLarge ? 18 : 14)
        .attr('font-size', fontSizeCode)
        .attr('font-weight', '800')
        .attr('letter-spacing', '0.02em')
        .attr('fill', '#ffffff')
        .text(d.data.code);

      // Line 2: Current Price Level
      const currentPriceNum = Number(d.data.price || 0);
      g.append('text')
        .attr('x', 8)
        .attr('y', isLarge ? 38 : 31)
        .attr('font-size', fontSizePrice)
        .attr('font-weight', '600')
        .attr('fill', 'rgba(255,255,255,0.92)')
        .attr('font-family', 'ui-monospace, monospace')
        .text(currentPriceNum >= 1000 ? currentPriceNum.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) : currentPriceNum.toFixed(2));

      // Line 3: Percentage Change
      const changeGroup = g.append('g')
        .attr('transform', `translate(8, ${isLarge ? 56 : 46})`);

      const currentPct = Number(d.data.pctChange || 0);
      changeGroup.append('text')
        .attr('font-size', fontSizePct)
        .attr('font-weight', '800')
        .attr('fill', '#ffffff')
        .text(`${currentPct > 0 ? '+' : ''}${currentPct.toFixed(2)}%`);

      // If large tile, also show full country/index title & status dot
      if (isLarge && h > 85) {
        g.append('text')
          .attr('x', 8)
          .attr('y', h - 10)
          .attr('font-size', '9px')
          .attr('font-weight', '500')
          .attr('fill', 'rgba(255,255,255,0.75)')
          .text(d.data.name.length > 18 ? d.data.name.slice(0, 16) + '...' : d.data.name);

        // Status pill dot
        const statusGroup = g.append('g')
          .attr('transform', `translate(${w - 24}, 14)`);

        statusGroup.append('circle')
          .attr('r', 3)
          .attr('fill', d.data.status === 'OPEN' ? '#22c55e' : '#94a3b8');
      }
    });

  }, [filteredIndices, viewMode, sizingMetric, selectedRegion, compact, lastTickCode]);

  return (
    <div className={cn("bg-white border border-gray-100 rounded-xl overflow-hidden shadow-xs", className)}>
      {/* Header Bar */}
      <div className="px-4 py-3 bg-white border-b border-gray-100 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00B26A] flex items-center justify-center">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-bold text-gray-900 tracking-tight">Peta Pasar Global</h2>
              <span className="flex h-1.5 w-1.5 relative">
                <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", isLiveStreaming ? "bg-emerald-400" : "bg-gray-300")} />
                <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", isLiveStreaming ? "bg-emerald-500" : "bg-gray-400")} />
              </span>
              <span className="text-[10px] text-gray-400 font-medium">d3.js Heatmap</span>
            </div>
            <p className="text-[10px] text-gray-500">Pergerakan bursa internasional utama secara real-time</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Dynamic Instrument Explorer Button */}
          <button
            onClick={() => setShowInstrumentExplorer(true)}
            className="px-2.5 py-1 bg-emerald-50 text-[#00B26A] hover:bg-emerald-100 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
            title="Eksplorasi Semua Aset Pasar Dinamis"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Cari Aset ({marketInstruments.length > 0 ? marketInstruments.length : '1,000+'})</span>
          </button>

          {/* Live Stream Toggle */}
          <button
            onClick={() => setIsLiveStreaming(!isLiveStreaming)}
            className={cn(
              "px-2 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 transition-colors border",
              isLiveStreaming 
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100" 
                : "bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100"
            )}
            title={isLiveStreaming ? "Jeda Real-time" : "Mulai Real-time"}
          >
            {isLiveStreaming ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
            {isLiveStreaming ? 'LIVE' : 'PAUSED'}
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => fetchGlobalIndices(true)}
            disabled={isRefreshing}
            className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 border border-gray-200 transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin text-[#00B26A]")} />
          </button>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-gray-100 p-0.5 rounded-lg text-[10px] font-bold text-gray-600">
            <button
              onClick={() => setViewMode('treemap')}
              className={cn("px-2 py-1 rounded-md transition-all", viewMode === 'treemap' ? "bg-white text-gray-900 shadow-xs" : "hover:text-gray-900")}
            >
              Treemap
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={cn("px-2 py-1 rounded-md transition-all", viewMode === 'grid' ? "bg-white text-gray-900 shadow-xs" : "hover:text-gray-900")}
            >
              Matriks
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Sizing Metric Selector */}
      <div className="px-4 py-2 bg-gray-50/70 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Region Filters */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['All', 'Asia-Pacific', 'Americas', 'Europe & Middle East'] as const).map(reg => {
            const label = reg === 'All' ? 'Dunia (Semua)' : reg === 'Asia-Pacific' ? '🌏 Asia-Pasifik' : reg === 'Americas' ? '🌎 Amerika' : '🌍 Eropa & Timur Tengah';
            return (
              <button
                key={reg}
                onClick={() => setSelectedRegion(reg)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors",
                  selectedRegion === reg 
                    ? "bg-[#00B26A] text-white shadow-xs" 
                    : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Sizing metric selector */}
        {viewMode === 'treemap' && (
          <div className="flex items-center gap-1 text-[10px] text-gray-500">
            <span className="hidden sm:inline">Ukuran:</span>
            <button
              onClick={() => setSizingMetric('cap')}
              className={cn("px-2 py-0.5 rounded font-medium", sizingMetric === 'cap' ? "bg-gray-200 text-gray-900 font-bold" : "text-gray-500 hover:text-gray-700")}
            >
              Kapitalisasi
            </button>
            <span className="text-gray-300">·</span>
            <button
              onClick={() => setSizingMetric('volume')}
              className={cn("px-2 py-0.5 rounded font-medium", sizingMetric === 'volume' ? "bg-gray-200 text-gray-900 font-bold" : "text-gray-500 hover:text-gray-700")}
            >
              Volume
            </button>
            <span className="text-gray-300">·</span>
            <button
              onClick={() => setSizingMetric('equal')}
              className={cn("px-2 py-0.5 rounded font-medium", sizingMetric === 'equal' ? "bg-gray-200 text-gray-900 font-bold" : "text-gray-500 hover:text-gray-700")}
            >
              Sama Rata
            </button>
          </div>
        )}
      </div>

      {/* Search Bar for Heatmap / Assets */}
      <div className="px-4 py-2 bg-white border-b border-gray-100 flex items-center gap-2">
        <Search className="w-4 h-4 text-gray-400 shrink-0" />
        <input
          type="text"
          placeholder="Cari saham IDX/US, crypto, forex, ETF, indeks, komoditas (Cth: IHSG, BBCA, GOTO, BTC, NVDA, SPY, GOLD)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full text-xs text-gray-900 bg-transparent focus:outline-hidden"
        />
        {isSearchingAssets && searchQuery && (
          <RefreshCw className="w-3.5 h-3.5 text-[#00B26A] animate-spin shrink-0" />
        )}
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="text-gray-400 hover:text-gray-600 text-xs font-bold shrink-0">
            ✕
          </button>
        )}
      </div>

      {/* Dynamic Multi-Asset Search Results Bar (when user types in Heatmap search bar) */}
      {searchQuery.trim() && (
        <div className="px-4 py-2 bg-emerald-50/40 border-b border-emerald-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-gray-600">
              Hasil Pencarian Aset Market ({inlineMatchedAssets.length} ditemukan) — Klik untuk Info Aset atau Chart:
            </span>
            <button
              onClick={() => {
                const sym = searchQuery.trim().toUpperCase();
                setSelectedChartAsset({
                  symbol: sym,
                  name: sym,
                  price: 0,
                  change: 0,
                  pctChange: 0,
                  market: 'GLOBAL'
                });
              }}
              className="text-[10px] font-bold text-[#00B26A] hover:underline cursor-pointer"
            >
              Buka Chart "{searchQuery.trim().toUpperCase()}" Langsung →
            </button>
          </div>
          {inlineMatchedAssets.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {inlineMatchedAssets.map((inst, idx) => {
                const pct = Number(inst.changePercent ?? 0);
                return (
                  <div
                    key={`${inst.symbol}_${idx}`}
                    onClick={() => setInspectedIndex(toInspectedAssetItem(inst))}
                    className="flex items-center gap-2 px-2.5 py-1.5 bg-white hover:bg-emerald-50 border border-gray-200 hover:border-emerald-300 rounded-lg cursor-pointer shrink-0 transition-all shadow-2xs"
                  >
                    <span>{inst.flag || '📊'}</span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-gray-900">{inst.symbol}</span>
                        <span className="text-[9px] text-gray-500 font-mono">{inst.assetType}</span>
                        <span className={cn("text-[10px] font-bold font-mono", pct >= 0 ? "text-emerald-600" : "text-rose-600")}>
                          {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500 truncate max-w-[140px]">{inst.name}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {apiErrorBanner && (
        <div className="px-4 py-1.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between text-[11px] text-amber-800">
          <span>Data market tidak tersedia sementara dari jaringan — menampilkan snapshot terakhir.</span>
          <button
            onClick={() => fetchGlobalIndices(true)}
            className="font-bold underline hover:text-amber-950 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Market Breadth Ticker Line */}
      <div className="px-4 py-1.5 bg-gray-900 text-gray-300 text-[10px] font-medium flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-3 shrink-0">
          <span className="flex items-center gap-1 text-emerald-400 font-bold">
            <ArrowUpRight className="w-3 h-3" /> {summary.advancing} Menguat
          </span>
          <span className="flex items-center gap-1 text-rose-400 font-bold">
            <ArrowDownRight className="w-3 h-3" /> {summary.declining} Melemah
          </span>
          <span className="text-gray-400">
            {summary.unchanged} Stagnan
          </span>
          <span className="text-gray-500">|</span>
          <span>
            Rata-rata: <strong className={Number(summary.avgChange) >= 0 ? "text-emerald-400" : "text-rose-400"}>{Number(summary.avgChange) >= 0 ? '+' : ''}{summary.avgChange}%</strong>
          </span>
        </div>

        {/* Live Top Movers marquee snippet */}
        <div className="flex items-center gap-3 shrink-0 text-gray-400 font-mono text-[9px]">
          {indices.slice(0, 5).map(idx => (
            <span key={idx.code} className="hover:text-white transition-colors cursor-pointer" onClick={() => setInspectedIndex(idx)}>
              {idx.flag} {idx.code} <strong className={idx.pctChange >= 0 ? "text-emerald-400" : "text-rose-400"}>{idx.pctChange >= 0 ? '+' : ''}{idx.pctChange.toFixed(1)}%</strong>
            </span>
          ))}
        </div>
      </div>

      {/* Heatmap Visualization Canvas Container */}
      <div ref={containerRef} className="relative bg-slate-950 p-2 overflow-hidden select-none min-h-[260px]">
        {viewMode === 'treemap' ? (
          <div className="w-full flex justify-center">
            <svg 
              ref={svgRef} 
              className="w-full h-auto max-h-[460px] block rounded-lg overflow-hidden"
              preserveAspectRatio="xMidYMid meet"
            />
          </div>
        ) : (
          /* Grid View Mode */
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 p-1 max-h-[440px] overflow-y-auto no-scrollbar">
            {filteredIndices.map(item => {
              const isUp = item.pctChange >= 0;
              return (
                <div
                  key={item.code}
                  onClick={() => setInspectedIndex(item)}
                  className={cn(
                    "p-2.5 rounded-lg border border-white/10 cursor-pointer transition-all hover:scale-[1.02] bg-gradient-to-br",
                    getHeatmapBgStyle(item.pctChange)
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-black flex items-center gap-1 tracking-tight">
                      <span>{item.flag}</span>
                      <span>{item.code}</span>
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/25">
                      {isUp ? '+' : ''}{item.pctChange.toFixed(2)}%
                    </span>
                  </div>

                  <div className="text-[11px] font-mono font-bold tracking-tight">
                    {item.price.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                  </div>

                  <div className="mt-1 flex items-center justify-between text-[9px] opacity-80">
                    <span className="truncate max-w-[85px]">{item.country}</span>
                    <span>{item.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Floating D3 Tooltip */}
        {hoveredIndex && tooltipPos && (
          <div 
            className="absolute pointer-events-none z-30 bg-gray-900/95 text-white p-3 rounded-lg shadow-xl border border-gray-700 text-xs backdrop-blur-sm w-56 animate-fade-in"
            style={{
              left: Math.min((containerRef.current?.clientWidth || 300) - 240, Math.max(10, tooltipPos.x + 12)),
              top: Math.max(10, tooltipPos.y - 120),
            }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-extrabold flex items-center gap-1.5 text-sm">
                <span>{hoveredIndex.flag}</span>
                <span>{hoveredIndex.code}</span>
              </span>
              <span className={cn(
                "px-1.5 py-0.5 rounded text-[10px] font-black",
                hoveredIndex.pctChange >= 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
              )}>
                {hoveredIndex.pctChange >= 0 ? '+' : ''}{hoveredIndex.pctChange.toFixed(2)}%
              </span>
            </div>

            <div className="text-[11px] text-gray-300 font-medium truncate mb-2">
              {hoveredIndex.name}
            </div>

            <div className="space-y-1 text-[10px] border-t border-gray-800 pt-1.5">
              <div className="flex justify-between">
                <span className="text-gray-400">Harga Terakhir:</span>
                <span className="font-mono font-bold">{hoveredIndex.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Perubahan:</span>
                <span className={cn("font-mono font-semibold", hoveredIndex.change >= 0 ? "text-emerald-400" : "text-rose-400")}>
                  {hoveredIndex.change >= 0 ? '+' : ''}{hoveredIndex.change.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Rentang H/L:</span>
                <span className="font-mono text-gray-300">{hoveredIndex.dayLow.toLocaleString()} - {hoveredIndex.dayHigh.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Market Cap:</span>
                <span className="font-semibold text-gray-200">${hoveredIndex.marketCapTrillion}T USD</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Sesi Pasar:</span>
                <span className={cn("font-bold", hoveredIndex.status === 'OPEN' ? "text-emerald-400" : "text-gray-400")}>
                  {hoveredIndex.status}
                </span>
              </div>
            </div>

            <div className="mt-2 pt-1 border-t border-gray-800 text-[9px] text-gray-400 text-center">
              Ketuk untuk detail & konstituen saham
            </div>
          </div>
        )}
      </div>

      {/* Heatmap Legend Bar */}
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-500">
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-gray-600">Skala Perubahan:</span>
          <div className="flex items-center gap-0.5">
            <span className="w-4 h-3 bg-[#be123c] rounded-xs" title="≤ -2.0%" />
            <span className="w-4 h-3 bg-[#e11d48] rounded-xs" title="-1.0% s/d -2.0%" />
            <span className="w-4 h-3 bg-[#f43f5e] rounded-xs" title="-0.3% s/d -1.0%" />
            <span className="w-4 h-3 bg-[#475569] rounded-xs" title="-0.3% s/d +0.3%" />
            <span className="w-4 h-3 bg-[#10b981] rounded-xs" title="+0.3% s/d +1.0%" />
            <span className="w-4 h-3 bg-[#16a34a] rounded-xs" title="+1.0% s/d +2.0%" />
            <span className="w-4 h-3 bg-[#15803d] rounded-xs" title="≥ +2.0%" />
          </div>
          <span className="font-mono text-gray-400 text-[9px]">-2% ... +2%</span>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-gray-400">
          <span>*Ukuran kotak mewakili estimasi bobot kapitalisasi pasar global</span>
        </div>
      </div>

      {/* Detailed Inspection Modal */}
      {inspectedIndex && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 animate-scale-up">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-gray-900 to-slate-800 text-white flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{inspectedIndex.flag}</span>
                  <div>
                    <h3 className="text-base font-extrabold flex items-center gap-1.5">
                      {inspectedIndex.name}
                      <span className="text-xs px-2 py-0.5 rounded bg-white/10 font-mono">
                        {inspectedIndex.code}
                      </span>
                    </h3>
                    <p className="text-xs text-gray-300">{inspectedIndex.country} · {inspectedIndex.region}</p>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setInspectedIndex(null)}
                className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              {/* Big Price & Change */}
              <div className="flex items-baseline justify-between pb-3 border-b border-gray-100">
                <div>
                  <span className="text-2xl font-black font-mono text-gray-900 tracking-tight">
                    {inspectedIndex.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-xs text-gray-400 ml-1.5 font-sans font-medium">pts</span>
                </div>
                <div className={cn(
                  "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold font-mono",
                  (inspectedIndex?.pctChange || 0) >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                )}>
                  {(inspectedIndex?.pctChange || 0) >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  <span>{(inspectedIndex?.pctChange || 0) >= 0 ? '+' : ''}{Number(inspectedIndex?.pctChange || 0).toFixed(2)}%</span>
                  <span className="text-[10px] opacity-75">({(inspectedIndex?.change || 0) >= 0 ? '+' : ''}{Number(inspectedIndex?.change || 0).toFixed(2)})</span>
                </div>
              </div>

              {/* Mini Sparkline Chart SVG */}
              <div>
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                  <span className="font-semibold text-gray-700">Tren Intraday Hari Ini</span>
                  <span className="text-[10px] text-gray-400">12 Titik Sampel</span>
                </div>
                <div className="h-20 w-full bg-gray-50 rounded-xl p-2 border border-gray-100 flex items-center justify-center">
                  <svg className="w-full h-full" viewBox="0 0 200 60" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id={`sparkGrad-${inspectedIndex.code}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={inspectedIndex.pctChange >= 0 ? '#10B981' : '#F43F5E'} stopOpacity="0.35" />
                        <stop offset="100%" stopColor={inspectedIndex.pctChange >= 0 ? '#10B981' : '#F43F5E'} stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    {(() => {
                      const pts = inspectedIndex?.sparkline && inspectedIndex.sparkline.length > 0 ? inspectedIndex.sparkline : [100, 101, 102];
                      const min = Math.min(...pts);
                      const max = Math.max(...pts);
                      const range = max - min || 1;
                      const coords = pts.map((val, i) => {
                        const x = (i / Math.max(1, pts.length - 1)) * 200;
                        const y = 55 - ((val - min) / range) * 50;
                        return `${x},${y}`;
                      });
                      const linePath = `M ${coords.join(' L ')}`;
                      const areaPath = `M 0,55 L ${coords.join(' L ')} L 200,55 Z`;
                      const strokeColor = inspectedIndex.pctChange >= 0 ? '#10B981' : '#F43F5E';
                      return (
                        <>
                          <path d={areaPath} fill={`url(#sparkGrad-${inspectedIndex.code})`} />
                          <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              {/* Key Metrics Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 text-[10px] block">Open</span>
                  <span className="font-mono font-bold text-gray-800">{inspectedIndex.open.toLocaleString()}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 text-[10px] block">Prev Close</span>
                  <span className="font-mono font-bold text-gray-800">{inspectedIndex.previousClose.toLocaleString()}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 text-[10px] block">Day High</span>
                  <span className="font-mono font-bold text-emerald-600">{inspectedIndex.dayHigh.toLocaleString()}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 text-[10px] block">Day Low</span>
                  <span className="font-mono font-bold text-rose-600">{inspectedIndex.dayLow.toLocaleString()}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 text-[10px] block">Total Market Cap</span>
                  <span className="font-bold text-gray-800">${inspectedIndex.marketCapTrillion} Triliun USD</span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                  <span className="text-gray-400 text-[10px] block">Estimasi Volume</span>
                  <span className="font-bold text-gray-800">{inspectedIndex.volume}</span>
                </div>
              </div>

              {/* Major constituents hint */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs text-gray-700">
                <span className="font-bold text-emerald-900 block mb-1">Penggerak Utama Indeks:</span>
                <span className="text-[11px] text-gray-600 leading-relaxed">
                  {inspectedIndex.code === 'IHSG' && 'BBCA (+1.2%), BBRI (+0.8%), BMRI (+1.5%), TLKM, ASII, BREN'}
                  {inspectedIndex.code === 'SPX' && 'NVIDIA, Apple, Microsoft, Amazon, Alphabet, Meta Platforms'}
                  {inspectedIndex.code === 'NDX' && 'NVIDIA, Apple, Microsoft, Broadcom, Tesla, AMD'}
                  {inspectedIndex.code === 'N225' && 'Tokyo Electron, Fast Retailing (Uniqlo), Advantest, SoftBank Group'}
                  {inspectedIndex.code === 'HSI' && 'Tencent, Alibaba, Meituan, AIA Group, HSBC Holdings'}
                  {inspectedIndex.code === 'DAX' && 'SAP SE, Siemens, Allianz, Airbus, Deutsche Telekom'}
                  {!['IHSG', 'SPX', 'NDX', 'N225', 'HSI', 'DAX'].includes(inspectedIndex.code) && 'Bluechip multinasional & emiten perbankan/energi terbesar di kawasan regional.'}
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
              <button
                onClick={() => setInspectedIndex(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  if (!inspectedIndex) return;
                  const assetItem: ChartAssetItem = {
                    symbol: inspectedIndex.code,
                    name: inspectedIndex.name,
                    price: inspectedIndex.price,
                    change: inspectedIndex.change,
                    pctChange: inspectedIndex.pctChange,
                    high: inspectedIndex.dayHigh,
                    low: inspectedIndex.dayLow,
                    open: inspectedIndex.open,
                    volume: inspectedIndex.volume,
                    market: inspectedIndex.region
                  };
                  setInspectedIndex(null);
                  setSelectedChartAsset(assetItem);
                  if (onSelectIndex) onSelectIndex(inspectedIndex);
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#00B26A] text-white hover:bg-[#009e5e] shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Lihat Chart Profesional</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Market Instrument Explorer Modal */}
      {showInstrumentExplorer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl border border-gray-100 flex flex-col animate-scale-up">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-gray-900 to-slate-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Search className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">Eksplorasi Semua Aset Pasar (API Dinamis)</h3>
                  <p className="text-xs text-gray-300">Mendukung Saham IDX, US, Kripto, Forex, Komoditas, & Indeks</p>
                </div>
              </div>
              <button 
                onClick={() => setShowInstrumentExplorer(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Filters */}
            <div className="p-4 bg-gray-50 border-b border-gray-100 space-y-3">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={instrumentSearch}
                  onChange={(e) => setInstrumentSearch(e.target.value)}
                  placeholder="Cari berdasarkan symbol (mis. BBCA, BTC, GOLD) atau nama..."
                  className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#00B26A]"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {['All', 'Stock', 'Crypto', 'Forex', 'Index', 'ETF', 'Commodity'].map(type => (
                  <button
                    key={type}
                    onClick={() => setSelectedAssetType(type)}
                    className={cn(
                      "px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                      selectedAssetType === type 
                        ? "bg-[#00B26A] text-white shadow-xs" 
                        : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
                    )}
                  >
                    {type === 'All' ? 'Semua Aset' : type}
                  </button>
                ))}
              </div>
            </div>

            {/* Instrument List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 max-h-[50vh]">
              {filteredInstruments.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs space-y-3">
                  <p>
                    {isSearchingAssets
                      ? `Mencari "${instrumentSearch}" di market-data provider...`
                      : 'Tidak ada aset yang ditemukan di daftar lokal dengan kata kunci tersebut.'}
                  </p>
                  {instrumentSearch.trim() && (
                    <button
                      onClick={() => {
                        const sym = instrumentSearch.trim().toUpperCase();
                        setShowInstrumentExplorer(false);
                        setSelectedChartAsset({
                          symbol: sym,
                          name: sym,
                          price: 0,
                          change: 0,
                          pctChange: 0,
                          market: 'GLOBAL'
                        });
                      }}
                      className="px-4 py-2 bg-[#00B26A] text-white font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Buka Chart "{instrumentSearch.trim().toUpperCase()}" Langsung dari Provider
                    </button>
                  )}
                </div>
              ) : (
                filteredInstruments.map((inst, idx) => {
                  const prc = typeof inst.price === 'number' && !isNaN(inst.price) ? inst.price : 0;
                  const chg = typeof inst.change === 'number' && !isNaN(inst.change) ? inst.change : 0;
                  const pct = typeof inst.changePercent === 'number' && !isNaN(inst.changePercent) ? inst.changePercent : 0;
                  return (
                    <div
                      key={`${inst.symbol}_${idx}`}
                      onClick={() => {
                        setShowInstrumentExplorer(false);
                        setInspectedIndex(toInspectedAssetItem(inst));
                      }}
                      className="p-3 bg-white hover:bg-emerald-50/50 border border-gray-100 hover:border-emerald-200 rounded-xl flex items-center justify-between cursor-pointer transition-all shadow-2xs group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 group-hover:bg-emerald-100 flex items-center justify-center text-lg transition-colors shrink-0">
                          {inst.flag || '📊'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-sm text-gray-900">{inst.symbol}</span>
                            <span className="text-[10px] font-mono text-gray-500">
                              {inst.assetType || 'Asset'} · {inst.exchange || inst.market || 'Global'} · {inst.currency || 'USD'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 font-medium truncate">{inst.name}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-2">
                        <div className="text-right">
                          <div className="font-mono font-black text-sm text-gray-900">
                            {inst.currency === 'IDR' ? 'Rp ' : (inst.currency === 'USD' ? '$' : '')}
                            {prc > 0 ? prc.toLocaleString('en-US', { minimumFractionDigits: prc < 2 ? 4 : 2, maximumFractionDigits: prc < 2 ? 4 : 2 }) : '-'}
                          </div>
                          <div className={cn(
                            "text-xs font-bold font-mono flex items-center justify-end gap-0.5",
                            pct >= 0 ? "text-emerald-600" : "text-rose-600"
                          )}>
                            {pct >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            <span>{pct >= 0 ? '+' : ''}{pct.toFixed(2)}%</span>
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const assetItem: ChartAssetItem = {
                              symbol: inst.symbol,
                              name: inst.name,
                              price: prc,
                              change: chg,
                              pctChange: pct,
                              high: inst.dayHigh ?? prc,
                              low: inst.dayLow ?? prc,
                              open: inst.open ?? (prc - chg),
                              prevClose: inst.prevClose ?? (prc - chg),
                              volume: inst.volume ? String(inst.volume) : '-',
                              market: inst.market,
                              assetType: inst.assetType,
                              exchange: inst.exchange,
                              currency: inst.currency
                            };
                            setShowInstrumentExplorer(false);
                            setSelectedChartAsset(assetItem);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#00B26A] hover:bg-[#009e5e] text-white text-[11px] font-bold transition-colors cursor-pointer"
                          title="Langsung Buka Candlestick Chart"
                        >
                          Chart
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>Total {filteredInstruments.length} instrumen tersedia dari market-data provider</span>
              <button
                onClick={() => setShowInstrumentExplorer(false)}
                className="px-4 py-2 rounded-lg font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Professional Candlestick Chart Terminal Modal */}
      {selectedChartAsset && (
        <ProfessionalTradingChartModal
          asset={selectedChartAsset}
          onClose={() => setSelectedChartAsset(null)}
        />
      )}
    </div>
  );
}
