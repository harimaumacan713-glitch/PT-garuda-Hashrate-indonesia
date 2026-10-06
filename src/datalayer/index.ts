// SCS GLOBAL TERMINAL - CENTRALIZED DATA LAYER
// ARCHITECTURE PIPELINE:
// DATA SOURCE → DATA FETCHER → DATA VALIDATION → DATA STORE → MARKET ENGINE → MACRO ENGINE → AI ENGINE → UI

export * from './types';
export * from './validation/DataValidator';
export * from './sources/DataSourceRegistry';
export * from './fetchers/TerminalFetchers';
export * from './store/TerminalDataStore';
export * from './engines/MarketEngine';
export * from './engines/MacroEngine';
export * from './engines/AiEngine';
export * from './modules';
export * from './hooks/useTerminalData';
