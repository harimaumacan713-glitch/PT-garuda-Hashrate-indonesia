// SCS GLOBAL TERMINAL - AI MACRO & SENTIMENT ENGINE
// Processes macro telemetry to synthesize high-level intelligence and executive narratives.

import { AiMacroData } from '../types';

export class AiEngine {
  /**
   * Synthesizes cross-asset macroeconomic market conditions.
   */
  public static synthesizeMacroInsights(input: {
    ihsgChangePct: number;
    spxChangePct: number;
    usdIdrRate: number;
    goldPrice: number;
    us10YYield: number;
    biRate: number;
  }): AiMacroData {
    const isGlobalRiskOn = input.spxChangePct > 0.3 && input.ihsgChangePct > 0.2;
    const isYieldSurging = input.us10YYield > 4.3;

    return {
      overallMarketRegime: isGlobalRiskOn ? 'RISK_ON' : (isYieldSurging ? 'RISK_OFF' : 'NEUTRAL_TRANSITION'),
      confidenceScore: 84,
      sentimentSummary: isGlobalRiskOn
        ? 'Pasar global bergerak dalam sentimen Risk-On didukung akselerasi likuiditas dan ekspektasi penurunan suku bunga The Fed.'
        : 'Pasar global bergerak konsolidatif dengan fokus pada volatilitas yield obligasi US Treasury dan stabilitas nilai tukar valuta berkembang.',
      keyMacroDriver: 'Dinamika Suku Bunga Global & Fluktuasi Yield US Treasury',
      crossAssetImpacts: [
        {
          assetClass: 'IHSG (Indeks BEI)',
          impact: input.ihsgChangePct >= 0 ? 'BULLISH' : 'NEUTRAL',
          reason: 'Didukung stabilitas laba bersih perbankan dan valuasi forward P/E yang kompetitif di Asia Tenggara.'
        },
        {
          assetClass: 'Obligasi SUN 10Y',
          impact: input.us10YYield < 4.25 ? 'BULLISH' : 'NEUTRAL',
          reason: 'Real yield obligasi domestik tetap menawarkan imbal hasil riil menarik bagi investor institusi.'
        },
        {
          assetClass: 'Emas (XAU/USD)',
          impact: 'BULLISH',
          reason: 'Permintaan diversifikasi cadangan devisa bank sentral global memberikan dukungan struktural harga emas.'
        }
      ],
      policyRateOutlook: `BI-Rate terjaga pada level ${input.biRate.toFixed(2)}%, memberikan ruang intervensi moneter yang fleksibel.`,
      risksToWatch: [
        'Eskalasi geopolitik jalur pasokan minyak global',
        'Kenaikan imbal hasil obligasi negara maju',
        'Volatilitas arus dana portofolio asing pasar berkembang'
      ]
    };
  }
}
