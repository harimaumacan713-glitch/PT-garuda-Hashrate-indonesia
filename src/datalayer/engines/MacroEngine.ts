// SCS GLOBAL TERMINAL - MACRO ECONOMIC ENGINE
// Computes real yields, policy spreads, foreign reserve import coverage, and macroeconomic signals.

export interface MacroAnalysisResult {
  policyRateSpread: number; // BI Rate minus Fed Funds Rate
  idRealYield: number; // Indo 10Y minus Indo Inflation
  usRealYield: number; // US 10Y minus US Inflation
  fxReservesImportMonths: number;
  macroRiskRegime: 'STABLE' | 'MODERATE_PRESSURE' | 'HIGH_VOLATILITY';
}

export class MacroEngine {
  /**
   * Computes key macroeconomic indicators and interest rate differentials.
   */
  public static analyzeMacroEnvironment(params: {
    biRate: number;
    fedRate: number;
    id10YYield: number;
    us10YYield: number;
    idInflation: number;
    usInflation: number;
    idFxReservesBillionUsd: number;
  }): MacroAnalysisResult {
    const policyRateSpread = Number((params.biRate - params.fedRate).toFixed(2));
    const idRealYield = Number((params.id10YYield - params.idInflation).toFixed(2));
    const usRealYield = Number((params.us10YYield - params.usInflation).toFixed(2));
    
    // Indonesia monthly import approx $19B USD -> reserves / 19
    const fxReservesImportMonths = Number((params.idFxReservesBillionUsd / 19.5).toFixed(1));

    let macroRiskRegime: 'STABLE' | 'MODERATE_PRESSURE' | 'HIGH_VOLATILITY' = 'STABLE';
    if (policyRateSpread < 0.5 || fxReservesImportMonths < 5.0) {
      macroRiskRegime = 'HIGH_VOLATILITY';
    } else if (policyRateSpread < 1.25) {
      macroRiskRegime = 'MODERATE_PRESSURE';
    }

    return {
      policyRateSpread,
      idRealYield,
      usRealYield,
      fxReservesImportMonths,
      macroRiskRegime
    };
  }
}
