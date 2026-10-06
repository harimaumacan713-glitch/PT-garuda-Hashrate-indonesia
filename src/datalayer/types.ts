// SCS GLOBAL TERMINAL - CENTRALIZED DATA LAYER TYPE DEFINITIONS
// Every data point strictly adheres to the required contract:
// - value
// - change
// - changePercent
// - timestamp
// - source
// - status

export type TerminalDataStatus = 
  | 'REALTIME' 
  | 'DELAYED' 
  | 'CONNECTING'
  | 'DATA_UNAVAILABLE' 
  | 'SOURCE_ERROR' 
  | 'CONNECTION_ERROR';

export type TerminalDataSource =
  | 'YAHOO_FINANCE'
  | 'BINANCE_WS'
  | 'BANK_INDONESIA'
  | 'PHEI_IDX'
  | 'BPS_INDONESIA'
  | 'FEDERAL_RESERVE'
  | 'ECB_EUROPA'
  | 'COMEX_NYMEX'
  | 'FIREBASE_RTDB'
  | 'INTERNAL_BEI_ENGINE'
  | 'UNKNOWN';

export interface TerminalDataPoint<T = number> {
  value: T | null;
  change: number | null;
  changePercent: number | null;
  timestamp: number;
  source: string;
  status: TerminalDataStatus;
  currency?: string;
  unit?: string;
  error?: string;
  previousClose?: number | null;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  volume?: string | number | null;
  raw?: any;
}

// 1. MARKET (IDX & US Stocks, Crypto assets)
export interface MarketAssetData {
  symbol: string;
  name: string;
  market: 'IDX' | 'US' | 'CRYPTO';
  currency: 'IDR' | 'USD';
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number | string;
  lot?: number | null;
  freq?: string;
  orderBook?: any;
  chart?: { time: string; value: number }[];
  ara?: number;
  arb?: number;
  fBuy?: string;
  fSell?: string;
}

// 2. GLOBAL (International Stock Market Indices)
export interface GlobalIndexData {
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
  volume: string;
  volatility?: string;
  status: 'OPEN' | 'CLOSED';
  sparkline: number[];
  intradayChart?: { time: string; value: number }[];
  historicalChart?: { date: string; value: number }[];
  source?: string;
  timestamp?: number;
}

// 3. BONDS (Sovereign & Treasury Yields)
export interface BondYieldData {
  code: string;
  name: string;
  symbol: string;
  country: string;
  flag: string;
  maturity: string;
  yield: number;
  change: number;
  changePercent: number;
  previousClose: number;
  volume?: string;
  volatility?: string;
  intradayChart?: { time: string; value: number }[];
  historicalChart?: { date: string; value: number }[];
}

// 4. FX (Foreign Exchange Rates)
export interface FxRateData {
  pair: string;
  name: string;
  symbol: string;
  rate: number;
  change: number;
  changePercent: number;
  unit: string;
  flag: string;
  volume?: string;
  volatility?: string;
  intradayChart?: { time: string; value: number }[];
  historicalChart?: { date: string; value: number }[];
}

// 5. COMMODITIES (Gold, Silver, Oil, Energy, Metals)
export interface CommodityData {
  code: string;
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  unit: string;
  category: 'Metals' | 'Energy' | 'Agriculture';
  flag: string;
  volume?: string;
  volatility?: string;
  intradayChart?: { time: string; value: number }[];
  historicalChart?: { date: string; value: number }[];
}

// 5b. CRYPTO (BTC, ETH, SOL, Market Cap, Volume, Dominance)
export interface CryptoAssetData {
  symbol: string;
  name: string;
  pair: string;
  value: number;
  change: number;
  changePercent: number;
  marketCap: string;
  marketCapNum?: number;
  volume: string;
  dominance?: number;
  volatility: string;
  source: string;
  status: TerminalDataStatus;
  flag: string;
  open: number;
  high: number;
  low: number;
  timestamp: number;
  intradayChart?: { time: string; value: number }[];
  historicalChart?: { date: string; value: number }[];
}

export interface GlobalCryptoOverview {
  totalMarketCap: string;
  total24hVolume: string;
  btcDominance: number;
  ethDominance: number;
  solDominance: number;
  othersDominance: number;
  timestamp: number;
  source: string;
  status: TerminalDataStatus;
}

// 5c. GLOBAL MARKET STATUS
export interface MarketCategoryStatus {
  category: 'EQUITIES' | 'BONDS' | 'FX' | 'COMMODITIES' | 'CRYPTO';
  status: string;
  badge: string;
  headline: string;
  subtext: string;
  timestamp: number;
  advancing?: number;
  declining?: number;
  avgChangePercent?: number;
  spreadBps?: number;
  us10yYield?: number;
  dxyValue?: number;
  dxyChangePercent?: number;
  goldPrice?: number;
  brentPrice?: number;
  btcPrice?: number;
  btcDominance?: number;
}

export interface GlobalMarketStatusSummary {
  equities: MarketCategoryStatus;
  bonds: MarketCategoryStatus;
  fx: MarketCategoryStatus;
  commodities: MarketCategoryStatus;
  crypto: MarketCategoryStatus;
}

// 6. MACRO (GDP, CPI, Trade Balance, Reserves)
export interface MacroMetricData {
  code: string;
  name: string;
  country: string;
  flag: string;
  currentValue: number;
  previousValue: number;
  change: number;
  unit: string;
  period: string;
  consensus?: number;
}

// 7. CENTRAL BANK (Interest Rate Decisions & Policy Stance)
export interface CentralBankData {
  code: string;
  name: string;
  short: string;
  rate: number;
  change: number;
  changePercent: number;
  stance: 'HAWKISH' | 'DOVISH' | 'NEUTRAL';
  bias: string;
  nextMeeting: string;
  governor: string;
  flag: string;
}

// 8. NEWS (Financial News Items)
export interface NewsItemData {
  id: string;
  title: string;
  summary: string;
  keyPoints?: string[];
  source: string;
  time: string;
  timestamp: number;
  category: string;
  tags?: string[];
  relatedStock?: string;
  sentiment?: 'bullish' | 'bearish' | 'neutral';
  likes?: number;
  comments?: number;
  url?: string;
}

// 9. ECONOMIC CALENDAR (Macro Releases & Events)
export interface EconomicCalendarData {
  id: string;
  event: string;
  country: string;
  flag: string;
  date: string;
  time: string;
  period: string;
  actual: string | number | null;
  forecast: string | number | null;
  previous: string | number | null;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'COMPLETED' | 'UPCOMING' | 'LIVE';
}

// 10. AI MACRO (Macro Intelligence & Cross-Asset Insights)
export interface AiMacroData {
  overallMarketRegime: 'RISK_ON' | 'RISK_OFF' | 'NEUTRAL_TRANSITION';
  confidenceScore: number; // 0 - 100
  sentimentSummary: string;
  keyMacroDriver: string;
  crossAssetImpacts: {
    assetClass: string;
    impact: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    reason: string;
  }[];
  policyRateOutlook: string;
  risksToWatch: string[];
}

// 11. WATCHLIST
export interface WatchlistItemData {
  symbol: string;
  market: 'IDX' | 'US' | 'CRYPTO';
  addedAt: number;
  targetBuy?: number;
  targetSell?: number;
  notes?: string;
}

// 12. PORTFOLIO
export interface PortfolioPositionData {
  symbol: string;
  market: 'IDX' | 'US' | 'CRYPTO';
  quantity: number;
  lot?: number | null;
  averagePrice: number;
  currentPrice: number;
  investedValue: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
}

// 13. RISK (Terminal Risk Metrics)
export interface PortfolioRiskData {
  portfolioBeta: number;
  sharpeRatio: number;
  var95Percent: number; // Value at Risk 95%
  maxDrawdownPercent: number;
  sectorConcentration: { sector: string; weight: number }[];
  liquidityRiskScore: 'LOW' | 'MEDIUM' | 'HIGH';
}

// 14. RESEARCH
export interface ResearchReportData {
  id: string;
  title: string;
  subtitle?: string;
  author: string;
  date: string;
  category: string;
  rating: string;
  targetPrice: string;
  relatedTicker: string;
  executiveSummary: string;
  investmentThesis: string[];
  keyMetrics?: Record<string, string>;
  likes?: number;
}

// 15. EDUCATION (Terminal Financial Academy)
export interface EducationModuleData {
  id: string;
  title: string;
  level: 'PEMULA' | 'MENENGAH' | 'MAHIR';
  category: 'Pasar Modal' | 'Analisis Teknikal' | 'Makroekonomi' | 'Manajemen Risiko';
  durationMin: number;
  description: string;
  readCount: string;
}
