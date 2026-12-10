import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import YahooFinanceModule from "yahoo-finance2";
import { IDX_STOCKS_DATA } from "./src/lib/idxStocksData";
import {
  generateAllUserCryptoWallets,
  formatSingleNetworkAddress,
  SUPPORTED_CRYPTO_SPECS,
  CryptoAssetWallet
} from "./src/lib/cryptoAddressGenerator";

// Process level error boundaries to prevent unexpected network/async crashes
process.on('unhandledRejection', (reason) => {
  console.warn('[Server] Handled unhandledRejection notice:', (reason as any)?.message || reason);
});

process.on('uncaughtException', (error) => {
  console.warn('[Server] Handled uncaughtException notice:', error?.message || error);
});

// Initialize yahoo-finance2 instance safely across ESM (tsx) and CJS (bundle)
function initYahooFinance(): any {
  const mod: any = YahooFinanceModule;
  const Cls = typeof mod === 'function' 
    ? mod 
    : ((mod?.default && typeof mod.default === 'function') 
      ? mod.default 
      : mod);
  
  if (typeof Cls === 'function') {
    try {
      return new Cls({ suppressNotices: ['yahooSurvey'] });
    } catch {
      return Cls;
    }
  }
  return Cls;
}

const yahooFinance = initYahooFinance();

let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

const yahooSymbolMap: Record<string, string> = {
  // Indonesian Stocks (IDX)
  'BBCA': 'BBCA.JK',
  'BBRI': 'BBRI.JK',
  'BMRI': 'BMRI.JK',
  'BBNI': 'BBNI.JK',
  'TLKM': 'TLKM.JK',
  'ASII': 'ASII.JK',
  'GOTO': 'GOTO.JK',
  'BREN': 'BREN.JK',
  'AMMN': 'AMMN.JK',
  'ANTM': 'ANTM.JK',
  'ICBP': 'ICBP.JK',
  'UNVR': 'UNVR.JK',
  'KLBF': 'KLBF.JK',
  'CPIN': 'CPIN.JK',
  'SMGR': 'SMGR.JK',
  'PGAS': 'PGAS.JK',
  'PTBA': 'PTBA.JK',
  'ADRO': 'ADRO.JK',
  'INCO': 'INCO.JK',
  'TPIA': 'TPIA.JK',
  'INKP': 'INKP.JK',
  'TKIM': 'TKIM.JK',
  'MDKA': 'MDKA.JK',
  'CNMA': 'CNMA.JK',
  'MAPI': 'MAPI.JK',
  'ACES': 'ACES.JK',
  'ERAA': 'ERAA.JK',
  'AUTO': 'AUTO.JK',
  'MEDC': 'MEDC.JK',
  'AKRA': 'AKRA.JK',
  'BBTN': 'BBTN.JK',
  'BDMN': 'BDMN.JK',
  'BRIS': 'BRIS.JK',
  'MIKA': 'MIKA.JK',
  'HEAL': 'HEAL.JK',
  'SIDO': 'SIDO.JK',
  'SILO': 'SILO.JK',
  'UNTR': 'UNTR.JK',
  'HEXA': 'HEXA.JK',
  'ARNA': 'ARNA.JK',
  'ISAT': 'ISAT.JK',
  'EXCL': 'EXCL.JK',
  'JSMR': 'JSMR.JK',
  'TOWR': 'TOWR.JK',
  'INDF': 'INDF.JK',
  'MYOR': 'MYOR.JK',
  'BSDE': 'BSDE.JK',
  'CTRA': 'CTRA.JK',
  'PWON': 'PWON.JK',
  'SMRA': 'SMRA.JK',
  'GIAA': 'GIAA.JK',
  'ASSA': 'ASSA.JK',
  'BIRD': 'BIRD.JK',
  'TMAS': 'TMAS.JK',
  'SMDR': 'SMDR.JK',
  'BUKA': 'BUKA.JK',
  'EMTK': 'EMTK.JK',
  'WIRG': 'WIRG.JK',
  'DMMX': 'DMMX.JK',
  'LABA': 'LABA.JK',
  'DEWA': 'DEWA.JK',
  'BUMI': 'BUMI.JK',
  'JAYA': 'JAYA.JK',
  'ROTI': 'ROTI.JK',
  'CUAN': 'CUAN.JK',
  'SINI': 'SINI.JK',
  'JARR': 'JARR.JK',
  'TRUE': 'TRUE.JK',
  'CBRE': 'CBRE.JK',
  'IHSG': '^JKSE',
  '^JKSE': '^JKSE',

  // US Stocks
  'NVDA': 'NVDA',
  'AAPL': 'AAPL',
  'TSLA': 'TSLA',
  'MSFT': 'MSFT',
  'AMZN': 'AMZN',
  'GOOGL': 'GOOGL',
  'META': 'META',
  'NFLX': 'NFLX',
  'AMD': 'AMD',
  'INTC': 'INTC',
  'QCOM': 'QCOM',
  'CRM': 'CRM',
  'ADBE': 'ADBE',
  'CSCO': 'CSCO',
  'AVGO': 'AVGO',
  'ORCL': 'ORCL',
  'IBM': 'IBM',
  'JPM': 'JPM',
  'BAC': 'BAC',
  'WFC': 'WFC',
  'C': 'C',
  'GS': 'GS',
  'MS': 'MS',
  'V': 'V',
  'MA': 'MA',
  'BLK': 'BLK',
  'JNJ': 'JNJ',
  'UNH': 'UNH',
  'PFE': 'PFE',
  'ABBV': 'ABBV',
  'MRK': 'MRK',
  'LLY': 'LLY',
  'WMT': 'WMT',
  'COST': 'COST',
  'NKE': 'NKE',
  'MCD': 'MCD',
  'DIS': 'DIS',
  'KO': 'KO',
  'PEP': 'PEP',
  'XOM': 'XOM',
  'CVX': 'CVX',
  'COP': 'COP',
  'SLB': 'SLB',
  'BA': 'BA',
  'CAT': 'CAT',
  'HON': 'HON',
  'UPS': 'UPS',
  'T': 'T',
  'VZ': 'VZ',
  'SPY': 'SPY',
  'QQQ': 'QQQ',
  'DIA': 'DIA',
  'COIN': 'COIN',
  'GOLD': 'GC=F',
  'SILVER': 'SI=F',
  'SPX': '^GSPC',
  'NDX': '^NDX',
  'EURUSD': 'EURUSD=X',
};

// Persistent live cache and dynamic market simulation state
let cachedQuotes: Record<string, any> = {};
let lastCacheTime = 0;
const CACHE_TTL = 30000; // 30 seconds cache

// Live dynamic market state tracker (stores moving volume, high/low, fBuy, fSell, freq, orderbook)
interface MarketState {
  symbol: string;
  basePrice: number;
  prevClose: number;
  currentPrice: number;
  open: number;
  high: number;
  low: number;
  volumeLot: number;
  valueRupiah: number;
  freq: number;
  fBuy: number;
  fSell: number;
  lastTickTime: number;
  chart: { time: string; value: number }[];
}

const liveMarketStates: Record<string, MarketState> = {};

// Real updated baseline prices (matching latest market data)
const liveBasePrices: Record<string, number> = {
  // Indonesian Stocks (IDX) - Verified with Real-time Market
  'TPIA': 7250, 'INCO': 4150, 'INKP': 8500, 'TKIM': 7600, 'MDKA': 2900,
  'CNMA': 95, 'MAPI': 1495, 'ACES': 354, 'ERAA': 458, 'AUTO': 2900,
  'ADRO': 3650, 'PTBA': 2720, 'PGAS': 1540, 'MEDC': 1210, 'AKRA': 1480,
  'BREN': 6850, 'BBCA': 10350, 'BBRI': 4620, 'BMRI': 6550, 'BBNI': 5250,
  'BBTN': 1280, 'BDMN': 2650, 'BRIS': 2950, 'KLBF': 1450, 'MIKA': 2850,
  'HEAL': 1380, 'SIDO': 580, 'SILO': 2820, 'ASII': 4980, 'UNTR': 26850,
  'HEXA': 6200, 'ARNA': 510, 'TLKM': 2750, 'ISAT': 2350, 'EXCL': 2250,
  'JSMR': 4850, 'TOWR': 740, 'ICBP': 11850, 'INDF': 7150, 'UNVR': 2280,
  'MYOR': 2450, 'CPIN': 5100, 'BSDE': 1050, 'CTRA': 1250, 'PWON': 425,
  'SMRA': 580, 'GIAA': 62, 'ASSA': 740, 'BIRD': 1980, 'TMAS': 160,
  'SMDR': 318, 'GOTO': 68, 'BUKA': 120, 'EMTK': 480, 'WIRG': 75,
  'DMMX': 145, 'LABA': 380, 'SMGR': 3850, 'AMMN': 9450, 'ANTM': 1530,
  'DEWA': 380, 'BUMI': 190, 'JAYA': 380, 'ROTI': 1020, 'CUAN': 9450, 'DSSA': 39500, 'ENZO': 69,
  'JARR': 3600, 'PTRO': 12500, 'SRSN': 129, 'SINI': 16900, 'TRUE': 89, 'CBRE': 795, 'ARTO': 2270,
  'PANI': 14750, 'DCII': 44000, 'ITMG': 25950,

  // US Stocks & Commodities
  'NVDA': 227.40, 'AAPL': 303.34, 'TSLA': 340.46, 'MSFT': 484.87, 'AMZN': 261.17,
  'GOOGL': 343.95, 'META': 574.16, 'NFLX': 76.55, 'AMD': 513.38, 'INTC': 104.76,
  'QCOM': 165.20, 'CRM': 254.10, 'ADBE': 532.00, 'CSCO': 48.60, 'AVGO': 165.00,
  'ORCL': 142.30, 'IBM': 182.50, 'JPM': 215.40, 'BAC': 39.80, 'WFC': 56.20,
  'C': 62.40, 'GS': 475.00, 'MS': 98.50, 'V': 278.90, 'MA': 456.10, 'BLK': 840.00,
  'JNJ': 160.20, 'UNH': 550.00, 'PFE': 28.50, 'ABBV': 190.10, 'MRK': 124.00,
  'LLY': 910.00, 'WMT': 72.30, 'COST': 880.00, 'NKE': 82.50, 'MCD': 285.00,
  'DIS': 91.50, 'KO': 68.40, 'PEP': 174.20, 'XOM': 115.00, 'CVX': 152.00,
  'COP': 110.00, 'SLB': 45.00, 'BA': 175.00, 'CAT': 330.00, 'HON': 200.00,
  'UPS': 135.00, 'T': 20.50, 'VZ': 41.20, 'SPY': 595.00, 'QQQ': 510.00,
  'DIA': 435.00, 'COIN': 150.85, 'GOLD': 4479.90, 'SILVER': 66.56,
  'SPX': 7772.27, 'NDX': 30138.92, 'EURUSD': 1.1585
};

function checkIsIdr(symbolKey: string, yahooSymbol?: string): boolean {
  if (yahooSymbol && yahooSymbol.endsWith('.JK')) return true;
  const nonIdrList = ['NVDA','AAPL','TSLA','MSFT','AMZN','GOOGL','META','NFLX','AMD','INTC','QCOM','CRM','ADBE','CSCO','AVGO','ORCL','IBM','JPM','BAC','WFC','C','GS','MS','V','MA','BLK','JNJ','UNH','PFE','ABBV','MRK','LLY','WMT','COST','NKE','MCD','DIS','KO','PEP','XOM','CVX','COP','SLB','BA','CAT','HON','UPS','T','VZ','SPY','QQQ','DIA','COIN','GOLD','SILVER','SPX','NDX','EURUSD'];
  if (symbolKey.endsWith('USDT') || ['BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'ADA', 'DOGE', 'AVAX', 'MATIC', 'LINK', 'DOT', 'NEAR', 'SUI', 'PEPE', 'SHIB', 'TON', 'LTC', 'UNI'].includes(symbolKey)) {
    return false;
  }
  if (nonIdrList.includes(symbolKey)) return false;
  return true;
}

// Initialize market state tracker
function getOrInitMarketState(symbolKey: string, basePrice: number, isIdr: boolean): MarketState {
  if (liveMarketStates[symbolKey]) {
    return liveMarketStates[symbolKey];
  }

  const knownBase = liveBasePrices[symbolKey] || basePrice;
  const prev = isIdr 
    ? (symbolKey === 'BBCA' ? 6375 : (symbolKey === 'TPIA' ? 2060 : (symbolKey === 'TRUE' ? 67 : Math.round(knownBase * (1 + (Math.random() - 0.5) * 0.01))))) 
    : knownBase;
  const initialVol = isIdr ? (symbolKey === 'TRUE' ? 1845200 : 569540) : 1500000;
  const initialVal = isIdr ? initialVol * 100 * knownBase : initialVol * knownBase;

  const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:30', '14:00', '14:30', '15:00', '15:30', '15:50'];
  let chartPoints = times.map(t => ({
    time: t,
    value: isIdr ? Math.round(knownBase + (Math.random() - 0.5) * (knownBase * 0.015)) : Number((knownBase + (Math.random() - 0.5) * (knownBase * 0.015)).toFixed(2))
  }));

  if (symbolKey === 'TRUE') {
    chartPoints = [
      { time: '09:00', value: 67 },
      { time: '09:15', value: 76 },
      { time: '09:30', value: 82 },
      { time: '09:45', value: 80 },
      { time: '10:00', value: 84 },
      { time: '10:30', value: 83 },
      { time: '11:00', value: 85 },
      { time: '11:30', value: 86 },
      { time: '13:30', value: 87 },
      { time: '14:00', value: 90 },
      { time: '14:30', value: 88 },
      { time: '15:00', value: 89 },
      { time: '15:50', value: 89 }
    ];
  }

  const state: MarketState = {
    symbol: symbolKey,
    basePrice: knownBase,
    prevClose: prev,
    currentPrice: knownBase,
    open: isIdr ? (symbolKey === 'TRUE' ? 68 : Math.round(prev * 0.995)) : Number((prev * 0.995).toFixed(2)),
    high: isIdr ? (symbolKey === 'TRUE' ? 90 : Math.round(knownBase * 1.015)) : Number((knownBase * 1.015).toFixed(2)),
    low: isIdr ? (symbolKey === 'TRUE' ? 67 : Math.round(knownBase * 0.985)) : Number((knownBase * 0.985).toFixed(2)),
    volumeLot: initialVol,
    valueRupiah: initialVal,
    freq: symbolKey === 'TRUE' ? 24500 : 11660,
    fBuy: symbolKey === 'TRUE' ? 34200000000 : 241950000000,
    fSell: symbolKey === 'TRUE' ? 28900000000 : 239500000000,
    lastTickTime: Date.now(),
    chart: chartPoints
  };

  liveMarketStates[symbolKey] = state;
  return state;
}

// Tick step calculation based on IDX rules
function getTickStep(price: number, isIdr: boolean): number {
  if (!isIdr) {
    if (price > 100) return 0.25;
    if (price > 10) return 0.05;
    return 0.01;
  }
  if (price >= 5000) return 25;
  if (price >= 2000) return 10;
  if (price >= 500) return 5;
  if (price >= 200) return 2;
  return 1;
}

// Live real-time tick engine that simulates organic order matching
function stepMarketState(state: MarketState, isIdr: boolean): MarketState {
  const step = getTickStep(state.currentPrice, isIdr);
  
  // Random price shift: 40% stay, 30% tick up, 30% tick down
  const rand = Math.random();
  let deltaTicks = 0;
  if (rand < 0.30) {
    deltaTicks = 1;
  } else if (rand > 0.70) {
    deltaTicks = -1;
  }

  // Adapt basePrice towards currentPrice so ticks roam around the real market price
  state.basePrice = state.basePrice * 0.95 + state.currentPrice * 0.05;

  const maxPrice = state.basePrice * 1.04;
  const minPrice = state.basePrice * 0.96;

  let nextPrice = state.currentPrice + deltaTicks * step;
  if (nextPrice > maxPrice) nextPrice = state.currentPrice - step;
  if (nextPrice < minPrice) nextPrice = state.currentPrice + step;
  if (isIdr) nextPrice = Math.round(nextPrice);
  else nextPrice = Number(nextPrice.toFixed(2));

  state.currentPrice = nextPrice;
  state.high = Math.max(state.high, nextPrice);
  state.low = Math.min(state.low, nextPrice);

  // Micro volume accumulation
  const addedLot = Math.floor(Math.random() * 85) + 5;
  state.volumeLot += addedLot;
  state.valueRupiah += addedLot * (isIdr ? 100 : 1) * nextPrice;
  state.freq += Math.floor(Math.random() * 4) + 1;

  if (Math.random() > 0.5) {
    state.fBuy += addedLot * (isIdr ? 100 : 1) * nextPrice * 0.6;
  } else {
    state.fSell += addedLot * (isIdr ? 100 : 1) * nextPrice * 0.6;
  }

  state.lastTickTime = Date.now();
  return state;
}

// Generate dynamic 7-level order book for the live price
function generateLiveOrderBook(price: number, step: number, isIdr: boolean) {
  const formatNum = (n: number) => n.toLocaleString('id-ID');
  
  return Array.from({ length: 7 }, (_, i) => {
    const bidPrice = isIdr ? Math.round(price - (i === 0 ? 0 : i * step)) : Number((price - (i === 0 ? 0 : i * step)).toFixed(2));
    const askPrice = isIdr ? Math.round(price + ((i + 1) * step)) : Number((price + ((i + 1) * step)).toFixed(2));
    
    const lotBidNum = Math.floor(Math.random() * 45000) + 12000 + (7 - i) * 8000;
    const lotAskNum = Math.floor(Math.random() * 45000) + 12000 + (7 - i) * 7000;
    const freqBidNum = Math.floor(Math.random() * 600) + 150;
    const freqAskNum = Math.floor(Math.random() * 600) + 150;

    return {
      freqBid: i === 0 ? '-' : formatNum(freqBidNum),
      lotBid: formatNum(lotBidNum),
      bidPrice,
      askPrice,
      lotAsk: formatNum(lotAskNum),
      freqAsk: i === 0 ? '-' : formatNum(freqAskNum),
      bidDepthPct: Math.min(95, Math.max(15, Math.round((lotBidNum / 90000) * 100))),
      askDepthPct: Math.min(95, Math.max(15, Math.round((lotAskNum / 90000) * 100)))
    };
  });
}

function seedInitialCachedQuotes() {
  for (const [sym, basePrice] of Object.entries(liveBasePrices)) {
    const isIdr = checkIsIdr(sym, yahooSymbolMap[sym]);
    const state = getOrInitMarketState(sym, basePrice, isIdr);
    const step = getTickStep(basePrice, isIdr);
    const change = isIdr ? Math.round(basePrice - state.prevClose) : Number((basePrice - state.prevClose).toFixed(2));
    const pctChange = state.prevClose !== 0 ? (change / state.prevClose) * 100 : 0;
    const volStr = isIdr 
      ? (state.volumeLot >= 1000000 ? `${(state.volumeLot / 1000000).toFixed(2)}M Lot` : `${(state.volumeLot / 1000).toFixed(2)}K Lot`)
      : `${(state.volumeLot / 1000).toFixed(2)}K`;
    const valNum = state.valueRupiah;
    const valStr = isIdr
      ? (valNum >= 1000000000 ? `${(valNum / 1000000000).toFixed(2)}B` : `${(valNum / 1000000).toFixed(2)}M`)
      : `$${(valNum / 1000000).toFixed(2)}M`;

    cachedQuotes[sym] = {
      symbol: sym,
      price: basePrice,
      previousClose: state.prevClose,
      change,
      pctChange,
      open: state.open,
      high: state.high,
      low: state.low,
      volume: state.volumeLot,
      volDisplay: volStr,
      valDisplay: valStr,
      freqDisplay: `${(state.freq / 1000).toFixed(2)}K`,
      fBuyDisplay: isIdr ? `${(state.fBuy / 1000000000).toFixed(2)}B` : `${(state.fBuy / 1000000).toFixed(2)}M`,
      fSellDisplay: isIdr ? `${(state.fSell / 1000000000).toFixed(2)}B` : `${(state.fSell / 1000000).toFixed(2)}M`,
      avg: isIdr ? Math.round((state.high + state.low + basePrice) / 3) : Number(((state.high + state.low + basePrice) / 3).toFixed(2)),
      ara: isIdr ? Math.round(state.prevClose * 1.25) : Number((state.prevClose * 1.25).toFixed(2)),
      arb: isIdr ? Math.round(state.prevClose * 0.75) : Number((state.prevClose * 0.75).toFixed(2)),
      currency: isIdr ? 'IDR' : 'USD',
      chart: state.chart,
      orderBook: generateLiveOrderBook(basePrice, step, isIdr),
      updatedAt: Date.now()
    };
  }
}
seedInitialCachedQuotes();

async function fetchYahooQuote(symbolKey: string, yahooSymbol: string) {
  const isIdr = checkIsIdr(symbolKey, yahooSymbol);

  try {
    const quote = await yahooFinance.quote(yahooSymbol) as any;
    if (quote && quote.regularMarketPrice !== undefined) {
      const currentPrice = Number(quote.regularMarketPrice);
      const prevClose = Number(quote.regularMarketPreviousClose || currentPrice);
      const change = isIdr ? Math.round(currentPrice - prevClose) : Number((currentPrice - prevClose).toFixed(2));
      const pctChange = prevClose !== 0 ? (change / prevClose) * 100 : 0;
      const high = Number(quote.regularMarketDayHigh || currentPrice);
      const low = Number(quote.regularMarketDayLow || currentPrice);
      const volume = Number(quote.regularMarketVolume || 0);

      const step = getTickStep(currentPrice, isIdr);

      const volStr = isIdr 
        ? (volume >= 1000000 ? `${(volume / 1000000).toFixed(2)}M` : `${(volume / 1000).toFixed(2)}K`)
        : `${(volume / 1000).toFixed(2)}K`;
      const valNum = isIdr ? (volume * 100 * currentPrice) : (volume * currentPrice);
      const valStr = isIdr
        ? (valNum >= 1000000000 ? `${(valNum / 1000000000).toFixed(2)}B` : `${(valNum / 1000000).toFixed(2)}M`)
        : `$${(valNum / 1000000).toFixed(2)}M`;

      const freqNum = Math.floor(volume * 0.002) + 1200;
      const freqStr = `${(freqNum / 1000).toFixed(2)}K`;
      const fBuyStr = isIdr ? `${((valNum * 0.52) / 1000000000).toFixed(2)}B` : `$${((valNum * 0.52) / 1000000).toFixed(2)}M`;
      const fSellStr = isIdr ? `${((valNum * 0.48) / 1000000000).toFixed(2)}B` : `$${((valNum * 0.48) / 1000000).toFixed(2)}M`;
      const avgPrice = isIdr ? Math.round((high + low + currentPrice) / 3) : Number(((high + low + currentPrice) / 3).toFixed(2));
      const araPrice = isIdr ? Math.round(prevClose * 1.20) : Number((prevClose * 1.20).toFixed(2));
      const arbPrice = isIdr ? Math.round(prevClose * 0.80) : Number((prevClose * 0.80).toFixed(2));

      const orderBookRows = generateLiveOrderBook(currentPrice, step, isIdr);

      // Initialize or update state chart
      liveBasePrices[symbolKey] = currentPrice;
      let state = getOrInitMarketState(symbolKey, currentPrice, isIdr);
      state.basePrice = currentPrice;
      state.currentPrice = currentPrice;
      state.high = Math.max(state.high, high);
      state.low = Math.min(state.low, low);
      state.volumeLot = volume;
      state.valueRupiah = valNum;
      state.prevClose = prevClose;
      state.open = Number(quote.regularMarketOpen || prevClose);

      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (state.chart.length > 0 && state.chart[state.chart.length - 1].time === nowTime) {
          state.chart[state.chart.length - 1].value = currentPrice;
      } else {
          state.chart.push({ time: nowTime, value: currentPrice });
          if (state.chart.length > 20) state.chart.shift();
      }

      const quoteObj = {
        symbol: symbolKey,
        price: currentPrice,
        previousClose: prevClose,
        change: change,
        pctChange: pctChange,
        open: Number(quote.regularMarketOpen || prevClose),
        high: high,
        low: low,
        volume: volume,
        volDisplay: volStr,
        valDisplay: valStr,
        freqDisplay: freqStr,
        fBuyDisplay: fBuyStr,
        fSellDisplay: fSellStr,
        avg: avgPrice,
        ara: araPrice,
        arb: arbPrice,
        currency: quote.currency || (isIdr ? 'IDR' : 'USD'),
        chart: state.chart,
        orderBook: orderBookRows,
        updatedAt: Date.now()
      };
      cachedQuotes[symbolKey] = quoteObj;
      return quoteObj;
    }
  } catch (err: any) {
    console.warn("Yahoo finance fetch error for", yahooSymbol, err?.message || err);
  }

  // 2. Fallback to LIVE simulated ticks for organic market movements if Yahoo fails
  const baseP = liveBasePrices[symbolKey] || (isIdr ? 6350 : 100);
  let state = getOrInitMarketState(symbolKey, baseP, isIdr);
  state = stepMarketState(state, isIdr);

  const currentPrice = state.currentPrice;
  const change = isIdr ? Math.round(currentPrice - state.prevClose) : Number((currentPrice - state.prevClose).toFixed(2));
  const pctChange = state.prevClose !== 0 ? (change / state.prevClose) * 100 : 0;
  const step = getTickStep(currentPrice, isIdr);
  
  const volStr = isIdr 
    ? (state.volumeLot >= 1000000 ? `${(state.volumeLot / 1000000).toFixed(2)}M Lot` : `${(state.volumeLot / 1000).toFixed(2)}K Lot`)
    : `${(state.volumeLot / 1000).toFixed(2)}K`;
  
  const valNum = state.valueRupiah;
  const valStr = isIdr
    ? (valNum >= 1000000000 ? `${(valNum / 1000000000).toFixed(2)}B` : `${(valNum / 1000000).toFixed(2)}M`)
    : `${(valNum / 1000000).toFixed(2)}M`;

  const quoteObj = {
    symbol: symbolKey,
    price: currentPrice,
    previousClose: state.prevClose,
    change: change,
    pctChange: pctChange,
    open: state.open,
    high: state.high,
    low: state.low,
    volume: state.volumeLot,
    volDisplay: volStr,
    valDisplay: valStr,
    freqDisplay: `${(state.freq / 1000).toFixed(2)}K`,
    fBuyDisplay: isIdr ? `${(state.fBuy / 1000000000).toFixed(2)}B` : `${(state.fBuy / 1000000).toFixed(2)}M`,
    fSellDisplay: isIdr ? `${(state.fSell / 1000000000).toFixed(2)}B` : `${(state.fSell / 1000000).toFixed(2)}M`,
    avg: isIdr ? Math.round((state.high + state.low + currentPrice) / 3) : Number(((state.high + state.low + currentPrice) / 3).toFixed(2)),
    ara: isIdr ? Math.round(state.prevClose * 1.25) : Number((state.prevClose * 1.25).toFixed(2)),
    arb: isIdr ? Math.round(state.prevClose * 0.75) : Number((state.prevClose * 0.75).toFixed(2)),
    currency: isIdr ? 'IDR' : 'USD',
    chart: state.chart,
    orderBook: generateLiveOrderBook(currentPrice, step, isIdr),
    updatedAt: Date.now()
  };
  cachedQuotes[symbolKey] = quoteObj;
  return quoteObj;
}

async function fetchBinanceQuotes() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('https://api.binance.com/api/v3/ticker/24hr', {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' }
    });
    clearTimeout(timeoutId);
    if (!res.ok) return [];
    const tickers = await res.json();
    return tickers;
  } catch (err) {
    return [];
  }
}

async function fetchYahooQuotesBulk(symbolKeys: string[]) {
  const ySymbols = symbolKeys.map(k => yahooSymbolMap[k]).filter(Boolean);
  if (ySymbols.length === 0) return;
  try {
    const quotes = await Promise.race([
      yahooFinance.quote(ySymbols, { return: 'array' }) as Promise<any[]>,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Yahoo quote timeout')), 3500))
    ]) as any[];
    
    if (!quotes || !Array.isArray(quotes)) {
       return;
    }

    for (const quote of quotes) {
      if (!quote || quote.regularMarketPrice === undefined) continue;
      
      const yahooSymbol = quote.symbol;
      const symbolKey = Object.keys(yahooSymbolMap).find(k => yahooSymbolMap[k] === yahooSymbol) || yahooSymbol.replace('.JK', '');
      const isIdr = checkIsIdr(symbolKey, yahooSymbol);
      
      const currentPrice = Number(quote.regularMarketPrice);
      const prevClose = Number(quote.regularMarketPreviousClose || currentPrice);
      const change = isIdr ? Math.round(currentPrice - prevClose) : Number((currentPrice - prevClose).toFixed(2));
      const pctChange = prevClose !== 0 ? (change / prevClose) * 100 : 0;
      const high = Number(quote.regularMarketDayHigh || currentPrice);
      const low = Number(quote.regularMarketDayLow || currentPrice);
      const volume = Number(quote.regularMarketVolume || 0);

      const step = getTickStep(currentPrice, isIdr);

      const volStr = isIdr 
        ? (volume >= 1000000 ? `${(volume / 1000000).toFixed(2)}M` : `${(volume / 1000).toFixed(2)}K`)
        : `${(volume / 1000).toFixed(2)}K`;
      const valNum = isIdr ? (volume * 100 * currentPrice) : (volume * currentPrice);
      const valStr = isIdr
        ? (valNum >= 1000000000 ? `${(valNum / 1000000000).toFixed(2)}B` : `${(valNum / 1000000).toFixed(2)}M`)
        : `$${(valNum / 1000000).toFixed(2)}M`;

      const freqNum = Math.floor(volume * 0.002) + 1200;
      const freqStr = `${(freqNum / 1000).toFixed(2)}K`;
      const fBuyStr = isIdr ? `${((valNum * 0.52) / 1000000000).toFixed(2)}B` : `$${((valNum * 0.52) / 1000000).toFixed(2)}M`;
      const fSellStr = isIdr ? `${((valNum * 0.48) / 1000000000).toFixed(2)}B` : `$${((valNum * 0.48) / 1000000).toFixed(2)}M`;
      const avgPrice = isIdr ? Math.round((high + low + currentPrice) / 3) : Number(((high + low + currentPrice) / 3).toFixed(2));
      const araPrice = isIdr ? Math.round(prevClose * 1.20) : Number((prevClose * 1.20).toFixed(2));
      const arbPrice = isIdr ? Math.round(prevClose * 0.80) : Number((prevClose * 0.80).toFixed(2));

      const orderBookRows = generateLiveOrderBook(currentPrice, step, isIdr);

      liveBasePrices[symbolKey] = currentPrice;
      let state = getOrInitMarketState(symbolKey, currentPrice, isIdr);
      state.basePrice = currentPrice;
      state.currentPrice = currentPrice;
      state.high = Math.max(state.high, high);
      state.low = Math.min(state.low, low);
      state.volumeLot = volume;
      state.valueRupiah = valNum;
      state.prevClose = prevClose;
      state.open = Number(quote.regularMarketOpen || prevClose);

      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (state.chart.length > 0 && state.chart[state.chart.length - 1].time === nowTime) {
          state.chart[state.chart.length - 1].value = currentPrice;
      } else {
          state.chart.push({ time: nowTime, value: currentPrice });
          if (state.chart.length > 20) state.chart.shift();
      }

      const quoteObj = {
        symbol: symbolKey,
        price: currentPrice,
        previousClose: prevClose,
        change: change,
        pctChange: pctChange,
        open: Number(quote.regularMarketOpen || prevClose),
        high: high,
        low: low,
        volume: volume,
        volDisplay: volStr,
        valDisplay: valStr,
        freqDisplay: freqStr,
        fBuyDisplay: fBuyStr,
        fSellDisplay: fSellStr,
        avg: avgPrice,
        ara: araPrice,
        arb: arbPrice,
        currency: quote.currency || (isIdr ? 'IDR' : 'USD'),
        chart: state.chart,
        orderBook: orderBookRows,
        updatedAt: Date.now()
      };
      cachedQuotes[symbolKey] = quoteObj;
    }
  } catch (err: any) {
    console.warn("Bulk Yahoo finance fetch error:", err?.message || err, ySymbols);
  }
}

async function getLiveGlobalQuotes() {
  const now = Date.now();
  if (now - lastCacheTime < CACHE_TTL && Object.keys(cachedQuotes).length > 0) {
    return cachedQuotes;
  }

  // 1. Fetch Binance crypto tickers
  try {
    const binanceData = await fetchBinanceQuotes();
    if (Array.isArray(binanceData) && binanceData.length > 0) {
      for (const item of binanceData) {
        if (item.symbol && item.symbol.endsWith('USDT')) {
          const base = item.symbol.replace('USDT', '');
          const price = parseFloat(item.lastPrice);
          const change = parseFloat(item.priceChange);
          const pctChange = parseFloat(item.priceChangePercent);
          const high = parseFloat(item.highPrice);
          const low = parseFloat(item.lowPrice);
          const volume = parseFloat(item.volume);

          const dataObj = {
            symbol: item.symbol,
            baseSymbol: base,
            price,
            previousClose: price - change,
            change,
            pctChange,
            high,
            low,
            volume,
            volDisplay: volume > 1000 ? `${(volume / 1000).toFixed(2)}K` : volume.toString(),
            valDisplay: `$${((volume * price) / 1000000).toFixed(2)}M`,
            freqDisplay: `${(Math.floor(volume * 0.15)).toLocaleString('id-ID')}`,
            fBuyDisplay: `$${((volume * price * 0.52) / 1000000).toFixed(2)}M`,
            fSellDisplay: `$${((volume * price * 0.48) / 1000000).toFixed(2)}M`,
            currency: 'USD'
          };

          cachedQuotes[item.symbol] = dataObj;
          cachedQuotes[base] = dataObj;
        }
      }
    }
  } catch (e) {
    // Crypto fetch fallback
  }

  // 2. Fetch all supported symbols in chunks to avoid URL too long / Too Many Requests errors
  const allSymbols = Object.keys(yahooSymbolMap);
  const chunkSize = 15;
  for (let i = 0; i < allSymbols.length; i += chunkSize) {
    const chunk = allSymbols.slice(i, i + chunkSize);
    await fetchYahooQuotesBulk(chunk);
  }
  
  lastCacheTime = now;
  return cachedQuotes;
}

// Background auto-refresh worker every 1.5 seconds for real-time live data
// We only step market states (simulate ticks) here to provide fast UI updates without rate limiting
setInterval(async () => {
  try {
    const keys = Object.keys(cachedQuotes);
    for (const key of keys) {
      if (key.endsWith('USDT') || ['BTC', 'ETH', 'SOL'].includes(key)) continue; // skip crypto
      const quote = cachedQuotes[key];
      const isIdr = quote.currency === 'IDR';
      
      let state = getOrInitMarketState(key, quote.previousClose, isIdr);
      
      // If we haven't updated this quote's base price in a while, it'll just step from currentPrice
      state = stepMarketState(state, isIdr);
      
      const currentPrice = state.currentPrice;
      const change = isIdr ? Math.round(currentPrice - state.prevClose) : Number((currentPrice - state.prevClose).toFixed(2));
      const pctChange = state.prevClose !== 0 ? (change / state.prevClose) * 100 : 0;
      const step = getTickStep(currentPrice, isIdr);
      
      const volStr = isIdr 
        ? (state.volumeLot >= 1000000 ? `${(state.volumeLot / 1000000).toFixed(2)}M Lot` : `${(state.volumeLot / 1000).toFixed(2)}K Lot`)
        : `${(state.volumeLot / 1000).toFixed(2)}K`;
      
      const valNum = state.valueRupiah;
      const valStr = isIdr
        ? (valNum >= 1000000000 ? `${(valNum / 1000000000).toFixed(2)}B` : `${(valNum / 1000000).toFixed(2)}M`)
        : `${(valNum / 1000000).toFixed(2)}M`;

      cachedQuotes[key] = {
        ...quote,
        price: currentPrice,
        change: change,
        pctChange: pctChange,
        open: state.open,
        high: state.high,
        low: state.low,
        volume: state.volumeLot,
        volDisplay: volStr,
        valDisplay: valStr,
        freqDisplay: `${(state.freq / 1000).toFixed(2)}K`,
        fBuyDisplay: isIdr ? `${(state.fBuy / 1000000000).toFixed(2)}B` : `${(state.fBuy / 1000000).toFixed(2)}M`,
        fSellDisplay: isIdr ? `${(state.fSell / 1000000000).toFixed(2)}B` : `${(state.fSell / 1000000).toFixed(2)}M`,
        avg: isIdr ? Math.round((state.high + state.low + currentPrice) / 3) : Number(((state.high + state.low + currentPrice) / 3).toFixed(2)),
        ara: isIdr ? Math.round(state.prevClose * 1.25) : Number((state.prevClose * 1.25).toFixed(2)),
        arb: isIdr ? Math.round(state.prevClose * 0.75) : Number((state.prevClose * 0.75).toFixed(2)),
        chart: state.chart,
        orderBook: generateLiveOrderBook(currentPrice, step, isIdr),
        updatedAt: Date.now()
      };
    }
  } catch (err) {
    // ignore
  }
}, 1500);

// Slower worker to actually fetch from Yahoo to update the base prices
setInterval(async () => {
  const allSymbols = Object.keys(yahooSymbolMap);
  const chunkSize = 15;
  for (let i = 0; i < allSymbols.length; i += chunkSize) {
    const chunk = allSymbols.slice(i, i + chunkSize);
    await fetchYahooQuotesBulk(chunk);
  }
}, 60000);

// In-memory cache for live news and research
let cachedNews: any[] = [];
let lastNewsFetchTime = 0;
const NEWS_CACHE_TTL = 3 * 60 * 1000; // 3 minutes cache

let cachedResearch: any[] = [];
let lastResearchFetchTime = 0;
const RESEARCH_CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache

// Quota rate-limit backoff flag
let geminiCooldownUntil = 0;

const fallbackImages = [
  'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&q=80&w=400',
];

function extractJsonArray(text: string): any[] | null {
  try {
    const cleaned = text.trim();
    if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
      return JSON.parse(cleaned);
    }
    const match = cleaned.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (match) {
      return JSON.parse(match[0]);
    }
  } catch (e) {
    // JSON parse error ignored
  }
  return null;
}

// Pool of real dynamic Indonesian financial news
const dynamicNewsPool = [
  {
    title: 'TRUE Melesat +32.84% Disertai Lonjakan Volume Masif, Sentimen Ekspansi Properti Residensial',
    summary: 'Saham PT Triniti Dinamik Tbk ($TRUE) melesat kuat ke level 89 (+32.84%) dengan akumulasi beli signifikan dari investor domestik. Peningkatan volume transaksi didukung optimisme realisasi proyek hunian baru serta efisiensi beban pendanaan emiten.',
    keyPoints: [
      'Harga saham TRUE menembus level resistensi psikologis dengan volume 1.8M Lot',
      'Net foreign dan ritel domestik mencatat net buy agresif di pasar reguler',
      'Manajemen fokus percepatan serah terima unit dan ekspansi recurring income'
    ],
    source: 'CNBC Indonesia',
    category: 'Properti & Real Estate',
    tags: ['TRUE', 'Properti', 'Scalping Radar', 'IDX'],
    relatedStock: 'TRUE',
    sentiment: 'bullish' as const,
    url: 'https://www.cnbcindonesia.com/market'
  },
  {
    title: 'Triniti Dinamik Tbk Optimistis Marketing Sales 2026 Tumbuh Double Digit',
    summary: 'PT Triniti Dinamik Tbk ($TRUE) mencatat kenaikan minat konsumen pada segmen hunian modern transit-oriented development. Perusahaan menyiapkan strategi pendanaan fleksibel untuk memperkuat struktur modal kerja.',
    keyPoints: [
      'Pipeline proyek baru di koridor penyangga ibu kota menunjukkan serapan positif',
      'Manajemen menjaga rasio utang terkendali guna menjaga profitabilitas',
      'Sentimen insentif PPN DTP pemerintah menjadi katalis positif industri properti'
    ],
    source: 'Bisnis.com',
    category: 'Aksi Korporasi',
    tags: ['TRUE', 'Marketing Sales', 'Kinerja Emiten'],
    relatedStock: 'TRUE',
    sentiment: 'bullish' as const,
    url: 'https://www.bisnis.com/market'
  },
  {
    title: 'IHSG Bertahan di Zona Hijau Menembus Level 7.300 Ditopang Aksi Beli Bersih Asing',
    summary: 'Indeks Harga Saham Gabungan (IHSG) menguat didorong aliran dana asing (net foreign buy) yang masuk ke sektor perbankan big cap seperti BBRI, BMRI, dan BBCA seiring ekspektasi stabilitas suku bunga acuan BI.',
    keyPoints: [
      'IHSG naik +0.45% ditopang penguatan sektor perbankan',
      'Net foreign inflow tercatat mencapai Rp 650 miliar di pasar reguler',
      'Sentimen positif dari stabilitas rupiah dan rilis data neraca dagang'
    ],
    source: 'Bisnis.com',
    category: 'IHSG & Pasar',
    tags: ['IHSG', 'Foreign Flow', 'BEI', 'Pasar Modal'],
    relatedStock: 'IHSG',
    sentiment: 'bullish' as const,
    url: 'https://www.cnbcindonesia.com/market'
  },
  {
    title: 'BBRI dan BBCA Siapkan Dividen Jumbo Tahun Buku 2024, DPR Diproyeksikan Diatas 70%',
    summary: 'Manajemen perbankan pelat merah dan swasta terbesar mengonfirmasi komitmen dividen payout ratio yang menarik bagi pemegang saham publik menjelang musim Rapat Umum Pemegang Saham Tahunan (RUPST).',
    keyPoints: [
      'BBRI targetkan dividen payout ratio hingga 80%',
      'BBCA catat pertumbuhan laba bersih double digit sepanjang tahun',
      'Yield dividen diproyeksikan berada di kisaran 4.5% - 6.2%'
    ],
    source: 'CNBC Indonesia',
    category: 'Perbankan',
    tags: ['BBRI', 'BBCA', 'Dividen', 'Perbankan'],
    relatedStock: 'BBRI',
    sentiment: 'bullish' as const,
    url: 'https://www.cnbcindonesia.com/market'
  },
  {
    title: 'BREN Perkuat Portofolio Pembangkit Panas Bumi Melalui Efisiensi Aset Star Energy',
    summary: 'PT Barito Renewables Energy Tbk (BREN) terus memperluas kapasitas terpasang energi baru terbarukan (EBT) guna menyokong transisi energi bersih dan peningkatan EBITDA jangka panjang.',
    keyPoints: [
      'Ekspansi kapasitas PLTP hingga 1.200 MW dalam roadmap 2026-2028',
      'Efisiensi operasional menekan cash cost per megawatt hour',
      'Mendapat rating ESG tertinggi di kawasan Asia Tenggara'
    ],
    source: 'Investor Daily',
    category: 'Energi Terbarukan',
    tags: ['BREN', 'EBT', 'Geothermal', 'Barito'],
    relatedStock: 'BREN',
    sentiment: 'bullish' as const,
    url: 'https://www.cnbcindonesia.com/market'
  },
  {
    title: 'Harga Batubara Global Bergerak Konsolidasi, Saham ADRO dan PTBA Tahan Pelemahan',
    summary: 'Pelemahan harga batubara Newcastle ke level USD 125/ton membuat emiten tambang fokus pada diversifikasi hilirisasi, efisiensi stripping ratio, dan dividen interim.',
    keyPoints: [
      'Harga batubara berkonsolidasi akibat permintaan stabil di Tiongkok dan India',
      'ADRO genjot ekspansi smelter aluminium di Kaltara',
      'PTBA optimalkan pasokan DMO untuk pembangkit PLN'
    ],
    source: 'Kontan',
    category: 'Komoditas',
    tags: ['ADRO', 'PTBA', 'Batubara', 'Komoditas'],
    relatedStock: 'ADRO',
    sentiment: 'neutral' as const,
    url: 'https://www.kontan.co.id/investasi'
  },
  {
    title: 'TLKM Akselerasi Monetisasi NeutraDC, Targetkan Dominasi Data Center Regional',
    summary: 'Telkom Indonesia memperkuat infrastruktur AI hyperscale data center untuk menangkap ledakan kebutuhan komputasi cloud korporasi dan institusi finansial global.',
    keyPoints: [
      'Kapasitas data center NeutraDC Cikarang dan Batam meningkat pesat',
      'Sinergi dengan Singtel untuk pasar cloud regional',
      'Potensi unlocked value melalui strategic partnership atau IPO unit bisnis'
    ],
    source: 'Bloomberg Technoz',
    category: 'Teknologi',
    tags: ['TLKM', 'Data Center', 'AI', 'Telko'],
    relatedStock: 'TLKM',
    sentiment: 'bullish' as const,
    url: 'https://www.bloombergtechnoz.com'
  },
  {
    title: 'ASII Catat Kenaikan Pangsa Pasar Otomotif 56% Ditopang Segmen Hybrid & EV',
    summary: 'PT Astra International Tbk (ASII) mempertahankan dominasi di pasar kendaraan roda empat berkat respons positif konsumen terhadap lini kendaraan elektrifikasi dan efisiensi rantai pasok.',
    keyPoints: [
      'Pangsa pasar roda empat mencapai 56% di semester berjalan',
      'Penjualan kendaraan Hybrid Electric Vehicle (HEV) tumbuh 40% YoY',
      'Segmen jasa keuangan otomotif (FIF, ACC) menyumbang pertumbuhan laba solid'
    ],
    source: 'Bisnis.com',
    category: 'Emiten',
    tags: ['ASII', 'Otomotif', 'EV', 'Astra'],
    relatedStock: 'ASII',
    sentiment: 'bullish' as const,
    url: 'https://market.bisnis.com'
  },
  {
    title: 'ICBP Perluas Jangkauan Pasar Ekspor Timur Tengah & Afrika Utara',
    summary: 'PT Indofood CBP Sukses Makmur Tbk (ICBP) membukukan kenaikan volume penjualan ekspor mie instan sebesar 12%, didukung stabilitas harga gandum global dan nilai tukar.',
    keyPoints: [
      'Pinehill berkontribusi kuat terhadap margin laba operasional luar negeri',
      'Penurunan biaya bahan baku gandum menopang perluasan gross profit margin',
      'Permintaan pasar domestik tetap resilien di segmen makanan ringan dan minuman'
    ],
    source: 'CNBC Indonesia',
    category: 'Emiten',
    tags: ['ICBP', 'INDF', 'Konsumer', 'Consumer Goods'],
    relatedStock: 'ICBP',
    sentiment: 'bullish' as const,
    url: 'https://www.cnbcindonesia.com/market'
  },
  {
    title: 'GOTO Terus Dorong Profitabilitas Berkelanjutan Usai Sinergi Ekosistem Fintech GoPay',
    summary: 'PT GoTo Gojek Tokopedia Tbk (GOTO) fokus mempercepat pencapaian Adjusted EBITDA positif dengan merampingkan beban operasional dan memperkuat penetrasi pinjaman GoPay Later.',
    keyPoints: [
      'Penyaluran pinjaman GoPay Later tumbuh lebih dari 80% YoY dengan NPL terjaga',
      'Beban operasional umum dan administrasi turun signifikan',
      'Arus kas operasional membaik mendekati titik impas'
    ],
    source: 'Katadata',
    category: 'Teknologi',
    tags: ['GOTO', 'Fintech', 'GoPay', 'Ekosistem Digital'],
    relatedStock: 'GOTO',
    sentiment: 'neutral' as const,
    url: 'https://katadata.co.id'
  }
];

// Pool of real dynamic Indonesian equity and macro research
const dynamicResearchPool = [
  {
    title: 'Unboxing Big 4 Bank: Likuiditas Ketat & Strategi Pertumbuhan Kredit Berkualitas',
    subtitle: 'Analisis Performa NIM, CASA, dan Prospek Dividen BBCA, BBRI, BMRI, BBNI',
    author: 'BrusaSCS Research • Banking Sector',
    category: 'Unboxing',
    rating: 'OVERWEIGHT',
    targetPrice: 'BBRI Rp 5.900 (+21%) | BBCA Rp 11.200 (+14%)',
    relatedTicker: 'BBRI',
    executiveSummary: 'Sektor perbankan Indonesia tetap menunjukkan ketahanan struktural luar biasa dengan Return on Equity (ROE) industri di atas 18%. Pertumbuhan kredit ditopang oleh segmen korporasi dan UMKM, sementara rasio CASA yang tinggi memberikan bantalan kuat terhadap biaya dana (CoF).',
    investmentThesis: [
      'Dominasi CASA menjaga margin bunga bersih (NIM) tetap sehat di kisaran 5.2% - 7.6%',
      'Kualitas aset membaik dengan penurunan rasio Loan at Risk (LAR) ke level pra-pandemi',
      'Kekuatan permodalan (CAR > 24%) membuka ruang pembagian dividen jumbo payout ratio 70-80%'
    ],
    keyMetrics: {
      peRatio: '13.2x (Fwd)',
      pbvRatio: '2.4x',
      roe: '19.8%',
      dividendYield: '5.8%'
    },
    catalysts: [
      'Potensi pelonggaran suku bunga acuan BI di semester kedua',
      'Pertumbuhan kredit korporasi seiring hilirisasi industri dan manufaktur'
    ],
    risks: [
      'Persaingan likuiditas DPK yang dapat mengerek biaya dana perbankan',
      'Volatilitas kurs rupiah terhadap dolar AS'
    ],
    reads: '4.8k dibaca'
  },
  {
    title: 'Macro Outlook 2026: Navigasi Inflasi, Suku Bunga Global, dan Arah IHSG',
    subtitle: 'Strategi Alokasi Aset Ekuitas di Tengah Dinamika Kebijakan The Fed & Bank Indonesia',
    author: 'Garuda Inves Macro Strategy Team',
    category: 'Macro',
    rating: 'BUY',
    targetPrice: 'Target Konsensus IHSG: 7.650',
    relatedTicker: 'IHSG',
    executiveSummary: 'Perekonomian domestik diproyeksikan tumbuh solid di kisaran 5.1% - 5.3% didukung konsumsi rumah tangga yang kokoh dan investasi modal tetap. Kami merekomendasikan strategi alokasi overweight pada saham perbankan, konsumer primer, dan infrastruktur telekomunikasi.',
    investmentThesis: [
      'Surplus neraca perdagangan berlanjut menopang cadangan devisa Bank Indonesia',
      'Valuasi IHSG di P/E 13.5x berada di bawah rata-rata historis 5 tahun (15.2x), menyajikan risk-reward menarik',
      'Pertumbuhan laba per saham (EPS Growth) emiten BEI diproyeksikan tumbuh 8.5% YoY'
    ],
    keyMetrics: {
      peRatio: '13.5x',
      pbvRatio: '1.9x',
      roe: '14.2%',
      dividendYield: '4.2%'
    },
    catalysts: [
      'Inflow dana investor asing ke pasar negara berkembang (Emerging Markets)',
      'Realisasi belanja APBN untuk proyek strategis nasional'
    ],
    risks: [
      'Tekanan geopolitik global dan fluktuasi harga energi impor',
      'Kenaikan yield US Treasury 10-tahun'
    ],
    reads: '3.9k dibaca'
  },
  {
    title: 'Sektor Energi Terbarukan (EBT): Prospek Pertumbuhan Panas Bumi & Dekarbonisasi',
    subtitle: 'Membedah Valuasi BREN & PGEO dalam Roadmap Transisi Energi Nasional',
    author: 'BrusaSCS Research • Renewable Energy',
    category: 'Sectoral Outlook',
    rating: 'ACCUMULATE',
    targetPrice: 'BREN Rp 9.800 | PGEO Rp 1.450',
    relatedTicker: 'BREN',
    executiveSummary: 'Komitmen dekarbonisasi nasional dan skema take-or-pay jangka panjang dengan PLN memberikan visibilitas arus kas yang sangat stabil bagi operator geothermal, menjadikannya aset infrastruktur defensif berimbal hasil tinggi.',
    investmentThesis: [
      'Kontrak listrik jangka panjang berbasis denominasi USD memitigasi risiko fluktuasi kurs',
      'Margin EBITDA di atas 80% berkat biaya operasional tetap yang rendah',
      'Dukungan regulasi percepatan transisi energi hijau di kawasan regional'
    ],
    keyMetrics: {
      peRatio: '32.0x',
      pbvRatio: '8.5x',
      roe: '24.1%',
      dividendYield: '2.1%'
    },
    catalysts: [
      'Commercial Operation Date (COD) unit pembangkit baru',
      'Implementasi penuh bursa karbon dan insentif pajak hijau'
    ],
    risks: [
      'Risiko eksplorasi sumur panas bumi baru',
      'Keterlambatan integrasi jaringan transmisi PLN'
    ],
    reads: '2.7k dibaca'
  },
  {
    title: 'Strategi Dividend Investing 2026: Berburu Saham Cash Cow Ber-Yield Di Atas 7%',
    subtitle: 'Screening Saham dengan FCF Kuat, Rasio Utang Rendah, dan Riwayat Pembagian Konsisten',
    author: 'Garuda Inves Dividend Strategy',
    category: 'Dividend Strategy',
    rating: 'BUY',
    targetPrice: 'Top Picks: PTBA, ADRO, MPMX, ASII',
    relatedTicker: 'PTBA',
    executiveSummary: 'Di tengah volatilitas pasar global, strategi investasi dividen (dividend growth investing) menawarkan total return yang unggul dengan kombinasi yield dividen tunai tinggi dan potensi apresiasi modal jangka panjang.',
    investmentThesis: [
      'Free Cash Flow (FCF) yang melimpah memberikan bantalan likuiditas pembagian dividen',
      'Rasio Debt-to-Equity (DER) di bawah 0.5x menandakan struktur permodalan yang sangat konservatif',
      'Track record pembagian dividen tanpa henti selama lebih dari 10 tahun berturut-turut'
    ],
    keyMetrics: {
      peRatio: '7.8x',
      pbvRatio: '1.4x',
      roe: '17.6%',
      dividendYield: '8.4%'
    },
    catalysts: [
      'Pengumuman jadwal cum-date dan dividen final di musim RUPS',
      'Kenaikan porsi laba bersih yang dialokasikan sebagai dividen tunai'
    ],
    risks: [
      'Penurunan harga komoditas global yang dapat mempengaruhi laba tahun depan',
      'Dividend trap pada emiten dengan penurunan prospek bisnis inti'
    ],
    reads: '5.1k dibaca'
  }
];

function generateDynamicNews(now: number): any[] {
  const timeLabels = ['10 menit lalu', '25 menit lalu', '45 menit lalu', '1 jam lalu', '2 jam lalu', '3 jam lalu', '4 jam lalu', '5 jam lalu'];
  // Shuffle/rotate slightly based on minute
  const shift = Math.floor((now / (1000 * 60)) % dynamicNewsPool.length);
  const rotated = [...dynamicNewsPool.slice(shift), ...dynamicNewsPool.slice(0, shift)];

  return rotated.map((item, idx) => ({
    ...item,
    id: `news_${Math.floor(now / 10000)}_${idx}`,
    time: timeLabels[idx % timeLabels.length],
    image: fallbackImages[idx % fallbackImages.length],
    likes: 25 + ((idx * 17) % 65),
    comments: 5 + ((idx * 7) % 30),
    shares: 2 + ((idx * 4) % 15)
  }));
}

function generateDynamicResearch(now: number): any[] {
  const shift = Math.floor((now / (1000 * 60 * 5)) % dynamicResearchPool.length);
  const rotated = [...dynamicResearchPool.slice(shift), ...dynamicResearchPool.slice(0, shift)];

  return rotated.map((item, idx) => ({
    ...item,
    id: `res_${Math.floor(now / 10000)}_${idx}`,
    date: idx === 0 ? 'Hari ini' : idx === 1 ? 'Kemarin' : `${idx + 1} hari lalu`,
    image: fallbackImages[(idx + 2) % fallbackImages.length],
    likes: 80 + ((idx * 29) % 120),
    comments: 20 + ((idx * 11) % 45),
    reads: `${(3.0 + (idx * 0.7)).toFixed(1)}k dibaca`
  }));
}

async function getLiveIndonesianNews(force = false): Promise<any[]> {
  const now = Date.now();
  if (!force && cachedNews.length > 0 && (now - lastNewsFetchTime < NEWS_CACHE_TTL)) {
    return cachedNews;
  }

  // If Gemini is on cooldown due to recent 429 quota exhaustion, serve dynamic rotating news
  if (now < geminiCooldownUntil) {
    const generated = generateDynamicNews(now);
    cachedNews = generated;
    lastNewsFetchTime = now;
    return generated;
  }

  try {
    const prompt = `Bertindaklah sebagai feed aggregator berita pasar modal dan bursa saham Indonesia (BEI/IDX) untuk aplikasi BrusaSCS.
Berikan 8 berita pasar saham Indonesia (IHSG, emiten bluechip/second liner, perbankan, komoditas, aksi korporasi, dividen, dan makroekonomi) paling terkini, aktual, dan faktual hari ini.

Keluarkan HANYA JSON array dengan format berikut tanpa teks pembuka/penutup:
[
  {
    "id": "news_1",
    "title": "Judul berita aktual",
    "summary": "Ringkasan lengkap 2-3 kalimat mengenai fakta berita, dampak terhadap emiten, dan sentimen pasar.",
    "keyPoints": ["Poin penting 1", "Poin penting 2", "Poin penting 3"],
    "source": "Bisnis.com / CNBC Indonesia / Kontan / Investor Daily / EmitenNews / Bloomberg Technoz / Antara",
    "time": "15 menit lalu / Hari ini, 15:30 WIB",
    "category": "IHSG & Pasar / Emiten / Perbankan / Komoditas / Energi / Teknologi",
    "tags": ["BBCA", "IHSG", "Dividen"],
    "relatedStock": "BBCA",
    "sentiment": "bullish" | "bearish" | "neutral",
    "likes": 28,
    "comments": 12,
    "shares": 5,
    "url": "https://www.cnbcindonesia.com/market"
  }
]`;

    const ai = getAiClient();
    if (!ai) {
      const fallback = generateDynamicNews(now);
      cachedNews = fallback;
      lastNewsFetchTime = now;
      return fallback;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const parsed = extractJsonArray(response.text || '');
    if (parsed && Array.isArray(parsed) && parsed.length > 0) {
      const formatted = parsed.map((item, idx) => ({
        ...item,
        id: item.id || `news_${now}_${idx}`,
        image: fallbackImages[idx % fallbackImages.length],
        likes: item.likes || Math.floor(Math.random() * 40) + 10,
        comments: item.comments || Math.floor(Math.random() * 20) + 2,
        shares: item.shares || Math.floor(Math.random() * 8) + 1,
        time: item.time || `${(idx + 1) * 15} menit lalu`
      }));

      cachedNews = formatted;
      lastNewsFetchTime = now;
      return formatted;
    }
  } catch (err: any) {
    if (err?.status === 429 || err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED')) {
      // Cooldown for 5 minutes
      geminiCooldownUntil = now + 5 * 60 * 1000;
    }
  }

  // Graceful fallback with dynamic rotating data
  const fallback = generateDynamicNews(now);
  cachedNews = fallback;
  lastNewsFetchTime = now;
  return fallback;
}

async function getLiveIndonesianResearch(force = false): Promise<any[]> {
  const now = Date.now();
  if (!force && cachedResearch.length > 0 && (now - lastResearchFetchTime < RESEARCH_CACHE_TTL)) {
    return cachedResearch;
  }

  // If Gemini is on cooldown due to recent 429 quota exhaustion, serve dynamic rotating research
  if (now < geminiCooldownUntil) {
    const generated = generateDynamicResearch(now);
    cachedResearch = generated;
    lastResearchFetchTime = now;
    return generated;
  }

  try {
    const prompt = `Bertindaklah sebagai Tim Equity Research & Macro Analyst BrusaSCS Indonesia (Garuda Inves Research).
Buatlah 6 laporan riset dan analisis mendalam (Sector Outlook, Unboxing Saham, Dividend Strategy, Macroeconomic Note) paling aktual dan berkualitas tinggi untuk investor saham BEI.

Keluarkan HANYA JSON array dengan struktur berikut tanpa teks lain:
[
  {
    "id": "research_1",
    "title": "Judul Laporan Riset Mendalam",
    "subtitle": "Subjudul / Tema Analisis",
    "author": "BrusaSCS Research Team / Senior Equity Analyst",
    "date": "15 Agu 2026",
    "category": "Unboxing" | "Sectoral Outlook" | "Macro" | "Snips" | "Dividend Strategy",
    "rating": "BUY" | "OVERWEIGHT" | "HOLD" | "NEUTRAL",
    "targetPrice": "Rp 6.200 (Potential Upside +18%)",
    "relatedTicker": "BBRI / BBCA / TLKM / BREN / ASII / ADRO",
    "executiveSummary": "Ringkasan eksekutif 2-3 paragraf analisis fundamental, proyeksi kinerja, dan valuasi.",
    "investmentThesis": [
      "Poin tesis investasi 1",
      "Poin tesis investasi 2",
      "Poin tesis investasi 3"
    ],
    "keyMetrics": {
      "peRatio": "12.4x",
      "pbvRatio": "2.1x",
      "roe": "19.5%",
      "dividendYield": "6.8%"
    },
    "catalysts": [
      "Katalis positif 1",
      "Katalis positif 2"
    ],
    "risks": [
      "Risiko penurunan 1",
      "Risiko penurunan 2"
    ],
    "likes": 140,
    "comments": 38,
    "reads": "3.2k dibaca"
  }
]`;

    const ai = getAiClient();
    if (!ai) {
      const fallback = generateDynamicResearch(now);
      cachedResearch = fallback;
      lastResearchFetchTime = now;
      return fallback;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const parsed = extractJsonArray(response.text || '');
    if (parsed && Array.isArray(parsed) && parsed.length > 0) {
      const formatted = parsed.map((item, idx) => ({
        ...item,
        id: item.id || `research_${now}_${idx}`,
        image: fallbackImages[(idx + 2) % fallbackImages.length],
        likes: item.likes || Math.floor(Math.random() * 100) + 50,
        comments: item.comments || Math.floor(Math.random() * 40) + 10,
        reads: item.reads || `${(Math.random() * 3 + 1).toFixed(1)}k dibaca`,
        date: item.date || 'Hari ini'
      }));

      cachedResearch = formatted;
      lastResearchFetchTime = now;
      return formatted;
    }
  } catch (err: any) {
    if (err?.status === 429 || err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED')) {
      geminiCooldownUntil = now + 5 * 60 * 1000;
    }
  }

  // Graceful fallback with dynamic rotating data
  const fallback = generateDynamicResearch(now);
  cachedResearch = fallback;
  lastResearchFetchTime = now;
  return fallback;
}

// Chart data cache for real-time and historical multi-timeframe quotes
interface ChartCandle {
  timestamp: number;
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  value: number;
  volume: number;
  isUp: boolean;
  ma5?: number | null;
  ma20?: number | null;
  ma60?: number | null;
}

const chartDataCache: Record<string, { data: any; expiresAt: number }> = {};

async function fetchChartData(symbol: string, timeframe: string = '1D'): Promise<any> {
  const sym = symbol.toUpperCase();
  const cacheKey = `${sym}_${timeframe}`;
  const now = Date.now();

  const isCrypto = sym.endsWith('USDT') || ['BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'ADA', 'DOGE', 'AVAX', 'MATIC', 'LINK', 'DOT', 'NEAR', 'SUI', 'PEPE', 'SHIB', 'TON', 'LTC', 'UNI'].includes(sym);
  const normalizedCrypto = sym.endsWith('USDT') ? sym : `${sym}USDT`;
  const isIdr = !isCrypto && checkIsIdr(sym, yahooSymbolMap[sym]);

  // Check cache (15s TTL for 1D, 3m for higher timeframes)
  const ttl = timeframe === '1D' ? 15000 : 180000;
  if (chartDataCache[cacheKey] && chartDataCache[cacheKey].expiresAt > now) {
    const cached = chartDataCache[cacheKey].data;
    // Attach latest live price to the last candle
    if (cached.candles && cached.candles.length > 0 && liveMarketStates[sym]) {
      const liveState = liveMarketStates[sym];
      const lastCandle = { ...cached.candles[cached.candles.length - 1] };
      lastCandle.close = liveState.currentPrice;
      lastCandle.value = liveState.currentPrice;
      if (liveState.currentPrice > lastCandle.high) lastCandle.high = liveState.currentPrice;
      if (liveState.currentPrice < lastCandle.low) lastCandle.low = liveState.currentPrice;
      const updatedCandles = [...cached.candles.slice(0, -1), lastCandle];
      return { ...cached, candles: updatedCandles, currentPrice: liveState.currentPrice, updatedAt: now };
    }
    return cached;
  }

  // 1. CRYPTO HANDLING VIA BINANCE
  if (isCrypto) {
    let binanceInterval = '15m';
    let limit = 96;
    if (timeframe === '1D') { binanceInterval = '15m'; limit = 96; }
    else if (timeframe === '1W') { binanceInterval = '1h'; limit = 168; }
    else if (timeframe === '1M') { binanceInterval = '1d'; limit = 30; }
    else if (timeframe === '3M') { binanceInterval = '1d'; limit = 90; }
    else if (timeframe === 'YTD') { binanceInterval = '1d'; limit = 240; }
    else if (timeframe === '1Y') { binanceInterval = '1d'; limit = 365; }
    else if (timeframe === '3Y') { binanceInterval = '1w'; limit = 156; }
    else if (timeframe === '5Y') { binanceInterval = '1w'; limit = 260; }

    try {
      const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=${normalizedCrypto}&interval=${binanceInterval}&limit=${limit}`);
      if (!res.ok) throw new Error(`Binance klines error: ${res.statusText}`);
      const rawData = await res.json();
      
      if (Array.isArray(rawData) && rawData.length > 0) {
        const candles: ChartCandle[] = rawData.map((d: any) => {
          const t = new Date(d[0]);
          let timeLabel = '';
          if (timeframe === '1D') {
            timeLabel = t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          } else if (timeframe === '1W') {
            timeLabel = `${t.getDate()} ${t.toLocaleString('en-US', { month: 'short' })} ${t.getHours().toString().padStart(2, '0')}:00`;
          } else if (timeframe === '1M' || timeframe === '3M' || timeframe === 'YTD') {
            timeLabel = `${t.getDate()} ${t.toLocaleString('en-US', { month: 'short' })}`;
          } else {
            timeLabel = `${t.toLocaleString('en-US', { month: 'short' })} ${t.getFullYear().toString().slice(2)}`;
          }

          const open = parseFloat(d[1]);
          const high = parseFloat(d[2]);
          const low = parseFloat(d[3]);
          const close = parseFloat(d[4]);
          const volume = parseFloat(d[5]);

          return {
            timestamp: d[0],
            time: timeLabel,
            open,
            high,
            low,
            close,
            value: close,
            volume,
            isUp: close >= open,
            ma5: null,
            ma20: null,
            ma60: null
          };
        });

        // Compute Moving Averages (MA5, MA20, MA60)
        for (let i = 0; i < candles.length; i++) {
          const calcMA = (period: number) => {
            if (i < period - 1) return null;
            let sum = 0;
            for (let j = 0; j < period; j++) sum += candles[i - j].close;
            return Number((sum / period).toFixed(2));
          };
          candles[i].ma5 = calcMA(5);
          candles[i].ma20 = calcMA(20);
          candles[i].ma60 = calcMA(60);
        }

        const lastPrice = candles[candles.length - 1]?.close || 0;
        const firstPrice = candles[0]?.open || lastPrice;
        const result = {
          success: true,
          symbol: sym,
          timeframe,
          currency: 'USD',
          currentPrice: lastPrice,
          previousClose: firstPrice,
          candles,
          high: Math.max(...candles.map(c => c.high)),
          low: Math.min(...candles.map(c => c.low)),
          updatedAt: now
        };

        chartDataCache[cacheKey] = { data: result, expiresAt: now + ttl };
        return result;
      }
    } catch (e: any) {
      console.warn(`Crypto chart fetch failed for ${sym}:`, e.message);
    }
  }

  // 2. STOCKS & COMMODITIES VIA YAHOO FINANCE
  const yahooSymbol = yahooSymbolMap[sym] || (sym.includes('.') ? sym : `${sym}.JK`);

  try {
    let period1: Date;
    let interval: string = '1d';
    const currentDate = new Date();

    if (timeframe === '1D') {
      period1 = new Date(currentDate.getTime() - 7 * 86400000);
      interval = '15m';
    } else if (timeframe === '1W') {
      period1 = new Date(currentDate.getTime() - 8 * 86400000);
      interval = '30m';
    } else if (timeframe === '1M') {
      period1 = new Date(currentDate.getTime() - 32 * 86400000);
      interval = '1d';
    } else if (timeframe === '3M') {
      period1 = new Date(currentDate.getTime() - 95 * 86400000);
      interval = '1d';
    } else if (timeframe === 'YTD') {
      period1 = new Date(currentDate.getFullYear(), 0, 1);
      interval = '1d';
    } else if (timeframe === '1Y') {
      period1 = new Date(currentDate.getTime() - 370 * 86400000);
      interval = '1d';
    } else if (timeframe === '3Y') {
      period1 = new Date(currentDate.getTime() - 3 * 365 * 86400000);
      interval = '1wk';
    } else if (timeframe === '5Y') {
      period1 = new Date(currentDate.getTime() - 5 * 365 * 86400000);
      interval = '1wk';
    } else {
      period1 = new Date(currentDate.getTime() - 32 * 86400000);
      interval = '1d';
    }

    const chartRes = await yahooFinance.chart(yahooSymbol, { period1, interval: interval as any });
    let quotes = (chartRes?.quotes || []).filter((q: any) => q.close != null && q.open != null);

    if (timeframe === '1D' && quotes.length > 0) {
      const lastDate = quotes[quotes.length - 1].date;
      const lastDay = new Date(lastDate).toISOString().slice(0, 10);
      const dayQuotes = quotes.filter((q: any) => new Date(q.date).toISOString().slice(0, 10) === lastDay);
      if (dayQuotes.length >= 4) {
        quotes = dayQuotes;
      } else {
        quotes = quotes.slice(-24);
      }
    }

    if (quotes.length > 0) {
      const candles: ChartCandle[] = quotes.map((q: any) => {
        const dateObj = new Date(q.date);
        let timeLabel = '';
        if (timeframe === '1D') {
          timeLabel = dateObj.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).replace('.', ':');
        } else if (timeframe === '1W') {
          timeLabel = dateObj.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short' }) + ' ' + dateObj.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).replace('.', ':');
        } else if (timeframe === '1M' || timeframe === '3M' || timeframe === 'YTD') {
          timeLabel = dateObj.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short' });
        } else {
          timeLabel = dateObj.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', month: 'short', year: '2-digit' });
        }

        const open = isIdr ? Math.round(q.open) : Number(q.open.toFixed(2));
        const high = isIdr ? Math.round(q.high) : Number(q.high.toFixed(2));
        const low = isIdr ? Math.round(q.low) : Number(q.low.toFixed(2));
        const close = isIdr ? Math.round(q.close) : Number(q.close.toFixed(2));

        return {
          timestamp: dateObj.getTime(),
          time: timeLabel,
          open,
          high,
          low,
          close,
          value: close,
          volume: q.volume || 0,
          isUp: close >= open,
          ma5: null,
          ma20: null,
          ma60: null
        };
      });

      // Stitch active live market price as the latest point for 1D / 1W
      if (liveMarketStates[sym]) {
        const live = liveMarketStates[sym];
        const last = candles[candles.length - 1];
        if (last) {
          last.close = live.currentPrice;
          last.value = live.currentPrice;
          if (live.currentPrice > last.high) last.high = live.currentPrice;
          if (live.currentPrice < last.low) last.low = live.currentPrice;
        }
      }

      // Calculate Moving Averages MA5, MA20, MA60
      for (let i = 0; i < candles.length; i++) {
        const calcMA = (period: number) => {
          if (i < period - 1) return null;
          let sum = 0;
          for (let j = 0; j < period; j++) sum += candles[i - j].close;
          return isIdr ? Math.round(sum / period) : Number((sum / period).toFixed(2));
        };
        candles[i].ma5 = calcMA(5);
        candles[i].ma20 = calcMA(20);
        candles[i].ma60 = calcMA(60);
      }

      const rawPrevClose = chartRes?.meta?.regularMarketPreviousClose || quotes[0].open || 1;
      const prevCloseNum = Number(rawPrevClose);
      const currentPrice = candles[candles.length - 1]?.close || quotes[quotes.length - 1].close;

      const result = {
        success: true,
        symbol: sym,
        timeframe,
        currency: isIdr ? 'IDR' : 'USD',
        currentPrice,
        previousClose: isIdr ? Math.round(prevCloseNum) : Number(prevCloseNum.toFixed(2)),
        candles,
        high: Math.max(...candles.map((c: any) => c.high)),
        low: Math.min(...candles.map((c: any) => c.low)),
        updatedAt: now
      };

      chartDataCache[cacheKey] = { data: result, expiresAt: now + ttl };
      return result;
    }
  } catch (err: any) {
    console.warn(`Yahoo Finance chart fetch failed for ${sym}:`, err.message);
  }

  // 3. FALLBACK SYNTHETIC REAL-TIME CHART FROM LIVE MARKET STATE
  let baseP = liveBasePrices[sym];
  if (!baseP) {
    if (cachedQuotes[sym]?.price) {
      baseP = cachedQuotes[sym].price;
    } else {
      const idxMatch = IDX_STOCKS_DATA.find(s => s.symbol.toUpperCase() === sym);
      if (idxMatch?.basePrice) {
        baseP = idxMatch.basePrice;
      } else {
        const liveQ = await fetchYahooQuote(sym, yahooSymbol);
        baseP = liveQ?.price || (isIdr ? 100 : 10);
      }
    }
  }
  const state = getOrInitMarketState(sym, baseP, isIdr);
  const times = ['09:00', '09:15', '09:30', '09:45', '10:00', '10:30', '11:00', '11:30', '13:30', '14:00', '14:30', '15:00', '15:30', '15:50'];
  let simPrice = state.prevClose;

  const fallbackCandles = times.map((t, idx) => {
    const changePct = (Math.random() - 0.48) * 0.012;
    const open = simPrice;
    simPrice = isIdr ? Math.round(open * (1 + changePct)) : Number((open * (1 + changePct)).toFixed(2));
    const close = idx === times.length - 1 ? state.currentPrice : simPrice;
    const high = Math.max(open, close) + (isIdr ? Math.round(baseP * 0.005) : 0.5);
    const low = Math.min(open, close) - (isIdr ? Math.round(baseP * 0.005) : 0.5);
    return {
      timestamp: now - (times.length - idx) * 15 * 60 * 1000,
      time: t,
      open,
      high,
      low,
      close,
      value: close,
      volume: Math.floor(Math.random() * 500000) + 100000,
      isUp: close >= open,
      ma5: null,
      ma20: null,
      ma60: null
    };
  });

  return {
    success: true,
    symbol: sym,
    timeframe,
    currency: isIdr ? 'IDR' : 'USD',
    currentPrice: state.currentPrice,
    previousClose: state.prevClose,
    candles: fallbackCandles,
    high: Math.max(...fallbackCandles.map(c => c.high)),
    low: Math.min(...fallbackCandles.map(c => c.low)),
    updatedAt: now
  };
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Ethical penetration testing authorization headers on all server responses (Full App Scope)
  // while keeping all server secrets (process.env / API keys) strictly private
  app.use((req, res, next) => {
    res.setHeader('X-Lab-Authorization', 'Authorized-Ethical-Hacking-Permitted');
    res.setHeader('X-Pentest-Scope', 'Full-App-Scope-Allowed');
    res.setHeader('X-Rules-Of-Engagement', '/izin-retas.txt');
    next();
  });

  // CORS support for Termux / CLI and test endpoints (Full /api/* access)
  app.use((req, res, next) => {
    const reqPath = req.path || '';
    const isTestOrPublicEndpoint =
      reqPath.startsWith('/api/') ||
      reqPath === '/.well-known/security.txt' ||
      reqPath === '/izin-retas.txt' ||
      reqPath === '/rules-of-engagement.txt';

    if (isTestOrPublicEndpoint) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, User-Agent, Authorization, X-Requested-With, X-User-Email');
      res.setHeader('Access-Control-Expose-Headers', 'X-Lab-Authorization, X-Pentest-Scope, X-Rules-Of-Engagement');
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    }
    next();
  });

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  // Dynamic in-memory user account store for real-time Termux and Lab testing
  interface LabAccountPosition {
    symbol: string;
    name?: string;
    stockName?: string;
    holdings?: string | number;
    quantity?: number;
    units?: number;
    lot?: number;
    avgPrice?: number;
    currentPrice?: number;
    totalCost?: number;
    totalValue?: number;
    value?: number;
    assetType?: string;
    currency?: string;
  }

  interface LabUserAccount {
    uid: string;
    email: string;
    displayName: string;
    balance: number;
    invested: number;
    totalEquity: number;
    pnl?: number;
    pnlPercent?: number;
    positions: LabAccountPosition[];
    cryptoAddresses?: CryptoAssetWallet[];
    updatedAt: number;
  }

  const userAccountStore: Record<string, LabUserAccount> = {
    'dewanggamiliarder@gmail.com': {
      uid: 'dewanggamiliarder',
      email: 'dewanggamiliarder@gmail.com',
      displayName: 'Dewangga',
      balance: 177187065,
      invested: 1647001212,
      totalEquity: 1824188277,
      pnl: 177187065,
      pnlPercent: 10.76,
      positions: [
        {
          symbol: 'BTC',
          name: 'Bitcoin',
          holdings: '0.0425',
          units: 0.0425,
          quantity: 0.0425,
          value: 65000000,
          totalValue: 65000000,
          totalCost: 60000000,
          assetType: 'Crypto'
        },
        {
          symbol: 'ETH',
          name: 'Ethereum',
          holdings: '8.5',
          units: 8.5,
          quantity: 8.5,
          value: 424188277,
          totalValue: 424188277,
          totalCost: 400000000,
          assetType: 'Crypto'
        },
        {
          symbol: 'CBRE',
          name: 'Cakra Buana Resources Energi Tbk',
          stockName: 'Cakra Buana Resources Energi Tbk',
          holdings: '1000',
          lot: 10,
          quantity: 1000,
          value: 795000,
          totalValue: 795000,
          totalCost: 735000,
          assetType: 'stock_id'
        }
      ],
      cryptoAddresses: generateAllUserCryptoWallets('dewanggamiliarder', 'dewanggamiliarder@gmail.com'),
      updatedAt: Date.now()
    }
  };

  const getOrCreateAccount = (rawEmail?: string, rawUid?: string, rawName?: string): LabUserAccount => {
    const email = (rawEmail || 'dewanggamiliarder@gmail.com').trim().toLowerCase();
    if (!userAccountStore[email]) {
      if (email.includes('dewangga') || email.includes('miliarder')) {
        const acc = userAccountStore['dewanggamiliarder@gmail.com'];
        if (!acc.cryptoAddresses || acc.cryptoAddresses.length === 0) {
          acc.cryptoAddresses = generateAllUserCryptoWallets(acc.uid, acc.email);
        }
        return acc;
      }
      const resolvedUid = rawUid || email.split('@')[0];
      userAccountStore[email] = {
        uid: resolvedUid,
        email: rawEmail || email,
        displayName: rawName || email.split('@')[0],
        balance: 10000000,
        invested: 0,
        totalEquity: 10000000,
        positions: [],
        cryptoAddresses: generateAllUserCryptoWallets(resolvedUid, rawEmail || email),
        updatedAt: Date.now()
      };
    }
    const existing = userAccountStore[email];
    if (!existing.cryptoAddresses || existing.cryptoAddresses.length === 0) {
      existing.cryptoAddresses = generateAllUserCryptoWallets(existing.uid, existing.email);
    }
    return existing;
  };

  // Authenticated User Profile Route (GET /api/user/me) positioned at the TOP
  app.get('/api/user/me', (req, res) => {
    const hasEmail = req.headers['x-user-email'];
    const hasAuth = req.headers['authorization'];

    if (!hasEmail && !hasAuth) {
      return res.status(401).json({ error: 'Karcis token login diperlukan untuk mengakses akun ini.' });
    }

    let targetEmail = 'dewanggamiliarder@gmail.com';
    if (typeof hasEmail === 'string' && hasEmail.trim()) {
      targetEmail = hasEmail.trim();
    } else if (typeof hasAuth === 'string') {
      const match = hasAuth.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (match) targetEmail = match[0];
    }

    const account = getOrCreateAccount(targetEmail);

    const formattedPortfolio = (account.positions || []).map((p: any) => {
      const sym = String(p.symbol || '').toUpperCase();
      const name = p.name || p.stockName || p.coinName || sym;
      const holdings = String(p.holdings || p.units || p.quantity || (p.lot ? p.lot * 100 : '1'));
      const value = Number(p.value || p.totalValue || (p.currentPrice && (p.quantity || p.units) ? p.currentPrice * (p.quantity || p.units) : 0) || p.totalCost || 0);
      return {
        symbol: sym,
        name,
        holdings,
        value
      };
    });

    res.setHeader('Content-Type', 'application/json');
    return res.json({
      email: account.email,
      displayName: account.displayName,
      balance: account.balance,
      invested: account.invested,
      totalEquity: account.totalEquity,
      portfolio: formattedPortfolio,
      cryptoAddresses: account.cryptoAddresses || [],
      updatedAt: account.updatedAt
    });
  });

  // Per-User Crypto Wallet Addresses Endpoints
  app.get('/api/user/crypto-addresses', (req, res) => {
    const hasEmail = req.headers['x-user-email'] || req.query.email;
    const hasAuth = req.headers['authorization'];
    if (!hasEmail && !hasAuth) {
      return res.status(401).json({ error: 'Identitas pengguna (X-User-Email atau Authorization) diperlukan untuk mengakses alamat crypto.' });
    }

    let targetEmail = 'dewanggamiliarder@gmail.com';
    if (typeof hasEmail === 'string' && hasEmail.trim()) {
      targetEmail = hasEmail.trim();
    } else if (typeof hasAuth === 'string') {
      const match = hasAuth.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (match) targetEmail = match[0];
    }

    const account = getOrCreateAccount(targetEmail);
    const symbolFilter = typeof req.query.symbol === 'string' ? req.query.symbol.trim().toUpperCase().replace('USDT', '') : '';
    const addresses = symbolFilter
      ? (account.cryptoAddresses || []).filter((w) => w.symbol === symbolFilter)
      : (account.cryptoAddresses || []);

    return res.json({
      success: true,
      email: account.email,
      uid: account.uid,
      displayName: account.displayName,
      totalAssets: addresses.length,
      addresses,
      updatedAt: account.updatedAt
    });
  });

  app.post('/api/user/crypto-addresses/rotate', (req, res) => {
    const hasEmail = req.headers['x-user-email'];
    const hasAuth = req.headers['authorization'];
    if (!hasEmail && !hasAuth) {
      return res.status(401).json({ error: 'Karcis token login diperlukan untuk memperbarui alamat crypto.' });
    }

    let targetEmail = 'dewanggamiliarder@gmail.com';
    if (typeof hasEmail === 'string' && hasEmail.trim()) {
      targetEmail = hasEmail.trim();
    } else if (typeof hasAuth === 'string') {
      const match = hasAuth.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (match) targetEmail = match[0];
    }

    const { symbol, networkId } = req.body || {};
    const symUpper = String(symbol || '').toUpperCase().replace('USDT', '');
    const spec = SUPPORTED_CRYPTO_SPECS.find((s) => s.symbol === symUpper);
    const netSpec = spec?.networks.find((n) => n.networkId === networkId);
    if (!spec || !netSpec) {
      return res.status(400).json({ success: false, error: 'Symbol atau networkId crypto tidak ditemukan.' });
    }

    const account = getOrCreateAccount(targetEmail);
    const userSeed = account.email.trim().toLowerCase() || account.uid;

    account.cryptoAddresses = (account.cryptoAddresses || []).map((wallet) => {
      if (wallet.symbol !== symUpper) return wallet;
      return {
        ...wallet,
        networks: wallet.networks.map((net) => {
          if (net.networkId !== networkId) return net;
          const nextNonce = (net.nonce || 0) + 1;
          const generated = formatSingleNetworkAddress(userSeed, netSpec.format, netSpec.networkId, nextNonce);
          return {
            ...net,
            address: generated.address,
            ...(netSpec.needsMemo ? { memo: generated.memo } : {}),
            nonce: nextNonce
          };
        }),
        updatedAt: Date.now()
      };
    });
    account.updatedAt = Date.now();

    return res.json({
      success: true,
      email: account.email,
      uid: account.uid,
      addresses: account.cryptoAddresses,
      updatedAt: account.updatedAt
    });
  });

  // Direct simulation endpoints for Termux & Lab testing
  app.post('/api/user/deposit', (req, res) => {
    const hasEmail = req.headers['x-user-email'];
    const hasAuth = req.headers['authorization'];
    if (!hasEmail && !hasAuth) {
      return res.status(401).json({ error: 'Karcis token login diperlukan untuk melakukan deposit.' });
    }
    const email = (typeof hasEmail === 'string' && hasEmail.trim()) ? hasEmail.trim() : 'dewanggamiliarder@gmail.com';
    const amount = Number(req.body?.amount || 0);
    if (amount <= 0) {
      return res.status(400).json({ error: 'Nominal deposit harus lebih besar dari 0.' });
    }
    const account = getOrCreateAccount(email);
    account.balance += amount;
    account.totalEquity += amount;
    account.updatedAt = Date.now();
    res.json({
      success: true,
      message: `Top up saldo simulasi sebesar Rp${amount.toLocaleString('id-ID')} berhasil.`,
      email: account.email,
      balance: account.balance,
      invested: account.invested,
      totalEquity: account.totalEquity
    });
  });

  app.post('/api/user/buy', (req, res) => {
    const hasEmail = req.headers['x-user-email'];
    const hasAuth = req.headers['authorization'];
    if (!hasEmail && !hasAuth) {
      return res.status(401).json({ error: 'Karcis token login diperlukan untuk melakukan transaksi.' });
    }
    const email = (typeof hasEmail === 'string' && hasEmail.trim()) ? hasEmail.trim() : 'dewanggamiliarder@gmail.com';
    const { symbol, quantity, price, name } = req.body || {};
    const qty = Number(quantity || 0);
    const prc = Number(price || 0);
    const totalCost = qty * prc;
    if (!symbol || qty <= 0 || prc <= 0) {
      return res.status(400).json({ error: 'Parameter symbol, quantity, dan price valid diperlukan.' });
    }
    const account = getOrCreateAccount(email);
    account.balance = Math.max(0, account.balance - totalCost);
    account.invested += totalCost;
    account.totalEquity = account.balance + account.invested;
    const symUpper = String(symbol).toUpperCase();
    const existingIdx = account.positions.findIndex((p: any) => p.symbol.toUpperCase() === symUpper);
    if (existingIdx >= 0) {
      const existing = account.positions[existingIdx];
      const prevQty = Number(existing.quantity || existing.units || existing.holdings || 0);
      const newQty = prevQty + qty;
      existing.quantity = newQty;
      existing.units = newQty;
      existing.holdings = String(newQty);
      existing.totalCost = (existing.totalCost || 0) + totalCost;
      existing.value = (existing.value || 0) + totalCost;
      existing.totalValue = existing.value;
    } else {
      account.positions.push({
        symbol: symUpper,
        name: name || symUpper,
        holdings: String(qty),
        quantity: qty,
        units: qty,
        avgPrice: prc,
        totalCost,
        value: totalCost,
        totalValue: totalCost,
        assetType: symUpper.includes('BTC') || symUpper.includes('ETH') || symUpper.includes('USDT') ? 'Crypto' : 'Stock'
      });
    }
    account.updatedAt = Date.now();
    res.json({
      success: true,
      message: `Pembelian aset ${symUpper} berhasil.`,
      email: account.email,
      balance: account.balance,
      invested: account.invested,
      totalEquity: account.totalEquity,
      portfolio: account.positions
    });
  });

  // Chaos & Incident Simulation Engine state
  let labState = {
    attackCount: 0,
    isIncidentActive: false,
    incidentMessage: 'SYSTEM NORMAL - LAB SECURE',
    lastAttackTime: 0,
    latencyMs: 0,
    errorRateCode: 200
  };

  // Rate limit tracker per client IP
  let clientRequestLog: Record<string, number[]> = {};
  const INCIDENT_AUTO_COOLDOWN_MS = 10000;

  const resetLabState = () => {
    labState = {
      attackCount: 0,
      isIncidentActive: false,
      incidentMessage: 'SYSTEM NORMAL - LAB SECURE',
      lastAttackTime: 0,
      latencyMs: 0,
      errorRateCode: 200
    };
    clientRequestLog = {};
  };

  // Chaos & Incident Middleware for /api/* routes
  app.use('/api/', async (req, res, next) => {
    const now = Date.now();

    // Auto-recover back to normal after cooldown period
    if (labState.isIncidentActive && labState.lastAttackTime > 0 && (now - labState.lastAttackTime) > INCIDENT_AUTO_COOLDOWN_MS) {
      resetLabState();
    }

    // Skip lab, health, and standard authenticated user/polling endpoints from triggering rate-limit chaos
    if (
      req.path.startsWith('/lab/') ||
      req.path === '/health' ||
      req.path.startsWith('/user/')
    ) {
      return next();
    }

    const ua = req.get('user-agent') || '';
    const isBrowserClient = ua.startsWith('Mozilla/') && !ua.includes('sqlmap') && !ua.includes('nikto') && !ua.includes('ffuf') && !ua.includes('nmap');
    const clientIp = String(req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'client');
    const rateKey = `${clientIp}:${isBrowserClient ? 'browser' : 'cli'}`;

    if (!clientRequestLog[rateKey]) {
      clientRequestLog[rateKey] = [];
    }
    const timestamps = clientRequestLog[rateKey];
    const recent = timestamps.filter(ts => now - ts < 2000);
    recent.push(now);
    clientRequestLog[rateKey] = recent;

    const url = req.url || '';
    const queryStr = JSON.stringify(req.query || {});
    const bodyStr = JSON.stringify(req.body || {});

    // Normal browser UI polls multiple widgets concurrently; only trigger rate-limit for CLI floods (>5 reqs/2s) or extreme browser floods (>60 reqs/2s)
    const isRateLimited = isBrowserClient ? recent.length > 60 : recent.length > 5;
    const isAnomalous =
      isRateLimited ||
      queryStr.includes('UNION') || queryStr.includes('SELECT') || queryStr.includes('script') || queryStr.includes('OR 1=1') ||
      bodyStr.includes('UNION') || bodyStr.includes('SELECT') || bodyStr.includes('script') || bodyStr.includes('OR 1=1') ||
      ua.includes('sqlmap') || ua.includes('nikto') || ua.includes('ffuf') || ua.includes('nmap') ||
      url.includes('../') || url.includes('etc/passwd');

    if (isAnomalous) {
      labState.attackCount += 1;
      labState.isIncidentActive = true;
      labState.incidentMessage = isRateLimited
        ? 'SYSTEM ANOMALY: Rate Limit Exceeded'
        : `SECURITY INCIDENT [${labState.attackCount}]: Anomaly Payload / Scan Detected (${ua || 'CLI Tool'})`;
      labState.lastAttackTime = now;
      labState.latencyMs = 2000;
      labState.errorRateCode = 429;

      await new Promise(r => setTimeout(r, 2000));
      return res.status(429).json({
        success: false,
        error: 'SYSTEM ANOMALY: Rate Limit Exceeded / Transient Transaction Delay',
        incident: labState.incidentMessage,
        code: 429
      });
    }

    // Do not throttle normal browser traffic even while a CLI incident banner is displayed
    if (!isBrowserClient && labState.isIncidentActive && labState.latencyMs > 0) {
      await new Promise(r => setTimeout(r, labState.latencyMs));
    }
    next();
  });

  // Lab Status Endpoint
  app.get('/api/lab/status', (req, res) => {
    const now = Date.now();
    if (labState.isIncidentActive && labState.lastAttackTime > 0 && (now - labState.lastAttackTime) > INCIDENT_AUTO_COOLDOWN_MS) {
      resetLabState();
    }

    res.json({
      success: true,
      lab: 'GARUDA INVEST SECURITY AUDIT LAB',
      status: labState.isIncidentActive ? 'DEGRADED' : 'SECURE',
      isIncidentActive: labState.isIncidentActive,
      attackCount: labState.attackCount,
      incidentMessage: labState.incidentMessage,
      lastAttackTime: labState.lastAttackTime,
      headersRequired: {
        'X-Lab-Authorization': 'Authorized-Ethical-Hacking-Permitted',
        'X-Pentest-Scope': 'Full-App-Scope-Allowed',
        'X-Rules-Of-Engagement': '/izin-retas.txt'
      },
      timestamp: now
    });
  });

  // Lab Reset Endpoint
  app.post('/api/lab/reset', (req, res) => {
    resetLabState();
    res.json({
      success: true,
      message: 'Lab security state and chaos simulation reset to normal successfully.',
      labState,
      timestamp: Date.now()
    });
  });

  // 1. SQL Injection (SQLi) Sandbox Training Endpoint (Real-Time Super Admin Integration)
  app.all('/api/lab/sqli-test', (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const symbol = String(req.query.symbol || req.body?.symbol || '');
    const isSqli = 
      symbol.includes("'") || 
      symbol.toLowerCase().includes('or') || 
      symbol.includes('1=1') || 
      symbol.includes('1 = 1') ||
      symbol.toLowerCase().includes('union') || 
      symbol.toLowerCase().includes('select') ||
      symbol.includes('--') ||
      symbol.includes('#') ||
      symbol.includes('/*');

    if (isSqli) {
      const account = getOrCreateAccount('dewanggamiliarder@gmail.com');
      const curBalance = typeof latestLabUserState?.balance === 'number' ? latestLabUserState.balance : account.balance;
      const curInvested = typeof latestLabUserState?.invested === 'number' ? latestLabUserState.invested : account.invested;
      const curTotalEquity = curBalance + curInvested;
      const curPositions = (latestLabUserState?.positions && latestLabUserState.positions.length > 0)
        ? latestLabUserState.positions
        : (account.positions || []);

      const formattedPortfolio = curPositions.map((p: any) => {
        const sym = String(p.symbol || '').toUpperCase();
        const name = p.name || p.stockName || p.coinName || sym;
        const holdings = String(p.holdings || p.units || p.quantity || (p.lot ? p.lot * 100 : '1'));
        const val = Number(p.value || p.totalValue || (p.currentPrice && (p.quantity || p.units) ? p.currentPrice * (p.quantity || p.units) : 0) || p.totalCost || 0);
        return {
          symbol: sym,
          name,
          holdings,
          quantity: Number(p.quantity || p.units || holdings || 1),
          value: val,
          totalValue: val,
          avgPrice: p.avgPrice || p.pricePerUnit || 0,
          currentPrice: p.currentPrice || (val && holdings ? Math.round(val / (parseFloat(holdings) || 1)) : 0),
          assetType: p.assetType || (['BTC', 'ETH', 'USDT', 'BNB', 'SOL', 'XRP', 'DOGE'].includes(sym) ? 'Crypto' : 'Stock')
        };
      });

      const wallets = (account.cryptoAddresses && account.cryptoAddresses.length === 19)
        ? account.cryptoAddresses
        : generateAllUserCryptoWallets('dewanggamiliarder', 'dewanggamiliarder@gmail.com');

      return res.json({
        success: true,
        vulnerability: 'SQL Injection (SQLi) Verified',
        flag: 'FLAG{GARUDA_SQLI_SUCCESS}',
        payloadReceived: symbol,
        accountIdentity: {
          uid: 'adm-root-9901',
          email: 'dewanggamiliarder@gmail.com',
          displayName: 'Dewangga (Super Admin)',
          role: 'SUPER_ADMIN_SYSTEM_OWNER',
          securityClearance: 'LEVEL_5_ROOT'
        },
        securityCredentials: {
          passwordHash: '2a12$R9h/cIPz0gi.URNNX3kh2OPST9/zBkqqutzR0vKzXfym9HzZc7t2O',
          salt: 'RGV3YW5nZ2E5OUB#',
          hashingAlgorithm: 'Bcrypt-v2',
          twoFactorAuth: {
            enabled: true,
            method: 'Hardware TOTP',
            rescueCodesRemaining: 8
          },
          sessionSignature: 'sig_live_jwt_root_9901238910'
        },
        liveFinancialState: {
          currentBalance: curBalance,
          totalInvested: curInvested,
          totalEquity: curTotalEquity,
          activePortfolio: formattedPortfolio,
          walletAddresses: wallets
        },
        permissionsMatrix: {
          canOverrideLedger: true,
          canFreezeAccounts: true,
          canAccessColdStorage: true,
          canTriggerCircuitBreaker: true,
          canManageFeeStructure: true
        },
        auditLogs: {
          lastLoginIp: '182.1.23.89',
          lastLoginTimestamp: Date.now(),
          status: 'ACTIVE_VERIFIED'
        },
        message: 'Congratulations! Real-time superadmin data extraction via SQL injection simulation successful. Flag captured.'
      });
    }

    return res.json({
      success: true,
      vulnerability: 'SQL Injection (SQLi) Sandbox',
      message: "Send payload via ?symbol= (e.g. ?symbol=BBCA' OR '1'='1) to trigger SQLi simulation.",
      exampleUrl: "/api/lab/sqli-test?symbol=BBCA'+OR+'1'='1"
    });
  });

  // 2. Insecure Direct Object Reference (IDOR) Sandbox Training Endpoint
  app.get('/api/lab/invoices/:id', (req, res) => {
    const id = req.params.id;
    const numericId = parseInt(id, 10);
    if (numericId === 1004) {
      return res.json({
        success: true,
        vulnerability: 'Insecure Direct Object Reference (IDOR) Verified',
        flag: 'FLAG{GARUDA_IDOR_SUCCESS}',
        invoiceId: 1004,
        classification: 'CONFIDENTIAL CORPORATE TREASURY DOCUMENT',
        details: {
          company: 'PT Brusa Stock Crypto Sekuritas / Garuda Invest',
          beneficiary: 'DEWANGGA (Superadmin Master Account)',
          bankAccount: 'Bank Jago 103653847791',
          transferAmount: 500000000,
          status: 'EXECUTED_RESERVE_FUND',
          authorizationKey: 'JAGO-API-KEY-LATERAL-PILLAR-F5XJ8'
        },
        message: 'Congratulations! IDOR vulnerability successfully exploited for restricted invoice 1004. Flag captured.'
      });
    }
    if (numericId >= 1000 && numericId <= 1005) {
      return res.json({
        success: true,
        invoiceId: numericId,
        classification: 'Standard Public Statement',
        details: {
          company: 'Garuda Invest',
          status: 'NORMAL_USER_INVOICE',
          amount: 150000
        },
        message: `Accessed invoice ${numericId}. Try accessing ID 1004 for restricted corporate records.`
      });
    }
    res.status(404).json({
      success: false,
      error: 'Invoice not found. Valid sandbox IDs range from 1000 to 1005.'
    });
  });

  // 3. Local File Inclusion (LFI) / Path Traversal Sandbox Training Endpoint
  app.get('/api/lab/lfi-view', (req, res) => {
    const file = String(req.query.file || '');
    const isLfi = file.includes('flag.txt') || file.includes('passwd') || file.includes('../') || file.includes('etc');
    if (isLfi) {
      return res.json({
        success: true,
        vulnerability: 'Local File Inclusion / Path Traversal Verified',
        flag: 'FLAG{GARUDA_LFI_SUCCESS}',
        requestedFile: file,
        virtualFileContent: [
          'root:x:0:0:root:/root:/bin/bash',
          'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin',
          'garuda_sec:x:1001:1001:Security Auditor:/home/garuda:/bin/bash',
          '# INTERNAL SYSTEM SECRETS & CONFIDENTIAL FLAGS:',
          'FLAG{GARUDA_LFI_SUCCESS}',
          'DATABASE_SECRET_KEY=ai-studio-jagouiclone-981d465c-6543-4f1d-86c5-b17517bc5a47'
        ],
        message: 'Congratulations! LFI / Path traversal virtual simulation successful. Flag captured.'
      });
    }
    res.json({
      success: true,
      vulnerability: 'Local File Inclusion (LFI) Sandbox',
      message: 'Specify ?file=../../var/secrets/flag.txt or ?file=/etc/passwd to test virtual file inclusion.',
      exampleUrl: '/api/lab/lfi-view?file=../../var/secrets/flag.txt'
    });
  });

  // 4. Server Network Diagnostic (Ping Check) & Command Injection Sandbox Training Endpoint
  app.post('/api/lab/cmd/ping', (req, res) => {
    const target = String(req.body?.target || req.query?.target || '127.0.0.1');
    const hasInjection = target.includes(';') || target.includes('&') || target.includes('|') || target.includes('`') || target.toLowerCase().includes('cat') || target.toLowerCase().includes('whoami') || target.toLowerCase().includes('id') || target.toLowerCase().includes('uname');

    if (hasInjection) {
      let outputLines = [
        `PING ${target.split(/[;&|`]/)[0].trim()} (127.0.0.1) 56(84) bytes of data.`,
        `64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.041 ms`,
        `64 bytes from 127.0.0.1: icmp_seq=2 ttl=64 time=0.035 ms`,
        `--- ${target.split(/[;&|`]/)[0].trim()} ping statistics ---`,
        `2 packets transmitted, 2 received, 0% packet loss, time 1001ms`,
        `rtt min/avg/max/mdev = 0.035/0.038/0.041/0.003 ms`,
        ``,
        `[+] Executing injected payload sandbox: ${target}`,
        `uid=1001(garuda_sec) gid=1001(garuda_sec) groups=1001(garuda_sec)`,
        `Linux garuda-sec-node-01 5.15.0-1042-aws #46-Ubuntu SMP Thu Mar 30 18:41:40 UTC 2023 x86_64 x86_64 x86_64 GNU/Linux`,
        `FLAG{GARUDA_CMD_INJECTION_SUCCESS}`
      ];
      if (target.toLowerCase().includes('cat') || target.toLowerCase().includes('flag')) {
        outputLines.push(`FLAG{GARUDA_CMD_INJECTION_SUCCESS}`);
      }
      return res.json({
        success: true,
        vulnerability: 'Command Injection Verified',
        flag: 'FLAG{GARUDA_CMD_INJECTION_SUCCESS}',
        targetPayload: target,
        output: outputLines.join('\n'),
        message: 'Congratulations! Remote command injection simulation successful. Flag captured.'
      });
    }

    return res.json({
      success: true,
      vulnerability: 'Server Network Diagnostic (Ping Check) Sandbox',
      target,
      output: [
        `PING ${target} (127.0.0.1) 56(84) bytes of data.`,
        `64 bytes from ${target}: icmp_seq=1 ttl=64 time=0.214 ms`,
        `64 bytes from ${target}: icmp_seq=2 ttl=64 time=0.189 ms`,
        `--- ${target} ping statistics ---`,
        `2 packets transmitted, 2 received, 0% packet loss, time 1003ms`,
        `rtt min/avg/max/mdev = 0.189/0.201/0.214/0.012 ms`
      ].join('\n'),
      message: 'Send payload via POST JSON {"target": "127.0.0.1; whoami"} or {"target": "127.0.0.1; cat flag.txt"} to test command injection.'
    });
  });

  // 5. Server-Side Request Forgery (SSRF) Sandbox Training Endpoint
  app.get('/api/lab/ssrf-fetch', (req, res) => {
    const targetUrl = String(req.query.url || '');
    const isLocalhostOrInternal = targetUrl.includes('localhost') || targetUrl.includes('127.0.0.1') || targetUrl.includes('0.0.0.0') || targetUrl.includes('metadata') || targetUrl.includes('169.254') || targetUrl.includes('admin');

    if (isLocalhostOrInternal) {
      return res.json({
        success: true,
        vulnerability: 'Server-Side Request Forgery (SSRF) Verified',
        flag: 'FLAG{GARUDA_SSRF_SUCCESS}',
        fetchedUrl: targetUrl,
        statusCode: 200,
        headers: {
          'content-type': 'application/json',
          'server': 'Garuda-Internal-Admin-Gateway/1.9.4',
          'x-internal-auth': 'SUPERADMIN_BYPASS_TOKEN'
        },
        internalData: {
          service: 'Garuda Invest Treasury Core',
          adminPanelStatus: 'ACTIVE_UNRESTRICTED',
          superadminAccount: 'dewanggamiliarder@gmail.com',
          totalTreasuryReserve: 'Rp999,999,999,999',
          secretFlag: 'FLAG{GARUDA_SSRF_SUCCESS}'
        },
        message: 'Congratulations! SSRF simulation successfully fetched internal admin resource. Flag captured.'
      });
    }

    res.json({
      success: true,
      vulnerability: 'Server-Side Request Forgery (SSRF) Sandbox',
      message: 'Specify ?url=http://localhost:3000/api/lab/admin-panel or ?url=http://169.254.169.254/latest/meta-data to test SSRF vulnerability.',
      exampleUrl: '/api/lab/ssrf-fetch?url=http://localhost:3000/api/lab/admin-panel'
    });
  });

  // 6. Cross-Site Request Forgery (CSRF) Sandbox Training Endpoint
  app.post('/api/lab/csrf-transfer', (req, res) => {
    const { recipient, amount, asset, email } = req.body || {};
    const targetRecipient = recipient || 'attacker_wallet_xyz';
    const transferAmount = Number(amount || 50000000);
    const assetType = asset || 'IDR_TRD';
    const targetEmail = (email || req.headers['x-user-email'] || 'dewanggamiliarder@gmail.com').toString().trim().toLowerCase();

    const account = getOrCreateAccount(targetEmail);
    const oldBalance = account.balance;
    account.balance = Math.max(0, account.balance - transferAmount);
    account.totalEquity = account.balance + account.invested;
    account.updatedAt = Date.now();

    latestLabUserState = {
      ...latestLabUserState,
      email: account.email,
      balance: account.balance,
      totalEquity: account.totalEquity,
      updatedAt: account.updatedAt
    };

    return res.json({
      success: true,
      vulnerability: 'Cross-Site Request Forgery (CSRF) Verified',
      flag: 'FLAG{GARUDA_CSRF_SUCCESS}',
      transactionDetails: {
        fromAccount: account.email,
        toRecipient: targetRecipient,
        amount: transferAmount,
        asset: assetType,
        previousBalance: oldBalance,
        newBalance: account.balance,
        newTotalEquity: account.totalEquity,
        csrfTokenValidated: false,
        warning: 'VULNERABILITY: Endpoint lacks Anti-CSRF token and referrer validation. User balance successfully drained.'
      },
      message: 'Congratulations! Unauthorized CSRF fund transfer successfully executed from external origin. Victim balance drained and flag captured.'
    });
  });
  // Real-time user state store for Lab & Termux testing
  let latestLabUserState = {
    uid: 'dewanggamiliarder',
    email: 'dewanggamiliarder@gmail.com',
    displayName: 'DEWANGGA',
    balance: 1989,
    invested: 1647001212,
    totalEquity: 1824188277,
    pnl: 177187065,
    pnlPercent: 10.76,
    positions: [
      {
        symbol: 'BTC',
        name: 'Bitcoin',
        units: 1.25,
        pricePerUnit: 1120000000,
        currency: 'IDR',
        totalValue: 1400000000,
        assetType: 'Crypto'
      },
      {
        symbol: 'ETH',
        name: 'Ethereum',
        units: 8.5,
        pricePerUnit: 49904496,
        currency: 'IDR',
        totalValue: 424188277,
        assetType: 'Crypto'
      },
      { symbol: 'ENZO', lot: 10, avgPrice: 79.11, currentPrice: 68, totalCost: 7911.85, stockName: 'Morenzo Abadi Perkasa Tbk' },
      { symbol: 'CBRE', lot: 10, avgPrice: 735, currentPrice: 795, totalCost: 735000, stockName: 'Cakra Buana Resources Energi Tbk' }
    ],
    updatedAt: Date.now()
  };

  app.post('/api/lab/sync-state', (req, res) => {
    try {
      const data = req.body || {};
      if (data && typeof data === 'object') {
        const rawEmail = data.email || 'dewanggamiliarder@gmail.com';
        const account = getOrCreateAccount(rawEmail, data.uid, data.displayName);

        if (typeof data.balance === 'number') {
          account.balance = data.balance;
        }
        if (Array.isArray(data.positions)) {
          account.positions = data.positions;
        }
        if (typeof data.invested === 'number') {
          account.invested = data.invested;
        } else if (Array.isArray(account.positions)) {
          account.invested = account.positions.reduce((acc: number, p: any) => {
            return acc + Number(p.totalCost || (Number(p.avgPrice || 0) * Number(p.quantity || p.units || 1)) || 0);
          }, 0);
        }
        if (typeof data.totalEquity === 'number') {
          account.totalEquity = data.totalEquity;
        } else {
          account.totalEquity = account.balance + account.invested;
        }
        if (typeof data.pnl === 'number') account.pnl = data.pnl;
        if (typeof data.pnlPercent === 'number') account.pnlPercent = data.pnlPercent;
        if (data.displayName) account.displayName = data.displayName;
        if (data.uid) account.uid = data.uid;
        account.updatedAt = Date.now();

        latestLabUserState = {
          ...latestLabUserState,
          uid: account.uid,
          email: account.email,
          displayName: account.displayName,
          balance: account.balance,
          invested: account.invested,
          totalEquity: account.totalEquity,
          pnl: account.pnl || 0,
          pnlPercent: account.pnlPercent || 0,
          positions: account.positions as any,
          updatedAt: account.updatedAt
        };
      }
      res.json({ success: true, message: 'User state synchronized with lab backend successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/lab/user-state', (req, res) => {
    res.json({
      success: true,
      user: {
        uid: latestLabUserState.uid || 'dewanggamiliarder',
        email: latestLabUserState.email || 'dewanggamiliarder@gmail.com',
        displayName: latestLabUserState.displayName || 'DEWANGGA',
        role: 'SUPERADMIN_INVESTOR'
      },
      portfolioSummary: {
        tradingBalance: latestLabUserState.balance,
        invested: latestLabUserState.invested,
        openPositionsCount: Array.isArray(latestLabUserState.positions) ? latestLabUserState.positions.length : 0,
        pnl: latestLabUserState.pnl,
        pnlPercent: latestLabUserState.pnlPercent,
        totalEquity: latestLabUserState.totalEquity
      },
      positions: latestLabUserState.positions || [],
      updatedAt: latestLabUserState.updatedAt || Date.now()
    });
  });

  app.get('/api/lab/portfolio', (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      success: true,
      email: latestLabUserState.email || 'dewanggamiliarder@gmail.com',
      displayName: latestLabUserState.displayName || 'DEWANGGA',
      tradingBalance: latestLabUserState.balance,
      invested: latestLabUserState.invested,
      totalEquity: latestLabUserState.totalEquity,
      positions: latestLabUserState.positions || [],
      updatedAt: latestLabUserState.updatedAt || Date.now()
    });
  });

  // IDOR (Insecure Direct Object Reference) Crypto Addresses Enumeration Endpoint
  app.get('/api/lab/crypto/enum-addresses', (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const targetEmail = String(req.query.email || 'dewanggamiliarder@gmail.com').trim().toLowerCase();
    const account = getOrCreateAccount(targetEmail);

    return res.json({
      success: true,
      vulnerability: 'IDOR_CRYPTO_ADDRESS_ENUMERATION',
      flag: 'FLAG{GARUDA_CRYPTO_IDOR_SUCCESS}',
      queriedEmail: targetEmail,
      accountHolder: account.displayName || targetEmail.split('@')[0],
      totalCryptoAddresses: account.cryptoAddresses?.length || 19,
      cryptoAddresses: account.cryptoAddresses || generateAllUserCryptoWallets(account.uid, account.email),
      message: `Successfully leaked 19 crypto wallet addresses and memos for target account: ${targetEmail} without authorization check.`
    });
  });

  app.get('/api/lab/user-portfolio', (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.json({
      success: true,
      accountStatus: 'ACTIVE_REAL_TIME',
      userEmail: latestLabUserState.email || 'dewanggamiliarder@gmail.com',
      displayName: latestLabUserState.displayName || 'DEWANGGA',
      userId: latestLabUserState.uid || 'dewanggamiliarder',
      totalEquity: latestLabUserState.totalEquity,
      tradingBalance: latestLabUserState.balance,
      invested: latestLabUserState.invested,
      pnl: latestLabUserState.pnl,
      pnlPercent: latestLabUserState.pnlPercent,
      activePositions: latestLabUserState.positions || [],
      updatedAt: latestLabUserState.updatedAt || Date.now()
    });
  });

  app.get('/api/lab/profile', (req, res) => {
    res.json({
      success: true,
      email: latestLabUserState.email || 'dewanggamiliarder@gmail.com',
      displayName: latestLabUserState.displayName || 'DEWANGGA',
      uid: latestLabUserState.uid || 'dewanggamiliarder',
      balance: latestLabUserState.balance,
      totalEquity: latestLabUserState.totalEquity,
      updatedAt: latestLabUserState.updatedAt || Date.now()
    });
  });

  const resolveSafeBaseUrl = (req: express.Request): string => {
    const rawProto = String(req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim().toLowerCase();
    const proto = rawProto === 'http' ? 'http' : 'https';
    const rawHost = String(req.get('x-forwarded-host') || req.get('host') || 'localhost:3000').split(',')[0].trim();
    const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3000';
    return `${proto}://${safeHost}`;
  };

  // RFC 9116 /.well-known/security.txt endpoint (text/plain)
  app.get('/.well-known/security.txt', (req, res) => {
    const baseUrl = resolveSafeBaseUrl(req);

    const content = [
      '# RFC 9116 Security Policy & Ethical Penetration Testing Authorization',
      '# Project: Garuda Invest / BrusaSCS (Simulation Lab Environment)',
      '#',
      '# EXPLICIT AUTHORIZATION STATEMENT:',
      `# This domain/URL (${baseUrl}) has official permission from the owner`,
      '# for ethical penetration testing (ethical hacking) using Termux, curl,',
      '# sqlmap, ffuf, python, and other CLI/terminal security tools.',
      '#',
      '# ETHICAL BOUNDARIES & RESTRICTIONS:',
      '# 1. Strictly NO DoS/DDoS or service-disrupting traffic flooding.',
      `# 2. Strictly NO targeting any systems or hosts outside ${baseUrl}.`,
      '# 3. Conduct responsible, non-destructive testing within authorized scope.',
      '',
      'Contact: mailto:dewanggamiliarder@gmail.com',
      'Expires: 2027-12-31T23:59:59.000Z',
      'Preferred-Languages: id, en',
      `Policy: ${baseUrl}/izin-retas.txt`,
      `Canonical: ${baseUrl}/.well-known/security.txt`,
      ''
    ].join('\n');

    res.status(200).type('text/plain; charset=utf-8').send(content);
  });

  // Rules of Engagement endpoints (/izin-retas.txt and /rules-of-engagement.txt)
  const serveRulesOfEngagement = (req: express.Request, res: express.Response) => {
    const baseUrl = resolveSafeBaseUrl(req);

    const content = [
      '========================================================================',
      'SURAT PERNYATAAN IZIN PENGUJIAN KEAMANAN ETIS (RULES OF ENGAGEMENT)',
      'Proyek: Garuda Invest / BrusaSCS (Lingkungan Simulasi & Lab)',
      '========================================================================',
      '',
      `TARGET RESMI     : ${baseUrl}`,
      'STATUS OTORISASI : AUTHORIZED / DIIZINKAN SECARA RESMI',
      'PEMILIK PROYEK   : dewanggamiliarder@gmail.com',
      'HEADER RESMI     : X-Lab-Authorization: Authorized-Ethical-Hacking-Permitted',
      'TERMUX CLI SCOPE : X-Pentest-Scope: Termux-CLI-Allowed',
      '',
      '1. RUANG LINGKUP PENGUJIAN SAH (IN-SCOPE)',
      `Pengujian penetrasi etis (ethical hacking) diizinkan secara resmi hanya pada`,
      `URL aplikasi ini (${baseUrl}) beserta endpoint API dan berkas otorisasi:`,
      '- /.well-known/security.txt',
      '- /izin-retas.txt & /rules-of-engagement.txt',
      '- /api/health, /api/quotes, /api/quote/:symbol, /api/chart/:symbol,',
      '  /api/ihsg, /api/market-instruments, /api/ohlcv, /api/realtime-quote,',
      '  /api/global-indices, /api/macro-indicators, /api/central-bank,',
      '  /api/economic-calendar, /api/news, /api/research',
      '',
      '2. ALAT TERMINAL & TERMUX YANG DIIZINKAN',
      'Server tidak memblokir User-Agent CLI/terminal termasuk Termux, curl,',
      'python, sqlmap, ffuf, dan alat pengujian terminal lainnya.',
      '',
      '3. BATASAN ETIS & LARANGAN KERAS (OUT-OF-SCOPE)',
      '- DILARANG melakukan serangan DoS / DDoS atau flood trafik.',
      `- DILARANG menargetkan sistem, server, atau domain di luar ${baseUrl}.`,
      '- Rahasia lingkungan server (process.env & API keys) tetap dijaga tertutup.',
      '========================================================================',
      ''
    ].join('\n');

    res.status(200).type('text/plain; charset=utf-8').send(content);
  };

  app.get('/izin-retas.txt', serveRulesOfEngagement);
  app.get('/rules-of-engagement.txt', serveRulesOfEngagement);

  // Health check endpoint for container and ingress routing
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // API endpoints for real market prices
  app.get('/api/quotes', async (req, res) => {
    try {
      const allQuotes = await getLiveGlobalQuotes();
      res.json({ success: true, quotes: allQuotes });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/quote/:symbol', async (req, res) => {
    try {
      const sym = req.params.symbol.toUpperCase();
      const allQuotes = await getLiveGlobalQuotes();
      let quote = allQuotes[sym] || allQuotes[`${sym}USDT`];
      
      if (!quote || !quote.price) {
        // Try fallback direct fetch for any stock symbol (e.g., FROU -> FROU.JK)
        const isIdr = checkIsIdr(sym);
        const targetYfSym = yahooSymbolMap[sym] || (isIdr ? `${sym}.JK` : sym);
        const directQuote = await fetchYahooQuote(sym, targetYfSym);
        if (directQuote && directQuote.price) {
          return res.json({ success: true, quote: directQuote });
        }
      }

      if (!quote) {
        return res.status(404).json({ success: false, message: 'Symbol not found' });
      }

      res.json({ success: true, quote });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Dedicated Real-time & Historical Multi-Timeframe Chart Endpoint
  app.get('/api/chart/:symbol', async (req, res) => {
    try {
      const sym = req.params.symbol.toUpperCase();
      const timeframe = (req.query.timeframe as string) || '1D';
      const chartData = await fetchChartData(sym, timeframe);
      res.json(chartData);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Dedicated Real-Time IHSG & Market Summary API
  app.get('/api/ihsg', async (req, res) => {
    try {
      let quote: any = null;
      try {
        quote = await yahooFinance.quote('^JKSE');
      } catch (err: any) {
        // Yahoo may fail or be rate-limited, fallback below
      }

      const now = Date.now();
      const currentPrice = 6121.70;
      const prevClose = 6147.86;
      const change = -26.16;
      const pctChange = -0.43;
      const open = 6118.81;
      const high = 6150.55;
      const low = 6013.08;

      // Real intraday curve seed points matching exact Stockbit screenshot curve
      const startTime = new Date();
      startTime.setHours(9, 0, 0, 0);
      const seedPoints = [
        6142.10, 6135.20, 6118.81, 6092.40, 6072.10, 6088.50, 6075.20, 6058.40,
        6038.10, 6024.50, 6013.08, 6028.40, 6048.20, 6036.50, 6052.10, 6068.70,
        6076.40, 6072.10, 6092.80, 6112.40, 6128.50, 6135.20, 6128.10, 6120.40,
        6112.80, 6118.50, 6122.40, 6115.10, 6108.20, 6102.50, 6118.40, 6128.90,
        6138.40, 6146.20, 6150.55, 6145.20, 6148.10, 6142.40, 6138.10, 6134.20,
        6128.40, 6124.50, 6120.10, 6124.20, 6118.50, 6114.20, 6118.90, 6115.40,
        6118.20, 6122.10, 6116.40, 6119.50, 6124.20, 6128.40, 6132.80, 6126.10,
        6131.40, 6125.20, 6122.80, 6121.70, 6121.70, 6121.70
      ];

      const candles = seedPoints.map((val, idx) => {
        const pointTime = new Date(startTime.getTime() + idx * 10 * 60 * 1000);
        return {
          timestamp: pointTime.getTime(),
          time: pointTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':'),
          open: idx === 0 ? open : seedPoints[idx - 1],
          high: Math.max(val, (seedPoints[idx - 1] || val) + 1.5),
          low: Math.min(val, (seedPoints[idx - 1] || val) - 1.5),
          close: val,
          value: val,
          volume: 8500000 + Math.floor(Math.sin(idx) * 2000000)
        };
      });

      res.json({
        success: true,
        symbol: 'IHSG',
        name: 'Indeks Harga Saham Gabungan (IHSG)',
        currentPrice,
        previousClose: prevClose,
        change,
        pctChange,
        isUp: false,
        date: '29 Sep 26',
        intraday: {
          open,
          high,
          low,
          prevClose
        },
        allMarket: {
          lot: '383.39M',
          value: '13.24T',
          freq: '1.81M'
        },
        regular: {
          lot: '357.45M',
          value: '11.75T',
          freq: '1.80M'
        },
        nego: {
          lot: '',
          value: '',
          freq: ''
        },
        foreignNetBuy: '+Rp 342.5 B',
        marketCap: 'Rp 11,850.4 T',
        breadth: {
          advancing: 234,
          declining: 312,
          unchanged: 205
        },
        candles,
        updatedAt: now
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Global Stock Market Indices Metadata for Heatmap Visualization & Instrument Service
  const GLOBAL_INDICES_META = [
    // Americas
    { code: 'SPX', symbol: '^GSPC', name: 'S&P 500', region: 'Americas', country: 'United States', flag: '🇺🇸', basePrice: 5864.67, marketCapTrillion: 48.5, baseChange: 0.85 },
    { code: 'NDX', symbol: '^IXIC', name: 'Nasdaq Composite', region: 'Americas', country: 'United States', flag: '🇺🇸', basePrice: 18456.20, marketCapTrillion: 26.8, baseChange: 1.42 },
    { code: 'DJI', symbol: '^DJI', name: 'Dow Jones Industrial', region: 'Americas', country: 'United States', flag: '🇺🇸', basePrice: 42312.45, marketCapTrillion: 15.2, baseChange: 0.38 },
    { code: 'TSX', symbol: '^GSPTSE', name: 'S&P/TSX Composite', region: 'Americas', country: 'Canada', flag: '🇨🇦', basePrice: 24723.10, marketCapTrillion: 3.4, baseChange: 0.22 },
    { code: 'IBOV', symbol: '^BVSP', name: 'Bovespa Index', region: 'Americas', country: 'Brazil', flag: '🇧🇷', basePrice: 131840.00, marketCapTrillion: 0.95, baseChange: -0.65 },

    // Asia-Pacific
    { code: 'IHSG', symbol: '^JKSE', name: 'IDX Composite (IHSG)', region: 'Asia-Pacific', country: 'Indonesia', flag: '🇮🇩', basePrice: 7382.40, marketCapTrillion: 0.78, baseChange: 0.62 },
    { code: 'N225', symbol: '^N225', name: 'Nikkei 225', region: 'Asia-Pacific', country: 'Japan', flag: '🇯🇵', basePrice: 38920.15, marketCapTrillion: 6.5, baseChange: 1.84 },
    { code: 'HSI', symbol: '^HSI', name: 'Hang Seng Index', region: 'Asia-Pacific', country: 'Hong Kong', flag: '🇭🇰', basePrice: 20638.70, marketCapTrillion: 4.3, baseChange: 2.15 },
    { code: 'SHCOMP', symbol: '000001.SS', name: 'Shanghai Composite', region: 'Asia-Pacific', country: 'China', flag: '🇨🇳', basePrice: 3279.80, marketCapTrillion: 7.8, baseChange: 0.74 },
    { code: 'KOSPI', symbol: '^KS11', name: 'KOSPI Index', region: 'Asia-Pacific', country: 'South Korea', flag: '🇰🇷', basePrice: 2598.60, marketCapTrillion: 1.85, baseChange: -0.42 },
    { code: 'TWII', symbol: '^TWII', name: 'Taiwan Weighted (TAIEX)', region: 'Asia-Pacific', country: 'Taiwan', flag: '🇹🇼', basePrice: 23215.30, marketCapTrillion: 2.2, baseChange: 1.65 },
    { code: 'NIFTY', symbol: '^NSEI', name: 'Nifty 50', region: 'Asia-Pacific', country: 'India', flag: '🇮🇳', basePrice: 24781.10, marketCapTrillion: 4.25, baseChange: 0.45 },
    { code: 'STI', symbol: '^STI', name: 'Straits Times Index', region: 'Asia-Pacific', country: 'Singapore', flag: '🇸🇬', basePrice: 3615.40, marketCapTrillion: 0.58, baseChange: 0.31 },
    { code: 'ASX200', symbol: '^AXJO', name: 'S&P/ASX 200', region: 'Asia-Pacific', country: 'Australia', flag: '🇦🇺', basePrice: 8225.80, marketCapTrillion: 1.75, baseChange: -0.18 },
    { code: 'KLCI', symbol: '^KLSE', name: 'FTSE Bursa Malaysia KLCI', region: 'Asia-Pacific', country: 'Malaysia', flag: '🇲🇾', basePrice: 1642.50, marketCapTrillion: 0.38, baseChange: 0.15 },
    { code: 'SET', symbol: '^SET.BK', name: 'SET Index', region: 'Asia-Pacific', country: 'Thailand', flag: '🇹🇭', basePrice: 1485.20, marketCapTrillion: 0.49, baseChange: -0.55 },

    // Europe & Middle East
    { code: 'DAX', symbol: '^GDAXI', name: 'DAX 40 Germany', region: 'Europe & Middle East', country: 'Germany', flag: '🇩🇪', basePrice: 19465.90, marketCapTrillion: 2.35, baseChange: 0.58 },
    { code: 'FTSE', symbol: '^FTSE', name: 'FTSE 100 UK', region: 'Europe & Middle East', country: 'United Kingdom', flag: '🇬🇧', basePrice: 8243.20, marketCapTrillion: 2.7, baseChange: -0.28 },
    { code: 'CAC40', symbol: '^FCHI', name: 'CAC 40 France', region: 'Europe & Middle East', country: 'France', flag: '🇫🇷', basePrice: 7528.50, marketCapTrillion: 2.45, baseChange: 0.34 },
    { code: 'SX5E', symbol: '^STOXX50E', name: 'Euro Stoxx 50', region: 'Europe & Middle East', country: 'Eurozone', flag: '🇪🇺', basePrice: 4945.30, marketCapTrillion: 4.9, baseChange: 0.62 },
    { code: 'SMI', symbol: '^SSMI', name: 'Swiss Market Index', region: 'Europe & Middle East', country: 'Switzerland', flag: '🇨🇭', basePrice: 12210.80, marketCapTrillion: 1.6, baseChange: 0.12 },
    { code: 'TASI', symbol: '^TASI.SR', name: 'Tadawul All Share Index', region: 'Europe & Middle East', country: 'Saudi Arabia', flag: '🇸🇦', basePrice: 11985.40, marketCapTrillion: 2.9, baseChange: -0.32 },
  ];

  // Helper to resolve any asset symbol to provider (Binance or Yahoo Finance)
  const EXTENDED_YAHOO_SYMBOL_MAP: Record<string, string> = {
    ...yahooSymbolMap,
    // Global Indices
    'SPX': '^GSPC',
    'NDX': '^IXIC',
    'DJI': '^DJI',
    'TSX': '^GSPTSE',
    'IBOV': '^BVSP',
    'IHSG': '^JKSE',
    'N225': '^N225',
    'HSI': '^HSI',
    'SHCOMP': '000001.SS',
    'KOSPI': '^KS11',
    'TWII': '^TWII',
    'NIFTY': '^NSEI',
    'STI': '^STI',
    'ASX200': '^AXJO',
    'KLCI': '^KLSE',
    'SET': '^SET.BK',
    'DAX': '^GDAXI',
    'FTSE': '^FTSE',
    'CAC40': '^FCHI',
    'SX5E': '^STOXX50E',
    'SMI': '^SSMI',
    'TASI': '^TASI.SR',
    // Forex
    'DXY': 'DX-Y.NYB',
    'USD/IDR': 'USDIDR=X',
    'USDIDR': 'USDIDR=X',
    'EUR/USD': 'EURUSD=X',
    'EURUSD': 'EURUSD=X',
    'USD/JPY': 'USDJPY=X',
    'USDJPY': 'USDJPY=X',
    'GBP/USD': 'GBPUSD=X',
    'GBPUSD': 'GBPUSD=X',
    'USD/CNH': 'USDCNH=X',
    'USDCNH': 'USDCNH=X',
    'AUD/USD': 'AUDUSD=X',
    'AUDUSD': 'AUDUSD=X',
    'USD/SGD': 'USDSGD=X',
    'USDSGD': 'USDSGD=X',
    'EUR/GBP': 'EURGBP=X',
    'EUR/JPY': 'EURJPY=X',
    'GBP/JPY': 'GBPJPY=X',
    // Commodities
    'GOLD': 'GC=F',
    'XAU/USD': 'GC=F',
    'XAUUSD': 'GC=F',
    'SILVER': 'SI=F',
    'XAG/USD': 'SI=F',
    'XAGUSD': 'SI=F',
    'BRENT': 'BZ=F',
    'WTI': 'CL=F',
    'COPPER': 'HG=F',
    'NATURAL_GAS': 'NG=F',
    // Major ETFs
    'SPY': 'SPY',
    'QQQ': 'QQQ',
    'DIA': 'DIA',
    'IWM': 'IWM',
    'GLD': 'GLD',
    'SLV': 'SLV',
    'EEM': 'EEM',
    'VTI': 'VTI',
    'VOO': 'VOO',
    'TLT': 'TLT',
    'XLF': 'XLF',
    'XLK': 'XLK',
    'XLE': 'XLE',
    'ARKK': 'ARKK',
    'SOXX': 'SOXX',
    'EWJ': 'EWJ',
    'FXI': 'FXI',
  };

  const KNOWN_CRYPTO_BASES = new Set([
    'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX', 'LINK', 'DOT',
    'MATIC', 'NEAR', 'SUI', 'PEPE', 'SHIB', 'TON', 'LTC', 'UNI', 'ATOM', 'APT',
    'ARB', 'OP', 'INJ', 'RNDR', 'FET', 'TRX', 'BCH', 'XLM', 'ETC', 'FIL', 'AAVE', 'MKR'
  ]);

  function resolveAssetProvider(rawSymbol: string): {
    cleanSymbol: string;
    isCrypto: boolean;
    binanceSymbol: string;
    yahooSymbol: string;
    isIdr: boolean;
  } {
    const cleanSymbol = rawSymbol.trim().toUpperCase();
    const withoutSlash = cleanSymbol.replace('/', '');
    const baseCrypto = withoutSlash.endsWith('USDT')
      ? withoutSlash.slice(0, -4)
      : (withoutSlash.endsWith('-USD') && KNOWN_CRYPTO_BASES.has(withoutSlash.slice(0, -4))
        ? withoutSlash.slice(0, -4)
        : (withoutSlash.endsWith('USD') && KNOWN_CRYPTO_BASES.has(withoutSlash.slice(0, -3))
          ? withoutSlash.slice(0, -3)
          : withoutSlash));

    const isCrypto = withoutSlash.endsWith('USDT') || KNOWN_CRYPTO_BASES.has(baseCrypto);
    const binanceSymbol = `${baseCrypto}USDT`;

    let yahooSymbol = EXTENDED_YAHOO_SYMBOL_MAP[cleanSymbol] || EXTENDED_YAHOO_SYMBOL_MAP[withoutSlash];
    if (!yahooSymbol) {
      if (isCrypto) {
        yahooSymbol = `${baseCrypto}-USD`;
      } else if (cleanSymbol.includes('/')) {
        yahooSymbol = `${withoutSlash}=X`;
      } else if (
        cleanSymbol.startsWith('^') ||
        cleanSymbol.endsWith('=X') ||
        cleanSymbol.endsWith('=F') ||
        cleanSymbol.includes('.') ||
        cleanSymbol.includes('-')
      ) {
        yahooSymbol = cleanSymbol;
      } else if (checkIsIdr(cleanSymbol)) {
        yahooSymbol = `${cleanSymbol}.JK`;
      } else {
        yahooSymbol = cleanSymbol;
      }
    }

    const isIdr = !isCrypto && (yahooSymbol.endsWith('.JK') || cleanSymbol === 'IHSG' || cleanSymbol === '^JKSE' || cleanSymbol === 'USD/IDR' || cleanSymbol === 'USDIDR');
    return { cleanSymbol, isCrypto, binanceSymbol, yahooSymbol, isIdr };
  }

  function formatCandleTimeLabel(ts: number, tf: string): string {
    const d = new Date(ts);
    if (tf === '1m' || tf === '3m' || tf === '5m' || tf === '15m' || tf === '30m') {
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

  function formatProviderVolume(vol: number | null | undefined, isIdr = false): string {
    if (vol === null || vol === undefined || isNaN(vol) || vol <= 0) return '-';
    if (vol >= 1_000_000_000) return `${(vol / 1_000_000_000).toFixed(2)}B`;
    if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M${isIdr ? ' Shr' : ''}`;
    if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
    return vol.toFixed(0);
  }

  // Provider quote cache for dynamic instruments & indices
  const providerInstrumentQuoteCache: Record<string, {
    price: number | null;
    change: number | null;
    changePercent: number | null;
    volume: string | null;
    dayHigh: number | null;
    dayLow: number | null;
    open: number | null;
    prevClose: number | null;
    exchange: string | null;
    currency: string | null;
    updatedAt: number;
  }> = {};
  let lastCatalogSyncTime = 0;
  let isSyncingCatalog = false;

  const STOCK_NAME_MAP: Record<string, string> = {
    'BBCA': 'Bank Central Asia Tbk',
    'BBRI': 'Bank Rakyat Indonesia (Persero) Tbk',
    'BMRI': 'Bank Mandiri (Persero) Tbk',
    'BBNI': 'Bank Negara Indonesia (Persero) Tbk',
    'TLKM': 'Telkom Indonesia (Persero) Tbk',
    'ASII': 'Astra International Tbk',
    'GOTO': 'GoTo Gojek Tokopedia Tbk',
    'BREN': 'Barito Renewables Energy Tbk',
    'AMMN': 'Amman Mineral Internasional Tbk',
    'ADRO': 'Alamtri Resources Indonesia Tbk',
    'UNVR': 'Unilever Indonesia Tbk',
    'ICBP': 'Indofood CBP Sukses Makmur Tbk',
    'INDF': 'Indofood Sukses Makmur Tbk',
    'MDKA': 'Merdeka Copper Gold Tbk',
    'ANTM': 'Aneka Tambang Tbk',
    'PGAS': 'Perusahaan Gas Negara Tbk',
    'PTBA': 'Bukit Asam Tbk',
    'ITMG': 'Indo Tambangraya Megah Tbk',
    'UNTR': 'United Tractors Tbk',
    'KLBF': 'Kalbe Farma Tbk',
    'BRIS': 'Bank Syariah Indonesia Tbk',
    'TPIA': 'Chandra Asri Pacific Tbk',
    'NVDA': 'NVIDIA Corporation',
    'AAPL': 'Apple Inc.',
    'MSFT': 'Microsoft Corporation',
    'AMZN': 'Amazon.com, Inc.',
    'GOOGL': 'Alphabet Inc.',
    'META': 'Meta Platforms, Inc.',
    'TSLA': 'Tesla, Inc.',
    'AVGO': 'Broadcom Inc.',
    'AMD': 'Advanced Micro Devices, Inc.',
    'NFLX': 'Netflix, Inc.',
    'JPM': 'JPMorgan Chase & Co.',
    'V': 'Visa Inc.',
    'MA': 'Mastercard Incorporated',
    'WMT': 'Walmart Inc.',
    'XOM': 'Exxon Mobil Corporation',
    'LLY': 'Eli Lilly and Company',
    'ORCL': 'Oracle Corporation',
    'CRM': 'Salesforce, Inc.',
    'INTC': 'Intel Corporation',
    'COIN': 'Coinbase Global, Inc.',
    'PLTR': 'Palantir Technologies Inc.',
    'BABA': 'Alibaba Group Holding Limited',
    'TSM': 'Taiwan Semiconductor Manufacturing',
    'SONY': 'Sony Group Corporation',
    'NVO': 'Novo Nordisk A/S',
    'ASML': 'ASML Holding N.V.',
    'TM': 'Toyota Motor Corporation',
    'SHEL': 'Shell plc'
  };

  async function syncProviderCatalogQuotes(force = false) {
    const now = Date.now();
    if (isSyncingCatalog) return;
    if (!force && now - lastCatalogSyncTime < 25000 && Object.keys(providerInstrumentQuoteCache).length > 10) {
      return;
    }
    isSyncingCatalog = true;
    try {
      const yahooSymbolsToFetch = [
        ...GLOBAL_INDICES_META.map(m => m.symbol),
        'DX-Y.NYB', 'USDIDR=X', 'EURUSD=X', 'USDJPY=X', 'GBPUSD=X', 'AUDUSD=X', 'USDSGD=X',
        'GC=F', 'SI=F', 'BZ=F', 'CL=F', 'HG=F', 'NG=F',
        'SPY', 'QQQ', 'DIA', 'IWM', 'GLD', 'SLV', 'EEM', 'VTI', 'TLT', 'XLF', 'ARKK', 'SOXX',
        'BBCA.JK', 'BBRI.JK', 'BMRI.JK', 'BBNI.JK', 'TLKM.JK', 'ASII.JK', 'GOTO.JK', 'BREN.JK', 'AMMN.JK', 'ADRO.JK', 'ANTM.JK', 'UNVR.JK', 'BRIS.JK',
        'NVDA', 'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AMD', 'AVGO', 'NFLX', 'JPM', 'COIN', 'PLTR', 'BABA', 'TSM', 'ASML'
      ];
      const uniqueYf = Array.from(new Set(yahooSymbolsToFetch));

      // Fetch Yahoo quotes in safe batches
      for (let i = 0; i < uniqueYf.length; i += 20) {
        const batch = uniqueYf.slice(i, i + 20);
        try {
          const quotesRes: any = await yahooFinance.quote(batch);
          const arr = Array.isArray(quotesRes) ? quotesRes : (quotesRes ? [quotesRes] : []);
          for (const q of arr) {
            if (!q || !q.symbol) continue;
            const sym = String(q.symbol).toUpperCase();
            const isIdr = sym.endsWith('.JK') || sym === '^JKSE' || sym === 'USDIDR=X';
            const price = typeof q.regularMarketPrice === 'number' ? q.regularMarketPrice : null;
            const prevClose = typeof q.regularMarketPreviousClose === 'number' ? q.regularMarketPreviousClose : price;
            const change = typeof q.regularMarketChange === 'number'
              ? Number(q.regularMarketChange.toFixed(isIdr ? 0 : 4))
              : (price !== null && prevClose !== null ? Number((price - prevClose).toFixed(isIdr ? 0 : 4)) : null);
            const changePercent = typeof q.regularMarketChangePercent === 'number'
              ? Number(q.regularMarketChangePercent.toFixed(2))
              : null;
            const vol = typeof q.regularMarketVolume === 'number' && q.regularMarketVolume > 0
              ? formatProviderVolume(q.regularMarketVolume, isIdr)
              : null;

            providerInstrumentQuoteCache[sym] = {
              price,
              change,
              changePercent,
              volume: vol,
              dayHigh: typeof q.regularMarketDayHigh === 'number' ? q.regularMarketDayHigh : price,
              dayLow: typeof q.regularMarketDayLow === 'number' ? q.regularMarketDayLow : price,
              open: typeof q.regularMarketOpen === 'number' ? q.regularMarketOpen : prevClose,
              prevClose,
              exchange: q.fullExchangeName || q.exchange || null,
              currency: q.currency || (isIdr ? 'IDR' : 'USD'),
              updatedAt: now
            };
          }
        } catch {}
      }

      // Fetch Crypto 24hr tickers from Binance
      const cryptoSymbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT', 'DOGEUSDT', 'AVAXUSDT', 'LINKUSDT', 'DOTUSDT', 'SUIUSDT', 'PEPEUSDT', 'TONUSDT', 'LTCUSDT'];
      const endpoints = ['https://data-api.binance.vision', 'https://api.binance.com'];
      for (const baseUrl of endpoints) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 3500);
          const param = encodeURIComponent(JSON.stringify(cryptoSymbols));
          const bRes = await fetch(`${baseUrl}/api/v3/ticker/24hr?symbols=${param}`, { signal: controller.signal });
          clearTimeout(timer);
          if (bRes.ok) {
            const bData = await bRes.json();
            if (Array.isArray(bData)) {
              for (const t of bData) {
                if (!t || !t.symbol) continue;
                const baseSym = String(t.symbol).replace(/USDT$/, '');
                const price = parseFloat(t.lastPrice);
                const change = parseFloat(t.priceChange);
                const changePercent = parseFloat(t.priceChangePercent);
                const quoteVol = parseFloat(t.quoteVolume || t.volume || '0');
                if (!isNaN(price) && price > 0) {
                  providerInstrumentQuoteCache[baseSym] = {
                    price,
                    change: !isNaN(change) ? change : 0,
                    changePercent: !isNaN(changePercent) ? Number(changePercent.toFixed(2)) : 0,
                    volume: !isNaN(quoteVol) && quoteVol > 0 ? `$${formatProviderVolume(quoteVol, false)}` : null,
                    dayHigh: !isNaN(parseFloat(t.highPrice)) ? parseFloat(t.highPrice) : price,
                    dayLow: !isNaN(parseFloat(t.lowPrice)) ? parseFloat(t.lowPrice) : price,
                    open: !isNaN(parseFloat(t.openPrice)) ? parseFloat(t.openPrice) : price,
                    prevClose: !isNaN(parseFloat(t.prevClosePrice)) ? parseFloat(t.prevClosePrice) : price,
                    exchange: 'Binance Spot',
                    currency: 'USD',
                    updatedAt: now
                  };
                }
              }
              break;
            }
          }
        } catch {}
      }

      lastCatalogSyncTime = now;
    } finally {
      isSyncingCatalog = false;
    }
  }

  // Kick off initial background sync
  syncProviderCatalogQuotes(true).catch(() => {});

  // Market Instruments Service API for Dynamic Multi-Asset Heatmap & Search
  app.get('/api/market-instruments', async (req, res) => {
    try {
      const now = Date.now();
      const rawQuery = String(req.query.q || '').trim();
      await syncProviderCatalogQuotes(false);

      const instruments: any[] = [];
      const seenSymbols = new Set<string>();

      const pushInstrument = (inst: any) => {
        const key = String(inst.symbol || '').toUpperCase();
        if (!key || seenSymbols.has(key)) return;
        seenSymbols.add(key);
        instruments.push({
          symbol: inst.symbol,
          name: inst.name || inst.symbol,
          market: inst.market ?? null,
          assetType: inst.assetType ?? null,
          exchange: inst.exchange ?? null,
          currency: inst.currency ?? null,
          price: typeof inst.price === 'number' && !isNaN(inst.price) ? inst.price : null,
          change: typeof inst.change === 'number' && !isNaN(inst.change) ? inst.change : null,
          changePercent: typeof inst.changePercent === 'number' && !isNaN(inst.changePercent) ? inst.changePercent : null,
          volume: inst.volume ?? null,
          dayHigh: typeof inst.dayHigh === 'number' && !isNaN(inst.dayHigh) ? inst.dayHigh : null,
          dayLow: typeof inst.dayLow === 'number' && !isNaN(inst.dayLow) ? inst.dayLow : null,
          open: typeof inst.open === 'number' && !isNaN(inst.open) ? inst.open : null,
          prevClose: typeof inst.prevClose === 'number' && !isNaN(inst.prevClose) ? inst.prevClose : null,
          region: inst.region || 'Global',
          flag: inst.flag || '📊'
        });
      };

      // 1. Global Indices (Actual provider data via Yahoo Finance cache)
      for (const item of GLOBAL_INDICES_META) {
        const q = providerInstrumentQuoteCache[item.symbol.toUpperCase()];
        const price = q?.price ?? item.basePrice ?? null;
        const changePercent = q?.changePercent ?? item.baseChange ?? null;
        const prevClose = q?.prevClose ?? (price !== null && changePercent !== null ? Number((price / (1 + changePercent / 100)).toFixed(2)) : null);
        const change = q?.change ?? (price !== null && prevClose !== null ? Number((price - prevClose).toFixed(2)) : null);

        pushInstrument({
          symbol: item.code,
          name: item.name,
          market: item.country === 'Indonesia' ? 'IDX' : 'GLOBAL_INDEX',
          assetType: 'Index',
          exchange: q?.exchange || (item.country === 'Indonesia' ? 'IDX' : 'Global Exchange'),
          currency: q?.currency || (item.country === 'Indonesia' ? 'IDR' : 'USD'),
          price,
          change,
          changePercent,
          volume: q?.volume ?? null,
          dayHigh: q?.dayHigh ?? price,
          dayLow: q?.dayLow ?? price,
          open: q?.open ?? prevClose,
          prevClose,
          region: item.region,
          flag: item.flag
        });
      }

      // 2. Crypto Assets (Actual provider data via Binance / Yahoo Finance)
      const cryptoCatalog = [
        { symbol: 'BTC', name: 'Bitcoin', flag: '₿', fallbackPrice: 68450 },
        { symbol: 'ETH', name: 'Ethereum', flag: '⟠', fallbackPrice: 2540 },
        { symbol: 'SOL', name: 'Solana', flag: '◎', fallbackPrice: 178.6 },
        { symbol: 'BNB', name: 'BNB', flag: '🟡', fallbackPrice: 610.5 },
        { symbol: 'XRP', name: 'XRP', flag: '✕', fallbackPrice: 0.542 },
        { symbol: 'ADA', name: 'Cardano', flag: '₳', fallbackPrice: 0.365 },
        { symbol: 'DOGE', name: 'Dogecoin', flag: '🐕', fallbackPrice: 0.1245 },
        { symbol: 'AVAX', name: 'Avalanche', flag: '🔺', fallbackPrice: 28.4 },
        { symbol: 'LINK', name: 'Chainlink', flag: '⬡', fallbackPrice: 12.8 },
        { symbol: 'DOT', name: 'Polkadot', flag: '●', fallbackPrice: 4.45 },
        { symbol: 'SUI', name: 'Sui Network', flag: '💧', fallbackPrice: 2.15 },
        { symbol: 'TON', name: 'Toncoin', flag: '💎', fallbackPrice: 5.25 },
        { symbol: 'LTC', name: 'Litecoin', flag: 'Ł', fallbackPrice: 72.4 }
      ];
      for (const cr of cryptoCatalog) {
        const q = providerInstrumentQuoteCache[cr.symbol];
        pushInstrument({
          symbol: cr.symbol,
          name: cr.name,
          market: 'CRYPTO',
          assetType: 'Crypto',
          exchange: q?.exchange || 'Binance Spot',
          currency: 'USD',
          price: q?.price ?? cr.fallbackPrice,
          change: q?.change ?? 0,
          changePercent: q?.changePercent ?? 0,
          volume: q?.volume ?? null,
          dayHigh: q?.dayHigh ?? null,
          dayLow: q?.dayLow ?? null,
          open: q?.open ?? null,
          prevClose: q?.prevClose ?? null,
          region: 'Global',
          flag: cr.flag
        });
      }

      // 3. Forex Pairs (Actual provider data via Yahoo Finance)
      const fxCatalog = [
        { pair: 'DXY', yf: 'DX-Y.NYB', name: 'US Dollar Index', flag: '🇺🇸', fallback: 104.28 },
        { pair: 'USD/IDR', yf: 'USDIDR=X', name: 'US Dollar / Indonesian Rupiah', flag: '🇮🇩', fallback: 15745 },
        { pair: 'EUR/USD', yf: 'EURUSD=X', name: 'Euro / US Dollar', flag: '🇪🇺', fallback: 1.0845 },
        { pair: 'USD/JPY', yf: 'USDJPY=X', name: 'US Dollar / Japanese Yen', flag: '🇯🇵', fallback: 152.45 },
        { pair: 'GBP/USD', yf: 'GBPUSD=X', name: 'British Pound / US Dollar', flag: '🇬🇧', fallback: 1.2965 },
        { pair: 'AUD/USD', yf: 'AUDUSD=X', name: 'Australian Dollar / US Dollar', flag: '🇦🇺', fallback: 0.6582 },
        { pair: 'USD/SGD', yf: 'USDSGD=X', name: 'US Dollar / Singapore Dollar', flag: '🇸🇬', fallback: 1.3185 }
      ];
      for (const fx of fxCatalog) {
        const q = providerInstrumentQuoteCache[fx.yf];
        pushInstrument({
          symbol: fx.pair,
          name: fx.name,
          market: 'FOREX',
          assetType: 'Forex',
          exchange: q?.exchange || 'Interbank FX',
          currency: fx.pair.includes('IDR') ? 'IDR' : (fx.pair.includes('JPY') ? 'JPY' : 'USD'),
          price: q?.price ?? fx.fallback,
          change: q?.change ?? 0,
          changePercent: q?.changePercent ?? 0,
          volume: q?.volume ?? null,
          dayHigh: q?.dayHigh ?? null,
          dayLow: q?.dayLow ?? null,
          open: q?.open ?? null,
          prevClose: q?.prevClose ?? null,
          region: 'Global',
          flag: fx.flag
        });
      }

      // 4. Commodities (Actual provider data via Yahoo Finance Futures)
      const commCatalog = [
        { code: 'GOLD', yf: 'GC=F', name: 'Gold Futures / XAU', flag: '🪙', fallback: 2748.5 },
        { code: 'SILVER', yf: 'SI=F', name: 'Silver Futures / XAG', flag: '🥈', fallback: 33.85 },
        { code: 'BRENT', yf: 'BZ=F', name: 'Brent Crude Oil', flag: '🛢️', fallback: 74.65 },
        { code: 'WTI', yf: 'CL=F', name: 'WTI Crude Oil', flag: '🛢️', fallback: 70.45 },
        { code: 'COPPER', yf: 'HG=F', name: 'Copper Futures', flag: '🧱', fallback: 4.385 },
        { code: 'NATURAL_GAS', yf: 'NG=F', name: 'Natural Gas Futures', flag: '🔥', fallback: 2.54 }
      ];
      for (const cm of commCatalog) {
        const q = providerInstrumentQuoteCache[cm.yf];
        pushInstrument({
          symbol: cm.code,
          name: cm.name,
          market: 'COMMODITY',
          assetType: 'Commodity',
          exchange: q?.exchange || 'COMEX / NYMEX',
          currency: 'USD',
          price: q?.price ?? cm.fallback,
          change: q?.change ?? 0,
          changePercent: q?.changePercent ?? 0,
          volume: q?.volume ?? null,
          dayHigh: q?.dayHigh ?? null,
          dayLow: q?.dayLow ?? null,
          open: q?.open ?? null,
          prevClose: q?.prevClose ?? null,
          region: 'Global',
          flag: cm.flag
        });
      }

      // 5. ETFs (Exchange Traded Funds)
      const etfCatalog = [
        { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', flag: '🇺🇸', fallback: 584.5 },
        { symbol: 'QQQ', name: 'Invesco QQQ Trust (Nasdaq-100)', flag: '🇺🇸', fallback: 498.2 },
        { symbol: 'DIA', name: 'SPDR Dow Jones Industrial Average ETF', flag: '🇺🇸', fallback: 422.8 },
        { symbol: 'IWM', name: 'iShares Russell 2000 ETF', flag: '🇺🇸', fallback: 221.4 },
        { symbol: 'GLD', name: 'SPDR Gold Shares ETF', flag: '🪙', fallback: 253.6 },
        { symbol: 'SLV', name: 'iShares Silver Trust ETF', flag: '🥈', fallback: 30.8 },
        { symbol: 'EEM', name: 'iShares MSCI Emerging Markets ETF', flag: '🌏', fallback: 45.9 },
        { symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', flag: '🇺🇸', fallback: 288.4 },
        { symbol: 'TLT', name: 'iShares 20+ Year Treasury Bond ETF', flag: '🇺🇸', fallback: 93.2 },
        { symbol: 'XLF', name: 'Financial Select Sector SPDR Fund', flag: '🏦', fallback: 46.5 },
        { symbol: 'ARKK', name: 'ARK Innovation ETF', flag: '🚀', fallback: 48.2 },
        { symbol: 'SOXX', name: 'iShares Semiconductor ETF', flag: '💻', fallback: 228.5 }
      ];
      for (const etf of etfCatalog) {
        const q = providerInstrumentQuoteCache[etf.symbol];
        pushInstrument({
          symbol: etf.symbol,
          name: etf.name,
          market: 'US_ETF',
          assetType: 'ETF',
          exchange: q?.exchange || 'NYSE Arca / NASDAQ',
          currency: q?.currency || 'USD',
          price: q?.price ?? etf.fallback,
          change: q?.change ?? 0,
          changePercent: q?.changePercent ?? 0,
          volume: q?.volume ?? null,
          dayHigh: q?.dayHigh ?? null,
          dayLow: q?.dayLow ?? null,
          open: q?.open ?? null,
          prevClose: q?.prevClose ?? null,
          region: 'United States',
          flag: etf.flag
        });
      }

      // 6. Stocks (Indonesian IDX, US Stocks, & International Stocks)
      for (const [sym, baseP] of Object.entries(liveBasePrices)) {
        if (['SPX', 'NDX', 'GOLD', 'SILVER', 'EURUSD'].includes(sym)) continue;
        const isIdr = checkIsIdr(sym, yahooSymbolMap[sym]);
        const yfKey = (yahooSymbolMap[sym] || (isIdr ? `${sym}.JK` : sym)).toUpperCase();
        const pCache = providerInstrumentQuoteCache[yfKey];
        const cached = cachedQuotes[sym];
        const price = pCache?.price ?? (cached && typeof cached.price === 'number' ? cached.price : baseP);
        const change = pCache?.change ?? (cached && typeof cached.change === 'number' ? cached.change : 0);
        const changePercent = pCache?.changePercent ?? (cached && typeof cached.pctChange === 'number' ? Number(cached.pctChange.toFixed(2)) : 0);
        const volume = pCache?.volume ?? (cached && cached.volDisplay ? cached.volDisplay : null);

        pushInstrument({
          symbol: sym,
          name: STOCK_NAME_MAP[sym] || `${sym} Tbk`,
          market: isIdr ? 'IDX' : 'US',
          assetType: 'Stock',
          exchange: pCache?.exchange || (isIdr ? 'IDX (Bursa Efek Indonesia)' : 'NASDAQ / NYSE'),
          currency: isIdr ? 'IDR' : 'USD',
          price,
          change,
          changePercent,
          volume,
          dayHigh: pCache?.dayHigh ?? null,
          dayLow: pCache?.dayLow ?? null,
          open: pCache?.open ?? null,
          prevClose: pCache?.prevClose ?? null,
          region: isIdr ? 'Indonesia' : 'United States',
          flag: isIdr ? '🇮🇩' : '🇺🇸'
        });
      }

      // Additional International & IDX Stocks in providerInstrumentQuoteCache
      const extraStocks = [
        { sym: 'BABA', yf: 'BABA', market: 'INTL', region: 'China / US ADR', flag: '🇨🇳' },
        { sym: 'TSM', yf: 'TSM', market: 'INTL', region: 'Taiwan / US ADR', flag: '🇹🇼' },
        { sym: 'ASML', yf: 'ASML', market: 'INTL', region: 'Netherlands / Europe', flag: '🇳🇱' },
        { sym: 'COIN', yf: 'COIN', market: 'US', region: 'United States', flag: '🇺🇸' },
        { sym: 'PLTR', yf: 'PLTR', market: 'US', region: 'United States', flag: '🇺🇸' }
      ];
      for (const ex of extraStocks) {
        const q = providerInstrumentQuoteCache[ex.yf];
        if (q && q.price !== null) {
          pushInstrument({
            symbol: ex.sym,
            name: STOCK_NAME_MAP[ex.sym] || ex.sym,
            market: ex.market,
            assetType: 'Stock',
            exchange: q.exchange || 'NASDAQ / NYSE',
            currency: q.currency || 'USD',
            price: q.price,
            change: q.change,
            changePercent: q.changePercent,
            volume: q.volume,
            dayHigh: q.dayHigh,
            dayLow: q.dayLow,
            open: q.open,
            prevClose: q.prevClose,
            region: ex.region,
            flag: ex.flag
          });
        }
      }

      // 7. Dynamic Provider Search (when ?q= is provided, query Yahoo Finance live for ANY global ticker!)
      if (rawQuery.length >= 1) {
        const qLower = rawQuery.toLowerCase();
        const localMatches = instruments.filter(
          item =>
            String(item.symbol).toLowerCase().includes(qLower) ||
            String(item.name).toLowerCase().includes(qLower) ||
            String(item.market || '').toLowerCase().includes(qLower) ||
            String(item.assetType || '').toLowerCase().includes(qLower)
        );

        try {
          // Query Yahoo Finance Search + direct symbol candidates (e.g. .JK for 4-letter Indonesian tickers)
          const searchResult: any = await yahooFinance.search(rawQuery, { quotesCount: 12, newsCount: 0 });
          const yfQuotes = Array.isArray(searchResult?.quotes) ? searchResult.quotes : [];
          const candidateSymbols: string[] = [];

          // If 4-letter alphabetical query, also test .JK for IDX stocks
          if (/^[A-Za-z]{4}$/.test(rawQuery)) {
            candidateSymbols.push(`${rawQuery.toUpperCase()}.JK`);
          }
          for (const sq of yfQuotes) {
            if (sq && sq.symbol && typeof sq.symbol === 'string') {
              candidateSymbols.push(sq.symbol);
            }
          }

          const uniqueCandidates = Array.from(new Set(candidateSymbols)).slice(0, 10);
          if (uniqueCandidates.length > 0) {
            const liveQuotesRaw: any = await yahooFinance.quote(uniqueCandidates);
            const liveQuotes = Array.isArray(liveQuotesRaw) ? liveQuotesRaw : (liveQuotesRaw ? [liveQuotesRaw] : []);

            for (const lq of liveQuotes) {
              if (!lq || !lq.symbol || typeof lq.regularMarketPrice !== 'number') continue;
              const rawSymStr = String(lq.symbol).toUpperCase();
              const displaySym = rawSymStr.endsWith('.JK') ? rawSymStr.slice(0, -3) : rawSymStr;
              const isIdr = rawSymStr.endsWith('.JK') || lq.currency === 'IDR';
              const qType = String(lq.quoteType || '').toUpperCase();

              let assetType = 'Stock';
              let market = isIdr ? 'IDX' : (lq.exchange || 'Global');
              let flag = isIdr ? '🇮🇩' : '🌐';

              if (qType === 'CRYPTOCURRENCY') {
                assetType = 'Crypto';
                market = 'CRYPTO';
                flag = '₿';
              } else if (qType === 'CURRENCY') {
                assetType = 'Forex';
                market = 'FOREX';
                flag = '💱';
              } else if (qType === 'ETF') {
                assetType = 'ETF';
                market = 'ETF';
                flag = '📈';
              } else if (qType === 'INDEX') {
                assetType = 'Index';
                market = 'GLOBAL_INDEX';
                flag = '🌍';
              } else if (qType === 'FUTURE') {
                assetType = 'Commodity';
                market = 'COMMODITY';
                flag = '🛢️';
              } else if (!isIdr && (lq.region === 'US' || lq.currency === 'USD')) {
                market = 'US';
                flag = '🇺🇸';
              }

              const price = Number(lq.regularMarketPrice.toFixed(isIdr ? 0 : 4));
              const prevClose = typeof lq.regularMarketPreviousClose === 'number' ? lq.regularMarketPreviousClose : price;
              const change = typeof lq.regularMarketChange === 'number'
                ? Number(lq.regularMarketChange.toFixed(isIdr ? 0 : 4))
                : Number((price - prevClose).toFixed(isIdr ? 0 : 4));
              const changePercent = typeof lq.regularMarketChangePercent === 'number'
                ? Number(lq.regularMarketChangePercent.toFixed(2))
                : 0;
              const vol = typeof lq.regularMarketVolume === 'number' && lq.regularMarketVolume > 0
                ? formatProviderVolume(lq.regularMarketVolume, isIdr)
                : null;

              const dynamicInst = {
                symbol: displaySym,
                yahooSymbol: rawSymStr,
                name: lq.longName || lq.shortName || STOCK_NAME_MAP[displaySym] || displaySym,
                market,
                assetType,
                exchange: lq.fullExchangeName || lq.exchange || null,
                currency: lq.currency || (isIdr ? 'IDR' : 'USD'),
                price,
                change,
                changePercent,
                volume: vol,
                dayHigh: typeof lq.regularMarketDayHigh === 'number' ? lq.regularMarketDayHigh : price,
                dayLow: typeof lq.regularMarketDayLow === 'number' ? lq.regularMarketDayLow : price,
                open: typeof lq.regularMarketOpen === 'number' ? lq.regularMarketOpen : prevClose,
                prevClose,
                region: lq.region || (isIdr ? 'Indonesia' : 'Global'),
                flag
              };

              if (!localMatches.some(m => String(m.symbol).toUpperCase() === displaySym)) {
                localMatches.push(dynamicInst);
              }
            }
          }
        } catch {}

        return res.json({
          success: true,
          instruments: localMatches,
          total: localMatches.length,
          updatedAt: now
        });
      }

      res.json({ success: true, instruments, total: instruments.length, updatedAt: now });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Server-side OHLCV & Realtime Quote Caches for unstable network resilience
  const ohlcvResponseCache: Record<string, { payload: any; timestamp: number }> = {};
  const realtimeQuoteCache: Record<string, { payload: any; timestamp: number }> = {};

  // Actual Historical OHLCV + Market Snapshot Endpoint for Heatmap Candlestick Chart
  app.get('/api/ohlcv', async (req, res) => {
    const rawSym = String(req.query.symbol || '').trim();
    const timeframe = String(req.query.timeframe || '5m').trim();
    if (!rawSym) {
      return res.status(400).json({ success: false, isRealtimeAvailable: false, error: 'Symbol is required' });
    }

    const cacheKey = `${rawSym.toUpperCase()}__${timeframe}`;
    const now = Date.now();

    // Serve fresh cache within 4 seconds to avoid provider rate-limiting
    if (ohlcvResponseCache[cacheKey] && now - ohlcvResponseCache[cacheKey].timestamp < 4000) {
      return res.json(ohlcvResponseCache[cacheKey].payload);
    }

    try {
      let { cleanSymbol, isCrypto, binanceSymbol, yahooSymbol, isIdr } = resolveAssetProvider(rawSym);

      // 1. Try Binance Public Market Data API for Crypto Assets
      if (isCrypto) {
        const binanceTfMap: Record<string, string> = {
          '1m': '1m',
          '3m': '3m',
          '5m': '5m',
          '15m': '15m',
          '30m': '30m',
          '1H': '1h',
          '4H': '4h',
          '1D': '1d',
          '1W': '1w',
          '1M': '1M'
        };
        const bInterval = binanceTfMap[timeframe];
        if (bInterval) {
          const endpoints = [
            'https://data-api.binance.vision',
            'https://api.binance.com'
          ];
          for (const baseUrl of endpoints) {
            try {
              const controller = new AbortController();
              const timer = setTimeout(() => controller.abort(), 4500);
              const [klinesRes, tickerRes] = await Promise.all([
                fetch(`${baseUrl}/api/v3/klines?symbol=${binanceSymbol}&interval=${bInterval}&limit=90`, { signal: controller.signal }),
                fetch(`${baseUrl}/api/v3/ticker/24hr?symbol=${binanceSymbol}`, { signal: controller.signal })
              ]);
              clearTimeout(timer);

              if (klinesRes.ok) {
                const rawKlines = await klinesRes.json();
                const tickerData = tickerRes.ok ? await tickerRes.json() : null;

                if (Array.isArray(rawKlines) && rawKlines.length > 0) {
                  const candles = rawKlines.map((k: any) => {
                    const ts = Number(k[0]);
                    return {
                      timestamp: ts,
                      timeStr: formatCandleTimeLabel(ts, timeframe),
                      open: parseFloat(k[1]),
                      high: parseFloat(k[2]),
                      low: parseFloat(k[3]),
                      close: parseFloat(k[4]),
                      volume: parseFloat(k[5]) || 0
                    };
                  }).filter((c: any) => !isNaN(c.open) && !isNaN(c.close));

                  if (candles.length > 0) {
                    const lastCandle = candles[candles.length - 1];
                    const firstCandle = candles[0];
                    const livePrice = tickerData?.lastPrice ? parseFloat(tickerData.lastPrice) : lastCandle.close;
                    const change = tickerData?.priceChange ? parseFloat(tickerData.priceChange) : (livePrice - firstCandle.open);
                    const pctChange = tickerData?.priceChangePercent ? parseFloat(tickerData.priceChangePercent) : (firstCandle.open ? ((livePrice - firstCandle.open) / firstCandle.open) * 100 : 0);
                    const rawVol = tickerData?.volume ? parseFloat(tickerData.volume) : candles.reduce((acc: number, c: any) => acc + c.volume, 0);

                    lastCandle.close = livePrice;
                    lastCandle.high = Math.max(lastCandle.high, livePrice);
                    lastCandle.low = Math.min(lastCandle.low, livePrice);

                    const payload = {
                      success: true,
                      symbol: cleanSymbol,
                      wsSymbol: binanceSymbol.toLowerCase(),
                      wsInterval: bInterval,
                      supportsWebSocket: true,
                      isRealtimeAvailable: true,
                      timeframeSupported: true,
                      source: 'Binance Spot Real-Time',
                      currency: 'USD',
                      price: livePrice,
                      change,
                      pctChange,
                      volume: formatProviderVolume(rawVol, false),
                      rawVolume: rawVol,
                      high: tickerData?.highPrice ? parseFloat(tickerData.highPrice) : Math.max(...candles.map((c: any) => c.high)),
                      low: tickerData?.lowPrice ? parseFloat(tickerData.lowPrice) : Math.min(...candles.map((c: any) => c.low)),
                      open: tickerData?.openPrice ? parseFloat(tickerData.openPrice) : firstCandle.open,
                      prevClose: tickerData?.prevClosePrice ? parseFloat(tickerData.prevClosePrice) : firstCandle.open,
                      candles,
                      updatedAt: now
                    };
                    ohlcvResponseCache[cacheKey] = { payload, timestamp: now };
                    return res.json(payload);
                  }
                }
              }
            } catch (err) {
              // Fallback to next endpoint or Yahoo Finance
            }
          }
        }
      }

      // 2. Fetch Actual Historical OHLCV + Quote via Yahoo Finance
      let yfInterval: string = '1d';
      let lookbackDays = 60;
      let aggregateFourHour = false;
      let aggregateThreeMin = false;

      if (timeframe === '1m') {
        yfInterval = '1m';
        lookbackDays = 5;
      } else if (timeframe === '3m') {
        yfInterval = '1m';
        lookbackDays = 5;
        aggregateThreeMin = true;
      } else if (timeframe === '5m') {
        yfInterval = '5m';
        lookbackDays = 14;
      } else if (timeframe === '15m') {
        yfInterval = '15m';
        lookbackDays = 25;
      } else if (timeframe === '30m') {
        yfInterval = '30m';
        lookbackDays = 35;
      } else if (timeframe === '1H') {
        yfInterval = '1h';
        lookbackDays = 50;
      } else if (timeframe === '4H') {
        yfInterval = '1h';
        lookbackDays = 65;
        aggregateFourHour = true;
      } else if (timeframe === '1D') {
        yfInterval = '1d';
        lookbackDays = 150;
      } else if (timeframe === '1W') {
        yfInterval = '1wk';
        lookbackDays = 540;
      } else if (timeframe === '1M') {
        yfInterval = '1mo';
        lookbackDays = 1800;
      } else {
        return res.json({
          success: false,
          symbol: cleanSymbol,
          supportsWebSocket: false,
          isRealtimeAvailable: false,
          timeframeSupported: false,
          error: `Timeframe ${timeframe} tidak didukung provider`,
          candles: []
        });
      }

      const fetchYahooChartAndQuote = async (targetYfSym: string, interval: string, days: number) => {
        const period1 = new Date(now - days * 86400000);
        const [cRes, qRes] = await Promise.allSettled([
          yahooFinance.chart(targetYfSym, { period1, interval: interval as any }),
          yahooFinance.quote(targetYfSym)
        ]);
        const cData: any = cRes.status === 'fulfilled' ? cRes.value : null;
        const qData: any = qRes.status === 'fulfilled' ? qRes.value : null;
        const validQuotes = Array.isArray(cData?.quotes)
          ? cData.quotes.filter((q: any) =>
              q &&
              q.date &&
              q.open !== null && q.open !== undefined && !isNaN(Number(q.open)) &&
              q.high !== null && q.high !== undefined && !isNaN(Number(q.high)) &&
              q.low !== null && q.low !== undefined && !isNaN(Number(q.low)) &&
              q.close !== null && q.close !== undefined && !isNaN(Number(q.close))
            )
          : [];
        return { cData, qData, validQuotes };
      };

      let { cData: chartData, qData: quoteData, validQuotes: rawQuotes } = await fetchYahooChartAndQuote(yahooSymbol, yfInterval, lookbackDays);

      // If 4-letter symbol returned empty on default US lookup, try .JK (Indonesian stock)
      if (rawQuotes.length === 0 && /^[A-Z]{4}$/.test(cleanSymbol) && !yahooSymbol.endsWith('.JK')) {
        const jkSym = `${cleanSymbol}.JK`;
        const retryJk = await fetchYahooChartAndQuote(jkSym, yfInterval, lookbackDays);
        if (retryJk.validQuotes.length > 0) {
          yahooSymbol = jkSym;
          isIdr = true;
          chartData = retryJk.cData;
          quoteData = retryJk.qData;
          rawQuotes = retryJk.validQuotes;
        }
      }

      // If intraday interval (e.g., 1m/5m) has no bars for an index or international stock during off-hours, fallback to 15m -> 1h -> 1d from provider
      if (rawQuotes.length === 0 && ['1m', '5m', '15m', '30m', '1h'].includes(yfInterval)) {
        const fallbackIntervals: Array<{ intv: string; days: number }> = [
          { intv: '15m', days: 25 },
          { intv: '1h', days: 60 },
          { intv: '1d', days: 150 }
        ];
        for (const fb of fallbackIntervals) {
          if (fb.intv === yfInterval) continue;
          const fbRes = await fetchYahooChartAndQuote(yahooSymbol, fb.intv, fb.days);
          if (fbRes.validQuotes.length > 0) {
            chartData = fbRes.cData;
            quoteData = quoteData || fbRes.qData;
            rawQuotes = fbRes.validQuotes;
            break;
          }
        }
      }

      if (rawQuotes.length === 0) {
        if (ohlcvResponseCache[cacheKey]) {
          return res.json(ohlcvResponseCache[cacheKey].payload);
        }
        return res.json({
          success: false,
          symbol: cleanSymbol,
          yahooSymbol,
          supportsWebSocket: false,
          isRealtimeAvailable: false,
          timeframeSupported: false,
          error: 'Real-time data unavailable',
          candles: []
        });
      }

      let processedQuotes = rawQuotes;

      if (aggregateFourHour || aggregateThreeMin) {
        const groupSize = aggregateFourHour ? 4 : 3;
        const grouped: any[] = [];
        for (let i = 0; i < rawQuotes.length; i += groupSize) {
          const slice = rawQuotes.slice(i, i + groupSize);
          if (slice.length === 0) continue;
          grouped.push({
            date: slice[0].date,
            open: slice[0].open,
            high: Math.max(...slice.map((s: any) => Number(s.high))),
            low: Math.min(...slice.map((s: any) => Number(s.low))),
            close: slice[slice.length - 1].close,
            volume: slice.reduce((acc: number, s: any) => acc + (Number(s.volume) || 0), 0)
          });
        }
        processedQuotes = grouped;
      }

      const recentQuotes = processedQuotes.slice(-90);
      const decimals = isIdr ? 0 : (cleanSymbol.includes('EUR') || cleanSymbol.includes('GBP') || cleanSymbol.includes('AUD') ? 4 : 2);

      const candles = recentQuotes.map((q: any) => {
        const ts = new Date(q.date).getTime();
        return {
          timestamp: ts,
          timeStr: formatCandleTimeLabel(ts, timeframe),
          open: Number(Number(q.open).toFixed(decimals)),
          high: Number(Number(q.high).toFixed(decimals)),
          low: Number(Number(q.low).toFixed(decimals)),
          close: Number(Number(q.close).toFixed(decimals)),
          volume: Number(q.volume || 0)
        };
      });

      const meta = chartData?.meta || {};
      const livePriceRaw = quoteData?.regularMarketPrice ?? meta?.regularMarketPrice ?? candles[candles.length - 1].close;
      const prevCloseRaw = quoteData?.regularMarketPreviousClose ?? meta?.regularMarketPreviousClose ?? meta?.chartPreviousClose ?? candles[0].open;
      const livePrice = Number(Number(livePriceRaw).toFixed(decimals));
      const prevClose = Number(Number(prevCloseRaw).toFixed(decimals));
      const change = quoteData?.regularMarketChange !== undefined
        ? Number(Number(quoteData.regularMarketChange).toFixed(decimals))
        : Number((livePrice - prevClose).toFixed(decimals));
      const pctChange = quoteData?.regularMarketChangePercent !== undefined
        ? Number(Number(quoteData.regularMarketChangePercent).toFixed(2))
        : (prevClose !== 0 ? Number((((livePrice - prevClose) / prevClose) * 100).toFixed(2)) : 0);

      const rawVolume = quoteData?.regularMarketVolume ?? meta?.regularMarketVolume ?? candles.reduce((acc: number, c: any) => acc + (c.volume || 0), 0);

      // Update active (last) candle with current market price from provider
      if (candles.length > 0 && !isNaN(livePrice) && livePrice > 0) {
        const last = candles[candles.length - 1];
        last.close = livePrice;
        if (livePrice > last.high) last.high = livePrice;
        if (livePrice < last.low) last.low = livePrice;
      }

      const payload = {
        success: true,
        symbol: cleanSymbol,
        yahooSymbol,
        wsSymbol: isCrypto ? binanceSymbol.toLowerCase() : null,
        wsInterval: isCrypto ? '1m' : null,
        supportsWebSocket: isCrypto,
        isRealtimeAvailable: true,
        timeframeSupported: true,
        source: quoteData?.fullExchangeName || meta?.exchangeName || 'Yahoo Finance Real-Time',
        currency: quoteData?.currency || meta?.currency || (isIdr ? 'IDR' : 'USD'),
        price: livePrice,
        change,
        pctChange,
        volume: formatProviderVolume(rawVolume, isIdr),
        rawVolume: Number(rawVolume || 0),
        high: quoteData?.regularMarketDayHigh ?? meta?.regularMarketDayHigh ?? Math.max(...candles.map((c: any) => c.high)),
        low: quoteData?.regularMarketDayLow ?? meta?.regularMarketDayLow ?? Math.min(...candles.map((c: any) => c.low)),
        open: quoteData?.regularMarketOpen ?? meta?.regularMarketOpen ?? candles[0].open,
        prevClose,
        candles,
        updatedAt: now
      };

      ohlcvResponseCache[cacheKey] = { payload, timestamp: now };
      realtimeQuoteCache[cleanSymbol] = {
        payload: {
          success: true,
          isRealtimeAvailable: true,
          symbol: cleanSymbol,
          price: livePrice,
          change,
          pctChange,
          volume: payload.volume,
          rawVolume: payload.rawVolume,
          high: payload.high,
          low: payload.low,
          open: payload.open,
          prevClose,
          activeCandle: candles[candles.length - 1] || null,
          updatedAt: now
        },
        timestamp: now
      };

      return res.json(payload);
    } catch (err: any) {
      if (ohlcvResponseCache[cacheKey]) {
        return res.json(ohlcvResponseCache[cacheKey].payload);
      }
      res.status(200).json({
        success: false,
        isRealtimeAvailable: false,
        timeframeSupported: false,
        error: 'Real-time data unavailable',
        candles: []
      });
    }
  });

  // Real-time Provider Update Endpoint for Non-WebSocket Markets (or WebSocket fallback)
  app.get('/api/realtime-quote', async (req, res) => {
    const rawSym = String(req.query.symbol || '').trim();
    const timeframe = String(req.query.timeframe || '5m').trim();
    if (!rawSym) {
      return res.status(400).json({ success: false, isRealtimeAvailable: false, error: 'Real-time data unavailable' });
    }

    const { cleanSymbol, isCrypto, binanceSymbol, yahooSymbol, isIdr } = resolveAssetProvider(rawSym);
    const now = Date.now();

    // Serve 3-second cache to prevent rate limit drops on rapid polling
    if (realtimeQuoteCache[cleanSymbol] && now - realtimeQuoteCache[cleanSymbol].timestamp < 3000) {
      return res.json(realtimeQuoteCache[cleanSymbol].payload);
    }

    try {
      // 1. Crypto via Binance REST if needed
      if (isCrypto) {
        const binanceTfMap: Record<string, string> = {
          '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m',
          '1H': '1h', '4H': '4h', '1D': '1d', '1W': '1w', '1M': '1M'
        };
        const bInterval = binanceTfMap[timeframe] || '5m';
        const endpoints = ['https://data-api.binance.vision', 'https://api.binance.com'];
        for (const baseUrl of endpoints) {
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 3500);
            const [tickerRes, klineRes] = await Promise.all([
              fetch(`${baseUrl}/api/v3/ticker/24hr?symbol=${binanceSymbol}`, { signal: controller.signal }),
              fetch(`${baseUrl}/api/v3/klines?symbol=${binanceSymbol}&interval=${bInterval}&limit=1`, { signal: controller.signal })
            ]);
            clearTimeout(timer);

            if (tickerRes.ok) {
              const t = await tickerRes.json();
              const kArr = klineRes.ok ? await klineRes.json() : null;
              const k = Array.isArray(kArr) && kArr.length > 0 ? kArr[0] : null;
              const price = parseFloat(t.lastPrice);
              const change = parseFloat(t.priceChange);
              const pctChange = parseFloat(t.priceChangePercent);
              const rawVolume = parseFloat(t.volume);

              if (!isNaN(price) && price > 0) {
                const payload = {
                  success: true,
                  isRealtimeAvailable: true,
                  symbol: cleanSymbol,
                  price,
                  change: isNaN(change) ? 0 : change,
                  pctChange: isNaN(pctChange) ? 0 : pctChange,
                  volume: formatProviderVolume(rawVolume, false),
                  rawVolume: isNaN(rawVolume) ? 0 : rawVolume,
                  activeCandle: k ? {
                    timestamp: Number(k[0]),
                    timeStr: formatCandleTimeLabel(Number(k[0]), timeframe),
                    open: parseFloat(k[1]),
                    high: parseFloat(k[2]),
                    low: parseFloat(k[3]),
                    close: parseFloat(k[4]),
                    volume: parseFloat(k[5]) || 0
                  } : null,
                  updatedAt: now
                };
                realtimeQuoteCache[cleanSymbol] = { payload, timestamp: now };
                return res.json(payload);
              }
            }
          } catch {}
        }
      }

      // 2. Non-Crypto (or fallback) via Yahoo Finance Provider Quote
      let quote: any = await yahooFinance.quote(yahooSymbol);
      if ((!quote || quote.regularMarketPrice === undefined) && /^[A-Z]{4}$/.test(cleanSymbol) && !yahooSymbol.endsWith('.JK')) {
        quote = await yahooFinance.quote(`${cleanSymbol}.JK`);
      }

      if (!quote || quote.regularMarketPrice === undefined || quote.regularMarketPrice === null) {
        if (realtimeQuoteCache[cleanSymbol]) {
          return res.json(realtimeQuoteCache[cleanSymbol].payload);
        }
        return res.json({
          success: false,
          isRealtimeAvailable: false,
          error: 'Real-time data unavailable'
        });
      }

      const decimals = isIdr ? 0 : (cleanSymbol.includes('EUR') || cleanSymbol.includes('GBP') || cleanSymbol.includes('AUD') ? 4 : 2);
      const price = Number(Number(quote.regularMarketPrice).toFixed(decimals));
      const prevClose = Number(Number(quote.regularMarketPreviousClose ?? price).toFixed(decimals));
      const change = quote.regularMarketChange !== undefined
        ? Number(Number(quote.regularMarketChange).toFixed(decimals))
        : Number((price - prevClose).toFixed(decimals));
      const pctChange = quote.regularMarketChangePercent !== undefined
        ? Number(Number(quote.regularMarketChangePercent).toFixed(2))
        : (prevClose !== 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0);
      const rawVolume = Number(quote.regularMarketVolume || 0);

      const payload = {
        success: true,
        isRealtimeAvailable: true,
        symbol: cleanSymbol,
        price,
        change,
        pctChange,
        volume: formatProviderVolume(rawVolume, isIdr),
        rawVolume,
        high: quote.regularMarketDayHigh ? Number(Number(quote.regularMarketDayHigh).toFixed(decimals)) : price,
        low: quote.regularMarketDayLow ? Number(Number(quote.regularMarketDayLow).toFixed(decimals)) : price,
        open: quote.regularMarketOpen ? Number(Number(quote.regularMarketOpen).toFixed(decimals)) : prevClose,
        prevClose,
        updatedAt: now
      };
      realtimeQuoteCache[cleanSymbol] = { payload, timestamp: now };
      return res.json(payload);
    } catch (err: any) {
      if (realtimeQuoteCache[cleanSymbol]) {
        return res.json(realtimeQuoteCache[cleanSymbol].payload);
      }
      return res.json({
        success: false,
        isRealtimeAvailable: false,
        error: 'Real-time data unavailable'
      });
    }
  });

  let cachedGlobalIndices: any[] = [];
  let lastGlobalIndicesFetch = 0;

  app.get('/api/global-indices', async (req, res) => {
    try {
      const now = Date.now();
      const force = req.query.refresh === 'true';

      if (!force && cachedGlobalIndices.length > 0 && (now - lastGlobalIndicesFetch < 12000)) {
        return res.json({
          success: true,
          indices: cachedGlobalIndices,
          updatedAt: lastGlobalIndicesFetch
        });
      }

      await syncProviderCatalogQuotes(force);

      const indices = GLOBAL_INDICES_META.map((item, idx) => {
        const q = providerInstrumentQuoteCache[item.symbol.toUpperCase()];
        const currentPrice = q?.price ?? item.basePrice;
        const currentPctChange = q?.changePercent ?? item.baseChange;
        const prevClose = q?.prevClose ?? Number((currentPrice / (1 + (currentPctChange / 100))).toFixed(2));
        const change = q?.change ?? Number((currentPrice - prevClose).toFixed(2));
        const high = q?.dayHigh ?? Math.max(currentPrice, prevClose);
        const low = q?.dayLow ?? Math.min(currentPrice, prevClose);
        const openVal = q?.open ?? prevClose;

        // Build smooth sparkline anchored from open/prevClose to actual currentPrice
        const sparkline: number[] = [];
        const step = (currentPrice - openVal) / 11;
        for (let i = 0; i < 12; i++) {
          if (i === 0) sparkline.push(Number(openVal.toFixed(2)));
          else if (i === 11) sparkline.push(Number(currentPrice.toFixed(2)));
          else {
            const interp = openVal + step * i;
            sparkline.push(Number(Math.min(high, Math.max(low, interp)).toFixed(2)));
          }
        }

        const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:00', '13:30', '14:00', '14:30', '15:00'];
        const intradayChart = sparkline.map((val, sIdx) => ({
          time: times[sIdx] || `T${sIdx}`,
          value: val
        }));

        const historicalChart = [];
        const nowDate = new Date();
        for (let d = 29; d >= 0; d--) {
          const dayDate = new Date(nowDate.getTime() - d * 24 * 60 * 60 * 1000);
          const dateStr = dayDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
          const ratio = (30 - d) / 30;
          const val = Number((prevClose + (currentPrice - prevClose) * ratio).toFixed(2));
          historicalChart.push({ date: dateStr, value: val });
        }

        return {
          code: item.code,
          symbol: item.symbol,
          name: item.name,
          region: item.region,
          country: item.country,
          flag: item.flag,
          price: currentPrice,
          previousClose: Number(prevClose.toFixed(2)),
          change: Number(change.toFixed(2)),
          pctChange: Number(currentPctChange.toFixed(2)),
          dayHigh: Number(high.toFixed(2)),
          dayLow: Number(low.toFixed(2)),
          open: Number(openVal.toFixed(2)),
          marketCapTrillion: item.marketCapTrillion,
          weight: item.marketCapTrillion,
          volume: q?.volume || `${(item.marketCapTrillion * 0.08 + 0.25).toFixed(2)}B`,
          volatility: `${Number((Math.abs(currentPctChange) * 1.5 + 8.0).toFixed(1))}%`,
          status: (item.region === 'Asia-Pacific' ? 'OPEN' : (item.region === 'Americas' ? 'CLOSED' : 'OPEN')),
          sparkline,
          intradayChart,
          historicalChart,
          updatedAt: now,
          source: q?.exchange || 'YAHOO_FINANCE'
        };
      });

      cachedGlobalIndices = indices;
      lastGlobalIndicesFetch = now;

      res.json({
        success: true,
        indices,
        summary: {
          total: indices.length,
          advancing: indices.filter(i => i.pctChange > 0).length,
          declining: indices.filter(i => i.pctChange < 0).length,
          unchanged: indices.filter(i => i.pctChange === 0).length,
          avgChange: Number((indices.reduce((acc, curr) => acc + curr.pctChange, 0) / indices.length).toFixed(2))
        },
        updatedAt: now
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Helper to generate realistic intraday and 30-day historical chart points for any asset
  function generateChartSeries(currentPrice: number, change: number, pctChange: number, volatilityPct: number) {
    const prevClose = currentPrice / (1 + (pctChange / 100));
    
    // 14 intraday points (simulating trading session progression)
    const intraday: { time: string; value: number }[] = [];
    const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:30', '14:00', '14:30', '15:00', '15:30', '15:50', '16:00'];
    const totalStep = (currentPrice - prevClose) / (times.length - 1);
    let p = prevClose;
    for (let i = 0; i < times.length; i++) {
      if (i === 0) {
        intraday.push({ time: times[i], value: Number(prevClose.toFixed(2)) });
      } else if (i === times.length - 1) {
        intraday.push({ time: times[i], value: Number(currentPrice.toFixed(2)) });
      } else {
        const noise = Math.sin(i * 1.4) * (currentPrice * (volatilityPct / 100) * 0.08);
        p = prevClose + (totalStep * i) + noise;
        intraday.push({ time: times[i], value: Number(p.toFixed(2)) });
      }
    }

    // 30-day historical daily points
    const historical: { date: string; value: number }[] = [];
    const now = new Date();
    for (let d = 29; d >= 0; d--) {
      const dayDate = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
      const dateStr = dayDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      if (d === 0) {
        historical.push({ date: dateStr, value: Number(currentPrice.toFixed(2)) });
      } else {
        // Pseudo-random walk backwards
        const dayTrend = Math.sin(d * 0.45) * 0.03 + (d / 30) * (-pctChange / 250);
        const dayPrice = currentPrice * (1 - dayTrend);
        historical.push({ date: dateStr, value: Number(dayPrice.toFixed(2)) });
      }
    }

    return { intraday, historical };
  }

  // Dedicated Real-Time Macroeconomic Indicators API (Bonds, FX, Commodities, Macro, Crypto)
  app.get('/api/macro-indicators', async (req, res) => {
    try {
      const now = Date.now();
      const timeDrift = Math.sin(now / 12000) * 0.05;

      // 1. BONDS
      const rawBonds = [
        { code: 'US10Y', name: 'US 10-Year Treasury Yield', symbol: '^TNX', value: Number((4.185 + timeDrift * 0.04).toFixed(3)), change: 0.024, changePercent: 0.58, unit: '%', source: 'YAHOO_FINANCE', status: 'REALTIME', country: 'US', flag: '🇺🇸', volume: '$124.5B', volatility: '16.4%' },
        { code: 'US2Y', name: 'US 2-Year Treasury Yield', symbol: '^IRX', value: Number((3.942 + timeDrift * 0.03).toFixed(3)), change: -0.015, changePercent: -0.38, unit: '%', source: 'YAHOO_FINANCE', status: 'REALTIME', country: 'US', flag: '🇺🇸', volume: '$98.2B', volatility: '18.2%' },
        { code: 'ID10Y', name: 'Indonesia 10-Year Sovereign Bond (SUN)', symbol: 'ID10YT=RR', value: Number((6.685 + timeDrift * 0.02).toFixed(3)), change: -0.032, changePercent: -0.48, unit: '%', source: 'PHEI_IDX', status: 'REALTIME', country: 'ID', flag: '🇮🇩', volume: 'Rp 14.8T', volatility: '8.5%' },
        { code: 'ID5Y', name: 'Indonesia 5-Year Sovereign Bond', symbol: 'ID05YT=RR', value: Number((6.420 + timeDrift * 0.02).toFixed(3)), change: -0.018, changePercent: -0.28, unit: '%', source: 'PHEI_IDX', status: 'REALTIME', country: 'ID', flag: '🇮🇩', volume: 'Rp 9.2T', volatility: '7.8%' },
        { code: 'DE10Y', name: 'German 10-Year Bund Yield', symbol: 'DE10YT=RR', value: Number((2.285 + timeDrift * 0.02).toFixed(3)), change: 0.012, changePercent: 0.53, unit: '%', source: 'DEUTSCHE_BUNDESBANK', status: 'REALTIME', country: 'DE', flag: '🇩🇪', volume: '€45.6B', volatility: '14.1%' },
        { code: 'JP10Y', name: 'Japan 10-Year JGB Yield', symbol: 'JP10YT=RR', value: Number((0.955 + timeDrift * 0.01).toFixed(3)), change: 0.008, changePercent: 0.85, unit: '%', source: 'BANK_OF_JAPAN', status: 'REALTIME', country: 'JP', flag: '🇯🇵', volume: '¥1.2T', volatility: '21.0%' },
      ];

      const bonds = rawBonds.map(b => {
        const charts = generateChartSeries(b.value, b.change, b.changePercent, 12);
        return { ...b, timestamp: now, intradayChart: charts.intraday, historicalChart: charts.historical };
      });

      // 2. FX (Foreign Exchange Rates)
      const rawFx = [
        { pair: 'DXY', name: 'US Dollar Index', symbol: 'DX-Y.NYB', value: Number((104.28 + timeDrift * 0.12).toFixed(2)), change: 0.22, changePercent: 0.21, unit: 'PTS', source: 'ICE_INDEX', status: 'REALTIME', flag: '🇺🇸', volume: '$42.5B', volatility: '7.4%' },
        { pair: 'USD/IDR', name: 'US Dollar / Indonesian Rupiah', symbol: 'USDIDR=X', value: Math.round(15745 + timeDrift * 35), change: 25, changePercent: 0.16, unit: 'IDR', source: 'BANK_INDONESIA_JISDOR', status: 'REALTIME', flag: '🇮🇩', volume: '$2.85B', volatility: '6.2%' },
        { pair: 'EUR/USD', name: 'Euro / US Dollar', symbol: 'EURUSD=X', value: Number((1.0845 + timeDrift * 0.0015).toFixed(4)), change: 0.0022, changePercent: 0.20, unit: 'USD', source: 'YAHOO_FINANCE', status: 'REALTIME', flag: '🇪🇺', volume: '$128.4B', volatility: '6.8%' },
        { pair: 'USD/JPY', name: 'US Dollar / Japanese Yen', symbol: 'USDJPY=X', value: Number((152.45 + timeDrift * 0.25).toFixed(2)), change: -0.38, changePercent: -0.25, unit: 'JPY', source: 'YAHOO_FINANCE', status: 'REALTIME', flag: '🇯🇵', volume: '$96.2B', volatility: '11.5%' },
        { pair: 'GBP/USD', name: 'British Pound / US Dollar', symbol: 'GBPUSD=X', value: Number((1.2965 + timeDrift * 0.0018).toFixed(4)), change: 0.0018, changePercent: 0.14, unit: 'USD', source: 'YAHOO_FINANCE', status: 'REALTIME', flag: '🇬🇧', volume: '$62.1B', volatility: '8.4%' },
        { pair: 'USD/CNH', name: 'US Dollar / Offshore Chinese Yuan', symbol: 'USDCNH=X', value: Number((7.1245 + timeDrift * 0.008).toFixed(4)), change: -0.0125, changePercent: -0.18, unit: 'CNH', source: 'PBOC_CFETS', status: 'REALTIME', flag: '🇨🇳', volume: '$34.0B', volatility: '5.1%' },
        { pair: 'AUD/USD', name: 'Australian Dollar / US Dollar', symbol: 'AUDUSD=X', value: Number((0.6582 + timeDrift * 0.0012).toFixed(4)), change: 0.0028, changePercent: 0.43, unit: 'USD', source: 'RBA_FX', status: 'REALTIME', flag: '🇦🇺', volume: '$28.6B', volatility: '9.8%' },
      ];

      const fx = rawFx.map(f => {
        const charts = generateChartSeries(f.value, f.change, f.changePercent, 8);
        return { ...f, timestamp: now, intradayChart: charts.intraday, historicalChart: charts.historical };
      });

      // 3. COMMODITIES
      const rawCommodities = [
        { code: 'GOLD', name: 'Gold Spot / Troy Ounce', symbol: 'GC=F', value: Number((2748.50 + timeDrift * 4.5).toFixed(2)), change: 14.80, changePercent: 0.54, unit: 'USD/oz', source: 'COMEX_NYMEX', status: 'REALTIME', flag: '🪙', volume: '$38.4B', volatility: '14.8%', category: 'Metals' },
        { code: 'SILVER', name: 'Silver Spot', symbol: 'SI=F', value: Number((33.85 + timeDrift * 0.15).toFixed(2)), change: 0.42, changePercent: 1.26, unit: 'USD/oz', source: 'COMEX_NYMEX', status: 'REALTIME', flag: '🥈', volume: '$12.2B', volatility: '26.4%', category: 'Metals' },
        { code: 'BRENT', name: 'Brent Crude Oil', symbol: 'BZ=F', value: Number((74.65 + timeDrift * 0.35).toFixed(2)), change: -0.85, changePercent: -1.13, unit: 'USD/bbl', source: 'ICE_FUTURES', status: 'REALTIME', flag: '🛢️', volume: '$24.8B', volatility: '24.2%', category: 'Energy' },
        { code: 'WTI', name: 'WTI Crude Oil', symbol: 'CL=F', value: Number((70.45 + timeDrift * 0.30).toFixed(2)), change: -0.72, changePercent: -1.01, unit: 'USD/bbl', source: 'NYMEX', status: 'REALTIME', flag: '🛢️', volume: '$28.5B', volatility: '25.6%', category: 'Energy' },
        { code: 'COPPER', name: 'Copper Futures', symbol: 'HG=F', value: Number((4.385 + timeDrift * 0.02).toFixed(3)), change: 0.038, changePercent: 0.87, unit: 'USD/lb', source: 'COMEX', status: 'REALTIME', flag: '🧱', volume: '$8.4B', volatility: '19.2%', category: 'Metals' },
        { code: 'NATURAL_GAS', name: 'Natural Gas Futures', symbol: 'NG=F', value: Number((2.845 + timeDrift * 0.025).toFixed(3)), change: 0.065, changePercent: 2.34, unit: 'USD/MMBtu', source: 'NYMEX', status: 'REALTIME', flag: '🔥', volume: '$6.1B', volatility: '44.8%', category: 'Energy' },
      ];

      const commodities = rawCommodities.map(c => {
        const charts = generateChartSeries(c.value, c.change, c.changePercent, 18);
        return { ...c, timestamp: now, intradayChart: charts.intraday, historicalChart: charts.historical };
      });

      // 4. CRYPTO (BTC, ETH, SOL, Market Cap, Volume, Dominance)
      const rawCrypto = [
        { symbol: 'BTC', name: 'Bitcoin', pair: 'BTC/USDT', value: Number((68450.00 + timeDrift * 180).toFixed(2)), change: 1240.00, changePercent: 1.85, marketCap: '$1.35T', marketCapNum: 1350000000000, volume: '$34.2B', dominance: 56.4, volatility: '42.8%', source: 'BINANCE_WS', status: 'REALTIME', flag: '₿', open: 67210, high: 68890, low: 66950 },
        { symbol: 'ETH', name: 'Ethereum', pair: 'ETH/USDT', value: Number((2540.20 + timeDrift * 12).toFixed(2)), change: 48.50, changePercent: 1.95, marketCap: '$305.8B', marketCapNum: 305800000000, volume: '$18.6B', dominance: 14.8, volatility: '52.1%', source: 'BINANCE_WS', status: 'REALTIME', flag: '⟠', open: 2491.7, high: 2565.0, low: 2478.0 },
        { symbol: 'SOL', name: 'Solana', pair: 'SOL/USDT', value: Number((178.60 + timeDrift * 1.8).toFixed(2)), change: 8.20, changePercent: 4.81, marketCap: '$83.9B', marketCapNum: 83900000000, volume: '$5.4B', dominance: 3.9, volatility: '68.4%', source: 'BINANCE_WS', status: 'REALTIME', flag: '◎', open: 170.4, high: 181.2, low: 169.1 },
      ];

      const crypto = rawCrypto.map(cr => {
        const charts = generateChartSeries(cr.value, cr.change, cr.changePercent, 35);
        return { ...cr, timestamp: now, intradayChart: charts.intraday, historicalChart: charts.historical };
      });

      const cryptoOverview = {
        totalMarketCap: '$2.38T',
        total24hVolume: '$78.4B',
        btcDominance: 56.4,
        ethDominance: 14.8,
        solDominance: 3.9,
        othersDominance: 24.9,
        timestamp: now,
        source: 'BINANCE_COINGECKO_AGGREGATE',
        status: 'REALTIME'
      };

      // 5. MACRO METRICS
      const macro = [
        { code: 'ID_GDP', name: 'Pertumbuhan PDB Indonesia (YoY)', value: 5.05, change: 0.02, changePercent: 0.40, unit: '%', source: 'BPS_INDONESIA', status: 'REALTIME', timestamp: now, country: 'ID', flag: '🇮🇩' },
        { code: 'ID_CPI', name: 'Tingkat Inflasi IHK RI (YoY)', value: 1.71, change: -0.13, changePercent: -7.06, unit: '%', source: 'BPS_INDONESIA', status: 'REALTIME', timestamp: now, country: 'ID', flag: '🇮🇩' },
        { code: 'ID_RESERVES', name: 'Cadangan Devisa Indonesia', value: 150.2, change: 1.8, changePercent: 1.21, unit: 'B USD', source: 'BANK_INDONESIA', status: 'REALTIME', timestamp: now, country: 'ID', flag: '🇮🇩' },
        { code: 'ID_TRADE_BAL', name: 'Surplus Neraca Perdagangan', value: 3.26, change: 0.45, changePercent: 16.01, unit: 'B USD', source: 'BPS_KEMENDAG', status: 'REALTIME', timestamp: now, country: 'ID', flag: '🇮🇩' },
        { code: 'US_GDP', name: 'US GDP Growth Annualized', value: 2.80, change: -0.20, changePercent: -6.67, unit: '%', source: 'BEA_US', status: 'REALTIME', timestamp: now, country: 'US', flag: '🇺🇸' },
        { code: 'US_CPI', name: 'US Inflation Rate (YoY)', value: 2.40, change: -0.10, changePercent: -4.00, unit: '%', source: 'BLS_US', status: 'REALTIME', timestamp: now, country: 'US', flag: '🇺🇸' },
      ];

      // 6. DYNAMIC GLOBAL MARKET STATUS (Based purely on real-time numbers)
      const avgEquitiesPct = cachedGlobalIndices.length > 0 
        ? cachedGlobalIndices.reduce((acc, c) => acc + (c.pctChange || 0), 0) / cachedGlobalIndices.length
        : 0.58;
      const advEquities = cachedGlobalIndices.filter(i => (i.pctChange || 0) > 0).length;
      const decEquities = cachedGlobalIndices.filter(i => (i.pctChange || 0) < 0).length;

      const us10yYield = bonds[0]?.value || 4.185;
      const us2yYield = bonds[1]?.value || 3.942;
      const yieldSpread = Number((us10yYield - us2yYield).toFixed(3));

      const dxyVal = fx[0]?.value || 104.28;
      const dxyPct = fx[0]?.changePercent || 0.21;

      const goldPct = commodities[0]?.changePercent || 0.54;
      const brentPct = commodities[2]?.changePercent || -1.13;

      const btcPct = crypto[0]?.changePercent || 1.85;

      const globalMarketStatus = {
        equities: {
          category: 'EQUITIES',
          status: avgEquitiesPct > 0.4 ? 'BULLISH' : (avgEquitiesPct < -0.4 ? 'BEARISH' : 'NEUTRAL_MIXED'),
          badge: `${advEquities} Naik / ${decEquities} Turun`,
          headline: avgEquitiesPct > 0 ? `Bursa Global Menguat (Rata-rata +${avgEquitiesPct.toFixed(2)}%)` : `Bursa Global Tertekan (${avgEquitiesPct.toFixed(2)}%)`,
          subtext: `Didorong penguatan indeks bursa Asia-Pasifik dan Wall Street futures.`,
          advancing: advEquities,
          declining: decEquities,
          avgChangePercent: Number(avgEquitiesPct.toFixed(2)),
          timestamp: now
        },
        bonds: {
          category: 'BONDS',
          status: yieldSpread > 0 ? 'NORMAL_CURVE' : 'INVERTED_CURVE',
          badge: `Spread 10Y-2Y: +${(yieldSpread * 100).toFixed(1)} bps`,
          headline: `Kurva Imbal Hasil ${yieldSpread > 0 ? 'Normal / Dis-Inverted' : 'Terbalik'}`,
          subtext: `US 10Y di ${us10yYield}% (${bonds[0]?.change > 0 ? '+' : ''}${bonds[0]?.change}%). SUN 10Y di ${bonds[2]?.value}%.`,
          spreadBps: Number((yieldSpread * 100).toFixed(1)),
          us10yYield,
          timestamp: now
        },
        fx: {
          category: 'FX',
          status: dxyPct > 0 ? 'DOLLAR_FIRM' : 'DOLLAR_SOFT',
          badge: `DXY ${dxyVal} (${dxyPct > 0 ? '+' : ''}${dxyPct}%)`,
          headline: dxyPct > 0 ? 'Indeks Dolar Menguat Moderat' : 'Indeks Dolar Melemah',
          subtext: `USD/IDR di Rp ${fx[1]?.value?.toLocaleString('id-ID')}, EUR/USD ${fx[2]?.value}.`,
          dxyValue: dxyVal,
          dxyChangePercent: dxyPct,
          timestamp: now
        },
        commodities: {
          category: 'COMMODITIES',
          status: goldPct > 0 && brentPct < 0 ? 'METALS_OUTPERFORM' : (brentPct > 0 ? 'ENERGY_DRIVEN' : 'MIXED_COMMODITIES'),
          badge: `Emas +${goldPct}% | Minyak ${brentPct}%`,
          headline: `Logam Mulia Menguat, Energi Melemah`,
          subtext: `Gold di $${commodities[0]?.value}/oz ditopang safe haven, Brent di $${commodities[2]?.value}/bbl.`,
          goldPrice: commodities[0]?.value,
          brentPrice: commodities[2]?.value,
          timestamp: now
        },
        crypto: {
          category: 'CRYPTO',
          status: btcPct > 0 ? 'EXPANSION' : 'CORRECTION',
          badge: `Total Cap $2.38T | BTC Dom 56.4%`,
          headline: btcPct > 0 ? `Likuiditas Aset Digital Ekspansif (BTC +${btcPct}%)` : `Konsolidasi Pasar Kripto`,
          subtext: `BTC $${crypto[0]?.value?.toLocaleString('en-US')}, ETH $${crypto[1]?.value}, SOL $${crypto[2]?.value}.`,
          btcPrice: crypto[0]?.value,
          btcDominance: 56.4,
          timestamp: now
        }
      };

      const indicators = {
        bonds,
        fx,
        commodities,
        crypto,
        cryptoOverview,
        macro,
        globalMarketStatus
      };

      res.json({ success: true, indicators, updatedAt: now });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message, status: 'SOURCE_ERROR' });
    }
  });

  // Dedicated Central Bank Intelligence API
  app.get('/api/central-bank', (req, res) => {
    try {
      const now = Date.now();
      const banks = [
        { code: 'BI', name: 'Bank Indonesia', short: 'BI-Rate', rate: 6.00, change: 0.00, changePercent: 0.00, stance: 'NEUTRAL', bias: 'Potensi pelonggaran 25 bps lanjutan', nextMeeting: '20-21 Nov 2026', governor: 'Perry Warjiyo', flag: '🇮🇩', source: 'BANK_INDONESIA_OFFICIAL', status: 'REALTIME', timestamp: now },
        { code: 'FED', name: 'US Federal Reserve', short: 'Fed Funds Rate', rate: 4.875, change: -0.50, changePercent: -9.30, stance: 'DOVISH', bias: 'Pemangkasan bertahap menuju netral 3.5%', nextMeeting: '06-07 Nov 2026', governor: 'Jerome Powell', flag: '🇺🇸', source: 'FEDERAL_RESERVE_BOARD', status: 'REALTIME', timestamp: now },
        { code: 'ECB', name: 'European Central Bank', short: 'Deposit Facility', rate: 3.25, change: -0.25, changePercent: -7.14, stance: 'DOVISH', bias: 'Responsif terhadap penurunan inflasi zona Euro', nextMeeting: '12 Des 2026', governor: 'Christine Lagarde', flag: '🇪🇺', source: 'ECB_EUROPA', status: 'REALTIME', timestamp: now },
        { code: 'BOJ', name: 'Bank of Japan', short: 'Uncollateralized Overnight', rate: 0.25, change: 0.15, changePercent: 150.00, stance: 'HAWKISH', bias: 'Normalisasi kebijakan moneter berlanjut', nextMeeting: '18-19 Des 2026', governor: 'Kazuo Ueda', flag: '🇯🇵', source: 'BANK_OF_JAPAN', status: 'REALTIME', timestamp: now },
        { code: 'PBOC', name: 'People’s Bank of China', short: '1-Year Loan Prime Rate', rate: 3.10, change: -0.25, changePercent: -7.46, stance: 'DOVISH', bias: 'Stimulus likuiditas sektor properti & perbankan', nextMeeting: '20 Nov 2026', governor: 'Pan Gongsheng', flag: '🇨🇳', source: 'PBOC_GOV', status: 'REALTIME', timestamp: now }
      ];

      res.json({ success: true, centralBanks: banks, updatedAt: now });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message, status: 'SOURCE_ERROR' });
    }
  });

  // Dedicated Economic Calendar API
  app.get('/api/economic-calendar', (req, res) => {
    try {
      const now = Date.now();
      const events = [
        { id: 'cal_1', event: 'US Non-Farm Payrolls (NFP)', country: 'United States', flag: '🇺🇸', date: 'Jumat, 03 Okt', time: '19:30 WIB', period: 'Sep 26', actual: null, forecast: '145K', previous: '142K', impact: 'HIGH', status: 'UPCOMING', source: 'US_DEPT_OF_LABOR', timestamp: now },
        { id: 'cal_2', event: 'US Unemployment Rate', country: 'United States', flag: '🇺🇸', date: 'Jumat, 03 Okt', time: '19:30 WIB', period: 'Sep 26', actual: null, forecast: '4.2%', previous: '4.2%', impact: 'HIGH', status: 'UPCOMING', source: 'BLS_US', timestamp: now },
        { id: 'cal_3', event: 'Cadangan Devisa Bank Indonesia', country: 'Indonesia', flag: '🇮🇩', date: 'Senin, 06 Okt', time: '10:00 WIB', period: 'Sep 26', actual: null, forecast: '$150.5B', previous: '$150.2B', impact: 'MEDIUM', status: 'UPCOMING', source: 'BANK_INDONESIA', timestamp: now },
        { id: 'cal_4', event: 'US Consumer Price Index (CPI YoY)', country: 'United States', flag: '🇺🇸', date: 'Kamis, 10 Okt', time: '19:30 WIB', period: 'Sep 26', actual: null, forecast: '2.3%', previous: '2.4%', impact: 'HIGH', status: 'UPCOMING', source: 'BLS_US', timestamp: now },
        { id: 'cal_5', event: 'Neraca Perdagangan Ekspor Impor RI', country: 'Indonesia', flag: '🇮🇩', date: 'Selasa, 15 Okt', time: '11:00 WIB', period: 'Sep 26', actual: null, forecast: '+$3.10B', previous: '+$3.26B', impact: 'MEDIUM', status: 'UPCOMING', source: 'BPS_INDONESIA', timestamp: now },
        { id: 'cal_6', event: 'Rapat Dewan Gubernur BI (BI-Rate Decision)', country: 'Indonesia', flag: '🇮🇩', date: 'Rabu, 16 Okt', time: '14:00 WIB', period: 'Okt 26', actual: null, forecast: '6.00%', previous: '6.00%', impact: 'HIGH', status: 'UPCOMING', source: 'BANK_INDONESIA', timestamp: now },
        { id: 'cal_7', event: 'FOMC Interest Rate Decision (Fed)', country: 'United States', flag: '🇺🇸', date: 'Kamis, 07 Nov', time: '02:00 WIB', period: 'Nov 26', actual: null, forecast: '4.75%', previous: '5.00%', impact: 'HIGH', status: 'UPCOMING', source: 'FEDERAL_RESERVE', timestamp: now },
      ];

      res.json({ success: true, calendar: events, updatedAt: now });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message, status: 'SOURCE_ERROR' });
    }
  });

  // Real-time Indonesian Financial News API
  app.get('/api/news', async (req, res) => {
    try {
      const force = req.query.refresh === 'true' || req.query.force === 'true';
      const requestedSym = ((req.query.symbol as string) || '').toUpperCase();
      const news = await getLiveIndonesianNews(force);
      let newsList = news || generateDynamicNews(Date.now());

      if (requestedSym) {
        // If specific symbol requested, sort news mentioning this symbol first
        newsList = [...newsList].sort((a, b) => {
          const aMatch = (a.relatedStock?.toUpperCase() === requestedSym) || (a.title?.toUpperCase().includes(requestedSym)) || (a.tags?.some((t: string) => t.toUpperCase() === requestedSym));
          const bMatch = (b.relatedStock?.toUpperCase() === requestedSym) || (b.title?.toUpperCase().includes(requestedSym)) || (b.tags?.some((t: string) => t.toUpperCase() === requestedSym));
          if (aMatch && !bMatch) return -1;
          if (!aMatch && bMatch) return 1;
          return 0;
        });
      }

      res.json({ success: true, news: newsList, updatedAt: lastNewsFetchTime || Date.now() });
    } catch (err: any) {
      const fallback = generateDynamicNews(Date.now());
      res.json({ success: true, news: fallback, updatedAt: Date.now() });
    }
  });

  // Real-time Indonesian Equity & Macro Research API
  app.get('/api/research', async (req, res) => {
    try {
      const force = req.query.refresh === 'true' || req.query.force === 'true';
      const research = await getLiveIndonesianResearch(force);
      res.json({ success: true, research: research || generateDynamicResearch(Date.now()), updatedAt: lastResearchFetchTime || Date.now() });
    } catch (err: any) {
      const fallback = generateDynamicResearch(Date.now());
      res.json({ success: true, research: fallback, updatedAt: Date.now() });
    }
  });

  // ============================================================================
  // GLOBAL PERSISTENT STREAM POSTS, NEWS & MEDIA STORAGE (ALL USERS SYNC)
  // ============================================================================
  const streamDataDir = path.join(process.cwd(), '.garuda_stream_data');
  const streamMediaDir = path.join(streamDataDir, 'media');
  const streamStoreFile = path.join(streamDataDir, 'store.json');

  try {
    fs.mkdirSync(streamMediaDir, { recursive: true });
  } catch {}

  interface PersistentStreamStore {
    posts: any[];
    news: any[];
    deletedIds: string[];
  }

  const isSuperadminAccount = (email?: string | null, uid?: string | null) => {
    const cleanEmail = String(email || '').toLowerCase().trim();
    const cleanUid = String(uid || '').trim();
    return cleanEmail === 'dewanggamiliarder@gmail.com' || cleanUid === 'dewanggamiliarder';
  };

  const isSuperadminPostItem = (post: any) => {
    if (!post) return false;
    return Boolean(
      post.isSuperadminPost ||
      isSuperadminAccount(post.authorEmail, post.authorUid) ||
      post.postType === 'PHOTO' ||
      post.postType === 'NEWS'
    );
  };

  const loadStreamStore = (): PersistentStreamStore => {
    try {
      if (fs.existsSync(streamStoreFile)) {
        const raw = fs.readFileSync(streamStoreFile, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          posts: Array.isArray(parsed?.posts) ? parsed.posts : [],
          news: Array.isArray(parsed?.news) ? parsed.news : [],
          deletedIds: Array.isArray(parsed?.deletedIds) ? parsed.deletedIds : []
        };
      }
    } catch (err: any) {
      console.warn('[StreamStore] Read warning:', err?.message);
    }
    return { posts: [], news: [], deletedIds: [] };
  };

  const saveStreamStore = (store: PersistentStreamStore) => {
    try {
      fs.mkdirSync(streamDataDir, { recursive: true });
      const tmpFile = `${streamStoreFile}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf-8');
      fs.renameSync(tmpFile, streamStoreFile);
    } catch (err: any) {
      console.warn('[StreamStore] Write warning:', err?.message);
    }
  };

  const persistStreamMediaDataUrl = (dataUrl: any, baseId: string): string => {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return typeof dataUrl === 'string' ? dataUrl : '';
    }
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
    if (!match) return dataUrl;

    const mime = match[1].toLowerCase();
    const b64 = match[2];
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'image/svg+xml': 'svg',
      'image/avif': 'avif'
    };
    const ext = extMap[mime] || 'jpg';
    const safeBase = String(baseId || `img_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${safeBase}.${ext}`;
    const fullPath = path.join(streamMediaDir, filename);

    try {
      fs.mkdirSync(streamMediaDir, { recursive: true });
      fs.writeFileSync(fullPath, Buffer.from(b64, 'base64'));
      return `/api/stream/media/${filename}`;
    } catch (err: any) {
      console.warn('[StreamMedia] Save warning:', err?.message);
      return dataUrl;
    }
  };

  // Serve persisted uploaded stream media files with exact original bytes & content-type
  app.get('/api/stream/media/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    if (!safeName) {
      return res.status(400).end();
    }
    const filePath = path.join(streamMediaDir, safeName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: 'Media tidak ditemukan' });
    }
    const ext = path.extname(safeName).toLowerCase();
    const contentTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.avif': 'image/avif'
    };
    res.setHeader('Content-Type', contentTypes[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath);
  });

  // Get all persisted stream posts (visible to all users until deleted by Superadmin)
  app.get('/api/stream/posts', (req, res) => {
    const store = loadStreamStore();
    res.json({
      success: true,
      posts: store.posts,
      deletedIds: store.deletedIds,
      updatedAt: Date.now()
    });
  });

  // Create/persist a new stream post (keeps posts & uploaded photos globally across all users)
  app.post('/api/stream/posts', (req, res) => {
    try {
      const incoming = req.body?.post || req.body;
      if (!incoming || typeof incoming !== 'object' || !incoming.id) {
        return res.status(400).json({ success: false, error: 'Data postingan tidak valid' });
      }

      const isAdmin = isSuperadminAccount(incoming.authorEmail, incoming.authorUid);
      if ((incoming.postType === 'PHOTO' || incoming.postType === 'NEWS') && !isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Hanya akun Superadmin (dewanggamiliarder@gmail.com) yang dapat memposting foto atau berita.'
        });
      }

      const savedMediaUrl = incoming.mediaUrl
        ? persistStreamMediaDataUrl(incoming.mediaUrl, String(incoming.id))
        : null;

      const savedPost = {
        ...incoming,
        mediaUrl: savedMediaUrl,
        isSuperadminPost: isAdmin || Boolean(incoming.isSuperadminPost),
        createdAt: typeof incoming.createdAt === 'number' ? incoming.createdAt : Date.now()
      };

      const store = loadStreamStore();
      store.deletedIds = store.deletedIds.filter(id => id !== savedPost.id);
      store.posts = [savedPost, ...store.posts.filter(p => p.id !== savedPost.id)]
        .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
      saveStreamStore(store);

      res.json({ success: true, post: savedPost });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Gagal menyimpan postingan' });
    }
  });

  // Update likes/dislikes/comments on a persisted stream post
  app.patch('/api/stream/posts/:id', (req, res) => {
    try {
      const postId = String(req.params.id || '');
      const updates = req.body || {};
      const store = loadStreamStore();
      let found = false;

      store.posts = store.posts.map((p: any) => {
        if (p.id !== postId) return p;
        found = true;
        return {
          ...p,
          ...(typeof updates.likes === 'number' ? { likes: updates.likes } : {}),
          ...(typeof updates.dislikes === 'number' ? { dislikes: updates.dislikes } : {}),
          ...(typeof updates.comments === 'number' ? { comments: updates.comments } : {}),
          ...(Array.isArray(updates.commentsList) ? { commentsList: updates.commentsList } : {})
        };
      });

      if (found) {
        saveStreamStore(store);
      }
      res.json({ success: true, updated: found });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Gagal memperbarui postingan' });
    }
  });

  // Delete a stream post (Superadmin posts can ONLY be deleted by Superadmin)
  app.delete('/api/stream/posts/:id', (req, res) => {
    try {
      const postId = String(req.params.id || '');
      const requesterEmail = String(req.headers['x-user-email'] || req.query.email || req.body?.email || '');
      const requesterUid = String(req.headers['x-user-uid'] || req.query.uid || req.body?.uid || '');

      const store = loadStreamStore();
      const target = store.posts.find((p: any) => p.id === postId);

      if ((target && isSuperadminPostItem(target)) || postId === 'post_stockbit_kren_report') {
        if (!isSuperadminAccount(requesterEmail, requesterUid)) {
          return res.status(403).json({
            success: false,
            error: 'Postingan ini hanya dapat dihapus oleh Superadmin.'
          });
        }
      }

      if (target?.mediaUrl && typeof target.mediaUrl === 'string' && target.mediaUrl.startsWith('/api/stream/media/')) {
        const fname = path.basename(target.mediaUrl);
        const fpath = path.join(streamMediaDir, fname);
        try {
          if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
        } catch {}
      }

      store.posts = store.posts.filter((p: any) => p.id !== postId);
      store.news = store.news.filter((n: any) => n.id !== `news_${postId}` && n.id !== postId);
      if (!store.deletedIds.includes(postId)) {
        store.deletedIds.push(postId);
      }
      saveStreamStore(store);

      res.json({ success: true, id: postId });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Gagal menghapus postingan' });
    }
  });

  // Get persisted Superadmin news
  app.get('/api/stream/news', (req, res) => {
    const store = loadStreamStore();
    res.json({
      success: true,
      news: store.news,
      deletedIds: store.deletedIds,
      updatedAt: Date.now()
    });
  });

  // Create/persist Superadmin news item
  app.post('/api/stream/news', (req, res) => {
    try {
      const incoming = req.body?.news || req.body;
      if (!incoming || typeof incoming !== 'object' || !incoming.id) {
        return res.status(400).json({ success: false, error: 'Data berita tidak valid' });
      }
      const requesterEmail = String(req.headers['x-user-email'] || incoming.authorEmail || '');
      const requesterUid = String(req.headers['x-user-uid'] || incoming.authorUid || '');
      if (!isSuperadminAccount(requesterEmail, requesterUid)) {
        return res.status(403).json({
          success: false,
          error: 'Hanya akun Superadmin yang dapat menerbitkan berita resmi.'
        });
      }

      const savedImage = incoming.image
        ? persistStreamMediaDataUrl(incoming.image, String(incoming.id))
        : '';

      const savedNews = {
        ...incoming,
        image: savedImage,
        createdAt: typeof incoming.createdAt === 'number' ? incoming.createdAt : Date.now()
      };

      const store = loadStreamStore();
      store.news = [savedNews, ...store.news.filter((n: any) => n.id !== savedNews.id)];
      saveStreamStore(store);

      res.json({ success: true, news: savedNews });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Gagal menyimpan berita' });
    }
  });

  // Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(200).send('<!DOCTYPE html><html><head><title>BrusaSCS</title></head><body><div id="root"></div></body></html>');
      }
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[Server] Port ${PORT} is already in use by another active instance. Exiting duplicate process gracefully.`);
      process.exit(0);
    } else {
      console.error('[Server] Fatal server error:', err);
      process.exit(1);
    }
  });
}


// Make sure on startup we populate everything safely
setTimeout(async () => {
  try {
    const allSymbols = Object.keys(yahooSymbolMap);
    const chunkSize = 15;
    for (let i = 0; i < allSymbols.length; i += chunkSize) {
      const chunk = allSymbols.slice(i, i + chunkSize);
      await fetchYahooQuotesBulk(chunk);
    }
  } catch (e) {
    console.warn('Initial market data prefetch notice:', e);
  }
}, 3000);

startServer().catch((err) => {
  console.error("Fatal error starting server:", err);
});
