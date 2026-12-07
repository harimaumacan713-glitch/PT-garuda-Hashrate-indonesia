/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { 
  Maximize2, 
  Minimize2, 
  RotateCw, 
  Layers, 
  Activity, 
  ChevronUp, 
  ChevronDown, 
  X, 
  Search, 
  Clock, 
  ShieldCheck, 
  Compass, 
  Radio,
  Server,
  ExternalLink,
  Zap
} from 'lucide-react';
import { Global3DGlobeRenderer, GlobeLayerSettings } from './Global3DGlobeRenderer';
import { realtimeTradeStream, RealTrade, StreamTelemetry } from '../services/realtimeTradeStream';
import { GLOBAL_EXCHANGES, GlobalFinancialHub, getExchangeSessionStatus } from '../data/globalExchangesData';

interface SatelliteTransactionMapProps {
  className?: string;
  onSelectHub?: (hub: GlobalFinancialHub) => void;
}

export function SatelliteTransactionMap({ className }: SatelliteTransactionMapProps) {
  // Container & Renderer ref
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<Global3DGlobeRenderer | null>(null);

  // UI States
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [isFeedExpanded, setIsFeedExpanded] = useState(false); // Default compact to prioritize Globe
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  // Selected Items for inspection
  const [selectedHub, setSelectedHub] = useState<GlobalFinancialHub | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<RealTrade | null>(null);

  // Filters for Real Trades Feed
  const [assetFilter, setAssetFilter] = useState<string>('ALL');
  const [sideFilter, setSideFilter] = useState<'ALL' | 'BUY' | 'SELL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Layer toggles
  const [layers, setLayers] = useState<GlobeLayerSettings>({
    showExchanges: true,
    showBorders: true,
    showLabels: true,
    showAtmosphere: true
  });

  // Real-time trades & telemetry from Binance stream
  const [trades, setTrades] = useState<RealTrade[]>([]);
  const [latestTrade, setLatestTrade] = useState<RealTrade | null>(null);
  const [telemetry, setTelemetry] = useState<StreamTelemetry>({
    status: 'DISCONNECTED',
    latencyMs: 0,
    totalReceived: 0,
    tradesPerSec: 0,
    lastUpdate: Date.now(),
    activePairs: ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE']
  });

  // 1. Initialize 3D Globe Engine
  useEffect(() => {
    if (!mountRef.current) return;

    const renderer = new Global3DGlobeRenderer(
      mountRef.current, 
      (hub) => {
        setSelectedHub(hub);
        setSelectedTrade(null);
      },
      (trade) => {
        setSelectedTrade(trade);
        setSelectedHub(null);
      }
    );
    rendererRef.current = renderer;

    // Seed recent verified trades onto the 3D globe immediately
    const snapshot = realtimeTradeStream.getSnapshot();
    if (snapshot.trades.length > 0) {
      snapshot.trades.slice(0, 3).forEach(t => {
        renderer.addRealTransaction(t);
      });
    }

    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  // 2. Connect Instant Trade Event Stream to 3D Globe Animation (60 FPS real-time)
  useEffect(() => {
    const unsubscribeInstant = realtimeTradeStream.onInstantTrade((trade) => {
      if (rendererRef.current) {
        rendererRef.current.addRealTransaction(trade);
      }
    });

    return () => {
      unsubscribeInstant();
    };
  }, []);

  // 3. Connect Batched Live Trade Stream for React Table State
  useEffect(() => {
    const unsubscribeBatch = realtimeTradeStream.subscribe((incomingTrades, latest, liveTelemetry) => {
      setTrades(incomingTrades);
      if (latest) setLatestTrade(latest);
      setTelemetry(liveTelemetry);
    });

    return () => {
      unsubscribeBatch();
    };
  }, []);

  // 4. Handle Fullscreen resize & Esc key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullScreen) {
        setIsFullScreen(false);
      }
      if (e.key === 'f' || e.key === 'F') {
        if (!['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
          setIsFullScreen(prev => !prev);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen]);

  // Handle Resize on fullscreen toggle or container change
  useEffect(() => {
    const timer = setTimeout(() => {
      if (rendererRef.current) {
        rendererRef.current.resize();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [isFullScreen]);

  // Update Layers when changed
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.updateLayerVisibility(layers);
    }
  }, [layers]);

  // Filtered Trades list
  const filteredTrades = useMemo(() => {
    return trades.filter(tx => {
      if (assetFilter !== 'ALL' && tx.baseAsset !== assetFilter) return false;
      if (sideFilter !== 'ALL' && tx.side !== sideFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          tx.id.toLowerCase().includes(q) || 
          tx.symbol.toLowerCase().includes(q) || 
          tx.price.toString().includes(q)
        );
      }
      return true;
    });
  }, [trades, assetFilter, sideFilter, searchQuery]);

  // Control Handlers
  const handleFocusIndonesia = () => {
    if (rendererRef.current) {
      rendererRef.current.focusIndonesia();
    }
  };

  const handleToggleAutoRotate = () => {
    if (rendererRef.current) {
      const active = rendererRef.current.toggleAutoRotate();
      setIsAutoRotating(active);
    }
  };

  const handleZoomIn = () => {
    if (rendererRef.current) rendererRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (rendererRef.current) rendererRef.current.zoomOut();
  };

  const handleResetView = () => {
    if (rendererRef.current) rendererRef.current.resetView();
  };

  return (
    <div 
      className={`relative w-full bg-[#000000] text-slate-100 font-sans select-none overflow-hidden transition-all duration-200 ${
        isFullScreen 
          ? 'fixed inset-0 z-50 h-[100dvh] w-screen m-0 p-0' 
          : 'h-full w-full flex-1 min-h-[580px]'
      } ${className || ''}`}
    >
      {/* ========================================================================= */}
      {/* 1. TOP HEADER HUD: SLEEK, UNCLUTTERED SCIENTIFIC BAR                      */}
      {/* ========================================================================= */}
      <header className="absolute top-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-gradient-to-b from-black/85 via-black/60 to-transparent backdrop-blur-xs">
        {/* Left: BrusaSCS Identity & Telemetry Status */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="font-black text-sm tracking-tight text-white">Brusa</span>
            <span className="font-black text-sm tracking-tight text-[#00B26A]">SCS</span>
            <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase ml-1 hidden sm:inline">
              GLOBE 3D
            </span>
          </div>

          <div className="h-3 w-px bg-slate-700 hidden sm:block" />

          {/* Genuine Real-Time Status Indicator */}
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#0a1017]/90 border border-[#1b2636] text-[11px] font-mono">
            <span 
              className={`h-2 w-2 rounded-full ${
                telemetry.status === 'LIVE' ? 'bg-[#00B26A] animate-pulse' : 
                telemetry.status === 'CONNECTED' ? 'bg-blue-400' : 
                telemetry.status === 'RECONNECTING' ? 'bg-amber-400' : 'bg-rose-500'
              }`} 
            />
            <span className="font-bold text-slate-200">{telemetry.status}</span>
            <span className="text-slate-400 hidden xs:inline">·</span>
            <span className="text-emerald-400 font-semibold">{telemetry.latencyMs}ms</span>
            <span className="text-slate-400 hidden sm:inline">·</span>
            <span className="text-cyan-400 font-mono hidden sm:inline">{telemetry.tradesPerSec} tx/s</span>
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-1.5">
          {/* Focus Indonesia Button */}
          <button
            onClick={handleFocusIndonesia}
            title="Pusatkan Globe ke Indonesia & Asia Tenggara"
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-[#0b121e]/90 hover:bg-[#162338] active:scale-95 border border-[#23334c] text-slate-100 shadow-sm transition-colors cursor-pointer"
          >
            <span>🇮🇩</span>
            <span className="text-[11px]">Fokus Indonesia</span>
          </button>

          {/* Auto Rotate Toggle */}
          <button
            onClick={handleToggleAutoRotate}
            title={isAutoRotating ? 'Hentikan Rotasi' : 'Putar Otomatis'}
            className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
              isAutoRotating 
                ? 'bg-[#00B26A]/20 border-[#00B26A] text-[#00B26A]' 
                : 'bg-[#0b121e]/90 border-[#23334c] text-slate-300 hover:bg-[#162338]'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${isAutoRotating ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">{isAutoRotating ? 'Rotasi On' : 'Rotasi Off'}</span>
          </button>

          {/* Layer Settings Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowLayerMenu(prev => !prev)}
              title="Atur Lapisan Tampilan"
              className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                showLayerMenu 
                  ? 'bg-blue-600/30 border-blue-500 text-blue-300' 
                  : 'bg-[#0b121e]/90 border-[#23334c] text-slate-300 hover:bg-[#162338]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
            </button>

            {showLayerMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-52 p-2.5 rounded-lg bg-[#070b12] border border-[#1e293b] shadow-2xl z-40 text-xs">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Lapisan Visualisasi
                </div>
                <div className="space-y-2">
                  <label className="flex items-center justify-between cursor-pointer text-slate-200 hover:text-white">
                    <span>Bursa Efek Global</span>
                    <input 
                      type="checkbox" 
                      checked={layers.showExchanges} 
                      onChange={e => setLayers(l => ({ ...l, showExchanges: e.target.checked }))} 
                      className="accent-[#00B26A]"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer text-slate-200 hover:text-white">
                    <span>Batas Negara 3D</span>
                    <input 
                      type="checkbox" 
                      checked={layers.showBorders} 
                      onChange={e => setLayers(l => ({ ...l, showBorders: e.target.checked }))} 
                      className="accent-[#00B26A]"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer text-slate-200 hover:text-white">
                    <span>Atmosfer Fresnel</span>
                    <input 
                      type="checkbox" 
                      checked={layers.showAtmosphere} 
                      onChange={e => setLayers(l => ({ ...l, showAtmosphere: e.target.checked }))} 
                      className="accent-[#00B26A]"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Fullscreen Toggle */}
          <button
            onClick={() => setIsFullScreen(prev => !prev)}
            title={isFullScreen ? 'Keluar Layar Penuh (Esc)' : 'Mode Layar Penuh (F)'}
            className="flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded bg-[#0b121e]/90 hover:bg-[#162338] border border-[#23334c] text-slate-200 transition-colors cursor-pointer"
          >
            {isFullScreen ? <Minimize2 className="w-3.5 h-3.5 text-amber-400" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN 3D THREE.JS WEBGL GLOBE CANVAS VIEWPORT (DOMINATES SCREEN)        */}
      {/* ========================================================================= */}
      <div 
        ref={mountRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing outline-none" 
      />

      {/* ========================================================================= */}
      {/* 3. COMPACT FLOATING MAP CONTROLS (+, -, Reset)                            */}
      {/* ========================================================================= */}
      <div className="absolute right-3 bottom-14 z-20 flex flex-col gap-1.5 bg-[#070c14]/85 backdrop-blur-md p-1 rounded-lg border border-[#1b2535] shadow-xl">
        <button
          onClick={handleZoomIn}
          title="Perbesar (Zoom In)"
          className="w-7 h-7 flex items-center justify-center rounded bg-[#0f1724] hover:bg-[#1b263a] text-slate-100 font-bold text-sm transition-colors cursor-pointer"
        >
          +
        </button>
        <button
          onClick={handleZoomOut}
          title="Perkecil (Zoom Out)"
          className="w-7 h-7 flex items-center justify-center rounded bg-[#0f1724] hover:bg-[#1b263a] text-slate-100 font-bold text-sm transition-colors cursor-pointer"
        >
          −
        </button>
        <button
          onClick={handleResetView}
          title="Pusatkan Indonesia & Asia Tenggara"
          className="w-7 h-7 flex items-center justify-center rounded bg-[#0f1724] hover:bg-[#1b263a] text-slate-300 transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4" />
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 4. COMPACT BOTTOM DOCK: REAL-TIME TICKER & EXPANDABLE DRAWER              */}
      {/* ========================================================================= */}
      <div 
        className={`absolute bottom-0 left-0 right-0 z-30 transition-all duration-300 ease-out flex flex-col bg-[#05080e]/95 backdrop-blur-md border-t border-[#1b2434] shadow-2xl ${
          isFeedExpanded ? 'h-64 sm:h-72' : 'h-10'
        }`}
      >
        {/* Compact Ticker Bar / Header */}
        <div 
          className="flex items-center justify-between px-3 h-10 bg-[#070b13] cursor-pointer"
          onClick={() => setIsFeedExpanded(prev => !prev)}
        >
          {/* Live Trades Ticker Line */}
          <div className="flex items-center gap-2 overflow-hidden flex-1 mr-2">
            <Radio className="w-3.5 h-3.5 text-[#00B26A] shrink-0 animate-pulse" />
            <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wide shrink-0 flex items-center gap-1">
              <span>LIVE TRANSAKSI 3D</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono">
                PULSA AKTIF
              </span>
            </span>
            
            {latestTrade ? (
              <div className="flex items-center gap-2 text-xs font-mono overflow-hidden truncate">
                <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                  latestTrade.side === 'BUY' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400 border border-rose-800'
                }`}>
                  {latestTrade.side}
                </span>
                <span className="font-bold text-white">{latestTrade.symbol}</span>
                <span className={latestTrade.side === 'BUY' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  ${latestTrade.price.toLocaleString('en-US')}
                </span>
                <span className="text-slate-400 text-[11px] hidden sm:inline">
                  vol: {latestTrade.quantity}
                </span>
                <span className="text-slate-500 text-[10px] hidden md:inline">
                  (ID #{latestTrade.id})
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-500 font-mono">Menyambungkan ke stream bursa real-time...</span>
            )}
          </div>

          {/* Expand/Collapse Button */}
          <div className="flex items-center gap-1 text-slate-300 hover:text-white shrink-0">
            <span className="text-[11px] font-medium hidden xs:inline">
              {isFeedExpanded ? 'Tutup Panel' : `Buka Tabel Feed (${trades.length})`}
            </span>
            {isFeedExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </div>
        </div>

        {/* Content Area when Drawer is Expanded */}
        {isFeedExpanded && (
          <div className="flex flex-col flex-1 min-h-0 border-t border-[#151e2b]">
            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#090e17] border-b border-[#141d2c] text-xs">
              {/* Asset Segmented Filter */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                {['ALL', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE'].map(asset => (
                  <button
                    key={asset}
                    onClick={() => setAssetFilter(asset)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      assetFilter === asset 
                        ? 'bg-[#00B26A] text-white shadow-xs' 
                        : 'bg-[#101724] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {asset}
                  </button>
                ))}
              </div>

              {/* Side Filter & Search Input */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-[#101724] rounded p-0.5 border border-[#1b2535]">
                  <button
                    onClick={() => setSideFilter('ALL')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      sideFilter === 'ALL' ? 'bg-slate-700 text-white' : 'text-slate-400'
                    }`}
                  >
                    SEMUA
                  </button>
                  <button
                    onClick={() => setSideFilter('BUY')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      sideFilter === 'BUY' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    BELI
                  </button>
                  <button
                    onClick={() => setSideFilter('SELL')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      sideFilter === 'SELL' ? 'bg-rose-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    JUAL
                  </button>
                </div>

                <div className="relative hidden sm:block">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari ID / Pair..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-7 pr-2 py-0.5 text-[11px] rounded bg-[#0f1725] border border-[#1d2737] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#00B26A]"
                  />
                </div>
              </div>
            </div>

            {/* Real Trade Rows Table Header */}
            <div className="grid grid-cols-12 gap-2 px-3 py-1 bg-[#060a11] text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider border-b border-[#131b26]">
              <div className="col-span-3 sm:col-span-2">Waktu (WIB)</div>
              <div className="col-span-2 sm:col-span-2">Aset / Pair</div>
              <div className="col-span-2 sm:col-span-2 text-right">Harga Eksekusi</div>
              <div className="col-span-2 sm:col-span-2 text-right">Volume</div>
              <div className="col-span-3 sm:col-span-2 text-right">Nilai Total USD</div>
              <div className="hidden sm:block sm:col-span-2 text-center">Infrastruktur Server</div>
            </div>

            {/* Trade Rows Scroll Area */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#101723] text-xs font-mono">
              {filteredTrades.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-28 text-slate-500 text-xs">
                  <Activity className="w-5 h-5 mb-1.5 opacity-40 animate-spin" />
                  <span>Menerima transaksi aktual dari feed Binance...</span>
                </div>
              ) : (
                filteredTrades.map(tx => (
                  <div
                    key={tx.id}
                    onClick={() => {
                      setSelectedTrade(tx);
                      setSelectedHub(null);
                      if (tx.originLocation && rendererRef.current) {
                        rendererRef.current.focusLocation(tx.originLocation.lat, tx.originLocation.lon);
                      }
                    }}
                    className="grid grid-cols-12 gap-2 px-3 py-1.5 items-center hover:bg-[#0c1421] transition-colors cursor-pointer group"
                  >
                    {/* Timestamp */}
                    <div className="col-span-3 sm:col-span-2 text-slate-400 text-[11px]">
                      {new Date(tx.timestamp).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </div>

                    {/* Pair & Side badge */}
                    <div className="col-span-2 sm:col-span-2 flex items-center gap-1.5">
                      <span className={`text-[10px] font-bold px-1 rounded ${
                        tx.side === 'BUY' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50' : 'bg-rose-950 text-rose-400 border border-rose-800/50'
                      }`}>
                        {tx.side}
                      </span>
                      <span className="font-bold text-slate-200 text-[11px]">{tx.symbol}</span>
                    </div>

                    {/* Execution Price */}
                    <div className={`col-span-2 sm:col-span-2 text-right font-bold text-[11px] ${
                      tx.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      ${tx.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                    </div>

                    {/* Volume */}
                    <div className="col-span-2 sm:col-span-2 text-right text-slate-300 text-[11px]">
                      {tx.quantity.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 6 })}
                    </div>

                    {/* Total USD */}
                    <div className="col-span-3 sm:col-span-2 text-right text-slate-100 font-semibold text-[11px]">
                      ${tx.totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>

                    {/* Server Node */}
                    <div className="hidden sm:block sm:col-span-2 text-center text-slate-400 group-hover:text-slate-200 text-[10px] truncate">
                      {tx.originLocation?.city || 'Tokyo/SG Core'}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 5. SLIDE-OVER INSPECTION PANEL: BURSA / HUB KEUANGAN DETAIL               */}
      {/* ========================================================================= */}
      {selectedHub && (
        <div className="absolute top-14 right-3 z-30 w-84 max-w-[calc(100vw-24px)] p-4 rounded-xl bg-[#070b13]/95 backdrop-blur-md border border-[#1e2a3c] shadow-2xl animate-fade-in text-xs">
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#162130]">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg">{selectedHub.flag}</span>
                <span className="font-bold text-sm text-white">{selectedHub.shortName}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{selectedHub.name}</div>
            </div>
            <button
              onClick={() => setSelectedHub(null)}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {/* Real Session Status */}
            {(() => {
              const session = getExchangeSessionStatus(selectedHub);
              return (
                <div className="flex items-center justify-between p-2 rounded-lg bg-[#0c1320] border border-[#192436]">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-300">Status Sesi:</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                    session.isOpen 
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {session.sessionLabel}
                  </span>
                </div>
              );
            })()}

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="p-2 rounded bg-[#0b121d] border border-[#162130]">
                <div className="text-slate-400 text-[10px]">Indeks Utama</div>
                <div className="font-bold text-slate-200 mt-0.5">{selectedHub.primaryIndex}</div>
              </div>
              <div className="p-2 rounded bg-[#0b121d] border border-[#162130]">
                <div className="text-slate-400 text-[10px]">Mata Uang</div>
                <div className="font-bold text-emerald-400 mt-0.5">{selectedHub.currency}</div>
              </div>
              <div className="p-2 rounded bg-[#0b121d] border border-[#162130]">
                <div className="text-slate-400 text-[10px]">Waktu Lokal</div>
                <div className="font-bold text-slate-200 mt-0.5">
                  {getExchangeSessionStatus(selectedHub).localTimeStr}
                </div>
              </div>
              <div className="p-2 rounded bg-[#0b121d] border border-[#162130]">
                <div className="text-slate-400 text-[10px]">Jam Perdagangan</div>
                <div className="font-bold text-slate-200 mt-0.5">
                  {selectedHub.openHourLocal.toString().padStart(2, '0')}:00 - {selectedHub.closeHourLocal.toString().padStart(2, '0')}:00
                </div>
              </div>
            </div>

            <div className="p-2 rounded bg-[#080d15] text-[11px] text-slate-300 leading-relaxed border border-[#141d2a]">
              {selectedHub.description}
            </div>

            <button
              onClick={() => {
                if (rendererRef.current) {
                  rendererRef.current.focusLocation(selectedHub.lat, selectedHub.lon);
                }
              }}
              className="w-full py-1.5 rounded-lg bg-[#00B26A] hover:bg-[#009e5e] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Pusatkan Kamera ke Bursa Ini</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. SLIDE-OVER INSPECTION PANEL: REAL TRADE AUDIT METADATA                 */}
      {/* ========================================================================= */}
      {selectedTrade && (
        <div className="absolute top-14 right-3 z-30 w-84 max-w-[calc(100vw-24px)] p-4 rounded-xl bg-[#070b13]/95 backdrop-blur-md border border-[#1e2a3c] shadow-2xl animate-fade-in text-xs">
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#162130]">
            <div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#00B26A]" />
                <span className="font-bold text-sm text-white">Audit Transaksi Aktual (3D)</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                Real-Time Orderbook Execution
              </div>
            </div>
            <button
              onClick={() => setSelectedTrade(null)}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2 text-[11px] font-mono">
            {/* Trade Identifiers */}
            <div className="p-2.5 rounded bg-[#0c1320] border border-[#192436] space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Trade ID Asli:</span>
                <span className="font-bold text-slate-100">#{selectedTrade.id}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Pasangan Aset:</span>
                <span className="font-bold text-[#00B26A] text-xs">{selectedTrade.symbol}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Arah Transaksi:</span>
                <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                  selectedTrade.side === 'BUY' 
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                    : 'bg-rose-950 text-rose-400 border border-rose-800'
                }`}>
                  {selectedTrade.side} ({selectedTrade.isBuyerMaker ? 'Taker Jual' : 'Taker Beli'})
                </span>
              </div>
            </div>

            {/* Pricing & Volume */}
            <div className="p-2.5 rounded bg-[#0c1320] border border-[#192436] space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Harga Terlaksana:</span>
                <span className="font-bold text-white text-xs">${selectedTrade.price.toLocaleString('en-US')}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Jumlah Volume:</span>
                <span className="font-bold text-slate-200">{selectedTrade.quantity} {selectedTrade.baseAsset}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Total Nilai USD:</span>
                <span className="font-bold text-emerald-400">${selectedTrade.totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Verified Infrastructure Location */}
            {selectedTrade.originLocation && (
              <div className="p-2.5 rounded bg-[#09111c] border border-[#1d2b3e] space-y-1">
                <div className="flex items-center gap-1.5 text-slate-300 font-semibold mb-1">
                  <Server className="w-3.5 h-3.5 text-blue-400" />
                  <span>Titik Penanda Server Bursa</span>
                </div>
                <div className="text-white font-bold">{selectedTrade.originLocation.name}</div>
                <div className="text-slate-400 text-[10px]">
                  {selectedTrade.originLocation.city}, {selectedTrade.originLocation.country} ({selectedTrade.originLocation.serverNode})
                </div>
                <div className="text-[10px] text-slate-500 pt-0.5 italic">
                  *Lokasi infrastruktur bursa terverifikasi (bukan lokasi fisik pengguna).
                </div>
              </div>
            )}

            {/* Protocol & Timestamps */}
            <div className="p-2 rounded bg-[#0c1320] border border-[#192436] space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Waktu Eksekusi Bursa:</span>
                <span className="text-slate-300">{new Date(selectedTrade.timestamp).toISOString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Latensi Transit Jaringan:</span>
                <span className="text-emerald-400 font-bold">{selectedTrade.latencyMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Protokol Feed:</span>
                <span className="text-blue-400">Binance Public Orderbook Stream (WSS)</span>
              </div>
            </div>

            {/* Focus on Trade Location Button */}
            {selectedTrade.originLocation && (
              <button
                onClick={() => {
                  if (rendererRef.current && selectedTrade.originLocation) {
                    rendererRef.current.focusLocation(
                      selectedTrade.originLocation.lat, 
                      selectedTrade.originLocation.lon
                    );
                  }
                }}
                className="w-full py-1.5 rounded-lg bg-[#00B26A] hover:bg-[#009e5e] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Pusatkan Globe ke Titik Eksekusi Ini</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
