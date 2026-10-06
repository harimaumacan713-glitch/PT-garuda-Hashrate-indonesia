// SCS GLOBAL TERMINAL - REACT INTEGRATION HOOKS
// Clean, performant reactive hooks to connect any component to the Central Data Layer.

import { useState, useEffect } from 'react';
import { TerminalDataStore, TerminalStoreState } from '../store/TerminalDataStore';
import { DataSourceRegistry, SourceHealth } from '../sources/DataSourceRegistry';
import { 
  MarketAssetData, GlobalIndexData, BondYieldData, 
  FxRateData, CommodityData, MacroMetricData, CentralBankData, 
  NewsItemData, EconomicCalendarData, AiMacroData, TerminalDataPoint,
  CryptoAssetData, GlobalCryptoOverview, GlobalMarketStatusSummary
} from '../types';

const store = TerminalDataStore.getInstance();
const registry = DataSourceRegistry.getInstance();

/**
 * Hook to subscribe to the entire Terminal Data Store.
 */
export function useTerminalStore(): TerminalStoreState {
  const [state, setState] = useState<TerminalStoreState>(store.getState());

  useEffect(() => {
    return store.subscribe((newState) => {
      setState({ ...newState });
    });
  }, []);

  return state;
}

/**
 * Hook to subscribe to real-time market quotes (Stocks/Crypto).
 */
export function useMarketData(symbol?: string): {
  quotes: Record<string, TerminalDataPoint<MarketAssetData>>;
  quote?: TerminalDataPoint<MarketAssetData>;
} {
  const [quotes, setQuotes] = useState<Record<string, TerminalDataPoint<MarketAssetData>>>(store.getState().market);

  useEffect(() => {
    return store.subscribe((newState) => {
      setQuotes({ ...newState.market });
    });
  }, []);

  return {
    quotes,
    quote: symbol ? quotes[symbol] || quotes[`${symbol}USDT`] : undefined
  };
}

/**
 * Hook to subscribe to real-time Global Indices.
 */
export function useGlobalIndices(): TerminalDataPoint<GlobalIndexData[]> {
  const [global, setGlobal] = useState<TerminalDataPoint<GlobalIndexData[]>>(store.getState().global);

  useEffect(() => {
    return store.subscribe((newState) => {
      setGlobal(newState.global);
    });
  }, []);

  return global;
}

/**
 * Hook to subscribe to Macro Indicators (Bonds, FX, Commodities, Macro).
 */
export function useMacroIndicators(): {
  bonds: Record<string, TerminalDataPoint<BondYieldData>>;
  fx: Record<string, TerminalDataPoint<FxRateData>>;
  commodities: Record<string, TerminalDataPoint<CommodityData>>;
  macro: Record<string, TerminalDataPoint<MacroMetricData>>;
} {
  const [data, setData] = useState({
    bonds: store.getState().bonds,
    fx: store.getState().fx,
    commodities: store.getState().commodities,
    macro: store.getState().macro
  });

  useEffect(() => {
    return store.subscribe((newState) => {
      setData({
        bonds: { ...newState.bonds },
        fx: { ...newState.fx },
        commodities: { ...newState.commodities },
        macro: { ...newState.macro }
      });
    });
  }, []);

  return data;
}

/**
 * Hook to subscribe to Central Bank intelligence.
 */
export function useCentralBanks(): Record<string, TerminalDataPoint<CentralBankData>> {
  const [banks, setBanks] = useState<Record<string, TerminalDataPoint<CentralBankData>>>(store.getState().centralBank);

  useEffect(() => {
    return store.subscribe((newState) => {
      setBanks({ ...newState.centralBank });
    });
  }, []);

  return banks;
}

/**
 * Hook to subscribe to Economic Calendar events.
 */
export function useEconomicCalendar(): TerminalDataPoint<EconomicCalendarData[]> {
  const [calendar, setCalendar] = useState<TerminalDataPoint<EconomicCalendarData[]>>(store.getState().economicCalendar);

  useEffect(() => {
    return store.subscribe((newState) => {
      setCalendar(newState.economicCalendar);
    });
  }, []);

  return calendar;
}

/**
 * Hook to subscribe to AI Macro Intelligence synthesis.
 */
export function useAiMacro(): TerminalDataPoint<AiMacroData> {
  const [aiMacro, setAiMacro] = useState<TerminalDataPoint<AiMacroData>>(store.getState().aiMacro);

  useEffect(() => {
    return store.subscribe((newState) => {
      setAiMacro(newState.aiMacro);
    });
  }, []);

  return aiMacro;
}

/**
 * Hook to subscribe to Crypto market assets (BTC, ETH, SOL).
 */
export function useCryptoData(): {
  crypto: Record<string, TerminalDataPoint<CryptoAssetData>>;
  overview: TerminalDataPoint<GlobalCryptoOverview>;
} {
  const [data, setData] = useState({
    crypto: store.getState().crypto,
    overview: store.getState().cryptoOverview
  });

  useEffect(() => {
    return store.subscribe((newState) => {
      setData({
        crypto: { ...newState.crypto },
        overview: newState.cryptoOverview
      });
    });
  }, []);

  return data;
}

/**
 * Hook to subscribe to real-time Global Market Status overview across all asset classes.
 */
export function useGlobalMarketStatus(): TerminalDataPoint<GlobalMarketStatusSummary> {
  const [status, setStatus] = useState<TerminalDataPoint<GlobalMarketStatusSummary>>(store.getState().globalMarketStatus);

  useEffect(() => {
    return store.subscribe((newState) => {
      setStatus(newState.globalMarketStatus);
    });
  }, []);

  return status;
}

/**
 * Hook to track data source health and real-time connectivity status.
 */
export function useSourceHealth(): Record<string, SourceHealth> {
  const [health, setHealth] = useState<Record<string, SourceHealth>>(registry.getSourcesHealth());

  useEffect(() => {
    return registry.onSourceStatusChange((newHealth) => {
      setHealth({ ...newHealth });
    });
  }, []);

  return health;
}
