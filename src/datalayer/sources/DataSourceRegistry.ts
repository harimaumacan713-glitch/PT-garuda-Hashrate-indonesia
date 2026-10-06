// SCS GLOBAL TERMINAL - DATA SOURCE & WEBSOCKET REGISTRY
// Maintains live connections, active polling loops, and real-time WebSocket streams.

import { TerminalDataStatus } from '../types';

export interface SourceHealth {
  name: string;
  type: 'WEBSOCKET' | 'REST_POLLING' | 'FIREBASE_LISTENER';
  status: TerminalDataStatus;
  lastSuccessTimestamp: number;
  lastErrorTimestamp?: number;
  lastErrorMessage?: string;
  reconnectAttempts: number;
}

type SourceStatusListener = (sources: Record<string, SourceHealth>) => void;
type BinanceTickerCallback = (data: { symbol: string; price: number; change: number; pctChange: number; high: number; low: number; volume: number }) => void;

export class DataSourceRegistry {
  private static instance: DataSourceRegistry;

  private sources: Record<string, SourceHealth> = {
    'BINANCE_WS': {
      name: 'Binance Real-Time WebSocket',
      type: 'WEBSOCKET',
      status: 'CONNECTING',
      lastSuccessTimestamp: 0,
      reconnectAttempts: 0
    },
    'INTERNAL_BEI_ENGINE': {
      name: 'BEI/IDX Real-time Market Feed',
      type: 'REST_POLLING',
      status: 'CONNECTING',
      lastSuccessTimestamp: 0,
      reconnectAttempts: 0
    },
    'YAHOO_FINANCE_API': {
      name: 'Global Equities & Commodities (Yahoo Finance)',
      type: 'REST_POLLING',
      status: 'CONNECTING',
      lastSuccessTimestamp: 0,
      reconnectAttempts: 0
    },
    'MACRO_INTELLIGENCE_API': {
      name: 'SCS Macro & Central Bank Engine',
      type: 'REST_POLLING',
      status: 'CONNECTING',
      lastSuccessTimestamp: 0,
      reconnectAttempts: 0
    }
  };

  private ws: WebSocket | null = null;
  private wsReconnectTimer: any = null;
  private statusListeners: Set<SourceStatusListener> = new Set();
  private binanceTickerListeners: Set<BinanceTickerCallback> = new Set();
  private isDestroyed = false;

  private constructor() {
    this.initBinanceWebSocket();
  }

  public static getInstance(): DataSourceRegistry {
    if (!DataSourceRegistry.instance) {
      DataSourceRegistry.instance = new DataSourceRegistry();
    }
    return DataSourceRegistry.instance;
  }

  /**
   * Initializes real WebSocket connection to Binance for crypto real-time quotes.
   */
  private initBinanceWebSocket(): void {
    if (typeof window === 'undefined' || this.isDestroyed) return;

    try {
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }

      // Binance aggregated mini-ticker stream for all major USDT pairs
      const wsUrl = 'wss://stream.binance.com:9443/ws/!miniTicker@arr';
      this.updateSourceHealth('BINANCE_WS', 'CONNECTING');

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.updateSourceHealth('BINANCE_WS', 'REALTIME');
        if (this.sources['BINANCE_WS']) {
          this.sources['BINANCE_WS'].reconnectAttempts = 0;
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              if (item.s && item.s.endsWith('USDT')) {
                const sym = item.s;
                const price = parseFloat(item.c);
                const open = parseFloat(item.o);
                const high = parseFloat(item.h);
                const low = parseFloat(item.l);
                const volume = parseFloat(item.v);
                const change = price - open;
                const pctChange = open !== 0 ? (change / open) * 100 : 0;

                for (const listener of this.binanceTickerListeners) {
                  listener({
                    symbol: sym,
                    price,
                    change,
                    pctChange,
                    high,
                    low,
                    volume
                  });
                }
              }
            }
          }
          this.updateSourceHealth('BINANCE_WS', 'REALTIME');
        } catch (e) {
          // Ignore parse errors on individual frames
        }
      };

      this.ws.onerror = (err) => {
        this.updateSourceHealth('BINANCE_WS', 'CONNECTION_ERROR', 'WebSocket encountered network error');
      };

      this.ws.onclose = () => {
        if (!this.isDestroyed) {
          this.updateSourceHealth('BINANCE_WS', 'CONNECTION_ERROR', 'WebSocket disconnected, scheduling reconnect...');
          const currentAttempts = (this.sources['BINANCE_WS']?.reconnectAttempts || 0) + 1;
          if (this.sources['BINANCE_WS']) {
            this.sources['BINANCE_WS'].reconnectAttempts = currentAttempts;
          }
          const backoff = Math.min(30000, 2000 * Math.pow(1.5, Math.min(5, currentAttempts)));
          clearTimeout(this.wsReconnectTimer);
          this.wsReconnectTimer = setTimeout(() => this.initBinanceWebSocket(), backoff);
        }
      };
    } catch (e: any) {
      this.updateSourceHealth('BINANCE_WS', 'SOURCE_ERROR', e?.message || 'Failed to initialize WebSocket');
    }
  }

  public updateSourceHealth(sourceKey: string, status: TerminalDataStatus, errorMessage?: string): void {
    if (!this.sources[sourceKey]) {
      this.sources[sourceKey] = {
        name: sourceKey,
        type: 'REST_POLLING',
        status,
        lastSuccessTimestamp: status === 'REALTIME' ? Date.now() : 0,
        reconnectAttempts: 0
      };
    } else {
      this.sources[sourceKey].status = status;
      if (status === 'REALTIME' || status === 'DELAYED') {
        this.sources[sourceKey].lastSuccessTimestamp = Date.now();
      }
      if (errorMessage) {
        this.sources[sourceKey].lastErrorTimestamp = Date.now();
        this.sources[sourceKey].lastErrorMessage = errorMessage;
      }
    }

    this.notifyStatusListeners();
  }

  public getSourcesHealth(): Record<string, SourceHealth> {
    return { ...this.sources };
  }

  public onSourceStatusChange(listener: SourceStatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.getSourcesHealth());
    return () => this.statusListeners.delete(listener);
  }

  public onBinanceTicker(callback: BinanceTickerCallback): () => void {
    this.binanceTickerListeners.add(callback);
    return () => this.binanceTickerListeners.delete(callback);
  }

  private notifyStatusListeners(): void {
    const health = this.getSourcesHealth();
    for (const listener of this.statusListeners) {
      try {
        listener(health);
      } catch (err) {
        console.error('Error in status listener:', err);
      }
    }
  }

  public destroy(): void {
    this.isDestroyed = true;
    clearTimeout(this.wsReconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.statusListeners.clear();
    this.binanceTickerListeners.clear();
  }
}
