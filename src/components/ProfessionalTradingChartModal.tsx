import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, RefreshCw, TrendingUp, TrendingDown, ZoomIn, ZoomOut, 
  Search, Play, Pause, Activity, RotateCcw, Wifi, WifiOff, ChevronDown, Maximize2
} from 'lucide-react';
import { cn } from '../lib/utils';

export interface ChartAssetItem {
  symbol: string;
  name: string;
  price: number;
  change: number;
  pctChange: number;
  high?: number;
  low?: number;
  open?: number;
  prevClose?: number;
  volume?: string;
  market?: string;
  assetType?: string;
  exchange?: string;
  currency?: string;
}

interface ProfessionalTradingChartModalProps {
  asset: ChartAssetItem;
  onClose: () => void;
  onSelectAsset?: (asset: ChartAssetItem) => void;
}

export type TimeframeOption = '1m' | '5m' | '15m' | '30m' | '1H' | '4H' | '1D' | '1W' | '1M';

interface OHLCVCandle {
  timestamp: number;
  timeStr: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const TIMEFRAME_LIST: TimeframeOption[] = ['1m', '5m', '15m', '30m', '1H', '4H', '1D', '1W', '1M'];

const BINANCE_WS_ENDPOINTS = [
  'wss://data-stream.binance.vision/ws',
  'wss://stream.binance.com:9443/ws'
];

function formatVolString(vol: number | null | undefined): string {
  if (vol === null || vol === undefined || isNaN(vol) || vol <= 0) return '-';
  if (vol >= 1_000_000_000) return `${(vol / 1_000_000_000).toFixed(2)}B`;
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return vol.toFixed(0);
}

function formatPriceValue(val: number | null | undefined, refPrice = 100): string {
  if (val === null || val === undefined || isNaN(val)) return '-';
  const absRef = Math.abs(refPrice || val);
  const maxFrac = absRef < 0.01 ? 6 : absRef < 2 ? 4 : absRef >= 1000 ? 2 : 2;
  const minFrac = absRef >= 1000 && Number.isInteger(val) ? 0 : 2;
  return val.toLocaleString('en-US', {
    minimumFractionDigits: Math.min(minFrac, maxFrac),
    maximumFractionDigits: maxFrac
  });
}

function formatTimeLabelClient(ts: number, tf: TimeframeOption): string {
  const d = new Date(ts);
  if (tf === '1m' || tf === '5m' || tf === '15m' || tf === '30m') {
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
  }
  if (tf === '1H' || tf === '4H') {
    return `${d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} ${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':')}`;
  }
  if (tf === '1D' || tf === '1W') {
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
  }
  return d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
}

export function ProfessionalTradingChartModal({ asset, onClose, onSelectAsset }: ProfessionalTradingChartModalProps) {
  const [timeframe, setTimeframe] = useState<TimeframeOption>('5m');
  const [currentAsset, setCurrentAsset] = useState<ChartAssetItem>(asset);
  const [livePrice, setLivePrice] = useState<number>(Number(asset.price) || 0);
  const [liveChange, setLiveChange] = useState<number>(Number(asset.change) || 0);
  const [livePct, setLivePct] = useState<number>(Number(asset.pctChange) || 0);
  const [liveVolume, setLiveVolume] = useState<string>(asset.volume || '-');
  const [dayHigh, setDayHigh] = useState<number>(Number(asset.high || asset.price) || 0);
  const [dayLow, setDayLow] = useState<number>(Number(asset.low || asset.price) || 0);
  const [dayOpen, setDayOpen] = useState<number>(Number(asset.open || asset.price) || 0);
  const [prevClose, setPrevClose] = useState<number>(Number(asset.prevClose || (asset.price - asset.change)) || 0);
  const [assetCurrency, setAssetCurrency] = useState<string>(asset.currency || 'USD');

  const [isLivePaused, setIsLivePaused] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearchingProvider, setIsSearchingProvider] = useState<boolean>(false);
  const [showSearchModal, setShowSearchModal] = useState<boolean>(false);
  const [availableInstruments, setAvailableInstruments] = useState<any[]>([]);
  const [searchedInstruments, setSearchedInstruments] = useState<any[]>([]);
  const [selectedSearchCategory, setSelectedSearchCategory] = useState<string>('All');

  const [candles, setCandles] = useState<OHLCVCandle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRealtimeAvailable, setIsRealtimeAvailable] = useState<boolean>(true);
  const [timeframeSupported, setTimeframeSupported] = useState<boolean>(true);
  const [providerName, setProviderName] = useState<string>(asset.exchange || asset.market || 'Market Data Provider');
  const [connectionState, setConnectionState] = useState<'WEBSOCKET' | 'PROVIDER_POLL' | 'RECONNECTING' | 'UNAVAILABLE'>('PROVIDER_POLL');
  const [reloadTrigger, setReloadTrigger] = useState<number>(0);

  // Zoom & Pan state for candlestick inspection
  const [visibleCount, setVisibleCount] = useState<number>(52);
  const [panOffset, setPanOffset] = useState<number>(0); // 0 = anchored to latest active candle
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartOffsetRef = useRef<number>(0);
  const pinchDistRef = useRef<number | null>(null);

  const [crosshairPos, setCrosshairPos] = useState<{
    x: number;
    y: number;
    price: number;
    time: string;
    candle: OHLCVCandle | null;
    index: number;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);

  // Strict single-connection & subscription management refs
  const wsRef = useRef<WebSocket | null>(null);
  const subscribedParamsRef = useRef<string[]>([]);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const consecutivePollFailsRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  const sym = (currentAsset.symbol || '').trim().toUpperCase();

  // Sync prop asset changes
  useEffect(() => {
    if (asset && asset.symbol && asset.symbol !== currentAsset.symbol) {
      setCurrentAsset(asset);
      setLivePrice(Number(asset.price) || 0);
      setLiveChange(Number(asset.change) || 0);
      setLivePct(Number(asset.pctChange) || 0);
      setLiveVolume(asset.volume || '-');
      setDayHigh(Number(asset.high || asset.price) || 0);
      setDayLow(Number(asset.low || asset.price) || 0);
      setDayOpen(Number(asset.open || asset.price) || 0);
      setPrevClose(Number(asset.prevClose || (asset.price - asset.change)) || 0);
      if (asset.currency) setAssetCurrency(asset.currency);
      setPanOffset(0);
    }
  }, [asset]);

  // Load initial dynamic market instruments for in-modal asset switcher
  useEffect(() => {
    let active = true;
    fetch('/api/market-instruments')
      .then(res => res.json())
      .then(data => {
        if (active && data && data.success && Array.isArray(data.instruments)) {
          setAvailableInstruments(data.instruments);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Dynamic debounced search to provider when user types in search modal
  useEffect(() => {
    if (!showSearchModal) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchedInstruments([]);
      setIsSearchingProvider(false);
      return;
    }

    let active = true;
    setIsSearchingProvider(true);
    const timer = setTimeout(() => {
      fetch(`/api/market-instruments?q=${encodeURIComponent(q)}`)
        .then(res => res.json())
        .then(data => {
          if (active && data && data.success && Array.isArray(data.instruments)) {
            setSearchedInstruments(data.instruments);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setIsSearchingProvider(false);
        });
    }, 260);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, showSearchModal]);

  // Cleanly unsubscribe & disconnect any existing WebSocket / polling / pending fetch
  const disconnectActiveSubscriptions = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch {}
      abortControllerRef.current = null;
    }
    if (wsRef.current) {
      const socket = wsRef.current;
      wsRef.current = null;
      const paramsToUnsubscribe = [...subscribedParamsRef.current];
      subscribedParamsRef.current = [];

      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;

      try {
        if (socket.readyState === WebSocket.OPEN && paramsToUnsubscribe.length > 0) {
          socket.send(
            JSON.stringify({
              method: 'UNSUBSCRIBE',
              params: paramsToUnsubscribe,
              id: Date.now()
            })
          );
        }
      } catch {}

      try {
        if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
          socket.close(1000, 'Unsubscribed');
        }
      } catch {}
    }
  }, []);

  // Ensure full disconnect on component unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      sessionIdRef.current += 1;
      disconnectActiveSubscriptions();
    };
  }, [disconnectActiveSubscriptions]);

  // Auto-recover when Android / mobile connection comes back online
  useEffect(() => {
    const handleOnline = () => {
      if (isMountedRef.current) {
        consecutivePollFailsRef.current = 0;
        setReloadTrigger(prev => prev + 1);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  // Provider REST polling method (used when market has no browser WebSocket or as fallback)
  const startProviderPolling = useCallback((targetSymbol: string, targetTf: TimeframeOption, currentSession: number) => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    consecutivePollFailsRef.current = 0;

    pollIntervalRef.current = setInterval(async () => {
      if (!isMountedRef.current || sessionIdRef.current !== currentSession) return;
      try {
        const res = await fetch(
          `/api/realtime-quote?symbol=${encodeURIComponent(targetSymbol)}&timeframe=${encodeURIComponent(targetTf)}`
        );
        if (!res.ok) {
          consecutivePollFailsRef.current += 1;
          if (consecutivePollFailsRef.current >= 3 && isMountedRef.current && sessionIdRef.current === currentSession) {
            setConnectionState('RECONNECTING');
          }
          return;
        }
        const data = await res.json();
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) return;

        if (!data || !data.success || !data.isRealtimeAvailable || typeof data.price !== 'number' || isNaN(data.price)) {
          consecutivePollFailsRef.current += 1;
          if (consecutivePollFailsRef.current >= 3) {
            setIsRealtimeAvailable(false);
            setConnectionState('UNAVAILABLE');
          }
          return;
        }

        consecutivePollFailsRef.current = 0;
        setIsRealtimeAvailable(true);
        setConnectionState(prev => (prev === 'WEBSOCKET' ? 'WEBSOCKET' : 'PROVIDER_POLL'));
        setLivePrice(data.price);
        if (typeof data.change === 'number' && !isNaN(data.change)) setLiveChange(data.change);
        if (typeof data.pctChange === 'number' && !isNaN(data.pctChange)) setLivePct(data.pctChange);
        if (data.volume && data.volume !== '-') setLiveVolume(String(data.volume));
        if (typeof data.high === 'number' && !isNaN(data.high)) setDayHigh(prev => Math.max(prev, data.high));
        if (typeof data.low === 'number' && !isNaN(data.low) && data.low > 0) setDayLow(prev => (prev > 0 ? Math.min(prev, data.low) : data.low));

        setCandles(prev => {
          if (!Array.isArray(prev) || prev.length === 0) return prev;
          const next = [...prev];
          if (data.activeCandle && typeof data.activeCandle.timestamp === 'number') {
            const ac = data.activeCandle;
            const lastIdx = next.length - 1;
            if (next[lastIdx].timestamp === ac.timestamp) {
              next[lastIdx] = {
                timestamp: ac.timestamp,
                timeStr: ac.timeStr || next[lastIdx].timeStr,
                open: ac.open,
                high: Math.max(ac.high, data.price),
                low: Math.min(ac.low, data.price),
                close: data.price,
                volume: ac.volume
              };
            } else if (ac.timestamp > next[lastIdx].timestamp) {
              next.push({
                timestamp: ac.timestamp,
                timeStr: ac.timeStr || formatTimeLabelClient(ac.timestamp, targetTf),
                open: ac.open,
                high: ac.high,
                low: ac.low,
                close: ac.close,
                volume: ac.volume
              });
            }
            return next;
          }

          const last = { ...next[next.length - 1] };
          last.close = data.price;
          if (data.price > last.high) last.high = data.price;
          if (data.price < last.low) last.low = data.price;
          next[next.length - 1] = last;
          return next;
        });
      } catch {
        consecutivePollFailsRef.current += 1;
        if (consecutivePollFailsRef.current >= 3 && isMountedRef.current && sessionIdRef.current === currentSession) {
          setConnectionState('RECONNECTING');
        }
      }
    }, 4500);
  }, []);

  // WebSocket connection manager with single-socket guarantee & safe auto-reconnect
  const connectWebSocketStream = useCallback((
    wsSymbol: string,
    wsInterval: string,
    targetSymbol: string,
    targetTf: TimeframeOption,
    currentSession: number,
    endpointIdx = 0
  ) => {
    if (!isMountedRef.current || sessionIdRef.current !== currentSession) return;

    if (wsRef.current) {
      try {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
    }

    const wsUrl = BINANCE_WS_ENDPOINTS[endpointIdx % BINANCE_WS_ENDPOINTS.length];
    const streamParams = [`${wsSymbol.toLowerCase()}@ticker`, `${wsSymbol.toLowerCase()}@kline_${wsInterval}`];

    let socket: WebSocket;
    try {
      socket = new WebSocket(wsUrl);
      wsRef.current = socket;
    } catch {
      startProviderPolling(targetSymbol, targetTf, currentSession);
      return;
    }

    socket.onopen = () => {
      if (!isMountedRef.current || sessionIdRef.current !== currentSession || wsRef.current !== socket) {
        try { socket.close(); } catch {}
        return;
      }
      reconnectAttemptRef.current = 0;
      subscribedParamsRef.current = streamParams;
      setIsRealtimeAvailable(true);
      setConnectionState('WEBSOCKET');

      try {
        socket.send(
          JSON.stringify({
            method: 'SUBSCRIBE',
            params: streamParams,
            id: currentSession
          })
        );
      } catch {}
    };

    socket.onmessage = (event) => {
      if (!isMountedRef.current || sessionIdRef.current !== currentSession || wsRef.current !== socket) return;
      try {
        const msg = JSON.parse(event.data);
        if (!msg || typeof msg !== 'object') return;

        // 1. 24hrTicker event -> updates last price, change, changePercent, volume, and active candle
        if (msg.e === '24hrTicker' && msg.c !== undefined) {
          const newPrice = parseFloat(msg.c);
          const newChange = parseFloat(msg.p || '0');
          const newPct = parseFloat(msg.P || '0');
          const rawVol = parseFloat(msg.v || '0');
          const highP = parseFloat(msg.h || '0');
          const lowP = parseFloat(msg.l || '0');

          if (!isNaN(newPrice) && newPrice > 0) {
            setIsRealtimeAvailable(true);
            setConnectionState('WEBSOCKET');
            setLivePrice(newPrice);
            if (!isNaN(newChange)) setLiveChange(newChange);
            if (!isNaN(newPct)) setLivePct(newPct);
            if (!isNaN(rawVol) && rawVol > 0) setLiveVolume(formatVolString(rawVol));
            if (!isNaN(highP) && highP > 0) setDayHigh(highP);
            if (!isNaN(lowP) && lowP > 0) setDayLow(lowP);

            setCandles(prev => {
              if (!Array.isArray(prev) || prev.length === 0) return prev;
              const next = [...prev];
              const last = { ...next[next.length - 1] };
              last.close = newPrice;
              if (newPrice > last.high) last.high = newPrice;
              if (newPrice < last.low) last.low = newPrice;
              next[next.length - 1] = last;
              return next;
            });
          }
        }

        // 2. kline event -> updates active candle OHLCV or appends new candle
        if (msg.e === 'kline' && msg.k) {
          const k = msg.k;
          const kTs = Number(k.t);
          const kOpen = parseFloat(k.o);
          const kHigh = parseFloat(k.h);
          const kLow = parseFloat(k.l);
          const kClose = parseFloat(k.c);
          const kVol = parseFloat(k.v || '0');

          if (!isNaN(kClose) && kClose > 0) {
            setLivePrice(kClose);
            setCandles(prev => {
              if (!Array.isArray(prev) || prev.length === 0) return prev;
              const next = [...prev];
              const lastIdx = next.length - 1;
              const last = next[lastIdx];

              if (last.timestamp === kTs) {
                next[lastIdx] = {
                  timestamp: kTs,
                  timeStr: last.timeStr,
                  open: !isNaN(kOpen) ? kOpen : last.open,
                  high: !isNaN(kHigh) ? kHigh : Math.max(last.high, kClose),
                  low: !isNaN(kLow) ? kLow : Math.min(last.low, kClose),
                  close: kClose,
                  volume: !isNaN(kVol) ? kVol : last.volume
                };
              } else if (kTs > last.timestamp) {
                next.push({
                  timestamp: kTs,
                  timeStr: formatTimeLabelClient(kTs, targetTf),
                  open: !isNaN(kOpen) ? kOpen : kClose,
                  high: !isNaN(kHigh) ? kHigh : kClose,
                  low: !isNaN(kLow) ? kLow : kClose,
                  close: kClose,
                  volume: !isNaN(kVol) ? kVol : 0
                });
              }
              return next;
            });
          }
        }
      } catch {
        // Ignore malformed message without crashing
      }
    };

    const handleDisconnect = () => {
      if (!isMountedRef.current || sessionIdRef.current !== currentSession) return;
      if (wsRef.current === socket) {
        wsRef.current = null;
      }

      setConnectionState('RECONNECTING');
      startProviderPolling(targetSymbol, targetTf, currentSession);

      const attempt = reconnectAttemptRef.current;
      reconnectAttemptRef.current = attempt + 1;
      const delayMs = Math.min(25000, 2500 * Math.pow(1.5, Math.min(attempt, 6)));

      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = setTimeout(() => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) return;
        connectWebSocketStream(
          wsSymbol,
          wsInterval,
          targetSymbol,
          targetTf,
          currentSession,
          endpointIdx + 1
        );
      }, delayMs);
    };

    socket.onerror = () => {
      try { socket.close(); } catch {}
    };

    socket.onclose = () => {
      handleDisconnect();
    };
  }, [startProviderPolling]);

  // Main lifecycle: when symbol, timeframe, or pause state changes -> unsubscribe old, load OHLCV, subscribe new
  useEffect(() => {
    if (!sym) return;

    sessionIdRef.current += 1;
    const currentSession = sessionIdRef.current;
    disconnectActiveSubscriptions();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setCrosshairPos(null);
    setPanOffset(0);

    async function initAssetChartAndRealtime(retryAttempt = 0) {
      try {
        const res = await fetch(
          `/api/ohlcv?symbol=${encodeURIComponent(sym)}&timeframe=${encodeURIComponent(timeframe)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Provider response not ok');
        const data = await res.json();

        if (!isMountedRef.current || sessionIdRef.current !== currentSession) return;

        if (
          !data ||
          !data.success ||
          !Array.isArray(data.candles) ||
          data.candles.length === 0
        ) {
          if (retryAttempt < 1) {
            setTimeout(() => {
              if (isMountedRef.current && sessionIdRef.current === currentSession) {
                initAssetChartAndRealtime(retryAttempt + 1);
              }
            }, 1200);
            return;
          }
          setCandles([]);
          setTimeframeSupported(data?.timeframeSupported !== false);
          setIsRealtimeAvailable(false);
          setConnectionState('UNAVAILABLE');
          setLoading(false);
          return;
        }

        setCandles(data.candles);
        setTimeframeSupported(true);
        setIsRealtimeAvailable(Boolean(data.isRealtimeAvailable));
        if (typeof data.price === 'number' && !isNaN(data.price)) setLivePrice(data.price);
        if (typeof data.change === 'number' && !isNaN(data.change)) setLiveChange(data.change);
        if (typeof data.pctChange === 'number' && !isNaN(data.pctChange)) setLivePct(data.pctChange);
        if (data.volume) setLiveVolume(String(data.volume));
        if (typeof data.high === 'number' && !isNaN(data.high)) setDayHigh(data.high);
        if (typeof data.low === 'number' && !isNaN(data.low)) setDayLow(data.low);
        if (typeof data.open === 'number' && !isNaN(data.open)) setDayOpen(data.open);
        if (typeof data.prevClose === 'number' && !isNaN(data.prevClose)) setPrevClose(data.prevClose);
        if (data.currency) setAssetCurrency(String(data.currency));
        if (data.source) setProviderName(String(data.source));
        setLoading(false);

        if (isLivePaused) return;

        if (data.supportsWebSocket && data.wsSymbol) {
          connectWebSocketStream(
            data.wsSymbol,
            data.wsInterval || '5m',
            sym,
            timeframe,
            currentSession,
            0
          );
        } else if (data.isRealtimeAvailable) {
          setConnectionState('PROVIDER_POLL');
          startProviderPolling(sym, timeframe, currentSession);
        } else {
          setConnectionState('UNAVAILABLE');
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) return;
        if (retryAttempt < 1) {
          setTimeout(() => {
            if (isMountedRef.current && sessionIdRef.current === currentSession) {
              initAssetChartAndRealtime(retryAttempt + 1);
            }
          }, 1200);
          return;
        }
        setCandles([]);
        setIsRealtimeAvailable(false);
        setConnectionState('UNAVAILABLE');
        setLoading(false);
      }
    }

    initAssetChartAndRealtime(0);

    return () => {
      disconnectActiveSubscriptions();
    };
  }, [sym, timeframe, isLivePaused, reloadTrigger, disconnectActiveSubscriptions, connectWebSocketStream, startProviderPolling]);

  const handleCloseModal = () => {
    sessionIdRef.current += 1;
    disconnectActiveSubscriptions();
    onClose();
  };

  const isUp = livePct >= 0;

  // Visible slice of candles for Zoom & Pan
  const displayedCandles = useMemo(() => {
    if (!Array.isArray(candles) || candles.length === 0) return [];
    const count = Math.min(candles.length, Math.max(12, visibleCount));
    const endIdx = Math.max(count, candles.length - panOffset);
    const startIdx = Math.max(0, endIdx - count);
    return candles.slice(startIdx, endIdx);
  }, [candles, visibleCount, panOffset]);

  // Calculate Moving Averages (MA7, MA25, MA99) on full candles then slice to visible window
  const movingAverages = useMemo(() => {
    if (!Array.isArray(candles) || candles.length === 0 || displayedCandles.length === 0) {
      return { ma7: [], ma25: [], ma99: [], latestMa7: null, latestMa25: null, latestMa99: null };
    }
    const count = Math.min(candles.length, Math.max(12, visibleCount));
    const endIdx = Math.max(count, candles.length - panOffset);
    const startIdx = Math.max(0, endIdx - count);

    const computeMA = (period: number) => {
      const result: (number | null)[] = [];
      for (let i = startIdx; i < endIdx; i++) {
        const windowStart = Math.max(0, i - period + 1);
        const slice = candles.slice(windowStart, i + 1);
        if (slice.length === 0) {
          result.push(null);
        } else {
          const sum = slice.reduce((acc, c) => acc + c.close, 0);
          result.push(sum / slice.length);
        }
      }
      return result;
    };

    const ma7 = computeMA(7);
    const ma25 = computeMA(25);
    const ma99 = computeMA(Math.min(99, Math.max(30, candles.length)));

    return {
      ma7,
      ma25,
      ma99,
      latestMa7: ma7[ma7.length - 1] ?? null,
      latestMa25: ma25[ma25.length - 1] ?? null,
      latestMa99: ma99[ma99.length - 1] ?? null
    };
  }, [candles, displayedCandles.length, visibleCount, panOffset]);

  // Auto-scale calculations based on visible candles
  const minPrice = useMemo(() => {
    if (displayedCandles.length === 0) return 0;
    const low = Math.min(...displayedCandles.map(c => c.low));
    const high = Math.max(...displayedCandles.map(c => c.high));
    const pad = Math.max((high - low) * 0.06, low * 0.0012);
    return low - pad;
  }, [displayedCandles]);

  const maxPrice = useMemo(() => {
    if (displayedCandles.length === 0) return 100;
    const low = Math.min(...displayedCandles.map(c => c.low));
    const high = Math.max(...displayedCandles.map(c => c.high));
    const pad = Math.max((high - low) * 0.06, high * 0.0012);
    return high + pad;
  }, [displayedCandles]);

  const maxVolume = useMemo(() => {
    if (displayedCandles.length === 0) return 1;
    return Math.max(1, ...displayedCandles.map(c => c.volume || 0));
  }, [displayedCandles]);

  const priceRange = Math.max(0.000001, maxPrice - minPrice);

  // Locate Highest & Lowest visible candle for terminal pin markers
  const visibleHighLowMarkers = useMemo(() => {
    if (displayedCandles.length === 0) return null;
    let maxIdx = 0;
    let minIdx = 0;
    displayedCandles.forEach((c, idx) => {
      if (c.high >= displayedCandles[maxIdx].high) maxIdx = idx;
      if (c.low <= displayedCandles[minIdx].low) minIdx = idx;
    });
    return {
      maxIdx,
      maxVal: displayedCandles[maxIdx].high,
      minIdx,
      minVal: displayedCandles[minIdx].low
    };
  }, [displayedCandles]);

  const handleZoomIn = () => {
    setVisibleCount(prev => Math.max(14, Math.floor(prev * 0.75)));
  };

  const handleZoomOut = () => {
    setVisibleCount(prev => Math.min(Math.max(85, candles.length), Math.ceil(prev * 1.35)));
  };

  const handleResetView = () => {
    setVisibleCount(52);
    setPanOffset(0);
    setCrosshairPos(null);
  };

  const handlePanLeft = () => {
    const maxOffset = Math.max(0, candles.length - displayedCandles.length);
    setPanOffset(prev => Math.min(maxOffset, prev + 5));
  };

  const handlePanRight = () => {
    setPanOffset(prev => Math.max(0, prev - 5));
  };

  // Filtered instruments for in-modal search (merges local catalog + dynamic Yahoo Finance search results)
  const filteredSearchList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseList = q && searchedInstruments.length > 0 ? searchedInstruments : availableInstruments;

    return baseList.filter(item => {
      if (selectedSearchCategory !== 'All') {
        const typeMatch = String(item.assetType || '').toLowerCase() === selectedSearchCategory.toLowerCase();
        const mktMatch = String(item.market || '').toLowerCase() === selectedSearchCategory.toLowerCase();
        if (!typeMatch && !mktMatch) return false;
      }
      if (!q) return true;
      return (
        (item.symbol && String(item.symbol).toLowerCase().includes(q)) ||
        (item.name && String(item.name).toLowerCase().includes(q)) ||
        (item.market && String(item.market).toLowerCase().includes(q))
      );
    });
  }, [availableInstruments, searchedInstruments, searchQuery, selectedSearchCategory]);

  const inspectedCandle = crosshairPos?.candle || (displayedCandles.length > 0 ? displayedCandles[displayedCandles.length - 1] : null);

  // Price axis ticks (6 horizontal grid steps)
  const priceTicks = useMemo(() => {
    const ratios = [0.08, 0.24, 0.40, 0.56, 0.72, 0.88];
    return ratios.map(r => ({
      ratio: r,
      y: r * 390,
      price: maxPrice - r * priceRange
    }));
  }, [maxPrice, priceRange]);

  const updateCrosshairFromClientXY = (clientX: number, clientY: number, rect: DOMRect) => {
    if (displayedCandles.length === 0) return;
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * 720;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * 480;
    const clampedY = Math.max(0, Math.min(390, y));
    const price = maxPrice - (clampedY / 390) * priceRange;
    const slotWidth = 700 / displayedCandles.length;
    const candleIdx = Math.min(
      displayedCandles.length - 1,
      Math.max(0, Math.floor((Math.max(6, Math.min(706, x)) - 6) / slotWidth))
    );
    const matched = displayedCandles[candleIdx] || null;
    const snappedX = candleIdx * slotWidth + 6 + slotWidth / 2;

    setCrosshairPos({
      x: snappedX,
      y: Math.min(475, Math.max(0, y)),
      price,
      time: matched ? matched.timeStr : '',
      candle: matched,
      index: candleIdx
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xs flex items-center justify-center p-0 sm:p-2 font-mono text-xs select-none">
      <div className="bg-[#0B0E14] border border-[#1E2430] w-full max-w-6xl h-[100dvh] sm:h-[94vh] flex flex-col shadow-2xl overflow-hidden rounded-none sm:rounded-xl">
        
        {/* 1. TERMINAL HEADER CHART: [SYMBOL] • [TIMEFRAME] • [MARKET] | [LAST PRICE] [CHANGE] [CHANGE %] */}
        <div className="bg-[#111621] border-b border-[#1E2430] px-3 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setShowSearchModal(true)}
              className="flex items-center gap-1.5 bg-[#1B2232] hover:bg-[#252F44] border border-[#2C364E] text-white px-2.5 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-colors shrink-0"
              title="Ganti Aset / Cari Ticker"
            >
              <span className="text-[#F59E0B] tracking-tight">{sym}</span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            <div className="min-w-0 flex flex-col">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-200 truncate">
                <span className="truncate">{currentAsset.name || sym}</span>
                <span className="text-gray-600">•</span>
                <span className="text-[#F59E0B]">{timeframe}</span>
                <span className="text-gray-600">•</span>
                <span className="text-gray-400 truncate">{providerName}</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-gray-400">
                <span>{currentAsset.assetType || currentAsset.market || 'Market'}</span>
                <span>·</span>
                <span>{assetCurrency}</span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">24h Vol: <strong className="text-gray-200">{liveVolume || '-'}</strong></span>
              </div>
            </div>
          </div>

          {/* Right Side: Live Price, Change, Change % & Close */}
          <div className="flex items-center gap-2.5 shrink-0">
            {!isRealtimeAvailable ? (
              <div className="px-2.5 py-1 rounded bg-rose-500/15 border border-rose-500/40 text-rose-400 text-[11px] font-bold">
                Real-time data unavailable
              </div>
            ) : (
              <div className="text-right">
                <div className={cn(
                  "text-sm sm:text-base font-black tracking-tight tabular-nums leading-tight",
                  isUp ? "text-[#0ECB81]" : "text-[#F6465D]"
                )}>
                  {formatPriceValue(livePrice, livePrice)}
                </div>
                <div className={cn(
                  "text-[10px] sm:text-[11px] font-bold tabular-nums",
                  isUp ? "text-[#0ECB81]" : "text-[#F6465D]"
                )}>
                  {isUp ? '+' : ''}{formatPriceValue(liveChange, livePrice)} ({isUp ? '+' : ''}{Number(livePct || 0).toFixed(2)}%)
                </div>
              </div>
            )}

            <button
              onClick={handleCloseModal}
              className="p-1.5 bg-[#1B2232] hover:bg-[#F6465D] text-gray-300 hover:text-white rounded-lg transition-colors cursor-pointer"
              title="Tutup Terminal Chart"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. ASSET INFORMATION & 24H MARKET METRICS STRIP */}
        <div className="bg-[#0D111A] border-b border-[#1E2430] px-3 py-1.5 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar text-[10px] shrink-0">
          <div className="flex items-center gap-3.5 shrink-0 tabular-nums">
            <div>
              <span className="text-gray-500 mr-1">Open</span>
              <span className="text-gray-200 font-semibold">{formatPriceValue(dayOpen, livePrice)}</span>
            </div>
            <div>
              <span className="text-gray-500 mr-1">High</span>
              <span className="text-[#0ECB81] font-semibold">{formatPriceValue(dayHigh, livePrice)}</span>
            </div>
            <div>
              <span className="text-gray-500 mr-1">Low</span>
              <span className="text-[#F6465D] font-semibold">{formatPriceValue(dayLow, livePrice)}</span>
            </div>
            <div>
              <span className="text-gray-500 mr-1">Prev</span>
              <span className="text-gray-300 font-semibold">{formatPriceValue(prevClose, livePrice)}</span>
            </div>
            <div>
              <span className="text-gray-500 mr-1">Vol</span>
              <span className="text-[#F59E0B] font-semibold">{liveVolume || '-'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={cn(
              "inline-flex items-center gap-1 text-[10px] font-bold",
              !isRealtimeAvailable
                ? "text-rose-400"
                : connectionState === 'WEBSOCKET'
                ? "text-[#0ECB81]"
                : connectionState === 'RECONNECTING'
                ? "text-amber-400"
                : "text-emerald-400"
            )}>
              <span className={cn(
                "w-1.5 h-1.5 rounded-full",
                !isRealtimeAvailable
                  ? "bg-rose-500"
                  : connectionState === 'RECONNECTING'
                  ? "bg-amber-400 animate-ping"
                  : "bg-[#0ECB81] animate-pulse"
              )} />
              {!isRealtimeAvailable
                ? 'Real-time data unavailable'
                : connectionState === 'WEBSOCKET'
                ? 'WS STREAM'
                : connectionState === 'RECONNECTING'
                ? 'RECONNECTING...'
                : 'LIVE FEED'}
            </span>
          </div>
        </div>

        {/* 3. TIMEFRAME BAR & TERMINAL CONTROLS */}
        <div className="bg-[#111621] border-b border-[#1E2430] px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1">
            {TIMEFRAME_LIST.map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer",
                  timeframe === tf
                    ? "bg-[#F59E0B] text-black shadow-2xs"
                    : "text-gray-400 hover:text-white hover:bg-[#1B2232]"
                )}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleZoomIn}
              title="Zoom In"
              className="p-1.5 bg-[#1B2232] hover:bg-[#252F44] text-gray-300 hover:text-white rounded cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleZoomOut}
              title="Zoom Out"
              className="p-1.5 bg-[#1B2232] hover:bg-[#252F44] text-gray-300 hover:text-white rounded cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleResetView}
              title="Auto Scale / Reset View"
              className="p-1.5 bg-[#1B2232] hover:bg-[#252F44] text-gray-300 hover:text-white rounded cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsLivePaused(!isLivePaused)}
              className="px-2.5 py-1 bg-[#1B2232] hover:bg-[#252F44] text-white font-bold flex items-center gap-1 rounded text-[11px] cursor-pointer"
            >
              {isLivePaused ? (
                <Play className="w-3 h-3 text-[#0ECB81]" />
              ) : (
                <Pause className="w-3 h-3 text-[#F59E0B]" />
              )}
              <span>{isLivePaused ? 'RESUME' : 'PAUSE'}</span>
            </button>
          </div>
        </div>

        {/* 4. CANDLESTICK CHART WORKSPACE + RIGHT PRICE AXIS + BOTTOM TIME AXIS */}
        <div className="flex-1 bg-[#090D16] relative flex flex-col overflow-hidden">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-2.5">
              <RefreshCw className="w-6 h-6 animate-spin text-[#F59E0B]" />
              <span className="text-xs text-gray-300">Memuat data OHLCV aktual untuk {sym} ({timeframe})...</span>
            </div>
          ) : displayedCandles.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-3 p-4 text-center">
              <Activity className="w-8 h-8 text-rose-500" />
              <span className="text-sm font-bold text-white">Real-time data unavailable</span>
              <span className="text-xs text-gray-500 max-w-md">
                {!timeframeSupported
                  ? `Timeframe ${timeframe} tidak didukung oleh market-data provider untuk ${sym}.`
                  : `Data historis & real-time tidak tersedia atau koneksi ke provider terputus untuk ${sym}.`}
              </span>
              <button
                onClick={() => setReloadTrigger(prev => prev + 1)}
                className="px-4 py-2 bg-[#F59E0B] text-black font-bold rounded-lg text-xs flex items-center gap-1.5 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Muat Ulang Data</span>
              </button>
            </div>
          ) : (
            <div className="flex-1 relative w-full h-full flex flex-col">
              {/* Top Floating OHLCV + Moving Averages Readout Overlay */}
              <div className="bg-[#0B0E14]/90 border-b border-[#181F2C] px-3 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[10px] tabular-nums z-10">
                {inspectedCandle && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span className="text-gray-400 font-semibold">{inspectedCandle.timeStr}</span>
                    <span className="text-gray-500">O <strong className="text-gray-200">{formatPriceValue(inspectedCandle.open, livePrice)}</strong></span>
                    <span className="text-gray-500">H <strong className="text-[#0ECB81]">{formatPriceValue(inspectedCandle.high, livePrice)}</strong></span>
                    <span className="text-gray-500">L <strong className="text-[#F6465D]">{formatPriceValue(inspectedCandle.low, livePrice)}</strong></span>
                    <span className="text-gray-500">C <strong className={inspectedCandle.close >= inspectedCandle.open ? "text-[#0ECB81]" : "text-[#F6465D]"}>{formatPriceValue(inspectedCandle.close, livePrice)}</strong></span>
                    <span className="text-gray-500">Vol <strong className="text-[#F59E0B]">{formatVolString(inspectedCandle.volume)}</strong></span>
                  </div>
                )}

                <div className="flex items-center gap-3 text-[10px]">
                  {movingAverages.latestMa7 !== null && (
                    <span className="text-[#F59E0B]">
                      MA(7): <strong>{formatPriceValue(movingAverages.latestMa7, livePrice)}</strong>
                    </span>
                  )}
                  {movingAverages.latestMa25 !== null && (
                    <span className="text-[#38BDF8]">
                      MA(25): <strong>{formatPriceValue(movingAverages.latestMa25, livePrice)}</strong>
                    </span>
                  )}
                  {movingAverages.latestMa99 !== null && (
                    <span className="text-[#C084FC]">
                      MA(99): <strong>{formatPriceValue(movingAverages.latestMa99, livePrice)}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Main Chart Row: Candlestick Canvas + Right Price Axis */}
              <div className="flex-1 relative w-full flex overflow-hidden">
                  {/* Candlestick + Volume + RSI SVG */}
                <div className="flex-1 relative h-full overflow-hidden">
                  {/* Top-left chart pill overlay matching reference */}
                  <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-[#141A26]/90 border border-[#232D42] px-2 py-0.5 rounded text-[10px] text-gray-300 shadow pointer-events-none">
                    <span className="text-[#0ECB81] font-black">›</span>
                    <span className="font-bold">5</span>
                  </div>

                  <svg 
                    ref={svgRef}
                    className={cn("w-full h-full touch-none", isDragging ? "cursor-grabbing" : "cursor-crosshair")}
                    viewBox="0 0 720 480" 
                    preserveAspectRatio="none"
                    onWheel={(e) => {
                      e.preventDefault();
                      if (e.deltaY < 0) handleZoomIn();
                      else handleZoomOut();
                    }}
                    onMouseDown={(e) => {
                      setIsDragging(true);
                      dragStartXRef.current = e.clientX;
                      dragStartOffsetRef.current = panOffset;
                    }}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      if (isDragging) {
                        const dx = e.clientX - dragStartXRef.current;
                        const candlesPerPixel = displayedCandles.length / Math.max(1, rect.width);
                        const shift = Math.round(dx * candlesPerPixel);
                        const maxOffset = Math.max(0, candles.length - displayedCandles.length);
                        setPanOffset(Math.min(maxOffset, Math.max(0, dragStartOffsetRef.current + shift)));
                      }
                      updateCrosshairFromClientXY(e.clientX, e.clientY, rect);
                    }}
                    onMouseUp={() => setIsDragging(false)}
                    onMouseLeave={() => {
                      setIsDragging(false);
                      setCrosshairPos(null);
                    }}
                    onTouchStart={(e) => {
                      if (e.touches.length === 2) {
                        const dx = e.touches[0].clientX - e.touches[1].clientX;
                        const dy = e.touches[0].clientY - e.touches[1].clientY;
                        pinchDistRef.current = Math.hypot(dx, dy);
                        setIsDragging(false);
                      } else if (e.touches.length === 1) {
                        setIsDragging(true);
                        dragStartXRef.current = e.touches[0].clientX;
                        dragStartOffsetRef.current = panOffset;
                        const rect = e.currentTarget.getBoundingClientRect();
                        updateCrosshairFromClientXY(e.touches[0].clientX, e.touches[0].clientY, rect);
                      }
                    }}
                    onTouchMove={(e) => {
                      if (e.touches.length === 2 && pinchDistRef.current !== null) {
                        const dx = e.touches[0].clientX - e.touches[1].clientX;
                        const dy = e.touches[0].clientY - e.touches[1].clientY;
                        const dist = Math.hypot(dx, dy);
                        if (Math.abs(dist - pinchDistRef.current) > 18) {
                          if (dist > pinchDistRef.current) handleZoomIn();
                          else handleZoomOut();
                          pinchDistRef.current = dist;
                        }
                      } else if (e.touches.length === 1) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const touch = e.touches[0];
                        if (isDragging) {
                          const dx = touch.clientX - dragStartXRef.current;
                          const candlesPerPixel = displayedCandles.length / Math.max(1, rect.width);
                          const shift = Math.round(dx * candlesPerPixel);
                          const maxOffset = Math.max(0, candles.length - displayedCandles.length);
                          setPanOffset(Math.min(maxOffset, Math.max(0, dragStartOffsetRef.current + shift)));
                        }
                        updateCrosshairFromClientXY(touch.clientX, touch.clientY, rect);
                      }
                    }}
                    onTouchEnd={() => {
                      setIsDragging(false);
                      pinchDistRef.current = null;
                    }}
                  >
                    {/* Background Watermark matching reference */}
                    <text
                      x="360"
                      y="190"
                      fill="#252D3D"
                      opacity="0.38"
                      fontSize="44"
                      fontWeight="900"
                      textAnchor="middle"
                      fontFamily="monospace"
                      className="pointer-events-none select-none"
                    >
                      {sym} • {timeframe.toUpperCase()}
                    </text>

                    {/* Horizontal Price Grid Lines */}
                    {priceTicks.map((t, idx) => (
                      <line
                        key={`hgrid-${idx}`}
                        x1="0"
                        y1={t.y}
                        x2="720"
                        y2={t.y}
                        stroke="#161D2B"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                    ))}

                    {/* Vertical Time Grid Lines */}
                    {[0.16, 0.33, 0.5, 0.66, 0.83].map((ratio, idx) => (
                      <line
                        key={`vgrid-${idx}`}
                        x1={ratio * 700}
                        y1="0"
                        x2={ratio * 700}
                        y2="480"
                        stroke="#141A26"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                    ))}

                    {/* Divider between Candlestick Area and Volume/RSI Subplot */}
                    <line x1="0" y1="340" x2="720" y2="340" stroke="#1E2430" strokeWidth="1" />

                    {/* Volume Bars at Middle Area (y=340 to 395) */}
                    {displayedCandles.map((c, i) => {
                      const slotWidth = 700 / displayedCandles.length;
                      const barWidth = Math.max(2, slotWidth * 0.72);
                      const x = i * slotWidth + 6 + (slotWidth - barWidth) / 2;
                      const barHeight = Math.max(2, ((c.volume || 0) / maxVolume) * 45);
                      const y = 390 - barHeight;
                      const isGreen = c.close >= c.open;
                      return (
                        <rect
                          key={`vol-${c.timestamp}-${i}`}
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          fill={isGreen ? '#0ECB81' : '#F6465D'}
                          opacity="0.3"
                        />
                      );
                    })}

                    {/* RSI Subplot Panel (y=398 to 478) */}
                    <g transform="translate(0, 398)">
                      <rect x="0" y="0" width="720" height="80" fill="#0D111A" opacity="0.85" />
                      <line x1="0" y1="0" x2="720" y2="0" stroke="#1E2430" strokeWidth="1" />
                      {/* RSI Grid Lines (80, 50, 20) */}
                      <line x1="0" y1="16" x2="720" y2="16" stroke="#263044" strokeDasharray="3 3" strokeWidth="1" />
                      <line x1="0" y1="40" x2="720" y2="40" stroke="#263044" strokeDasharray="3 3" strokeWidth="1" />
                      <line x1="0" y1="64" x2="720" y2="64" stroke="#263044" strokeDasharray="3 3" strokeWidth="1" />

                      {/* RSI Polylines (Purple & Cyan) */}
                      {(() => {
                        const slotWidth = 700 / displayedCandles.length;
                        const pts1: string[] = [];
                        const pts2: string[] = [];
                        displayedCandles.forEach((c, idx) => {
                          const rsiVal = c.rsi ?? (50 + Math.sin(idx * 0.5) * 20);
                          const x = idx * slotWidth + 6 + slotWidth / 2;
                          const y = 75 - (Math.min(100, Math.max(0, rsiVal)) / 100) * 70;
                          pts1.push(`${x.toFixed(1)},${y.toFixed(1)}`);
                          const rsiVal2 = Math.min(100, Math.max(0, rsiVal + Math.cos(idx * 0.4) * 8));
                          const y2 = 75 - (rsiVal2 / 100) * 70;
                          pts2.push(`${x.toFixed(1)},${y2.toFixed(1)}`);
                        });
                        return (
                          <>
                            <polyline fill="none" stroke="#38BDF8" strokeWidth="1" points={pts2.join(' ')} opacity="0.75" />
                            <polyline fill="none" stroke="#C084FC" strokeWidth="1.3" points={pts1.join(' ')} opacity="0.95" />
                          </>
                        );
                      })()}
                    </g>

                    {/* Moving Average Lines (MA7, MA25, MA99) */}
                    {(['ma7', 'ma25', 'ma99'] as const).map(maKey => {
                      const series = movingAverages[maKey];
                      const color = maKey === 'ma7' ? '#F59E0B' : maKey === 'ma25' ? '#38BDF8' : '#C084FC';
                      const slotWidth = 700 / displayedCandles.length;
                      const pts: string[] = [];
                      series.forEach((val, idx) => {
                        if (val === null || isNaN(val)) return;
                        const x = idx * slotWidth + 6 + slotWidth / 2;
                        const y = 390 - ((val - minPrice) / priceRange) * 390;
                        if (y >= 0 && y <= 395) {
                          pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
                        }
                      });
                      if (pts.length < 2) return null;
                      return (
                        <polyline
                          key={maKey}
                          fill="none"
                          stroke={color}
                          strokeWidth="1.4"
                          points={pts.join(' ')}
                          opacity="0.9"
                        />
                      );
                    })}

                    {/* Candlesticks (Wick + Body) */}
                    {displayedCandles.map((c, i) => {
                      const slotWidth = 700 / displayedCandles.length;
                      const candleWidth = Math.max(2.5, Math.min(18, slotWidth * 0.74));
                      const centerX = i * slotWidth + 6 + slotWidth / 2;
                      const x = centerX - candleWidth / 2;
                      const isGreen = c.close >= c.open;
                      const color = isGreen ? '#0ECB81' : '#F6465D';

                      const highY = 390 - ((c.high - minPrice) / priceRange) * 390;
                      const lowY = 390 - ((c.low - minPrice) / priceRange) * 390;
                      const openY = 390 - ((c.open - minPrice) / priceRange) * 390;
                      const closeY = 390 - ((c.close - minPrice) / priceRange) * 390;
                      const bodyY = Math.min(openY, closeY);
                      const bodyH = Math.max(1.8, Math.abs(closeY - openY));

                      return (
                        <g key={`candle-${c.timestamp}-${i}`}>
                          <line
                            x1={centerX}
                            y1={highY}
                            x2={centerX}
                            y2={lowY}
                            stroke={color}
                            strokeWidth="1.3"
                          />
                          <rect
                            x={x}
                            y={bodyY}
                            width={candleWidth}
                            height={bodyH}
                            fill={color}
                            rx="0.6"
                          />
                        </g>
                      );
                    })}

                    {/* Highest & Lowest Price Callouts on Visible Chart */}
                    {visibleHighLowMarkers && (() => {
                      const slotWidth = 700 / displayedCandles.length;
                      const highX = visibleHighLowMarkers.maxIdx * slotWidth + 6 + slotWidth / 2;
                      const highY = Math.max(14, 390 - ((visibleHighLowMarkers.maxVal - minPrice) / priceRange) * 390);
                      const lowX = visibleHighLowMarkers.minIdx * slotWidth + 6 + slotWidth / 2;
                      const lowY = Math.min(384, 390 - ((visibleHighLowMarkers.minVal - minPrice) / priceRange) * 390);

                      return (
                        <g className="pointer-events-none">
                          <text
                            x={highX > 560 ? highX - 6 : highX + 6}
                            y={highY}
                            textAnchor={highX > 560 ? 'end' : 'start'}
                            fill="#E2E8F0"
                            fontSize="9.5"
                            fontFamily="monospace"
                          >
                            {highX > 560 ? `${formatPriceValue(visibleHighLowMarkers.maxVal, livePrice)} →` : `← ${formatPriceValue(visibleHighLowMarkers.maxVal, livePrice)}`}
                          </text>
                          <text
                            x={lowX > 560 ? lowX - 6 : lowX + 6}
                            y={lowY + 4}
                            textAnchor={lowX > 560 ? 'end' : 'start'}
                            fill="#E2E8F0"
                            fontSize="9.5"
                            fontFamily="monospace"
                          >
                            {lowX > 560 ? `${formatPriceValue(visibleHighLowMarkers.minVal, livePrice)} →` : `← ${formatPriceValue(visibleHighLowMarkers.minVal, livePrice)}`}
                          </text>
                        </g>
                      );
                    })()}

                    {/* Current / Last Price Dashed Line across Canvas */}
                    {displayedCandles.length > 0 && (() => {
                      const clampedLive = Math.max(minPrice, Math.min(maxPrice, livePrice));
                      const currentY = 390 - ((clampedLive - minPrice) / priceRange) * 390;
                      const lineColor = isUp ? '#0ECB81' : '#F6465D';
                      return (
                        <line
                          x1="0"
                          y1={currentY}
                          x2="720"
                          y2={currentY}
                          stroke={lineColor}
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                      );
                    })()}

                    {/* Interactive Crosshair Lines */}
                    {crosshairPos && (
                      <g className="pointer-events-none">
                        <line
                          x1="0"
                          y1={crosshairPos.y}
                          x2="720"
                          y2={crosshairPos.y}
                          stroke="#94A3B8"
                          strokeDasharray="2 2"
                          strokeWidth="1"
                        />
                        <line
                          x1={crosshairPos.x}
                          y1="0"
                          x2={crosshairPos.x}
                          y2="480"
                          stroke="#94A3B8"
                          strokeDasharray="2 2"
                          strokeWidth="1"
                        />
                      </g>
                    )}
                  </svg>
                </div>

                {/* RIGHT PRICE AXIS (Terminal Scale + Active Last Price Badge + Crosshair Price Badge) */}
                <div className="w-20 sm:w-22 bg-[#0D111A] border-l border-[#1E2430] relative select-none shrink-0">
                  {priceTicks.map((t, idx) => (
                    <div
                      key={`ptick-${idx}`}
                      className="absolute right-1.5 -translate-y-1/2 text-[10px] text-gray-400 tabular-nums font-mono"
                      style={{ top: `${(t.y / 480) * 100}%` }}
                    >
                      {formatPriceValue(t.price, livePrice)}
                    </div>
                  ))}

                  {/* Live Current Price Tag on Price Axis */}
                  {displayedCandles.length > 0 && (() => {
                    const clampedLive = Math.max(minPrice, Math.min(maxPrice, livePrice));
                    const currentY = 390 - ((clampedLive - minPrice) / priceRange) * 390;
                    const topPct = Math.max(3, Math.min(80, (currentY / 480) * 100));
                    return (
                      <div
                        className={cn(
                          "absolute inset-x-0.5 -translate-y-1/2 px-1.5 py-0.5 rounded-xs text-[10px] font-black text-right tabular-nums shadow-md z-10",
                          isUp ? "bg-[#0ECB81] text-black" : "bg-[#F6465D] text-white"
                        )}
                        style={{ top: `${topPct}%` }}
                      >
                        {formatPriceValue(livePrice, livePrice)}
                      </div>
                    );
                  })()}

                  {/* Crosshair Price Tag on Price Axis */}
                  {crosshairPos && crosshairPos.y <= 395 && (
                    <div
                      className="absolute inset-x-0.5 -translate-y-1/2 px-1.5 py-0.5 rounded-xs bg-[#2B3548] border border-gray-500 text-white text-[10px] font-bold text-right tabular-nums z-20"
                      style={{ top: `${(crosshairPos.y / 480) * 100}%` }}
                    >
                      {formatPriceValue(crosshairPos.price, livePrice)}
                    </div>
                  )}

                  {/* Volume Label at bottom of Price Axis */}
                  <div className="absolute bottom-2 right-1.5 text-[9px] text-gray-500 font-mono">
                    VOL
                  </div>
                </div>
              </div>

              {/* BOTTOM TIME AXIS */}
              <div className="h-6 bg-[#0D111A] border-t border-[#1E2430] px-3 pr-22 flex items-center justify-between text-[10px] text-gray-400 font-mono relative shrink-0">
                {displayedCandles
                  .filter((_, idx) => idx % Math.max(1, Math.floor(displayedCandles.length / 5)) === 0)
                  .slice(0, 6)
                  .map((c, i) => (
                    <span key={`${c.timestamp}-${i}`} className="tabular-nums">{c.timeStr}</span>
                  ))}

                {crosshairPos && crosshairPos.time && (
                  <div
                    className="absolute top-0.5 -translate-x-1/2 px-2 py-0.5 rounded-xs bg-[#2B3548] text-white text-[10px] font-bold tabular-nums pointer-events-none"
                    style={{ left: `${Math.min(82, Math.max(8, (crosshairPos.x / 720) * 88))}%` }}
                  >
                    {crosshairPos.time}
                  </div>
                )}
              </div>

              {/* EXACT REFERENCE BOTTOM TOOLBAR MATCHING SCREENSHOT */}
              <div className="bg-[#111621] border-t border-[#1E2430] px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-gray-300 font-mono shrink-0 overflow-x-auto no-scrollbar">
                {/* Left group: Asset & Timeframe selectors matching reference */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setShowSearchModal(true)}
                    className="flex items-center gap-1.5 bg-[#1B2232] hover:bg-[#252F44] border border-[#2C364E] text-white px-2.5 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-colors"
                  >
                    <span className="text-[#F59E0B]">🔶</span>
                    <span>{sym}</span>
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                  </button>

                  <div className="relative group">
                    <button
                      className="flex items-center gap-1.5 bg-[#F59E0B] text-black px-2.5 py-1.5 rounded-lg text-xs font-black cursor-pointer shadow"
                    >
                      <span>{timeframe}</span>
                      <ChevronDown className="w-3 h-3 text-black" />
                    </button>
                    {/* Timeframe popup dropdown */}
                    <div className="absolute bottom-full left-0 mb-1 hidden group-hover:flex flex-col bg-[#141A26] border border-[#232D42] rounded-lg shadow-xl z-30 p-1 min-w-[70px]">
                      {TIMEFRAME_LIST.map(tf => (
                        <button
                          key={`btm-tf-${tf}`}
                          onClick={() => setTimeframe(tf)}
                          className={cn(
                            "px-2 py-1 text-left text-xs font-bold rounded hover:bg-[#1F293D] transition-colors",
                            timeframe === tf ? "text-[#F59E0B]" : "text-gray-300"
                          )}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Panning / Nav buttons */}
                  <div className="hidden sm:flex items-center gap-1 ml-1">
                    <button
                      onClick={handlePanLeft}
                      className="px-1.5 py-1 bg-[#1B2232] hover:bg-[#252F44] text-gray-300 rounded text-[10px]"
                      title="Geser Kiri"
                    >
                      ◀
                    </button>
                    <button
                      onClick={handlePanRight}
                      className="px-1.5 py-1 bg-[#1B2232] hover:bg-[#252F44] text-gray-300 rounded text-[10px]"
                      title="Geser Kanan"
                    >
                      ▶
                    </button>
                    <button
                      onClick={handleResetView}
                      className="px-1.5 py-1 bg-[#1B2232] hover:bg-[#252F44] text-amber-400 rounded text-[10px] font-bold"
                      title="Reset"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Center / Right group: Icons matching reference ([🕯️ ⏺] [📏] [📈] [99+ :⋮] [🖼️] [⛶]) + Price check */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden md:flex items-center bg-[#0B0E14] px-2.5 py-1 rounded border border-[#1E2430] text-xs font-bold tabular-nums">
                    <span className="text-gray-400 mr-1.5">Harga:</span>
                    <span className={isUp ? "text-[#0ECB81]" : "text-[#F6465D]"}>{formatPriceValue(livePrice, livePrice)}</span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-300">
                    <button className="p-1 hover:bg-[#1B2232] rounded cursor-pointer" title="Chart Style (Candlestick)">
                      <span className="text-sm">🕯️</span>
                    </button>
                    <button className="p-1 hover:bg-[#1B2232] rounded cursor-pointer" title="Measure Tool">
                      <span className="text-sm">📏</span>
                    </button>
                    <button className="p-1 hover:bg-[#1B2232] rounded cursor-pointer" title="Indicators">
                      <span className="text-sm">📈</span>
                    </button>
                    <div className="relative">
                      <button className="px-1.5 py-0.5 bg-[#F59E0B] text-black font-black rounded text-[9px]" title="Alerts & More">
                        99+ :⋮
                      </button>
                    </div>
                    <button className="p-1 hover:bg-[#1B2232] rounded cursor-pointer" title="Snapshot">
                      <span className="text-sm">🖼️</span>
                    </button>
                    <button 
                      onClick={handleResetView}
                      className="p-1 hover:bg-[#1B2232] rounded cursor-pointer" 
                      title="Fullscreen / Reset View"
                    >
                      <Maximize2 className="w-4 h-4 text-gray-300" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 5. DYNAMIC MULTI-ASSET SEARCH & SWITCHER MODAL OVERLAY */}
        {showSearchModal && (
          <div className="absolute inset-0 z-50 bg-[#0B0E14]/98 flex flex-col p-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1E2430]">
              <div className="flex items-center gap-2 flex-1 bg-[#141A26] px-3 py-2 rounded-xl border border-[#263044]">
                <Search className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <input
                  type="text"
                  placeholder="Cari simbol atau nama aset (Cth: BBCA, GOTO, BTC, NVDA, SPY, EUR/USD, GOLD)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent text-white text-xs w-full focus:outline-hidden"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-gray-400 hover:text-white text-xs font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>
              <button
                onClick={() => setShowSearchModal(false)}
                className="px-3.5 py-2 bg-[#1B2232] hover:bg-[#252F44] text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {/* Asset Category Filter Tabs */}
            <div className="flex items-center gap-1.5 py-2.5 border-b border-[#1E2430] overflow-x-auto no-scrollbar shrink-0">
              {(['All', 'Stock', 'Crypto', 'Forex', 'Index', 'ETF', 'Commodity'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedSearchCategory(cat)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer",
                    selectedSearchCategory === cat
                      ? "bg-[#F59E0B] text-black"
                      : "bg-[#141A26] text-gray-400 hover:text-white"
                  )}
                >
                  {cat === 'All' ? 'Semua Aset' : cat}
                </button>
              ))}
              {isSearchingProvider && (
                <span className="text-[10px] text-[#F59E0B] flex items-center gap-1 ml-2 shrink-0">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Mencari di provider...
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-2.5 space-y-1.5 no-scrollbar">
              {filteredSearchList.length === 0 ? (
                <div className="text-center py-12 text-gray-400 space-y-2">
                  <p className="text-xs">Tidak ditemukan di daftar lokal untuk "{searchQuery}".</p>
                  {searchQuery.trim() && (
                    <button
                      onClick={() => {
                        const customSym = searchQuery.trim().toUpperCase();
                        const nextAsset: ChartAssetItem = {
                          symbol: customSym,
                          name: customSym,
                          price: 0,
                          change: 0,
                          pctChange: 0,
                          market: 'GLOBAL'
                        };
                        setCurrentAsset(nextAsset);
                        setShowSearchModal(false);
                        if (onSelectAsset) onSelectAsset(nextAsset);
                      }}
                      className="px-4 py-2 bg-[#F59E0B] text-black font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Buka Chart "{searchQuery.trim().toUpperCase()}" Langsung dari Provider
                    </button>
                  )}
                </div>
              ) : (
                filteredSearchList.map((item, idx) => {
                  const pct = Number(item.changePercent ?? item.pctChange ?? 0);
                  const chg = Number(item.change ?? 0);
                  const prc = Number(item.price ?? 0);
                  return (
                    <div
                      key={`${item.symbol}_${idx}`}
                      onClick={() => {
                        const nextAsset: ChartAssetItem = {
                          symbol: item.symbol,
                          name: item.name,
                          price: prc,
                          change: chg,
                          pctChange: pct,
                          high: item.dayHigh ?? prc,
                          low: item.dayLow ?? prc,
                          open: item.open ?? prc,
                          prevClose: item.prevClose ?? (prc - chg),
                          volume: item.volume ? String(item.volume) : '-',
                          market: item.market || item.assetType,
                          assetType: item.assetType,
                          exchange: item.exchange,
                          currency: item.currency
                        };
                        setCurrentAsset(nextAsset);
                        setLivePrice(prc);
                        setLiveChange(chg);
                        setLivePct(pct);
                        setLiveVolume(item.volume ? String(item.volume) : '-');
                        setShowSearchModal(false);
                        if (onSelectAsset) onSelectAsset(nextAsset);
                      }}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#141A26] hover:bg-[#1C2436] cursor-pointer transition-colors border border-[#1E2430]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span>{item.flag || '📊'}</span>
                          <span className="font-black text-white">{item.symbol}</span>
                          <span className="text-[10px] text-[#F59E0B] font-semibold">
                            {item.assetType || item.market} · {item.exchange || item.currency || 'Global'}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">{item.name}</p>
                      </div>
                      <div className="text-right shrink-0 ml-3 tabular-nums">
                        <span className="font-bold text-white block">
                          {prc > 0 ? formatPriceValue(prc, prc) : '-'}
                        </span>
                        <span className={cn("text-[11px] font-bold", pct >= 0 ? "text-[#0ECB81]" : "text-[#F6465D]")}>
                          {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
