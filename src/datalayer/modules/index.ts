// SCS GLOBAL TERMINAL - 15 MODULAR DOMAIN MODULES
// Clean facades connected directly to the Central Data Layer.

import { TerminalDataStore } from '../store/TerminalDataStore';
import { 
  MarketAssetData, GlobalIndexData, BondYieldData, 
  FxRateData, CommodityData, MacroMetricData, CentralBankData, 
  NewsItemData, EconomicCalendarData, AiMacroData, WatchlistItemData, 
  PortfolioPositionData, PortfolioRiskData, ResearchReportData, 
  EducationModuleData, TerminalDataPoint 
} from '../types';

const store = TerminalDataStore.getInstance();

// 1. MARKET
export const MarketModule = {
  getAll: (): Record<string, TerminalDataPoint<MarketAssetData>> => store.getState().market,
  getBySymbol: (symbol: string): TerminalDataPoint<MarketAssetData> | undefined => store.getState().market[symbol],
  getIDXStocks: (): MarketAssetData[] => {
    return Object.values(store.getState().market)
      .map(p => p.value)
      .filter((v): v is MarketAssetData => v !== null && v.market === 'IDX');
  },
  getCrypto: (): MarketAssetData[] => {
    return Object.values(store.getState().market)
      .map(p => p.value)
      .filter((v): v is MarketAssetData => v !== null && v.market === 'CRYPTO');
  },
  getUSStocks: (): MarketAssetData[] => {
    return Object.values(store.getState().market)
      .map(p => p.value)
      .filter((v): v is MarketAssetData => v !== null && v.market === 'US');
  }
};

// 2. GLOBAL
export const GlobalModule = {
  getIndices: (): TerminalDataPoint<GlobalIndexData[]> => store.getState().global,
  getByRegion: (region: string): GlobalIndexData[] => {
    const list = store.getState().global.value || [];
    if (region === 'All') return list;
    return list.filter(i => i.region === region);
  }
};

// 3. BONDS
export const BondsModule = {
  getAll: (): Record<string, TerminalDataPoint<BondYieldData>> => store.getState().bonds,
  getByCode: (code: string): TerminalDataPoint<BondYieldData> | undefined => store.getState().bonds[code],
  getYieldList: (): BondYieldData[] => {
    return Object.values(store.getState().bonds)
      .map(p => p.value)
      .filter((v): v is BondYieldData => v !== null);
  }
};

// 4. FX
export const FxModule = {
  getAll: (): Record<string, TerminalDataPoint<FxRateData>> => store.getState().fx,
  getByPair: (pair: string): TerminalDataPoint<FxRateData> | undefined => store.getState().fx[pair],
  getRateList: (): FxRateData[] => {
    return Object.values(store.getState().fx)
      .map(p => p.value)
      .filter((v): v is FxRateData => v !== null);
  }
};

// 5. COMMODITIES
export const CommoditiesModule = {
  getAll: (): Record<string, TerminalDataPoint<CommodityData>> => store.getState().commodities,
  getByCode: (code: string): TerminalDataPoint<CommodityData> | undefined => store.getState().commodities[code],
  getList: (): CommodityData[] => {
    return Object.values(store.getState().commodities)
      .map(p => p.value)
      .filter((v): v is CommodityData => v !== null);
  }
};

// 6. MACRO
export const MacroModule = {
  getAll: (): Record<string, TerminalDataPoint<MacroMetricData>> => store.getState().macro,
  getByCode: (code: string): TerminalDataPoint<MacroMetricData> | undefined => store.getState().macro[code],
  getList: (): MacroMetricData[] => {
    return Object.values(store.getState().macro)
      .map(p => p.value)
      .filter((v): v is MacroMetricData => v !== null);
  }
};

// 7. CENTRAL BANK
export const CentralBankModule = {
  getAll: (): Record<string, TerminalDataPoint<CentralBankData>> => store.getState().centralBank,
  getByCode: (code: string): TerminalDataPoint<CentralBankData> | undefined => store.getState().centralBank[code],
  getList: (): CentralBankData[] => {
    return Object.values(store.getState().centralBank)
      .map(p => p.value)
      .filter((v): v is CentralBankData => v !== null);
  }
};

// 8. NEWS
export const NewsModule = {
  getNews: (): TerminalDataPoint<NewsItemData[]> => store.getState().news,
  getByCategory: (category: string): NewsItemData[] => {
    const list = store.getState().news.value || [];
    if (!category || category === 'Semua') return list;
    return list.filter(n => n.category.toLowerCase().includes(category.toLowerCase()));
  }
};

// 9. ECONOMIC CALENDAR
export const EconomicCalendarModule = {
  getEvents: (): TerminalDataPoint<EconomicCalendarData[]> => store.getState().economicCalendar,
  getHighImpact: (): EconomicCalendarData[] => {
    const list = store.getState().economicCalendar.value || [];
    return list.filter(e => e.impact === 'HIGH');
  }
};

// 10. AI MACRO
export const AiMacroModule = {
  getAnalysis: (): TerminalDataPoint<AiMacroData> => store.getState().aiMacro
};

// 11. WATCHLIST
export const WatchlistModule = {
  getAll: (): Record<string, WatchlistItemData> => store.getState().watchlist,
  add: (item: WatchlistItemData): void => store.addToWatchlist(item),
  remove: (symbol: string): void => store.removeFromWatchlist(symbol)
};

// 12. PORTFOLIO
export const PortfolioModule = {
  getPositions: (): Record<string, PortfolioPositionData> => store.getState().portfolio,
  update: (positions: Record<string, PortfolioPositionData>): void => store.updatePortfolio(positions)
};

// 13. RISK
export const RiskModule = {
  getMetrics: (): TerminalDataPoint<PortfolioRiskData> => store.getState().risk
};

// 14. RESEARCH
export const ResearchModule = {
  getReports: (): TerminalDataPoint<ResearchReportData[]> => store.getState().research
};

// 15. EDUCATION
export const EducationModule = {
  getModules: (): TerminalDataPoint<EducationModuleData[]> => store.getState().education
};
