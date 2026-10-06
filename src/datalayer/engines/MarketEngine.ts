// SCS GLOBAL TERMINAL - MARKET ENGINE
// Handles market calculations, tick steps, ARA/ARB limit enforcement, orderbook depth processing.

import { MarketAssetData } from '../types';

export class MarketEngine {
  /**
   * Calculates the IDX tick step size based on current price level.
   */
  public static getIDXTickStep(price: number): number {
    if (price < 200) return 1;
    if (price < 500) return 2;
    if (price < 2000) return 5;
    if (price < 5000) return 10;
    return 25;
  }

  /**
   * Calculates Auto Rejection Atas (ARA) and Auto Rejection Bawah (ARB).
   */
  public static calculateAutoRejectionLimits(previousClose: number): { ara: number; arb: number } {
    let limitPct = 0.25; // Default 25% for regular tier
    if (previousClose < 200) {
      limitPct = 0.35; // 35% for < Rp 200
    } else if (previousClose > 5000) {
      limitPct = 0.20; // 20% for > Rp 5000
    }

    const ara = Math.round(previousClose * (1 + limitPct));
    const arb = Math.round(previousClose * (1 - limitPct));
    return { ara, arb };
  }

  /**
   * Computes market breadth from an asset map.
   */
  public static computeMarketBreadth(assets: MarketAssetData[]): {
    advancing: number;
    declining: number;
    unchanged: number;
    totalVolume: number;
  } {
    let advancing = 0;
    let declining = 0;
    let unchanged = 0;
    let totalVolume = 0;

    for (const a of assets) {
      if (a.change > 0) advancing++;
      else if (a.change < 0) declining++;
      else unchanged++;

      if (typeof a.volume === 'number') totalVolume += a.volume;
    }

    return { advancing, declining, unchanged, totalVolume };
  }

  /**
   * Formats prices cleanly based on currency and market.
   */
  public static formatPrice(price: number, currency: 'IDR' | 'USD' = 'IDR'): string {
    if (currency === 'IDR') {
      return `Rp ${Math.round(price).toLocaleString('id-ID')}`;
    }
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: price < 1 ? 4 : 2, maximumFractionDigits: price < 1 ? 6 : 2 })}`;
  }
}
