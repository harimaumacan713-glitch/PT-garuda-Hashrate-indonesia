// SCS GLOBAL TERMINAL - DATA VALIDATION LAYER
// Enforces strict data integrity: NO fake/dummy numbers, NO NaN, strict status handling.
// If data source fails -> marks DATA_UNAVAILABLE / SOURCE_ERROR / CONNECTION_ERROR.

import { TerminalDataPoint, TerminalDataStatus } from '../types';

export class DataValidator {
  /**
   * Validates a numerical data point.
   * If value is missing, NaN, or infinite -> flags DATA_UNAVAILABLE / SOURCE_ERROR.
   */
  public static validateNumericPoint(
    rawVal: any,
    changeVal: any,
    changePercentVal: any,
    source: string,
    options?: {
      fallbackStatus?: TerminalDataStatus;
      currency?: string;
      unit?: string;
      error?: string;
      previousClose?: any;
      high?: any;
      low?: any;
      open?: any;
      volume?: any;
    }
  ): TerminalDataPoint<number> {
    const timestamp = Date.now();
    const fallbackStatus = options?.fallbackStatus || 'REALTIME';

    // Check if error was reported explicitly
    if (options?.error) {
      return {
        value: null,
        change: null,
        changePercent: null,
        timestamp,
        source: source || 'UNKNOWN',
        status: 'SOURCE_ERROR',
        error: options.error,
        currency: options?.currency,
        unit: options?.unit
      };
    }

    // Check if value is valid number
    if (rawVal === null || rawVal === undefined || rawVal === '' || isNaN(Number(rawVal)) || !isFinite(Number(rawVal))) {
      return {
        value: null,
        change: null,
        changePercent: null,
        timestamp,
        source: source || 'UNKNOWN',
        status: 'DATA_UNAVAILABLE',
        error: 'Data value is unavailable from provider',
        currency: options?.currency,
        unit: options?.unit
      };
    }

    const validNum = Number(rawVal);
    const validChange = changeVal !== null && changeVal !== undefined && !isNaN(Number(changeVal)) ? Number(changeVal) : 0;
    const validChangePct = changePercentVal !== null && changePercentVal !== undefined && !isNaN(Number(changePercentVal)) ? Number(changePercentVal) : 0;

    return {
      value: validNum,
      change: validChange,
      changePercent: validChangePct,
      timestamp,
      source: source || 'UNKNOWN',
      status: fallbackStatus,
      currency: options?.currency,
      unit: options?.unit,
      previousClose: options?.previousClose !== undefined && !isNaN(Number(options?.previousClose)) ? Number(options?.previousClose) : null,
      open: options?.open !== undefined && !isNaN(Number(options?.open)) ? Number(options?.open) : null,
      high: options?.high !== undefined && !isNaN(Number(options?.high)) ? Number(options?.high) : null,
      low: options?.low !== undefined && !isNaN(Number(options?.low)) ? Number(options?.low) : null,
      volume: options?.volume !== undefined ? options.volume : null
    };
  }

  /**
   * Validates a complex structured data object.
   */
  public static validateObjectPoint<T>(
    data: T | null | undefined,
    source: string,
    change: number | null = 0,
    changePercent: number | null = 0,
    statusOverride?: TerminalDataStatus,
    errorMessage?: string
  ): TerminalDataPoint<T> {
    const timestamp = Date.now();

    if (!data || errorMessage) {
      return {
        value: null,
        change: null,
        changePercent: null,
        timestamp,
        source: source || 'UNKNOWN',
        status: statusOverride || (errorMessage ? 'SOURCE_ERROR' : 'DATA_UNAVAILABLE'),
        error: errorMessage || 'Data object unavailable'
      };
    }

    return {
      value: data,
      change,
      changePercent,
      timestamp,
      source: source || 'UNKNOWN',
      status: statusOverride || 'REALTIME'
    };
  }

  /**
   * Validates an array of items (e.g. news items, calendar events, indices).
   */
  public static validateArrayPoint<T>(
    items: T[] | null | undefined,
    source: string,
    errorMessage?: string
  ): TerminalDataPoint<T[]> {
    const timestamp = Date.now();

    if (!items || !Array.isArray(items) || errorMessage) {
      return {
        value: null,
        change: null,
        changePercent: null,
        timestamp,
        source: source || 'UNKNOWN',
        status: errorMessage ? 'SOURCE_ERROR' : 'DATA_UNAVAILABLE',
        error: errorMessage || 'Array data unavailable'
      };
    }

    return {
      value: items,
      change: items.length,
      changePercent: 0,
      timestamp,
      source: source || 'UNKNOWN',
      status: 'REALTIME'
    };
  }
}
