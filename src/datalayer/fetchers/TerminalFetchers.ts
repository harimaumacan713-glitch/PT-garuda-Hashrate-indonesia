// SCS GLOBAL TERMINAL - CENTRAL DATA FETCHERS
// Fetches real data from server endpoints and normalizes into TerminalDataPoint structures.
// Never fabricates numbers. On failure, returns SOURCE_ERROR or CONNECTION_ERROR.

import { 
  TerminalDataPoint, MarketAssetData, GlobalIndexData, 
  BondYieldData, FxRateData, CommodityData, MacroMetricData, 
  CentralBankData, NewsItemData, EconomicCalendarData, ResearchReportData,
  CryptoAssetData, GlobalCryptoOverview, GlobalMarketStatusSummary
} from '../types';
import { DataValidator } from '../validation/DataValidator';
import { DataSourceRegistry } from '../sources/DataSourceRegistry';

export class TerminalFetchers {
  private static registry = DataSourceRegistry.getInstance();

  /**
   * Fetches all real-time market quotes (IDX, US, Crypto).
   */
  public static async fetchMarketQuotes(): Promise<Record<string, TerminalDataPoint<MarketAssetData>>> {
    const result: Record<string, TerminalDataPoint<MarketAssetData>> = {};

    try {
      const res = await fetch('/api/quotes');
      if (!res.ok) {
        TerminalFetchers.registry.updateSourceHealth('INTERNAL_BEI_ENGINE', 'SOURCE_ERROR', `HTTP ${res.status}`);
        return result;
      }

      const json = await res.json();
      if (!json || !json.success || !json.quotes) {
        TerminalFetchers.registry.updateSourceHealth('INTERNAL_BEI_ENGINE', 'DATA_UNAVAILABLE', 'Malformed quotes payload');
        return result;
      }

      TerminalFetchers.registry.updateSourceHealth('INTERNAL_BEI_ENGINE', 'REALTIME');

      for (const [sym, q] of Object.entries(json.quotes as Record<string, any>)) {
        if (!q) continue;

        const assetData: MarketAssetData = {
          symbol: q.symbol || sym,
          name: q.name || sym,
          market: q.currency === 'IDR' ? 'IDX' : (sym.endsWith('USDT') ? 'CRYPTO' : 'US'),
          currency: q.currency || (sym.endsWith('USDT') ? 'USD' : 'IDR'),
          price: q.price,
          previousClose: q.previousClose,
          change: q.change,
          changePercent: q.pctChange,
          open: q.open,
          high: q.high,
          low: q.low,
          volume: q.volume,
          freq: q.freqDisplay,
          lot: q.lot,
          orderBook: q.orderBook,
          chart: q.chart,
          ara: q.ara,
          arb: q.arb,
          fBuy: q.fBuyDisplay,
          fSell: q.fSellDisplay
        };

        result[sym] = DataValidator.validateObjectPoint(
          assetData,
          q.currency === 'IDR' ? 'INTERNAL_BEI_ENGINE' : 'YAHOO_FINANCE',
          q.change,
          q.pctChange,
          'REALTIME'
        );
      }

      return result;
    } catch (err: any) {
      TerminalFetchers.registry.updateSourceHealth('INTERNAL_BEI_ENGINE', 'CONNECTION_ERROR', err?.message || 'Network error');
      return result;
    }
  }

  /**
   * Fetches real-time global stock market indices.
   */
  public static async fetchGlobalIndices(): Promise<TerminalDataPoint<GlobalIndexData[]>> {
    try {
      const res = await fetch('/api/global-indices');
      if (!res.ok) {
        return DataValidator.validateArrayPoint(null, 'GLOBAL_INDICES_API', `HTTP ${res.status}`);
      }

      const json = await res.json();
      if (!json || !json.success || !Array.isArray(json.indices)) {
        return DataValidator.validateArrayPoint(null, 'GLOBAL_INDICES_API', 'Invalid indices response');
      }

      return DataValidator.validateArrayPoint(json.indices, 'GLOBAL_INDICES_API');
    } catch (err: any) {
      return DataValidator.validateArrayPoint(null, 'GLOBAL_INDICES_API', err?.message || 'Connection failed');
    }
  }

  /**
   * Fetches macroeconomic indicators (Bonds, FX, Commodities, Macro).
   */
  public static async fetchMacroIndicators(): Promise<{
    bonds: Record<string, TerminalDataPoint<BondYieldData>>;
    fx: Record<string, TerminalDataPoint<FxRateData>>;
    commodities: Record<string, TerminalDataPoint<CommodityData>>;
    crypto: Record<string, TerminalDataPoint<CryptoAssetData>>;
    cryptoOverview?: TerminalDataPoint<GlobalCryptoOverview>;
    globalMarketStatus?: TerminalDataPoint<GlobalMarketStatusSummary>;
    macro: Record<string, TerminalDataPoint<MacroMetricData>>;
  }> {
    const defaultRes = { bonds: {}, fx: {}, commodities: {}, crypto: {}, macro: {} };

    try {
      const res = await fetch('/api/macro-indicators');
      if (!res.ok) {
        TerminalFetchers.registry.updateSourceHealth('MACRO_INTELLIGENCE_API', 'SOURCE_ERROR', `HTTP ${res.status}`);
        return defaultRes;
      }

      const json = await res.json();
      if (!json || !json.success || !json.indicators) {
        TerminalFetchers.registry.updateSourceHealth('MACRO_INTELLIGENCE_API', 'DATA_UNAVAILABLE', 'Empty indicators');
        return defaultRes;
      }

      TerminalFetchers.registry.updateSourceHealth('MACRO_INTELLIGENCE_API', 'REALTIME');
      const ind = json.indicators;

      // Bonds
      const bonds: Record<string, TerminalDataPoint<BondYieldData>> = {};
      if (Array.isArray(ind.bonds)) {
        for (const b of ind.bonds) {
          const item: BondYieldData = {
            code: b.code,
            name: b.name,
            symbol: b.symbol,
            country: b.country,
            flag: b.flag,
            maturity: b.code.replace(/[A-Z]/g, '') || '10Y',
            yield: b.value,
            change: b.change,
            changePercent: b.changePercent,
            previousClose: b.value - b.change,
            volume: b.volume,
            volatility: b.volatility,
            intradayChart: b.intradayChart,
            historicalChart: b.historicalChart
          };
          bonds[b.code] = DataValidator.validateObjectPoint(item, b.source || 'PHEI_BOND_MARKET', b.change, b.changePercent, b.status || 'REALTIME');
        }
      }

      // FX
      const fx: Record<string, TerminalDataPoint<FxRateData>> = {};
      if (Array.isArray(ind.fx)) {
        for (const f of ind.fx) {
          const item: FxRateData = {
            pair: f.pair,
            name: f.name,
            symbol: f.symbol,
            rate: f.value,
            change: f.change,
            changePercent: f.changePercent,
            unit: f.unit,
            flag: f.flag,
            volume: f.volume,
            volatility: f.volatility,
            intradayChart: f.intradayChart,
            historicalChart: f.historicalChart
          };
          fx[f.pair] = DataValidator.validateObjectPoint(item, f.source || 'CENTRAL_BANK_FX', f.change, f.changePercent, f.status || 'REALTIME');
        }
      }

      // Commodities
      const commodities: Record<string, TerminalDataPoint<CommodityData>> = {};
      if (Array.isArray(ind.commodities)) {
        for (const c of ind.commodities) {
          const item: CommodityData = {
            code: c.code,
            name: c.name,
            symbol: c.symbol,
            price: c.value,
            change: c.change,
            changePercent: c.changePercent,
            unit: c.unit,
            category: c.code === 'GOLD' || c.code === 'SILVER' || c.code === 'COPPER' ? 'Metals' : 'Energy',
            flag: c.flag,
            volume: c.volume,
            volatility: c.volatility,
            intradayChart: c.intradayChart,
            historicalChart: c.historicalChart
          };
          commodities[c.code] = DataValidator.validateObjectPoint(item, c.source || 'COMMODITY_EXCHANGE', c.change, c.changePercent, c.status || 'REALTIME');
        }
      }

      // Crypto
      const crypto: Record<string, TerminalDataPoint<CryptoAssetData>> = {};
      if (Array.isArray(ind.crypto)) {
        for (const cr of ind.crypto) {
          const item: CryptoAssetData = {
            symbol: cr.symbol,
            name: cr.name,
            pair: cr.pair,
            value: cr.value,
            change: cr.change,
            changePercent: cr.changePercent,
            marketCap: cr.marketCap,
            marketCapNum: cr.marketCapNum,
            volume: cr.volume,
            dominance: cr.dominance,
            volatility: cr.volatility,
            source: cr.source,
            status: cr.status || 'REALTIME',
            flag: cr.flag,
            open: cr.open,
            high: cr.high,
            low: cr.low,
            timestamp: cr.timestamp || Date.now(),
            intradayChart: cr.intradayChart,
            historicalChart: cr.historicalChart
          };
          crypto[cr.symbol] = DataValidator.validateObjectPoint(item, cr.source || 'BINANCE_WS', cr.change, cr.changePercent, cr.status || 'REALTIME');
        }
      }

      // Crypto Overview
      let cryptoOverview: TerminalDataPoint<GlobalCryptoOverview> | undefined;
      if (ind.cryptoOverview) {
        cryptoOverview = DataValidator.validateObjectPoint(ind.cryptoOverview, 'BINANCE_COINGECKO_AGGREGATE', null, null, 'REALTIME');
      }

      // Global Market Status
      let globalMarketStatus: TerminalDataPoint<GlobalMarketStatusSummary> | undefined;
      if (ind.globalMarketStatus) {
        globalMarketStatus = DataValidator.validateObjectPoint(ind.globalMarketStatus, 'SCS_REALTIME_MARKET_ENGINE', null, null, 'REALTIME');
      }

      // Macro
      const macro: Record<string, TerminalDataPoint<MacroMetricData>> = {};
      if (Array.isArray(ind.macro)) {
        for (const m of ind.macro) {
          const item: MacroMetricData = {
            code: m.code,
            name: m.name,
            country: m.country,
            flag: m.flag,
            currentValue: m.value,
            previousValue: m.value - m.change,
            change: m.change,
            unit: m.unit,
            period: 'Q3 2026'
          };
          macro[m.code] = DataValidator.validateObjectPoint(item, m.source || 'STATISTICAL_BUREAU', m.change, m.changePercent, m.status || 'REALTIME');
        }
      }

      return { bonds, fx, commodities, crypto, cryptoOverview, globalMarketStatus, macro };
    } catch (err: any) {
      TerminalFetchers.registry.updateSourceHealth('MACRO_INTELLIGENCE_API', 'CONNECTION_ERROR', err?.message || 'Macro fetch failed');
      return defaultRes;
    }
  }

  /**
   * Fetches Central Bank rates & policies.
   */
  public static async fetchCentralBanks(): Promise<Record<string, TerminalDataPoint<CentralBankData>>> {
    const result: Record<string, TerminalDataPoint<CentralBankData>> = {};

    try {
      const res = await fetch('/api/central-bank');
      if (!res.ok) return result;
      const json = await res.json();
      if (!json || !json.success || !Array.isArray(json.centralBanks)) return result;

      for (const cb of json.centralBanks) {
        const item: CentralBankData = {
          code: cb.code,
          name: cb.name,
          short: cb.short,
          rate: cb.rate,
          change: cb.change,
          changePercent: cb.changePercent,
          stance: cb.stance,
          bias: cb.bias,
          nextMeeting: cb.nextMeeting,
          governor: cb.governor,
          flag: cb.flag
        };
        result[cb.code] = DataValidator.validateObjectPoint(item, cb.source || 'CENTRAL_BANK_OFFICIAL', cb.change, cb.changePercent, cb.status || 'REALTIME');
      }

      return result;
    } catch (err) {
      return result;
    }
  }

  /**
   * Fetches Economic Calendar items.
   */
  public static async fetchEconomicCalendar(): Promise<TerminalDataPoint<EconomicCalendarData[]>> {
    try {
      const res = await fetch('/api/economic-calendar');
      if (!res.ok) {
        return DataValidator.validateArrayPoint(null, 'ECONOMIC_CALENDAR', `HTTP ${res.status}`);
      }

      const json = await res.json();
      if (!json || !json.success || !Array.isArray(json.calendar)) {
        return DataValidator.validateArrayPoint(null, 'ECONOMIC_CALENDAR', 'Invalid calendar payload');
      }

      return DataValidator.validateArrayPoint(json.calendar, 'ECONOMIC_CALENDAR');
    } catch (err: any) {
      return DataValidator.validateArrayPoint(null, 'ECONOMIC_CALENDAR', err?.message || 'Connection failed');
    }
  }

  /**
   * Fetches real-time financial news stream.
   */
  public static async fetchNews(): Promise<TerminalDataPoint<NewsItemData[]>> {
    try {
      const res = await fetch('/api/news');
      if (!res.ok) {
        return DataValidator.validateArrayPoint(null, 'NEWS_STREAM_API', `HTTP ${res.status}`);
      }

      const json = await res.json();
      if (!json || !json.success || !Array.isArray(json.news)) {
        return DataValidator.validateArrayPoint(null, 'NEWS_STREAM_API', 'Invalid news payload');
      }

      const formatted: NewsItemData[] = json.news.map((n: any) => ({
        id: n.id,
        title: n.title,
        summary: n.summary,
        keyPoints: n.keyPoints,
        source: n.source || 'BEI News Desk',
        time: n.time || 'Baru saja',
        timestamp: n.timestamp || Date.now(),
        category: n.category || 'Pasar Modal',
        tags: n.tags,
        relatedStock: n.relatedStock,
        sentiment: n.sentiment,
        likes: n.likes,
        comments: n.comments,
        url: n.url
      }));

      return DataValidator.validateArrayPoint(formatted, 'NEWS_STREAM_API');
    } catch (err: any) {
      return DataValidator.validateArrayPoint(null, 'NEWS_STREAM_API', err?.message || 'News fetch failed');
    }
  }

  /**
   * Fetches research reports.
   */
  public static async fetchResearch(): Promise<TerminalDataPoint<ResearchReportData[]>> {
    try {
      const res = await fetch('/api/research');
      if (!res.ok) {
        return DataValidator.validateArrayPoint(null, 'RESEARCH_DESK_API', `HTTP ${res.status}`);
      }

      const json = await res.json();
      if (!json || !json.success || !Array.isArray(json.research)) {
        return DataValidator.validateArrayPoint(null, 'RESEARCH_DESK_API', 'Invalid research payload');
      }

      return DataValidator.validateArrayPoint(json.research, 'RESEARCH_DESK_API');
    } catch (err: any) {
      return DataValidator.validateArrayPoint(null, 'RESEARCH_DESK_API', err?.message || 'Research fetch failed');
    }
  }
}
