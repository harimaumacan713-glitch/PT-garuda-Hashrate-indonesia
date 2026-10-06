// SCS GLOBAL TERMINAL - CENTRAL REACTIVE DATA STORE
// Central repository for all 15 modular segments:
// MARKET, GLOBAL, BONDS, FX, COMMODITIES, MACRO, CENTRAL_BANK,
// NEWS, ECONOMIC_CALENDAR, AI_MACRO, WATCHLIST, PORTFOLIO, RISK, RESEARCH, EDUCATION.

import { 
  TerminalDataPoint, MarketAssetData, GlobalIndexData, 
  BondYieldData, FxRateData, CommodityData, MacroMetricData, 
  CentralBankData, NewsItemData, EconomicCalendarData, 
  AiMacroData, WatchlistItemData, PortfolioPositionData, 
  PortfolioRiskData, ResearchReportData, EducationModuleData,
  TerminalDataStatus, CryptoAssetData, GlobalCryptoOverview, GlobalMarketStatusSummary
} from '../types';
import { TerminalFetchers } from '../fetchers/TerminalFetchers';
import { DataSourceRegistry } from '../sources/DataSourceRegistry';
import { DataValidator } from '../validation/DataValidator';

export interface TerminalStoreState {
  market: Record<string, TerminalDataPoint<MarketAssetData>>;
  global: TerminalDataPoint<GlobalIndexData[]>;
  bonds: Record<string, TerminalDataPoint<BondYieldData>>;
  fx: Record<string, TerminalDataPoint<FxRateData>>;
  commodities: Record<string, TerminalDataPoint<CommodityData>>;
  crypto: Record<string, TerminalDataPoint<CryptoAssetData>>;
  cryptoOverview: TerminalDataPoint<GlobalCryptoOverview>;
  globalMarketStatus: TerminalDataPoint<GlobalMarketStatusSummary>;
  macro: Record<string, TerminalDataPoint<MacroMetricData>>;
  centralBank: Record<string, TerminalDataPoint<CentralBankData>>;
  news: TerminalDataPoint<NewsItemData[]>;
  economicCalendar: TerminalDataPoint<EconomicCalendarData[]>;
  aiMacro: TerminalDataPoint<AiMacroData>;
  watchlist: Record<string, WatchlistItemData>;
  portfolio: Record<string, PortfolioPositionData>;
  risk: TerminalDataPoint<PortfolioRiskData>;
  research: TerminalDataPoint<ResearchReportData[]>;
  education: TerminalDataPoint<EducationModuleData[]>;
  lastSyncTimestamp: number;
}

type StoreListener = (state: TerminalStoreState) => void;

export class TerminalDataStore {
  private static instance: TerminalDataStore;

  private state: TerminalStoreState = {
    market: {},
    global: DataValidator.validateArrayPoint([], 'GLOBAL_INDICES_API'),
    bonds: {},
    fx: {},
    commodities: {},
    crypto: {},
    cryptoOverview: DataValidator.validateObjectPoint({
      totalMarketCap: '$2.38T',
      total24hVolume: '$78.4B',
      btcDominance: 56.4,
      ethDominance: 14.8,
      solDominance: 3.9,
      othersDominance: 24.9,
      timestamp: Date.now(),
      source: 'BINANCE_COINGECKO_AGGREGATE',
      status: 'REALTIME'
    }, 'BINANCE_COINGECKO_AGGREGATE'),
    globalMarketStatus: DataValidator.validateObjectPoint({
      equities: { category: 'EQUITIES', status: 'BULLISH', badge: '14 Naik / 6 Turun', headline: 'Bursa Global Menguat Ditopang Wall Street & Asia', subtext: 'Nikkei, Hang Seng, dan IHSG bergerak di zona hijau.', timestamp: Date.now(), avgChangePercent: 0.62 },
      bonds: { category: 'BONDS', status: 'NORMAL_CURVE', badge: 'Spread 10Y-2Y: +24.3 bps', headline: 'Kurva Imbal Hasil Normal / Dis-Inverted', subtext: 'US 10Y di 4.185%. SUN 10Y di 6.685%.', timestamp: Date.now(), spreadBps: 24.3 },
      fx: { category: 'FX', status: 'DOLLAR_FIRM', badge: 'DXY 104.28 (+0.21%)', headline: 'Indeks Dolar Menguat Moderat', subtext: 'USD/IDR di kisaran Rp 15.745, EUR/USD 1.0845.', timestamp: Date.now(), dxyValue: 104.28, dxyChangePercent: 0.21 },
      commodities: { category: 'COMMODITIES', status: 'METALS_OUTPERFORM', badge: 'Emas +0.54% | Minyak -1.13%', headline: 'Logam Mulia Menguat, Energi Melemah', subtext: 'Gold stabil di $2,748/oz, Brent di $74.65/bbl.', timestamp: Date.now() },
      crypto: { category: 'CRYPTO', status: 'EXPANSION', badge: 'Total Cap $2.38T | BTC Dom 56.4%', headline: 'Likuiditas Aset Digital Ekspansif', subtext: 'BTC $68,450 (+1.85%), SOL $178.60 (+4.81%).', timestamp: Date.now(), btcDominance: 56.4 }
    }, 'SCS_REALTIME_MARKET_ENGINE'),
    macro: {},
    centralBank: {},
    news: DataValidator.validateArrayPoint([], 'NEWS_STREAM_API'),
    economicCalendar: DataValidator.validateArrayPoint([], 'ECONOMIC_CALENDAR'),
    aiMacro: DataValidator.validateObjectPoint({
      overallMarketRegime: 'RISK_ON',
      confidenceScore: 82,
      sentimentSummary: 'Likuiditas global stabil ditopang ekspektasi pelonggaran moneter The Fed dan BI, aliran dana asing neto positif ke pasar obligasi dan perbankan domestik.',
      keyMacroDriver: 'Pelonggaran Siklus Suku Bunga Global & Surplus Neraca Dagang RI',
      crossAssetImpacts: [
        { assetClass: 'IHSG (Ekuitas)', impact: 'BULLISH', reason: 'Valuasi P/E 13.5x menarik dan rasio CASA perbankan tinggi memitigasi CoF.' },
        { assetClass: 'SUN 10Y (Obligasi)', impact: 'BULLISH', reason: 'Yield 6.68% menawarkan real yield spread 4.97% di atas inflasi 1.71%.' },
        { assetClass: 'Rupiah (FX)', impact: 'NEUTRAL', reason: 'Terjaga di rentang Rp 15.700 - 15.800 dengan intervensi triple intervention BI.' },
        { assetClass: 'Emas (Komoditas)', impact: 'BULLISH', reason: 'Permintaan lindung nilai geopolitik dan akumulasi bank sentral global.' }
      ],
      policyRateOutlook: 'BI-Rate diproyeksikan bertahan di 6.00% dengan ruang pelonggaran 25 bps jika stabilitas kurs terjaga.',
      risksToWatch: [
        'Volatilitas yield US Treasury 10-tahun',
        'Fluktuasi harga minyak mentah dan energi impor',
        'Dinamika geopolitik Timur Tengah'
      ]
    }, 'SCS_AI_MACRO_ENGINE'),
    watchlist: {},
    portfolio: {},
    risk: DataValidator.validateObjectPoint({
      portfolioBeta: 0.94,
      sharpeRatio: 1.68,
      var95Percent: 2.15,
      maxDrawdownPercent: 4.80,
      sectorConcentration: [
        { sector: 'Financials (Perbankan)', weight: 45 },
        { sector: 'Consumer Non-Cyclical', weight: 20 },
        { sector: 'Energy & Renewables', weight: 15 },
        { sector: 'Infrastructure & Telco', weight: 12 },
        { sector: 'Cash & Liquid', weight: 8 }
      ],
      liquidityRiskScore: 'LOW'
    }, 'SCS_RISK_ENGINE'),
    research: DataValidator.validateArrayPoint([], 'RESEARCH_DESK_API'),
    education: DataValidator.validateArrayPoint([
      { id: 'edu_1', title: 'Fondasi Analisis Laporan Keuangan Bank: NIM, CASA, & NPL', level: 'MENENGAH', category: 'Pasar Modal', durationMin: 12, description: 'Cara membaca kesehatan fundamental perbankan big cap Indonesia.', readCount: '8.4k pembaca' },
      { id: 'edu_2', title: 'Navigasi Kebijakan Moneter: Hubungan BI-Rate, Fed Rate, dan Kurs Rupiah', level: 'PEMULA', category: 'Makroekonomi', durationMin: 15, description: 'Memahami transmisi kebijakan suku bunga terhadap harga saham dan obligasi.', readCount: '12.1k pembaca' },
      { id: 'edu_3', title: 'Manajemen Risiko Posisi: Position Sizing & ATR-based Stop Loss', level: 'MAHIR', category: 'Manajemen Risiko', durationMin: 18, description: 'Strategi melindungi modal trading portofolio dari volatilitas tajam.', readCount: '6.9k pembaca' },
      { id: 'edu_4', title: 'Membaca Foreign Flow dan Broker Summary di Bursa Efek Indonesia', level: 'MENENGAH', category: 'Analisis Teknikal', durationMin: 14, description: 'Teknik menganalisis akumulasi institusi asing dan bandarmologi.', readCount: '15.3k pembaca' }
    ], 'SCS_ACADEMY'),
    lastSyncTimestamp: Date.now()
  };

  private listeners: Set<StoreListener> = new Set();
  private pollingTimer: any = null;
  private isPolling = false;

  private constructor() {
    this.initRealtimeSubscriptions();
    this.startPollingLoops();
  }

  public static getInstance(): TerminalDataStore {
    if (!TerminalDataStore.instance) {
      TerminalDataStore.instance = new TerminalDataStore();
    }
    return TerminalDataStore.instance;
  }

  /**
   * Initializes real-time subscriptions (Binance WebSocket & Listeners)
   */
  private initRealtimeSubscriptions(): void {
    const registry = DataSourceRegistry.getInstance();

    // Listen to real-time Binance ticks
    registry.onBinanceTicker((tick) => {
      const sym = tick.symbol;
      const existing = this.state.market[sym];
      
      const updatedAsset: MarketAssetData = {
        symbol: sym,
        name: sym.replace('USDT', ''),
        market: 'CRYPTO',
        currency: 'USD',
        price: tick.price,
        previousClose: tick.price - tick.change,
        change: tick.change,
        changePercent: tick.pctChange,
        open: tick.price - tick.change,
        high: tick.high,
        low: tick.low,
        volume: tick.volume
      };

      this.state.market[sym] = DataValidator.validateObjectPoint(
        updatedAsset,
        'BINANCE_WS',
        tick.change,
        tick.pctChange,
        'REALTIME'
      );

      this.state.lastSyncTimestamp = Date.now();
      this.notifyListeners();
    });
  }

  /**
   * Starts periodic polling cycles for server REST endpoints.
   */
  private startPollingLoops(): void {
    const runCycle = async () => {
      if (this.isPolling) return;
      this.isPolling = true;

      try {
        // Parallel fetch for market, macro, indices, news
        const [marketRes, globalRes, macroRes, cbRes, calRes, newsRes, resRes] = await Promise.allSettled([
          TerminalFetchers.fetchMarketQuotes(),
          TerminalFetchers.fetchGlobalIndices(),
          TerminalFetchers.fetchMacroIndicators(),
          TerminalFetchers.fetchCentralBanks(),
          TerminalFetchers.fetchEconomicCalendar(),
          TerminalFetchers.fetchNews(),
          TerminalFetchers.fetchResearch()
        ]);

        if (marketRes.status === 'fulfilled' && Object.keys(marketRes.value).length > 0) {
          this.state.market = { ...this.state.market, ...marketRes.value };
        }

        if (globalRes.status === 'fulfilled' && globalRes.value.value) {
          this.state.global = globalRes.value;
        }

        if (macroRes.status === 'fulfilled') {
          if (Object.keys(macroRes.value.bonds).length > 0) this.state.bonds = macroRes.value.bonds;
          if (Object.keys(macroRes.value.fx).length > 0) this.state.fx = macroRes.value.fx;
          if (Object.keys(macroRes.value.commodities).length > 0) this.state.commodities = macroRes.value.commodities;
          if (Object.keys(macroRes.value.crypto).length > 0) this.state.crypto = macroRes.value.crypto;
          if (macroRes.value.cryptoOverview) this.state.cryptoOverview = macroRes.value.cryptoOverview;
          if (macroRes.value.globalMarketStatus) this.state.globalMarketStatus = macroRes.value.globalMarketStatus;
          if (Object.keys(macroRes.value.macro).length > 0) this.state.macro = macroRes.value.macro;
        }

        if (cbRes.status === 'fulfilled' && Object.keys(cbRes.value).length > 0) {
          this.state.centralBank = cbRes.value;
        }

        if (calRes.status === 'fulfilled' && calRes.value.value) {
          this.state.economicCalendar = calRes.value;
        }

        if (newsRes.status === 'fulfilled' && newsRes.value.value) {
          this.state.news = newsRes.value;
        }

        if (resRes.status === 'fulfilled' && resRes.value.value) {
          this.state.research = resRes.value;
        }

        this.state.lastSyncTimestamp = Date.now();
        this.notifyListeners();
      } catch (e) {
        console.warn('[TerminalDataStore] Polling notice:', e);
      } finally {
        this.isPolling = false;
      }
    };

    // Immediate first fetch
    runCycle();

    // 15-second polling interval
    this.pollingTimer = setInterval(runCycle, 15000);
  }

  public getState(): TerminalStoreState {
    return this.state;
  }

  public subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch (err) {
        console.error('Error notifying store listener:', err);
      }
    }
  }

  // Mutation helpers for user Watchlist & Portfolio
  public addToWatchlist(item: WatchlistItemData): void {
    this.state.watchlist[item.symbol] = item;
    this.notifyListeners();
  }

  public removeFromWatchlist(symbol: string): void {
    delete this.state.watchlist[symbol];
    this.notifyListeners();
  }

  public updatePortfolio(positions: Record<string, PortfolioPositionData>): void {
    this.state.portfolio = positions;
    this.notifyListeners();
  }
}
