import React, { useState, useEffect, useMemo } from 'react';
import { 
  Globe, TrendingUp, TrendingDown, DollarSign, Activity, 
  BarChart3, RefreshCw, Search, Shield, Zap, Calendar, 
  Layers, ArrowUpRight, ArrowDownRight, Check, Info, 
  Clock, Play, Pause, ChevronRight, AlertCircle, Compass
} from 'lucide-react';
import { cn } from '../lib/utils';

export type MacroMetricType = 'INTEREST_RATE' | 'GDP_GROWTH' | 'INFLATION' | 'BOND_YIELD_10Y' | 'FX_RESERVE';

export interface CountryMacroData {
  id: string;
  name: string;
  code: string;
  flag: string;
  region: 'ASIA' | 'AMERICAS' | 'EUROPE' | 'MIDDLE_EAST' | 'OCEANIA';
  currency: string;
  currencySymbol: string;
  fxRateVsUsd: number;
  fxRateVsIdr: number;
  fxChange24h: number;
  // Macro Indicators
  centralBank: string;
  interestRate: number; // %
  rateChangeText: string;
  rateBias: 'HAWKISH' | 'DOVISH' | 'NEUTRAL';
  nextMeetingDate: string;
  gdpGrowthYoY: number; // %
  inflationYoY: number; // %
  targetInflation: string;
  bondYield10Y: number; // %
  bondYieldChange: number; // bps
  fxReservesUsd: number; // in Billions USD
  debtToGdp: number; // %
  unemploymentRate: number; // %
  pmiManufacturing: number; // index > 50 expansion
  sovereignRating: string; // S&P / Fitch
  outlook: 'STABLE' | 'POSITIVE' | 'NEGATIVE';
  impactOnIdr: string;
  coordinates: { x: number; y: number }; // SVG world coordinate (0-800, 0-420)
}

export const GLOBAL_MACRO_COUNTRIES: CountryMacroData[] = [
  {
    id: 'ID',
    name: 'Indonesia',
    code: 'IDN',
    flag: '🇮🇩',
    region: 'ASIA',
    currency: 'IDR (Rupiah)',
    currencySymbol: 'Rp',
    fxRateVsUsd: 15465,
    fxRateVsIdr: 1,
    fxChange24h: -0.18,
    centralBank: 'Bank Indonesia (BI)',
    interestRate: 6.00,
    rateChangeText: '-25 bps (BI-Rate Pemangkasan)',
    rateBias: 'DOVISH',
    nextMeetingDate: '16 Okt 2026 (RDG BI)',
    gdpGrowthYoY: 5.05,
    inflationYoY: 2.12,
    targetInflation: '1.5% - 3.5%',
    bondYield10Y: 6.54,
    bondYieldChange: -3.5,
    fxReservesUsd: 150.2,
    debtToGdp: 38.6,
    unemploymentRate: 4.82,
    pmiManufacturing: 51.4,
    sovereignRating: 'BBB (Investment Grade)',
    outlook: 'STABLE',
    impactOnIdr: 'Kondisi makro sangat solid, cadangan devisa rekor $150.2B menopang stabilitas Rupiah dan IHSG.',
    coordinates: { x: 615, y: 248 }
  },
  {
    id: 'US',
    name: 'United States',
    code: 'USA',
    flag: '🇺🇸',
    region: 'AMERICAS',
    currency: 'USD (US Dollar)',
    currencySymbol: '$',
    fxRateVsUsd: 1.00,
    fxRateVsIdr: 15465,
    fxChange24h: 0.05,
    centralBank: 'Federal Reserve (Fed)',
    interestRate: 4.75,
    rateChangeText: '-50 bps (Fed Rate Cut Cycle)',
    rateBias: 'DOVISH',
    nextMeetingDate: '07 Nov 2026 (FOMC Meeting)',
    gdpGrowthYoY: 2.80,
    inflationYoY: 2.45,
    targetInflation: '2.00%',
    bondYield10Y: 4.18,
    bondYieldChange: -2.1,
    fxReservesUsd: 242.5,
    debtToGdp: 123.4,
    unemploymentRate: 4.10,
    pmiManufacturing: 50.8,
    sovereignRating: 'AA+ / Aaa',
    outlook: 'STABLE',
    impactOnIdr: 'Pemangkasan suku bunga Fed memicu aliran modal asing (capital inflow) deras masuk ke saham & obligasi Indonesia.',
    coordinates: { x: 195, y: 155 }
  },
  {
    id: 'CN',
    name: 'China',
    code: 'CHN',
    flag: '🇨🇳',
    region: 'ASIA',
    currency: 'CNY (Yuan)',
    currencySymbol: '¥',
    fxRateVsUsd: 7.02,
    fxRateVsIdr: 2203,
    fxChange24h: 0.22,
    centralBank: 'People\'s Bank of China (PBOC)',
    interestRate: 3.35,
    rateChangeText: '-20 bps (Stimulus Moneter Jumbo)',
    rateBias: 'DOVISH',
    nextMeetingDate: '20 Okt 2026 (LPR Decision)',
    gdpGrowthYoY: 4.70,
    inflationYoY: 0.60,
    targetInflation: '3.00%',
    bondYield10Y: 2.14,
    bondYieldChange: -1.2,
    fxReservesUsd: 3280.0,
    debtToGdp: 77.1,
    unemploymentRate: 5.20,
    pmiManufacturing: 49.8,
    sovereignRating: 'A+',
    outlook: 'STABLE',
    impactOnIdr: 'Paket stimulus ekonomi raksasa Beijing mendongkrak harga komoditas ekspor Indonesia (Batu Bara, Nikel, CPO).',
    coordinates: { x: 590, y: 165 }
  },
  {
    id: 'JP',
    name: 'Japan',
    code: 'JPN',
    flag: '🇯🇵',
    region: 'ASIA',
    currency: 'JPY (Yen)',
    currencySymbol: '¥',
    fxRateVsUsd: 143.50,
    fxRateVsIdr: 107.8,
    fxChange24h: -0.45,
    centralBank: 'Bank of Japan (BOJ)',
    interestRate: 0.25,
    rateChangeText: '+15 bps (Normalisasi Kebijakan)',
    rateBias: 'HAWKISH',
    nextMeetingDate: '31 Okt 2026 (BOJ Outlook)',
    gdpGrowthYoY: 1.20,
    inflationYoY: 2.80,
    targetInflation: '2.00%',
    bondYield10Y: 0.86,
    bondYieldChange: 1.5,
    fxReservesUsd: 1235.0,
    debtToGdp: 260.5,
    unemploymentRate: 2.50,
    pmiManufacturing: 49.7,
    sovereignRating: 'A+',
    outlook: 'STABLE',
    impactOnIdr: 'Yen carry trade unwinding mereda, menstabilkan pasar valuta emerging markets Asia.',
    coordinates: { x: 685, y: 160 }
  },
  {
    id: 'EU',
    name: 'Eurozone (Germany & EU)',
    code: 'EUR',
    flag: '🇪🇺',
    region: 'EUROPE',
    currency: 'EUR (Euro)',
    currencySymbol: '€',
    fxRateVsUsd: 1.114,
    fxRateVsIdr: 17230,
    fxChange24h: 0.12,
    centralBank: 'European Central Bank (ECB)',
    interestRate: 3.50,
    rateChangeText: '-25 bps (Pemangkasan Bertahap)',
    rateBias: 'DOVISH',
    nextMeetingDate: '17 Okt 2026 (ECB Governing Council)',
    gdpGrowthYoY: 0.60,
    inflationYoY: 2.20,
    targetInflation: '2.00%',
    bondYield10Y: 2.22,
    bondYieldChange: -2.8,
    fxReservesUsd: 1180.0,
    debtToGdp: 88.6,
    unemploymentRate: 6.40,
    pmiManufacturing: 45.0,
    sovereignRating: 'AAA (Germany) / AA',
    outlook: 'STABLE',
    impactOnIdr: 'Pelonggaran moneter Eropa menurunkan yield global dan menambah likuiditas pasar modal Asia Tenggara.',
    coordinates: { x: 425, y: 135 }
  },
  {
    id: 'GB',
    name: 'United Kingdom',
    code: 'GBR',
    flag: '🇬🇧',
    region: 'EUROPE',
    currency: 'GBP (British Pound)',
    currencySymbol: '£',
    fxRateVsUsd: 1.335,
    fxRateVsIdr: 20650,
    fxChange24h: 0.08,
    centralBank: 'Bank of England (BOE)',
    interestRate: 5.00,
    rateChangeText: '-25 bps (Pivoting Rate)',
    rateBias: 'NEUTRAL',
    nextMeetingDate: '07 Nov 2026 (MPC Decision)',
    gdpGrowthYoY: 0.90,
    inflationYoY: 2.20,
    targetInflation: '2.00%',
    bondYield10Y: 3.98,
    bondYieldChange: -1.5,
    fxReservesUsd: 185.0,
    debtToGdp: 101.2,
    unemploymentRate: 4.10,
    pmiManufacturing: 51.5,
    sovereignRating: 'AA',
    outlook: 'STABLE',
    impactOnIdr: 'Stabilitas ekonomi London menjaga selera risiko investasi portofolio global.',
    coordinates: { x: 395, y: 120 }
  },
  {
    id: 'SG',
    name: 'Singapore',
    code: 'SGP',
    flag: '🇸🇬',
    region: 'ASIA',
    currency: 'SGD (Singapore Dollar)',
    currencySymbol: 'S$',
    fxRateVsUsd: 1.285,
    fxRateVsIdr: 12035,
    fxChange24h: 0.15,
    centralBank: 'Monetary Authority of Singapore (MAS)',
    interestRate: 3.25,
    rateChangeText: 'S$NEER Band Maintained',
    rateBias: 'NEUTRAL',
    nextMeetingDate: '14 Okt 2026 (Monetary Policy)',
    gdpGrowthYoY: 2.90,
    inflationYoY: 2.40,
    targetInflation: '2.0% Core',
    bondYield10Y: 2.65,
    bondYieldChange: -1.8,
    fxReservesUsd: 382.5,
    debtToGdp: 168.0,
    unemploymentRate: 2.00,
    pmiManufacturing: 50.9,
    sovereignRating: 'AAA (Top Tier)',
    outlook: 'STABLE',
    impactOnIdr: 'Pusat finansial ASEAN, mitra dagang dan investor langsung (FDI) nomor 1 ke Indonesia.',
    coordinates: { x: 595, y: 235 }
  },
  {
    id: 'SA',
    name: 'Saudi Arabia',
    code: 'SAU',
    flag: '🇸🇦',
    region: 'MIDDLE_EAST',
    currency: 'SAR (Riyal)',
    currencySymbol: '﷼',
    fxRateVsUsd: 3.75,
    fxRateVsIdr: 4124,
    fxChange24h: 0.00,
    centralBank: 'Saudi Central Bank (SAMA)',
    interestRate: 5.50,
    rateChangeText: '-50 bps (Tied to Fed Cut)',
    rateBias: 'DOVISH',
    nextMeetingDate: '08 Nov 2026 (Rate Review)',
    gdpGrowthYoY: 2.60,
    inflationYoY: 1.60,
    targetInflation: '2.00%',
    bondYield10Y: 4.45,
    bondYieldChange: -2.0,
    fxReservesUsd: 460.0,
    debtToGdp: 26.2,
    unemploymentRate: 4.80,
    pmiManufacturing: 54.8,
    sovereignRating: 'A+',
    outlook: 'POSITIVE',
    impactOnIdr: 'Kebijakan kuota minyak OPEC+ Saudi mempengaruhi harga energi global dan subsidi BBM domestik.',
    coordinates: { x: 495, y: 190 }
  },
  {
    id: 'IN',
    name: 'India',
    code: 'IND',
    flag: '🇮🇳',
    region: 'ASIA',
    currency: 'INR (Indian Rupee)',
    currencySymbol: '₹',
    fxRateVsUsd: 83.75,
    fxRateVsIdr: 184.6,
    fxChange24h: -0.05,
    centralBank: 'Reserve Bank of India (RBI)',
    interestRate: 6.50,
    rateChangeText: 'Status Quo Kept',
    rateBias: 'NEUTRAL',
    nextMeetingDate: '09 Okt 2026 (MPC Decision)',
    gdpGrowthYoY: 6.70,
    inflationYoY: 3.65,
    targetInflation: '4.00% ± 2%',
    bondYield10Y: 6.78,
    bondYieldChange: -1.0,
    fxReservesUsd: 692.0,
    debtToGdp: 82.5,
    unemploymentRate: 7.10,
    pmiManufacturing: 56.5,
    sovereignRating: 'BBB-',
    outlook: 'POSITIVE',
    impactOnIdr: 'Pasar ekspor utama untuk batu bara dan CPO Indonesia dengan ekspansi manufaktur tercepat di dunia.',
    coordinates: { x: 535, y: 195 }
  },
  {
    id: 'AU',
    name: 'Australia',
    code: 'AUS',
    flag: '🇦🇺',
    region: 'OCEANIA',
    currency: 'AUD (Australian Dollar)',
    currencySymbol: 'A$',
    fxRateVsUsd: 0.688,
    fxRateVsIdr: 10640,
    fxChange24h: 0.35,
    centralBank: 'Reserve Bank of Australia (RBA)',
    interestRate: 4.35,
    rateChangeText: 'Holding Firm (Hawkish Stand)',
    rateBias: 'HAWKISH',
    nextMeetingDate: '05 Nov 2026 (RBA Meeting)',
    gdpGrowthYoY: 1.50,
    inflationYoY: 3.80,
    targetInflation: '2.0% - 3.0%',
    bondYield10Y: 4.12,
    bondYieldChange: 2.1,
    fxReservesUsd: 64.0,
    debtToGdp: 50.1,
    unemploymentRate: 4.20,
    pmiManufacturing: 48.7,
    sovereignRating: 'AAA',
    outlook: 'STABLE',
    impactOnIdr: 'Dinamika ekspor komoditas pertambangan Australia berkorelasi kuat dengan siklus mineral regional.',
    coordinates: { x: 670, y: 310 }
  },
  {
    id: 'CH',
    name: 'Switzerland',
    code: 'CHE',
    flag: '🇨🇭',
    region: 'EUROPE',
    currency: 'CHF (Swiss Franc)',
    currencySymbol: 'CHF',
    fxRateVsUsd: 0.845,
    fxRateVsIdr: 18300,
    fxChange24h: 0.10,
    centralBank: 'Swiss National Bank (SNB)',
    interestRate: 1.00,
    rateChangeText: '-25 bps (Suku Bunga Terendah)',
    rateBias: 'DOVISH',
    nextMeetingDate: '12 Des 2026 (SNB Assessment)',
    gdpGrowthYoY: 1.80,
    inflationYoY: 1.10,
    targetInflation: '0.0% - 2.0%',
    bondYield10Y: 0.42,
    bondYieldChange: -2.4,
    fxReservesUsd: 885.0,
    debtToGdp: 39.1,
    unemploymentRate: 2.30,
    pmiManufacturing: 49.0,
    sovereignRating: 'AAA (Premier Safe Haven)',
    outlook: 'STABLE',
    impactOnIdr: 'Mata uang safe haven utama dunia saat eskalasi tensi geopolitik global.',
    coordinates: { x: 420, y: 142 }
  },
  {
    id: 'BR',
    name: 'Brazil',
    code: 'BRA',
    flag: '🇧🇹',
    region: 'AMERICAS',
    currency: 'BRL (Brazilian Real)',
    currencySymbol: 'R$',
    fxRateVsUsd: 5.45,
    fxRateVsIdr: 2835,
    fxChange24h: -0.25,
    centralBank: 'Banco Central do Brasil (BCB)',
    interestRate: 10.75,
    rateChangeText: '+25 bps (Kenaikan Selic)',
    rateBias: 'HAWKISH',
    nextMeetingDate: '06 Nov 2026 (Copom Rate)',
    gdpGrowthYoY: 3.30,
    inflationYoY: 4.24,
    targetInflation: '3.00% ± 1.5%',
    bondYield10Y: 12.15,
    bondYieldChange: 4.5,
    fxReservesUsd: 360.0,
    debtToGdp: 77.8,
    unemploymentRate: 6.80,
    pmiManufacturing: 50.4,
    sovereignRating: 'BB',
    outlook: 'STABLE',
    impactOnIdr: 'Pembanding utama suku bunga riil tinggi di kelas aset obligasi Emerging Markets (EM).',
    coordinates: { x: 295, y: 275 }
  }
];

// Upcoming Real-time Economic Calendar
export interface MacroEvent {
  id: string;
  time: string;
  country: string;
  flag: string;
  event: string;
  impact: 'HIGH' | 'MEDIUM';
  actual?: string;
  consensus: string;
  previous: string;
  status: 'COMPLETED' | 'UPCOMING';
}

const ECONOMIC_CALENDAR_EVENTS: MacroEvent[] = [
  {
    id: 'e1',
    time: '09:00 WIB',
    country: 'Indonesia',
    flag: '🇮🇩',
    event: 'Inflasi CPI Indonesia YoY (Sep)',
    impact: 'HIGH',
    actual: '2.12%',
    consensus: '2.15%',
    previous: '2.12%',
    status: 'COMPLETED'
  },
  {
    id: 'e2',
    time: '13:00 WIB',
    country: 'Eurozone',
    flag: '🇪🇺',
    event: 'ECB Suku Bunga Deposito Refi',
    impact: 'HIGH',
    actual: '3.50%',
    consensus: '3.50%',
    previous: '3.75%',
    status: 'COMPLETED'
  },
  {
    id: 'e3',
    time: '19:30 WIB',
    country: 'United States',
    flag: '🇺🇸',
    event: 'US Core PCE Price Index MoM (Fed Gauge)',
    impact: 'HIGH',
    actual: '0.1%',
    consensus: '0.2%',
    previous: '0.2%',
    status: 'COMPLETED'
  },
  {
    id: 'e4',
    time: '21:00 WIB',
    country: 'United States',
    flag: '🇺🇸',
    event: 'Fed Powell Press Conference Speech',
    impact: 'HIGH',
    consensus: 'Dovish Cut Hint',
    previous: 'Neutral',
    status: 'UPCOMING'
  },
  {
    id: 'e5',
    time: '08:30 WIB (Besok)',
    country: 'China',
    flag: '🇨🇳',
    event: 'China Caixin PMI Manufaktur',
    impact: 'HIGH',
    consensus: '50.2',
    previous: '49.8',
    status: 'UPCOMING'
  },
  {
    id: 'e6',
    time: '14:30 WIB (16 Okt)',
    country: 'Indonesia',
    flag: '🇮🇩',
    event: 'Keputusan Suku Bunga BI-Rate (RDG)',
    impact: 'HIGH',
    consensus: '6.00% (Hold)',
    previous: '6.00%',
    status: 'UPCOMING'
  }
];

interface BloombergTerminalViewProps {
  onSelectAsset?: (symbol: string) => void;
  className?: string;
}

export function BloombergTerminalView({ onSelectAsset, className }: BloombergTerminalViewProps) {
  const [selectedCountryId, setSelectedCountryId] = useState<string>('ID');
  const [activeMetric, setActiveMetric] = useState<MacroMetricType>('INTEREST_RATE');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLiveStreaming, setIsLiveStreaming] = useState(true);
  const [commandInput, setCommandInput] = useState('');
  const [terminalLog, setTerminalLog] = useState('BLOOMBERG ECST <GO> - GLOBAL MACRO MATRIX ONLINE');
  const [currentTime, setCurrentTime] = useState('');

  // Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour12: false }) + ' WIB');
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Selected Country Record
  const selectedCountry = useMemo(() => {
    return GLOBAL_MACRO_COUNTRIES.find(c => c.id === selectedCountryId) || GLOBAL_MACRO_COUNTRIES[0];
  }, [selectedCountryId]);

  // Color gradient for the map heatmap nodes based on active metric
  const getMetricValue = (c: CountryMacroData) => {
    switch (activeMetric) {
      case 'INTEREST_RATE': return `${c.interestRate.toFixed(2)}%`;
      case 'GDP_GROWTH': return `${c.gdpGrowthYoY.toFixed(1)}%`;
      case 'INFLATION': return `${c.inflationYoY.toFixed(2)}%`;
      case 'BOND_YIELD_10Y': return `${c.bondYield10Y.toFixed(2)}%`;
      case 'FX_RESERVE': return `$${c.fxReservesUsd >= 1000 ? `${(c.fxReservesUsd / 1000).toFixed(1)}T` : `${c.fxReservesUsd}B`}`;
    }
  };

  const getNodeColor = (c: CountryMacroData) => {
    if (activeMetric === 'INTEREST_RATE') {
      if (c.interestRate >= 8) return '#EF4444'; // Red high rate
      if (c.interestRate >= 5) return '#F59E0B'; // Amber
      if (c.interestRate >= 3) return '#38BDF8'; // Cyan
      return '#10B981'; // Green low rate
    }
    if (activeMetric === 'GDP_GROWTH') {
      if (c.gdpGrowthYoY >= 5) return '#10B981'; // Green strong growth
      if (c.gdpGrowthYoY >= 2.5) return '#38BDF8';
      if (c.gdpGrowthYoY >= 1) return '#F59E0B';
      return '#EF4444';
    }
    if (activeMetric === 'INFLATION') {
      if (c.inflationYoY <= 2.5) return '#10B981'; // Green under control
      if (c.inflationYoY <= 3.5) return '#F59E0B';
      return '#EF4444'; // Red elevated inflation
    }
    if (activeMetric === 'BOND_YIELD_10Y') {
      if (c.bondYield10Y >= 6) return '#F59E0B';
      if (c.bondYield10Y >= 3) return '#38BDF8';
      return '#10B981';
    }
    // FX reserves
    return c.fxReservesUsd >= 1000 ? '#10B981' : c.fxReservesUsd >= 150 ? '#38BDF8' : '#F59E0B';
  };

  // Filtered country list
  const filteredCountries = useMemo(() => {
    if (!searchQuery.trim()) return GLOBAL_MACRO_COUNTRIES;
    const q = searchQuery.toLowerCase();
    return GLOBAL_MACRO_COUNTRIES.filter(c => 
      c.name.toLowerCase().includes(q) || 
      c.code.toLowerCase().includes(q) ||
      c.centralBank.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Command prompt handler
  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = commandInput.trim().toUpperCase();
    if (!cmd) return;

    if (cmd === 'ID' || cmd === 'IDN' || cmd === 'INDONESIA') {
      setSelectedCountryId('ID');
      setTerminalLog(`CMD: LOADED MACRO FILE <IDN> BANK INDONESIA`);
    } else if (cmd === 'US' || cmd === 'USA' || cmd === 'FED') {
      setSelectedCountryId('US');
      setTerminalLog(`CMD: LOADED MACRO FILE <USA> FEDERAL RESERVE`);
    } else if (cmd === 'CN' || cmd === 'CHINA' || cmd === 'PBOC') {
      setSelectedCountryId('CN');
      setTerminalLog(`CMD: LOADED MACRO FILE <CHN> PEOPLE'S BANK OF CHINA`);
    } else if (cmd === 'JP' || cmd === 'JAPAN' || cmd === 'BOJ') {
      setSelectedCountryId('JP');
      setTerminalLog(`CMD: LOADED MACRO FILE <JPN> BANK OF JAPAN`);
    } else if (cmd === 'RATE' || cmd === 'WIRP') {
      setActiveMetric('INTEREST_RATE');
      setTerminalLog(`CMD: MAP HEATMAP SWITCHED TO <CENTRAL BANK INTEREST RATES>`);
    } else if (cmd === 'GDP') {
      setActiveMetric('GDP_GROWTH');
      setTerminalLog(`CMD: MAP HEATMAP SWITCHED TO <GDP GROWTH YoY>`);
    } else if (cmd === 'CPI' || cmd === 'INFLATION') {
      setActiveMetric('INFLATION');
      setTerminalLog(`CMD: MAP HEATMAP SWITCHED TO <CPI INFLATION>`);
    } else if (cmd === 'YIELD' || cmd === 'BOND') {
      setActiveMetric('BOND_YIELD_10Y');
      setTerminalLog(`CMD: MAP HEATMAP SWITCHED TO <10-YR SOVEREIGN BOND YIELDS>`);
    } else {
      setTerminalLog(`EXECUTED <${cmd}>: QUICK COMMAND READY`);
    }
    setCommandInput('');
  };

  return (
    <div className={cn("bg-[#0A0D14] text-[#E2E8F0] font-mono select-none border-b border-[#1E293B]", className)}>
      {/* 1. BLOOMBERG TOP BANNER & STREAMING TICKER */}
      <div className="bg-[#05070A] border-b border-[#1E293B] px-3 py-2 flex flex-wrap items-center justify-between text-xs gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#FF9E0B] text-black px-2 py-0.5 rounded font-black text-[11px] tracking-wider uppercase shadow-xs">
            BLOOMBERG <span className="font-normal ml-1">TERMINAL</span>
          </div>
          <span className="text-[#00F0FF] text-[11px] font-bold">
            GLOBAL MACRO ECONOMY MAP (REAL-TIME)
          </span>
          <div className="flex items-center gap-1 bg-[#131B2A] text-[#00E676] px-2 py-0.5 rounded text-[10px] border border-[#1E293B]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00E676] animate-ping" />
            <span>STREAMING OK</span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="text-[#94A3B8] font-mono text-[10.5px]">{currentTime}</span>
          <button
            onClick={() => setIsLiveStreaming(!isLiveStreaming)}
            className="flex items-center gap-1 text-[10px] bg-[#1E293B] hover:bg-[#334155] text-white px-2 py-0.5 rounded transition-colors"
          >
            {isLiveStreaming ? <Pause className="w-3 h-3 text-[#FF9E0B]" /> : <Play className="w-3 h-3 text-[#00E676]" />}
            <span>{isLiveStreaming ? 'PAUSE' : 'RESUME'}</span>
          </button>
        </div>
      </div>

      {/* 2. REAL-TIME TICKER TAPE */}
      <div className="bg-[#0F172A] border-b border-[#1E293B] px-3 py-1.5 overflow-x-auto no-scrollbar whitespace-nowrap text-[11px] flex items-center gap-6">
        <div className="flex items-center gap-1.5 text-[#00F0FF] font-bold">
          <span>BI-RATE (ID):</span>
          <span className="text-white">6.00%</span>
          <span className="text-[#00E676]">▼-25 bps</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#FF9E0B] font-bold">
          <span>FED FUNDS (US):</span>
          <span className="text-white">4.75% - 5.00%</span>
          <span className="text-[#00E676]">▼-50 bps</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#00F0FF] font-bold">
          <span>USD/IDR:</span>
          <span className="text-white">Rp 15,465</span>
          <span className="text-[#00E676]">▲ Penguatan Rupiah</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#FF9E0B] font-bold">
          <span>CADANGAN DEVISA RI:</span>
          <span className="text-white">$150.2 Miliar</span>
          <span className="text-[#00E676]">▲ Rekor All-Time High</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#00F0FF] font-bold">
          <span>PBOC 1Y LPR (CN):</span>
          <span className="text-white">3.35%</span>
          <span className="text-[#00E676]">▼ Stimulus Jumbo</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#FF9E0B] font-bold">
          <span>ECB DEPO (EU):</span>
          <span className="text-white">3.50%</span>
          <span className="text-[#00E676]">▼-25 bps</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#00F0FF] font-bold">
          <span>US 10-YR TREASURY:</span>
          <span className="text-white">4.18%</span>
          <span className="text-[#00E676]">▼-2.1 bps</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#FF9E0B] font-bold">
          <span>INDO 10-YR YIELD:</span>
          <span className="text-white">6.54%</span>
          <span className="text-[#00E676]">▼-3.5 bps</span>
        </div>
      </div>

      {/* 3. COMMAND LINE & METRIC HEATMAP SELECTOR */}
      <div className="p-2.5 bg-[#0B101B] border-b border-[#1E293B]">
        <form onSubmit={handleCommand} className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#05070A] border border-[#334155] rounded px-2.5 py-1.5 flex-1 focus-within:border-[#FF9E0B] transition-colors">
            <span className="text-[#FF9E0B] font-black text-xs">&gt;</span>
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="Ketik perintah Bloomberg: ID <GO>, US <GO>, CN <GO>, RATE <GO>, GDP <GO>..."
              className="w-full bg-transparent text-white font-mono text-xs focus:outline-none placeholder:text-[#475569] uppercase"
            />
          </div>
          <button
            type="submit"
            className="bg-[#FF9E0B] hover:bg-[#F59E0B] text-black font-black text-xs px-3 py-1.5 rounded uppercase tracking-wider transition-transform active:scale-95 cursor-pointer shadow-xs"
          >
            &lt;GO&gt;
          </button>
        </form>

        {/* Heatmap Metric Selector Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-[#1E293B]/60 text-[11px]">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <span className="text-[#94A3B8] text-[10px] mr-1 uppercase font-bold">Pilih Indikator Map:</span>
            {[
              { id: 'INTEREST_RATE', label: '🏦 Suku Bunga BI & Fed' },
              { id: 'GDP_GROWTH', label: '📈 Pertumbuhan GDP' },
              { id: 'INFLATION', label: '🏷️ Inflasi (CPI)' },
              { id: 'BOND_YIELD_10Y', label: '📄 Yield Obligasi 10Y' },
              { id: 'FX_RESERVE', label: '💰 Cadangan Devisa' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveMetric(tab.id as MacroMetricType);
                  setTerminalLog(`MAP SWITCHED: ${tab.label}`);
                }}
                className={cn(
                  "px-2.5 py-1 rounded text-[10.5px] font-bold transition-all uppercase whitespace-nowrap cursor-pointer",
                  activeMetric === tab.id
                    ? "bg-[#00F0FF] text-black shadow-xs"
                    : "bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#334155]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-[10px] text-[#00E676] truncate font-mono bg-[#05070A] px-2 py-0.5 rounded border border-[#1E293B]">
            {terminalLog}
          </div>
        </div>
      </div>

      {/* 4. MAIN INTERACTIVE SVG WORLD MAP */}
      <div className="relative p-3 bg-[#070A10] border-b border-[#1E293B] overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#00F0FF]" />
            <span className="text-[#FF9E0B] font-black text-xs uppercase tracking-wider">
              INTERACTIVE WORLD MACRO MAP [KLIK PIN NEGARA]
            </span>
          </div>
          <span className="text-[10px] text-[#94A3B8]">
            Klik negara di map untuk melihat profil makro lengkap
          </span>
        </div>

        {/* SVG World Map Vector Canvas */}
        <div className="relative w-full rounded border border-[#1E293B] bg-[#05070D] p-2 overflow-hidden shadow-inner">
          <svg 
            viewBox="0 0 800 400" 
            className="w-full h-auto max-h-[300px] select-none"
          >
            <defs>
              {/* Radial gradient background */}
              <radialGradient id="mapGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0B132B" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#05070D" stopOpacity="1" />
              </radialGradient>
            </defs>

            <rect width="800" height="400" fill="url(#mapGlow)" />

            {/* Latitude / Longitude Subtle Grid */}
            {[80, 160, 240, 320].map((y) => (
              <line key={`lat-${y}`} x1="0" y1={y} x2="800" y2={y} stroke="#1E293B" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.4" />
            ))}
            {[160, 320, 480, 640].map((x) => (
              <line key={`lon-${x}`} x1={x} y1="0" x2="x" y2="400" stroke="#1E293B" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.4" />
            ))}

            {/* CONTINENT SILHOUETTE OUTLINES (HIGH-FIDELITY SCHEMATIC PATHS) */}
            {/* North America */}
            <path 
              d="M 120 70 L 220 65 L 260 90 L 240 140 L 210 180 L 190 220 L 160 210 L 150 170 L 100 130 Z" 
              fill="#0F172A" 
              stroke="#1E293B" 
              strokeWidth="1.2"
            />
            {/* South America */}
            <path 
              d="M 230 220 L 310 240 L 330 290 L 300 360 L 260 380 L 240 320 L 215 250 Z" 
              fill="#0F172A" 
              stroke="#1E293B" 
              strokeWidth="1.2"
            />
            {/* Europe */}
            <path 
              d="M 370 80 L 460 75 L 475 120 L 440 160 L 380 150 L 360 110 Z" 
              fill="#0F172A" 
              stroke="#1E293B" 
              strokeWidth="1.2"
            />
            {/* Africa */}
            <path 
              d="M 370 170 L 460 170 L 485 240 L 440 330 L 400 340 L 350 250 L 340 190 Z" 
              fill="#0F172A" 
              stroke="#1E293B" 
              strokeWidth="1.2"
            />
            {/* Asia Mainland */}
            <path 
              d="M 480 70 L 680 75 L 720 140 L 670 200 L 590 220 L 540 240 L 490 200 L 470 130 Z" 
              fill="#0F172A" 
              stroke="#1E293B" 
              strokeWidth="1.2"
            />
            {/* Southeast Asia & Indonesia Archipelago */}
            <path 
              d="M 570 230 L 650 240 L 660 270 L 580 265 Z" 
              fill="#134E4A" 
              stroke="#00F0FF" 
              strokeWidth="1.5"
            />
            {/* Australia */}
            <path 
              d="M 640 280 L 720 290 L 730 350 L 660 360 L 620 320 Z" 
              fill="#0F172A" 
              stroke="#1E293B" 
              strokeWidth="1.2"
            />

            {/* INTERACTIVE COUNTRY PINS & LABELS */}
            {GLOBAL_MACRO_COUNTRIES.map((c) => {
              const isSelected = c.id === selectedCountryId;
              const valText = getMetricValue(c);
              const color = getNodeColor(c);

              return (
                <g 
                  key={c.id} 
                  className="cursor-pointer group"
                  onClick={() => {
                    setSelectedCountryId(c.id);
                    setTerminalLog(`SELECT: <${c.code}> ${c.name.toUpperCase()} MACRO DOSSIER`);
                  }}
                >
                  {/* Outer Pulsing Ring for Selected Country */}
                  {isSelected && (
                    <circle
                      cx={c.coordinates.x}
                      cy={c.coordinates.y}
                      r="16"
                      fill={color}
                      opacity="0.25"
                      className="animate-ping"
                    />
                  )}

                  {/* Node Pin Background */}
                  <circle
                    cx={c.coordinates.x}
                    cy={c.coordinates.y}
                    r={isSelected ? "9" : "6.5"}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth={isSelected ? "2.5" : "1.5"}
                    className="transition-all duration-200 group-hover:scale-125"
                  />

                  {/* Flag Icon Tag */}
                  <text
                    x={c.coordinates.x}
                    y={c.coordinates.y - 12}
                    textAnchor="middle"
                    fontSize="11"
                    className="select-none"
                  >
                    {c.flag}
                  </text>

                  {/* Metric Value Tag On Map */}
                  <g transform={`translate(${c.coordinates.x}, ${c.coordinates.y + 14})`}>
                    <rect
                      x="-26"
                      y="-7"
                      width="52"
                      height="14"
                      rx="3"
                      fill="#05070A"
                      stroke={isSelected ? color : "#334155"}
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                      fill={isSelected ? "#FFFFFF" : color}
                    >
                      {valText}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Quick Country Selector Chips */}
        <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar pb-1 text-xs">
          <span className="text-[#94A3B8] text-[10px] mr-1 uppercase font-bold shrink-0">Negara:</span>
          {GLOBAL_MACRO_COUNTRIES.map((c) => {
            const isSel = c.id === selectedCountryId;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCountryId(c.id)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer border",
                  isSel 
                    ? "bg-[#00F0FF] text-black border-[#00F0FF] shadow-xs" 
                    : "bg-[#0B101B] border-[#1E293B] text-[#94A3B8] hover:text-white hover:border-[#334155]"
                )}
              >
                <span>{c.flag}</span>
                <span>{c.code}</span>
                <span className="text-[10px] opacity-80">({c.interestRate}%)</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. SELECTED COUNTRY MACROECONOMIC DOSSIER (BLOOMBERG DETAIL CARD) */}
      <div className="p-3 bg-[#0B101B] border-b border-[#1E293B]">
        {/* Country Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-[#05070A] border border-[#1E293B] rounded-xl mb-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{selectedCountry.flag}</span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white">
                  {selectedCountry.name}
                </h3>
                <span className="text-[10px] bg-[#1E293B] text-[#00F0FF] px-1.5 py-0.5 rounded font-mono font-bold">
                  {selectedCountry.code}
                </span>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                  selectedCountry.rateBias === 'DOVISH' 
                    ? "bg-emerald-950 text-emerald-400 border-emerald-800" 
                    : selectedCountry.rateBias === 'HAWKISH'
                    ? "bg-rose-950 text-rose-400 border-rose-800"
                    : "bg-amber-950 text-amber-400 border-amber-800"
                )}>
                  BIAS: {selectedCountry.rateBias}
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Bank Sentral: <strong className="text-white">{selectedCountry.centralBank}</strong> | Kurs: 1 USD = {selectedCountry.fxRateVsUsd.toLocaleString()} {selectedCountry.currency.split(' ')[0]} (Rp {selectedCountry.fxRateVsIdr.toLocaleString('id-ID')})
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-[#94A3B8]">Jadwal Rapat Moneter:</div>
            <div className="text-xs font-black text-[#FF9E0B] font-mono mt-0.5">
              📅 {selectedCountry.nextMeetingDate}
            </div>
          </div>
        </div>

        {/* 6 Grid Macro Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {/* 1. Suku Bunga Bank Sentral */}
          <div className="bg-[#05070A] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[10px] text-[#94A3B8] uppercase font-bold flex items-center justify-between">
              <span>Suku Bunga Acuan</span>
              <span className="text-[#00F0FF]">RATE</span>
            </div>
            <div className="text-lg font-black text-white font-mono mt-1">
              {selectedCountry.interestRate.toFixed(2)}%
            </div>
            <div className="text-[9.5px] text-[#00E676] font-semibold truncate mt-0.5">
              {selectedCountry.rateChangeText}
            </div>
          </div>

          {/* 2. Pertumbuhan GDP YoY */}
          <div className="bg-[#05070A] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[10px] text-[#94A3B8] uppercase font-bold flex items-center justify-between">
              <span>Pertumbuhan GDP</span>
              <span className="text-[#00F0FF]">YoY</span>
            </div>
            <div className="text-lg font-black text-[#00E676] font-mono mt-1">
              +{selectedCountry.gdpGrowthYoY.toFixed(2)}%
            </div>
            <div className="text-[9.5px] text-[#94A3B8] mt-0.5">
              Ekspansi Ekonomi Riil
            </div>
          </div>

          {/* 3. Tingkat Inflasi (CPI) */}
          <div className="bg-[#05070A] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[10px] text-[#94A3B8] uppercase font-bold flex items-center justify-between">
              <span>Tingkat Inflasi CPI</span>
              <span className="text-[#FF9E0B]">YoY</span>
            </div>
            <div className="text-lg font-black text-[#FF9E0B] font-mono mt-1">
              {selectedCountry.inflationYoY.toFixed(2)}%
            </div>
            <div className="text-[9.5px] text-[#94A3B8] mt-0.5">
              Target: {selectedCountry.targetInflation}
            </div>
          </div>

          {/* 4. Yield Obligasi 10Y */}
          <div className="bg-[#05070A] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[10px] text-[#94A3B8] uppercase font-bold flex items-center justify-between">
              <span>Sovereign Yield 10Y</span>
              <span className="text-[#38BDF8]">GOVT</span>
            </div>
            <div className="text-lg font-black text-white font-mono mt-1">
              {selectedCountry.bondYield10Y.toFixed(2)}%
            </div>
            <div className={cn("text-[9.5px] font-semibold mt-0.5", selectedCountry.bondYieldChange <= 0 ? "text-[#00E676]" : "text-[#FF3B30]")}>
              {selectedCountry.bondYieldChange <= 0 ? '' : '+'}{selectedCountry.bondYieldChange} bps / sesi
            </div>
          </div>

          {/* 5. Cadangan Devisa */}
          <div className="bg-[#05070A] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[10px] text-[#94A3B8] uppercase font-bold flex items-center justify-between">
              <span>Cadangan Devisa</span>
              <span className="text-[#00E676]">FX RES</span>
            </div>
            <div className="text-lg font-black text-[#00E676] font-mono mt-1">
              ${selectedCountry.fxReservesUsd >= 1000 ? `${(selectedCountry.fxReservesUsd / 1000).toFixed(2)} T` : `${selectedCountry.fxReservesUsd.toFixed(1)} B`}
            </div>
            <div className="text-[9.5px] text-[#94A3B8] mt-0.5">
              Likuiditas Valas Negara
            </div>
          </div>

          {/* 6. Utang / GDP & Rating */}
          <div className="bg-[#05070A] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[10px] text-[#94A3B8] uppercase font-bold flex items-center justify-between">
              <span>Rating & Utang</span>
              <span className="text-[#00F0FF]">S&P</span>
            </div>
            <div className="text-sm font-black text-white font-mono mt-1 truncate">
              {selectedCountry.sovereignRating}
            </div>
            <div className="text-[9.5px] text-[#94A3B8] mt-0.5">
              Utang/GDP: {selectedCountry.debtToGdp}%
            </div>
          </div>
        </div>

        {/* Impact Analysis Banner on Indonesia & Market */}
        <div className="mt-3 p-3 bg-[#05070A] border border-emerald-900/60 rounded-xl flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#00E676] shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="text-xs font-bold text-[#00E676]">Analisis Makro & Transmisi ke Pasar Indonesia (IHSG & Rupiah):</span>
            <p className="text-xs text-gray-300 mt-0.5 leading-relaxed font-sans">
              {selectedCountry.impactOnIdr}
            </p>
          </div>
        </div>
      </div>

      {/* 6. REAL-TIME ECONOMIC CALENDAR TABLE (JADWAL RILIS DATA MAKRO) */}
      <div className="p-3 bg-[#070A10]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#FF9E0B]" />
            <span className="text-white font-black text-xs uppercase tracking-wider">
              REAL-TIME GLOBAL ECONOMIC CALENDAR (RILIS INDIKATOR MAKRO)
            </span>
          </div>
          <span className="text-[10px] text-[#00E676] font-bold">
            LIVE BLOMBERG ECONOMIC FEED
          </span>
        </div>

        <div className="border border-[#1E293B] rounded overflow-hidden">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="bg-[#0D1524] text-[#94A3B8] uppercase text-[10px] border-b border-[#1E293B]">
                  <th className="py-2 px-3">Waktu</th>
                  <th className="py-2 px-2.5 text-center">Negara</th>
                  <th className="py-2 px-3">Indikator Makro / Event</th>
                  <th className="py-2 px-3 text-right">Hasil Aktual</th>
                  <th className="py-2 px-3 text-right">Konsensus</th>
                  <th className="py-2 px-3 text-right">Sebelumnya</th>
                  <th className="py-2 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]/70 bg-[#070A10]">
                {ECONOMIC_CALENDAR_EVENTS.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#0F172A] transition-colors font-mono">
                    <td className="py-2 px-3 text-[#94A3B8] whitespace-nowrap">{ev.time}</td>
                    <td className="py-2 px-2.5 text-center">
                      <span className="text-base" title={ev.country}>{ev.flag}</span>
                    </td>
                    <td className="py-2 px-3 font-sans font-bold text-white">
                      {ev.event}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-[#00E676]">
                      {ev.actual || '-'}
                    </td>
                    <td className="py-2 px-3 text-right text-[#94A3B8]">
                      {ev.consensus}
                    </td>
                    <td className="py-2 px-3 text-right text-[#64748B]">
                      {ev.previous}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-[9.5px] font-bold uppercase",
                        ev.status === 'COMPLETED' 
                          ? "bg-emerald-950 text-emerald-400 border border-emerald-800" 
                          : "bg-amber-950 text-amber-400 border border-amber-800 animate-pulse"
                      )}>
                        {ev.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 7. FOOTER */}
      <div className="px-3 py-1.5 bg-[#05070A] border-t border-[#1E293B] text-[10px] text-[#64748B] flex items-center justify-between">
        <span>BLOOMBERG PROFESSIONAL GLOBAL MACRO MATRIX</span>
        <span>TERMINAL STATUS: ONLINE & READY</span>
      </div>
    </div>
  );
}
