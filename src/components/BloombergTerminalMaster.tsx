import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChevronDown, ArrowUpRight, ArrowDownRight, RefreshCw, 
  Search, Shield, Check, Info, Share2, Layers, Globe, BarChart2,
  ExternalLink, ZoomIn, ZoomOut, Play, Pause, Activity
} from 'lucide-react';
import { cn } from '../lib/utils';
import { ALL_GLOBAL_ASSETS } from '../lib/assetsData';
import { RealWorldMacroMap } from './RealWorldMacroMap';
import { useMarketData } from '../datalayer';
import { TerminalDataTelemetryBar } from './TerminalDataTelemetryBar';
import { GlobalMarketTerminal } from './GlobalMarketTerminal';

export type BloombergViewMode = 'GLOBAL' | 'SPLC' | 'RMAP' | 'CHART' | 'MAP';

export interface BloombergAssetDetail {
  symbol: string;
  bloombergCode: string;
  name: string;
  currency: string;
  defaultPrice: number;
  defaultChange: number;
  defaultPct: number;
  open: number;
  high: number;
  low: number;
  volume: string;
  valStr: string;
  indices: string[];
  peers: { name: string; change: number; color: 'green' | 'red' | 'gray' }[];
  holders: { name: string; pct: number }[];
  analysts: { firm: string; rating: string; target: number }[];
  news: string[];
  events: string[];
  suppliers: { name: string; revPct: number; cogsPct: number; isUp: boolean }[];
  customers: { name: string; revPct: number; cogsPct: number; isUp: boolean }[];
  bottomPeers: { name: string; color: 'green' | 'red' | 'black' }[];
}

export const COMPREHENSIVE_BLOOMBERG_DATA: Record<string, BloombergAssetDetail> = {
  'CUAN': {
    symbol: 'CUAN',
    bloombergCode: 'CUAN IJ Equity',
    name: 'PETRINDO JAYA KREASI TBK',
    currency: 'IDR',
    defaultPrice: 885,
    defaultChange: -25,
    defaultPct: -2.75,
    open: 910,
    high: 920,
    low: 870,
    volume: '124.0M',
    valStr: 'Rp 109.74B',
    indices: ['IHSG', 'KOMPAS100', 'ENERGY', 'MINING', 'IDXBASIC', 'PEFINDO25', 'ISSI'],
    peers: [
      { name: 'BREN IJ', change: 2.58, color: 'green' },
      { name: 'PTRO IJ', change: 0.00, color: 'gray' },
      { name: 'ADRO IJ', change: 0.85, color: 'green' },
      { name: 'BUMI IJ', change: -1.67, color: 'red' },
      { name: 'DSSA IJ', change: 3.32, color: 'green' },
      { name: 'ITMG IJ', change: -0.55, color: 'red' }
    ],
    holders: [
      { name: 'Prajogo Pangestu (Founder)', pct: 84.50 },
      { name: 'BlackRock Global Mining Fund', pct: 2.15 },
      { name: 'Vanguard Emerging Markets', pct: 1.40 },
      { name: 'GIC Private Limited', pct: 0.85 },
      { name: 'Masyarakat Publik', pct: 11.10 }
    ],
    analysts: [
      { firm: 'Mandiri Sekuritas', rating: 'BUY', target: 1250 },
      { firm: 'CLSA Securities', rating: 'BUY', target: 1180 },
      { firm: 'Henan Putihrai', rating: 'BUY', target: 1200 },
      { firm: 'BRI Danareksa', rating: 'HOLD', target: 950 }
    ],
    news: [
      'Petrindo Rencanakan Ekspansi Tambang Emas & Tembaga',
      'Akuisisi Petrosea (PTRO) Dongkrak Kontribusi Logistik CUAN',
      'Laporan Keuangan Q2: Laba Bersih Naik Ditopang Hilirisasi',
      'Bloomberg News: Prajogo Pangestu Perkuat Sinergi Barito'
    ],
    events: [
      'Paparan Publik Insidentil BEI',
      'Q2 2026 Earnings Call Conference',
      'Rapat Umum Pemegang Saham Luar Biasa (RUPSLB)',
      'Site Visit Tambang Kalbar dengan Analis'
    ],
    suppliers: [
      { name: 'PT PETROSEA TBK (MINING SERVICE)', revPct: 35.19, cogsPct: 42.15, isUp: true },
      { name: 'PT DARMA HENWA (KONTRAKTOR)', revPct: 18.25, cogsPct: 22.10, isUp: true },
      { name: 'KOMATSU UNITED TRACTORS (HEAVY EQ)', revPct: 12.80, cogsPct: 15.40, isUp: false },
      { name: 'PERTAMINA PATRA NIAGA (SOLAR B35)', revPct: 9.45, cogsPct: 11.20, isUp: false },
      { name: 'CATERPILLAR INDONESIA (PARTS)', revPct: 6.10, cogsPct: 7.80, isUp: true },
      { name: 'OICA LOGISTICS & VESSEL SHIPPING', revPct: 5.20, cogsPct: 6.50, isUp: false },
      { name: 'HEXINDO ADIPERKASA (EXCAVATORS)', revPct: 4.50, cogsPct: 5.10, isUp: true },
      { name: 'TOTAL ENERGIES LUBRICANTS RI', revPct: 2.10, cogsPct: 2.80, isUp: false }
    ],
    customers: [
      { name: 'PLN (PERSERO) INDONESIA POWER', revPct: 38.50, cogsPct: 25.10, isUp: true },
      { name: 'CHINA GUODIAN POWER CORP (EKSPOR)', revPct: 22.40, cogsPct: 18.20, isUp: true },
      { name: 'TAIWAN POWER CO (TAIPOWER COAL)', revPct: 15.20, cogsPct: 12.00, isUp: false },
      { name: 'JERA JAPAN POWER TRADING CORP', revPct: 9.80, cogsPct: 8.50, isUp: true },
      { name: 'SMELTER NIKEL KAWASAN WEDA BAY', revPct: 8.10, cogsPct: 6.40, isUp: true },
      { name: 'HYUNDAI STEEL CO S.KOREA', revPct: 6.00, cogsPct: 4.80, isUp: false }
    ],
    bottomPeers: [
      { name: 'BREN IJ', color: 'green' },
      { name: 'PTRO IJ', color: 'black' },
      { name: 'ADRO IJ', color: 'green' },
      { name: 'BUMI IJ', color: 'red' },
      { name: 'DSSA IJ', color: 'green' },
      { name: 'ITMG IJ', color: 'red' },
      { name: 'PTBA IJ', color: 'black' }
    ]
  },
  'BUMI': {
    symbol: 'BUMI',
    bloombergCode: 'BUMI IJ Equity',
    name: 'PT BUMI RESOURCES TBK',
    currency: 'IDR',
    defaultPrice: 177,
    defaultChange: -3,
    defaultPct: -1.67,
    open: 180,
    high: 182,
    low: 174,
    volume: '840.5M',
    valStr: 'Rp 148.79B',
    indices: ['IHSG', 'KOMPAS100', 'ENERGY', 'ISSI', 'PEFINDO25'],
    peers: [
      { name: 'CUAN IJ', change: -2.75, color: 'red' },
      { name: 'ADRO IJ', change: 0.85, color: 'green' },
      { name: 'PTBA IJ', change: -0.40, color: 'red' },
      { name: 'BRMS IJ', change: 1.20, color: 'green' }
    ],
    holders: [
      { name: 'Konsorsium Salim & Bakrie', pct: 45.80 },
      { name: 'China Investment Corp (CIC)', pct: 8.50 },
      { name: 'Vanguard Emerging Markets', pct: 1.25 },
      { name: 'Masyarakat Publik', pct: 44.45 }
    ],
    analysts: [
      { firm: 'Samuel Sekuritas', rating: 'BUY', target: 220 },
      { firm: 'Ciptadana Sekuritas', rating: 'BUY', target: 210 }
    ],
    news: [
      'BUMI Resources Perkuat Efisiensi Biaya Produksi KPC & Arutmin',
      'Pembayaran Utang Non-Preemptive Terus Berjalan Sesuai Rencana',
      'Salim Group Tingkatkan Integrasi Energi Hilir Bersama BUMI'
    ],
    events: ['Rapat Umum Pemegang Saham Tahunan', 'Public Expose Live BEI'],
    suppliers: [
      { name: 'PT KALTENG MINING & CONTRACTOR', revPct: 28.5, cogsPct: 35.0, isUp: true },
      { name: 'PERTAMINA PATRA NIAGA (FUEL)', revPct: 18.2, cogsPct: 22.4, isUp: false },
      { name: 'UNITED TRACTORS KOMATSU', revPct: 14.0, cogsPct: 16.5, isUp: true }
    ],
    customers: [
      { name: 'PLN PERSERO (DOMESTIC MARKET OBLIGATION)', revPct: 45.0, cogsPct: 30.0, isUp: true },
      { name: 'CHINA POWER INTERNATIONAL', revPct: 28.0, cogsPct: 20.0, isUp: true },
      { name: 'INDIA NTPC THERMAL POWER', revPct: 27.0, cogsPct: 18.0, isUp: false }
    ],
    bottomPeers: [
      { name: 'ADRO IJ', color: 'green' },
      { name: 'CUAN IJ', color: 'red' },
      { name: 'PTBA IJ', color: 'red' },
      { name: 'BRMS IJ', color: 'green' }
    ]
  },
  'BBCA': {
    symbol: 'BBCA',
    bloombergCode: 'BBCA IJ Equity',
    name: 'PT BANK CENTRAL ASIA TBK',
    currency: 'IDR',
    defaultPrice: 10450,
    defaultChange: 125,
    defaultPct: 1.21,
    open: 10325,
    high: 10500,
    low: 10300,
    volume: '48.2M',
    valStr: 'Rp 503.85B',
    indices: ['IHSG', 'LQ45', 'IDX30', 'KOMPAS100', 'SRI-KEHATI', 'ESG95'],
    peers: [
      { name: 'BMRI IJ', change: 0.25, color: 'green' },
      { name: 'BBRI IJ', change: 0.97, color: 'green' },
      { name: 'BBNI IJ', change: -0.45, color: 'red' },
      { name: 'BBTN IJ', change: 0.00, color: 'gray' },
      { name: 'BDMN IJ', change: 0.35, color: 'green' }
    ],
    holders: [
      { name: 'PT Dwimuria Investama (Djarum)', pct: 54.94 },
      { name: 'Vanguard Group Inc', pct: 1.85 },
      { name: 'BlackRock Fund Advisors', pct: 1.62 },
      { name: 'GIC Private Ltd (Singapore)', pct: 1.25 },
      { name: 'Norges Bank Investment (Norway)', pct: 0.88 },
      { name: 'Masyarakat Publik', pct: 39.46 }
    ],
    analysts: [
      { firm: 'Mandiri Sekuritas', rating: 'BUY', target: 11500 },
      { firm: 'CLSA Securities', rating: 'BUY', target: 11200 },
      { firm: 'UBS Investment Bank', rating: 'BUY', target: 11000 },
      { firm: 'JPMorgan Chase', rating: 'OVERWEIGHT', target: 11400 },
      { firm: 'Macquarie Capital', rating: 'OUTPERFORM', target: 11100 }
    ],
    news: [
      'Kredit Korporasi & Konsumer BCA Tumbuh Double Digit 14.5%',
      'CASA Ratio BCA Bertahan di Rekor Tertinggi Industri 81.2%',
      'Transaksi myBCA Capai 25 Juta User Aktif Bulanan',
      'Bloomberg: Margin Bunga Bersih (NIM) BCA Terkuat di ASEAN'
    ],
    events: [
      'Paparan Kinerja Keuangan Kuartal III BCA',
      'BCA Expoversary & Kredit KPR Fest',
      'Rapat Direksi Kebijakan Suku Bunga Simpanan'
    ],
    suppliers: [
      { name: 'PT TELKOM INDONESIA (JARINGAN & CLOUD)', revPct: 35.19, cogsPct: 4.80, isUp: true },
      { name: 'IBM INDONESIA (CORE BANKING SERVERS)', revPct: 24.50, cogsPct: 6.20, isUp: true },
      { name: 'DIEBOLD NIXDORF (HARDWARE ATM/CRM)', revPct: 18.00, cogsPct: 3.10, isUp: false },
      { name: 'MICROSOFT INDONESIA (AZURE CLOUD)', revPct: 12.20, cogsPct: 2.50, isUp: true },
      { name: 'CISCO SYSTEMS INDONESIA (SECURITY)', revPct: 10.11, cogsPct: 1.95, isUp: true }
    ],
    customers: [
      { name: 'DEBITUR KORPORASI & KONGLOMERASI RI', revPct: 42.50, cogsPct: 12.0, isUp: true },
      { name: 'KREDIT KONSUMER (KPR & KKB BCA)', revPct: 28.40, cogsPct: 8.5, isUp: true },
      { name: 'KREDIT KOMERSIAL & SME UMKM', revPct: 21.20, cogsPct: 6.2, isUp: false },
      { name: 'FEE-BASED INCOME (MYBCA / QRIS)', revPct: 7.90, cogsPct: 1.8, isUp: true }
    ],
    bottomPeers: [
      { name: 'BMRI IJ', color: 'green' },
      { name: 'BBRI IJ', color: 'green' },
      { name: 'BBNI IJ', color: 'red' },
      { name: 'BBTN IJ', color: 'black' },
      { name: 'BDMN IJ', color: 'green' },
      { name: 'BRIS IJ', color: 'green' }
    ]
  },
  'BMRI': {
    symbol: 'BMRI',
    bloombergCode: 'BMRI IJ Equity',
    name: 'PT BANK MANDIRI (PERSERO) TBK',
    currency: 'IDR',
    defaultPrice: 4030,
    defaultChange: 10,
    defaultPct: 0.25,
    open: 4020,
    high: 4070,
    low: 3990,
    volume: '65.1M',
    valStr: 'Rp 262.39B',
    indices: ['IHSG', 'LQ45', 'IDX30', 'BUMN20'],
    peers: [{ name: 'BBCA IJ', change: 1.21, color: 'green' }, { name: 'BBRI IJ', change: 0.97, color: 'green' }],
    holders: [{ name: 'Pemerintah Republik Indonesia (NKRI)', pct: 52.00 }, { name: 'GIC Singapore', pct: 1.45 }],
    analysts: [{ firm: 'BRI Danareksa', rating: 'BUY', target: 4500 }, { firm: 'UBS', rating: 'BUY', target: 4400 }],
    news: ['Livin by Mandiri Tembus 28 Juta Pengguna', 'Penyaluran Kredit Wholesale Bank Mandiri Tumbuh Kuat'],
    events: ['RUPS Tahunan BUMN', 'Analyst Briefing Mandiri Sekuritas'],
    suppliers: [{ name: 'ORACLE INDONESIA CLOUD', revPct: 28.0, cogsPct: 3.5, isUp: true }],
    customers: [{ name: 'KORPORASI BUMN & SWASTA', revPct: 58.0, cogsPct: 15.0, isUp: true }, { name: 'RETAIL LIVIN', revPct: 42.0, cogsPct: 8.0, isUp: true }],
    bottomPeers: [{ name: 'BBCA IJ', color: 'green' }, { name: 'BBRI IJ', color: 'green' }, { name: 'BBNI IJ', color: 'red' }]
  },
  'BBRI': {
    symbol: 'BBRI',
    bloombergCode: 'BBRI IJ Equity',
    name: 'PT BANK RAKYAT INDONESIA TBK',
    currency: 'IDR',
    defaultPrice: 3120,
    defaultChange: 30,
    defaultPct: 0.97,
    open: 3090,
    high: 3160,
    low: 3070,
    volume: '92.5M',
    valStr: 'Rp 288.72B',
    indices: ['IHSG', 'LQ45', 'IDX30', 'BUMN20'],
    peers: [{ name: 'BMRI IJ', change: 0.25, color: 'green' }, { name: 'BBCA IJ', change: 1.21, color: 'green' }],
    holders: [{ name: 'Pemerintah NKRI', pct: 53.19 }, { name: 'BlackRock Global', pct: 2.10 }],
    analysts: [{ firm: 'Bahana Sekuritas', rating: 'BUY', target: 3600 }],
    news: ['Penyaluran KUR BRI Capai Target 100%', 'Kualitas Kredit Mikro Membaik Pasca Restrukturisasi'],
    events: ['Rapat Dewan Komisaris BRI', 'Public Expose Q3'],
    suppliers: [{ name: 'TELKOM SATELIT BRISAT', revPct: 35.0, cogsPct: 4.5, isUp: true }],
    customers: [{ name: 'DEBITUR MIKRO & KUR', revPct: 65.5, cogsPct: 18.0, isUp: true }, { name: 'RETAIL BRIMO', revPct: 34.5, cogsPct: 10.0, isUp: true }],
    bottomPeers: [{ name: 'BMRI IJ', color: 'green' }, { name: 'BBCA IJ', color: 'green' }, { name: 'BRIS IJ', color: 'green' }]
  },
  'DSSA': {
    symbol: 'DSSA',
    bloombergCode: 'DSSA IJ Equity',
    name: 'PT DIAN SWASTATIKA SENTOSA TBK',
    currency: 'IDR',
    defaultPrice: 1090,
    defaultChange: 35,
    defaultPct: 3.32,
    open: 1055,
    high: 1115,
    low: 1040,
    volume: '38.4M',
    valStr: 'Rp 41.85B',
    indices: ['IHSG', 'ENERGY', 'KOMPAS100'],
    peers: [{ name: 'CUAN IJ', change: -2.75, color: 'red' }, { name: 'BREN IJ', change: 2.58, color: 'green' }],
    holders: [{ name: 'Sinar Mas Group', pct: 59.90 }, { name: 'Publik', pct: 40.10 }],
    analysts: [{ firm: 'Sinarmas Sekuritas', rating: 'BUY', target: 1350 }],
    news: ['DSSA Terus Geber Ekspansi Pembangkit & Batubara Kalori Tinggi'],
    events: ['Paparan Publik Tahunan Sinar Mas Energy'],
    suppliers: [{ name: 'KONTRAKTOR MINING SINAR MAS', revPct: 32.0, cogsPct: 18.0, isUp: true }],
    customers: [{ name: 'PLN & EKSPOR ASIA TIMUR', revPct: 100.0, cogsPct: 45.0, isUp: true }],
    bottomPeers: [{ name: 'CUAN IJ', color: 'red' }, { name: 'BREN IJ', color: 'green' }, { name: 'PTRO IJ', color: 'black' }]
  },
  'PTRO': {
    symbol: 'PTRO',
    bloombergCode: 'PTRO IJ Equity',
    name: 'PT PETROSEA TBK',
    currency: 'IDR',
    defaultPrice: 5300,
    defaultChange: 0,
    defaultPct: 0.00,
    open: 5300,
    high: 5450,
    low: 5250,
    volume: '18.9M',
    valStr: 'Rp 100.17B',
    indices: ['IHSG', 'ENERGY', 'INFRASTRUC'],
    peers: [{ name: 'CUAN IJ', change: -2.75, color: 'red' }, { name: 'DSSA IJ', change: 3.32, color: 'green' }],
    holders: [{ name: 'Prajogo Pangestu / Petrindo Group', pct: 34.00 }, { name: 'Publik', pct: 66.00 }],
    analysts: [{ firm: 'Sucor Sekuritas', rating: 'BUY', target: 6200 }],
    news: ['Petrosea Raih Kontrak Baru Penambangan Rp 4 Triliun'],
    events: ['RUPS Luar Biasa Petrosea'],
    suppliers: [{ name: 'UNITED TRACTORS & KOMATSU', revPct: 42.0, cogsPct: 28.0, isUp: true }],
    customers: [{ name: 'TAMBANG EMAS & BATUBARA NASIONAL', revPct: 100.0, cogsPct: 55.0, isUp: true }],
    bottomPeers: [{ name: 'CUAN IJ', color: 'red' }, { name: 'UNTR IJ', color: 'green' }]
  },
  'IHSG': {
    symbol: 'IHSG',
    bloombergCode: 'IHSG Index',
    name: 'JAKARTA COMPOSITE INDEX',
    currency: 'IDR',
    defaultPrice: 6121.70,
    defaultChange: -26.16,
    defaultPct: -0.43,
    open: 6147.86,
    high: 6150.55,
    low: 6013.08,
    volume: '383.3M',
    valStr: 'Rp 8.92T',
    indices: ['IHSG', 'LQ45', 'IDX30', 'SRI-KEHATI'],
    peers: [{ name: 'STI SG', change: 0.35, color: 'green' }, { name: 'KLCI MY', change: -0.12, color: 'red' }],
    holders: [{ name: 'Investor Domestik RI', pct: 64.2 }, { name: 'Asing / Foreign Flow', pct: 35.8 }],
    analysts: [{ firm: 'Bloomberg Consensus', rating: 'ACCUMULATE', target: 7800 }],
    news: ['IHSG Menguji Level Support Ditopang Sentimen Kebijakan Suku Bunga'],
    events: ['Rilis Neraca Dagang BPS', 'Rapat RDG Bank Indonesia'],
    suppliers: [{ name: '11 SEKTOR INDUSTRI BURSA EFEK INDONESIA', revPct: 100, cogsPct: 100, isUp: true }],
    customers: [{ name: 'PASAR MODAL & INVESTOR GLOBAL', revPct: 100, cogsPct: 100, isUp: true }],
    bottomPeers: [{ name: 'STI SG', color: 'green' }, { name: 'KLCI MY', color: 'red' }, { name: 'SET TH', color: 'green' }]
  }
};

interface BloombergTerminalMasterProps {
  selectedAssetSymbol?: string;
  assetQuotes?: Record<string, { price: number; change: number; pctChange: number }>;
  onNavigateBuy?: (symbol: string) => void;
  className?: string;
}

export function BloombergTerminalMaster({
  selectedAssetSymbol,
  assetQuotes,
  onNavigateBuy,
  className
}: BloombergTerminalMasterProps) {
  // Default to CUAN or whichever stock is active or in Trending
  const [activeTicker, setActiveTicker] = useState<string>(selectedAssetSymbol || 'CUAN');
  const [viewMode, setViewMode] = useState<BloombergViewMode>('MAP');
  const [commandInput, setCommandInput] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState('');

  // Sync when prop changes
  useEffect(() => {
    if (selectedAssetSymbol) {
      setActiveTicker(selectedAssetSymbol);
    }
  }, [selectedAssetSymbol]);

  // Real-time clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour12: false }) + ' WIB');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Selected Stock Data fallback
  const rawAsset = COMPREHENSIVE_BLOOMBERG_DATA[activeTicker] || COMPREHENSIVE_BLOOMBERG_DATA['CUAN'];

  // Subscribe to real-time market data layer
  const { quote: storeQuote } = useMarketData(rawAsset.symbol);

  // Live real-time quote resolution
  const liveQuote = (assetQuotes && assetQuotes[rawAsset.symbol]) || (storeQuote?.value ? {
    price: storeQuote.value.price,
    change: storeQuote.value.change,
    pctChange: storeQuote.value.changePercent,
    source: storeQuote.source,
    status: storeQuote.status
  } : null);

  const price = liveQuote && typeof liveQuote.price === 'number' ? liveQuote.price : rawAsset.defaultPrice;
  const change = liveQuote && typeof liveQuote.change === 'number' ? liveQuote.change : rawAsset.defaultChange;
  const pctChange = liveQuote && typeof liveQuote.pctChange === 'number' ? liveQuote.pctChange : rawAsset.defaultPct;
  const isUp = change >= 0;

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = commandInput.trim().toUpperCase();
    if (!cmd) return;

    if (cmd.includes('SPLC') || cmd.includes('SUPPLY')) {
      setViewMode('SPLC');
    } else if (cmd.includes('RMAP') || cmd.includes('RELATION')) {
      setViewMode('RMAP');
    } else if (cmd.includes('GP') || cmd.includes('CHART')) {
      setViewMode('CHART');
    } else if (cmd.includes('MAP')) {
      setViewMode('MAP');
    } else if (COMPREHENSIVE_BLOOMBERG_DATA[cmd]) {
      setActiveTicker(cmd);
    }
    setCommandInput('');
  };

  return (
    <div className={cn("bg-[#00080F] text-[#E2E8F0] font-mono select-none border-b border-[#232936] text-[11px]", className)}>
      
      {/* ========================================================================= */}
      {/* 1. TOP GREEN GO BUTTON & COMMAND INPUT BAR (SCREENSHOT 3 & 4)            */}
      {/* ========================================================================= */}
      <div className="bg-[#12161F] border-b border-[#232936] px-2 py-1 flex items-center justify-between overflow-x-auto no-scrollbar gap-1 text-[10px]">
        <div className="flex items-center gap-1.5 shrink-0">
          {/* GREEN "GO" BUTTON */}
          <button 
            type="button"
            className="bg-[#00D06C] hover:bg-[#00B860] text-black font-black px-2 py-0.5 rounded text-[10.5px] tracking-wide active:scale-95 transition-transform cursor-pointer"
          >
            GO
          </button>
          
          {['F1', 'F2', 'F3', 'F4', 'PRINT', 'HELP', 'MEMO', 'SEARC', 'QUOT', 'NEWS', 'MSG', 'MENU'].map(key => (
            <button
              key={key}
              onClick={() => {
                if (key === 'SEARC') setDropdownOpen(!dropdownOpen);
                if (key === 'HELP') setViewMode('RMAP');
                if (key === 'MENU') setViewMode('SPLC');
              }}
              className={cn(
                "px-1.5 py-0.5 rounded text-[9.5px] font-bold border transition-colors cursor-pointer",
                key === 'HELP' || key === 'PRINT' 
                  ? "bg-[#064E3B] text-[#34D399] border-[#047857]" 
                  : "bg-[#1E2533] text-[#94A3B8] border-[#334155] hover:text-white"
              )}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[#94A3B8] text-[9.5px]">
          <span className="text-[#38BDF8] font-bold">{currentTime}</span>
          <span className="text-[#00E5FF] font-bold">BLOOMBERG TERMINAL</span>
        </div>
      </div>

      {/* Real-time Central Data Layer Telemetry Bar */}
      <TerminalDataTelemetryBar />

      {/* ========================================================================= */}
      {/* 2. COMMAND INPUT SEARCH & LIVE TICKER BAR (IMAGES 2 & 3)                 */}
      {/* ========================================================================= */}
      <div className="bg-[#070D18] border-b border-[#232936] p-2 flex flex-wrap items-center justify-between gap-2">
        <form onSubmit={handleCommand} className="flex items-center gap-1.5 flex-1 max-w-sm">
          <div className="bg-[#FF9E0B] text-black font-black px-2 py-1 rounded text-xs tracking-wider uppercase shrink-0">
            &lt;Search&gt;
          </div>
          <div className="flex items-center gap-1 bg-[#0F1626] border border-[#334155] rounded px-2 py-1 flex-1 focus-within:border-[#FF9E0B]">
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="Ketik CUAN, BUMI, BMRI, BBCA, RMAP, SPLC, GP..."
              className="w-full bg-transparent text-white font-mono text-[11px] focus:outline-none placeholder:text-[#475569] uppercase"
            />
          </div>
          <button 
            type="submit" 
            className="bg-[#2A3447] hover:bg-[#334155] text-white px-2.5 py-1 rounded text-[10px] font-bold uppercase cursor-pointer"
          >
            &lt;GO&gt;
          </button>
        </form>

        {/* Real-time Ticker Value - EXACTLY MATCHES PLATFORM PRICES */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-baseline gap-1.5">
            <span className="font-black text-white text-sm tracking-tight">{rawAsset.symbol}</span>
            <span className="text-[#94A3B8] text-[10px]">{rawAsset.currency}</span>
            <span className={cn("text-base font-black font-mono px-1 rounded", isUp ? "text-[#00E676] bg-[#00E676]/10" : "text-[#FF3B30] bg-[#FF3B30]/10")}>
              {rawAsset.currency === 'IDR' ? `Rp ${price.toLocaleString('id-ID')}` : `$${price.toLocaleString('en-US')}`}
            </span>
            <span className={cn("text-xs font-bold font-mono", isUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
              {isUp ? '↑' : '↓'} {change >= 0 ? '+' : ''}{change} ({isUp ? '+' : ''}{pctChange.toFixed(2)}%)
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[10px] text-[#94A3B8] font-mono border-l border-[#232936] pl-2">
            <span>Vol: <strong className="text-white">{rawAsset.volume}</strong></span>
            <span>Val: <strong className="text-[#00E5FF]">{rawAsset.valStr}</strong></span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. ICONIC BLOOMBERG RED BAR WITH AMBER ACTIVE TICKER TAB                 */}
      {/* ========================================================================= */}
      <div className="bg-[#8B0000] border-b border-[#232936] flex flex-wrap items-center justify-between text-xs px-2 py-0.5">
        <div className="flex items-center gap-1.5 py-0.5">
          {/* Amber Active Stock Tab */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="bg-[#FF9E0B] hover:bg-[#F59E0B] text-black font-black px-2.5 py-1 rounded text-xs flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <span>{rawAsset.bloombergCode}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {/* QUICK STOCK PICKER POPUP */}
            {dropdownOpen && (
              <div className="absolute left-0 top-8 w-64 bg-[#0A0E17] border border-[#334155] rounded-lg shadow-2xl z-50 p-1.5">
                <div className="text-[10px] text-[#FF9E0B] px-2 py-1 font-bold uppercase border-b border-[#232936]">
                  PILIH SAHAM UNTUK TERMINAL BLOOMBERG:
                </div>
                <div className="max-h-56 overflow-y-auto no-scrollbar space-y-0.5 mt-1">
                  {Object.keys(COMPREHENSIVE_BLOOMBERG_DATA).map(sym => {
                    const item = COMPREHENSIVE_BLOOMBERG_DATA[sym];
                    const q = assetQuotes && assetQuotes[sym];
                    const p = q ? q.price : item.defaultPrice;
                    const c = q ? q.pctChange : item.defaultPct;
                    const isItemUp = c >= 0;

                    return (
                      <button
                        key={sym}
                        onClick={() => {
                          setActiveTicker(sym);
                          setDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-2 py-1.5 rounded text-xs flex items-center justify-between transition-colors cursor-pointer",
                          sym === activeTicker ? "bg-[#FF9E0B] text-black font-bold" : "text-[#E2E8F0] hover:bg-[#1E2533]"
                        )}
                      >
                        <div>
                          <div className="font-bold">{item.bloombergCode}</div>
                          <div className="text-[9px] opacity-75 truncate max-w-[130px]">{item.name}</div>
                        </div>
                        <div className="text-right font-mono">
                          <div className="text-xs font-bold">Rp {p.toLocaleString('id-ID')}</div>
                          <div className={cn("text-[9.5px]", isItemUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
                            {isItemUp ? '+' : ''}{c.toFixed(2)}%
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Action Tabs from Bloomberg Images */}
          <button className="bg-[#990000] text-white hover:bg-[#B30000] px-2 py-1 rounded text-[10.5px] font-bold cursor-pointer">
            2) Peers ▼
          </button>
          <button className="bg-[#990000] text-white hover:bg-[#B30000] px-2 py-1 rounded text-[10.5px] font-bold cursor-pointer">
            3) Actions ▼
          </button>
          <button className="bg-[#007799] text-white px-2 py-1 rounded text-[10.5px] font-bold cursor-pointer">
            4) Feedback
          </button>
        </div>

        {/* Right Red Banner Title */}
        <div className="text-white font-black uppercase text-xs tracking-wider pr-1">
          {viewMode === 'SPLC' ? 'Supply Chain' : 
           viewMode === 'RMAP' ? 'Relationship Map' : 
           viewMode === 'CHART' ? 'Multi-Line Chart' : 'Custom Map'}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MODE SWITCHER TABS (PROMINENT FOR USER'S 2 UPLOADED IMAGES!)           */}
      {/* ========================================================================= */}
      <div className="bg-[#0A1220] border-b border-[#232936] px-2 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {/* TAB 0: GLOBAL MARKET TERMINAL (PART 2) */}
          <button
            onClick={() => setViewMode('GLOBAL')}
            className={cn(
              "px-3 py-1 rounded font-black tracking-wide flex items-center gap-1.5 transition-all cursor-pointer",
              viewMode === 'GLOBAL' 
                ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md shadow-emerald-950/40" 
                : "bg-[#1E2533] text-[#94A3B8] hover:text-white"
            )}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Global Market</span>
            <span className="text-[9px] bg-emerald-500 text-black px-1 py-0.2 rounded font-sans font-black animate-pulse">LIVE</span>
          </button>

          {/* TAB 1: PETA ASLI DUNIA (REAL WORLD MAP) */}
          <button
            onClick={() => setViewMode('MAP')}
            className={cn(
              "px-3 py-1 rounded font-black tracking-wide flex items-center gap-1.5 transition-all cursor-pointer",
              viewMode === 'MAP' 
                ? "bg-[#00E5FF] text-black shadow-md shadow-cyan-950/40" 
                : "bg-[#1E2533] text-[#94A3B8] hover:text-white"
            )}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Peta Asli Dunia (Real Map)</span>
            <span className="text-[9px] bg-red-600 text-white px-1 py-0.2 rounded font-sans font-black animate-pulse">AKTIF</span>
          </button>

          {/* TAB 2: SPLC (SUPPLY CHAIN) */}
          <button
            onClick={() => setViewMode('SPLC')}
            className={cn(
              "px-3 py-1 rounded font-black tracking-wide flex items-center gap-1.5 transition-all cursor-pointer",
              viewMode === 'SPLC' 
                ? "bg-[#00D06C] text-black shadow-md shadow-emerald-950/40" 
                : "bg-[#1E2533] text-[#94A3B8] hover:text-white"
            )}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Supply Chain (SPLC)</span>
          </button>

          {/* TAB 3: RMAP (RELATIONSHIP MAP) */}
          <button
            onClick={() => setViewMode('RMAP')}
            className={cn(
              "px-3 py-1 rounded font-black tracking-wide flex items-center gap-1.5 transition-all cursor-pointer",
              viewMode === 'RMAP' 
                ? "bg-[#FF9E0B] text-black shadow-md shadow-amber-950/40" 
                : "bg-[#1E2533] text-[#94A3B8] hover:text-white"
            )}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Relationship Map (RMAP)</span>
          </button>

          {/* TAB 4: GP CHART */}
          <button
            onClick={() => setViewMode('CHART')}
            className={cn(
              "px-2.5 py-1 rounded font-bold tracking-wide flex items-center gap-1 transition-all cursor-pointer",
              viewMode === 'CHART' ? "bg-[#0088FF] text-white" : "bg-[#1E2533] text-[#94A3B8] hover:text-white"
            )}
          >
            <BarChart2 className="w-3 h-3" />
            <span>GP Chart</span>
          </button>
        </div>

        {/* Quick Ticker Chips for 1-click comparison */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar text-[10px]">
          <span className="text-[#64748B] uppercase font-bold mr-1">Saham:</span>
          {['CUAN', 'BUMI', 'BMRI', 'DSSA', 'PTRO', 'BBCA', 'BBRI', 'IHSG'].map(sym => (
            <button
              key={sym}
              onClick={() => setActiveTicker(sym)}
              className={cn(
                "px-2 py-0.5 rounded font-bold transition-all cursor-pointer",
                sym === activeTicker ? "bg-[#FF9E0B] text-black" : "bg-[#162032] text-[#94A3B8] hover:text-white"
              )}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4b. VIEW 0: GLOBAL MARKET TERMINAL (PART 2)                               */}
      {/* ========================================================================= */}
      {viewMode === 'GLOBAL' && (
        <div className="p-2 sm:p-3 bg-[#030B14] border-b border-[#232936]">
          <GlobalMarketTerminal />
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. VIEW 1: SUPPLY CHAIN (PIXEL-PERFECT REPLICA OF SCREENSHOT 1 bloomberg.jpg) */}
      {/* ========================================================================= */}
      {viewMode === 'SPLC' && (
        <div className="p-3 bg-[#030B14] border-b border-[#232936]">
          {/* Subheader from screenshot 1 */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[10px] pb-1.5 border-b border-[#1E2E48]">
            <div className="flex items-center gap-2">
              <span className="text-[#94A3B8]">Viewing: <strong className="text-white">{rawAsset.name}</strong></span>
              <span className="bg-[#FF9E0B] text-black font-bold px-1.5 py-0.2 rounded">Latest Sales Surprise % ▼</span>
              <span className="bg-[#FF9E0B] text-black font-bold px-1 py-0.2 rounded">{rawAsset.currency}</span>
              <span className="bg-[#FF9E0B] text-black font-bold px-1.5 py-0.2 rounded">Display: Name ▼</span>
              <span className="text-[#38BDF8]">☑ Quantified Relationships Only</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="bg-[#0088FF] text-white px-2 py-0.5 rounded font-bold">7) Chart</span>
              <span className="bg-[#1E2533] text-gray-300 px-2 py-0.5 rounded">8) Table</span>
              <span className="bg-[#0088FF] text-white px-2 py-0.5 rounded font-bold">9) Company Exposure</span>
            </div>
          </div>

          {/* SVG & HTML SUPPLY CHAIN NETWORK (IDENTICAL TO SCREENSHOT 1) */}
          <div className="relative rounded-xl border border-[#16263D] bg-[#020812] p-3 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              
              {/* LEFT: SUPPLIERS COLUMN (Stack of green & red pills) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#38BDF8] flex items-center justify-between border-b border-[#16263D] pb-1 mb-1">
                  <span>{rawAsset.suppliers.length * 31} Suppliers</span>
                  <span className="text-[9px] text-[#64748B]">Sorted by Cost (COGS)</span>
                </div>

                <div className="space-y-1 max-h-72 overflow-y-auto no-scrollbar">
                  {rawAsset.suppliers.map((sup, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "p-1.5 rounded-lg border text-left transition-all",
                        sup.isUp 
                          ? "bg-[#062E1A]/80 border-[#10B981] text-[#34D399]" 
                          : "bg-[#33080F]/80 border-[#EF4444] text-[#FCA5A5]"
                      )}
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-black tracking-tight">
                        <span className="truncate max-w-[170px]">{sup.name}</span>
                        <span className="text-[9px] opacity-75">ⓘ</span>
                      </div>
                      <div className="text-[9px] opacity-90 font-mono mt-0.5">
                        Rev: {sup.revPct.toFixed(2)}%  COGS: {sup.cogsPct.toFixed(2)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CENTER: PRIMARY COMPANY CARD (GREEN CONTAINER WITH EXACT RATIOS) */}
              <div className="flex flex-col items-center justify-center p-3">
                <div className="w-full bg-[#032617] border-2 border-[#00E676] rounded-xl p-3 text-center shadow-lg shadow-emerald-950/50">
                  <div className="text-xs font-black text-white uppercase tracking-wider">
                    {rawAsset.name}
                  </div>
                  <div className="text-[10px] text-[#34D399] font-mono mt-0.5">
                    {rawAsset.bloombergCode}
                  </div>
                  <div className="text-base font-black text-white font-mono mt-1">
                    {rawAsset.currency === 'IDR' ? `Rp ${price.toLocaleString('id-ID')}` : `$${price.toLocaleString('en-US')}`}
                  </div>
                  <div className={cn("text-[10px] font-bold font-mono", isUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
                    {isUp ? '↑' : '↓'} {change >= 0 ? '+' : ''}{change} ({isUp ? '+' : ''}{pctChange.toFixed(2)}%)
                  </div>

                  {/* Quantitative Exposure Ratios (from screenshot 1) */}
                  <div className="mt-2.5 pt-2 border-t border-[#047857] text-[9.5px] text-emerald-200 font-mono space-y-0.5 text-left">
                    <div className="flex justify-between"><span>Rev. Quantified:</span> <strong className="text-white">42.35%</strong></div>
                    <div className="flex justify-between"><span>COGS Quantified:</span> <strong className="text-white">94.52%</strong></div>
                    <div className="flex justify-between"><span>CAPEX Quantified:</span> <strong className="text-white">6.79%</strong></div>
                    <div className="flex justify-between"><span>SG&A Quantified:</span> <strong className="text-white">3.84%</strong></div>
                    <div className="flex justify-between"><span>R&D Quantified:</span> <strong className="text-white">0.00%</strong></div>
                  </div>

                  {/* Direct Buy/Sell Action Button */}
                  {onNavigateBuy && (
                    <button
                      onClick={() => onNavigateBuy(rawAsset.symbol)}
                      className="w-full mt-3 py-1 rounded bg-[#00D06C] hover:bg-[#00B860] text-black font-black text-[11px] uppercase tracking-wider active:scale-95 transition-transform cursor-pointer"
                    >
                      Beli / Jual {rawAsset.symbol}
                    </button>
                  )}
                </div>
              </div>

              {/* RIGHT: CUSTOMERS COLUMN (Stack of red & green pills) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#38BDF8] flex items-center justify-between border-b border-[#16263D] pb-1 mb-1">
                  <span>{rawAsset.customers.length * 24} Customers</span>
                  <span className="text-[9px] text-[#64748B]">Sorted by Revenue</span>
                </div>

                <div className="space-y-1 max-h-72 overflow-y-auto no-scrollbar">
                  {rawAsset.customers.map((cust, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "p-1.5 rounded-lg border text-left transition-all",
                        cust.isUp 
                          ? "bg-[#062E1A]/80 border-[#10B981] text-[#34D399]" 
                          : "bg-[#33080F]/80 border-[#EF4444] text-[#FCA5A5]"
                      )}
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-black tracking-tight">
                        <span className="truncate max-w-[170px]">{cust.name}</span>
                        <span className="text-[9px] opacity-75">ⓘ</span>
                      </div>
                      <div className="text-[9px] opacity-90 font-mono mt-0.5">
                        Rev: {cust.revPct.toFixed(2)}%  COGS: {cust.cogsPct.toFixed(2)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* BOTTOM: PEERS ROW (from screenshot 1) */}
            <div className="mt-4 pt-2.5 border-t border-[#16263D]">
              <div className="text-[10px] text-[#38BDF8] font-bold mb-1.5 text-center">
                ▼ 13 IB Peers ({rawAsset.symbol} Sector Industry Index)
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {rawAsset.bottomPeers.map((peer, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      const cleanSym = peer.name.split(' ')[0];
                      if (COMPREHENSIVE_BLOOMBERG_DATA[cleanSym]) {
                        setActiveTicker(cleanSym);
                      }
                    }}
                    className={cn(
                      "px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all cursor-pointer border",
                      peer.color === 'green' ? "bg-[#064E3B] text-[#34D399] border-[#059669]" :
                      peer.color === 'red' ? "bg-[#7F1D1D] text-[#FCA5A5] border-[#DC2626]" :
                      "bg-[#111827] text-gray-300 border-[#374151]"
                    )}
                  >
                    {peer.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. VIEW 2: RELATIONSHIP MAP (PIXEL-PERFECT REPLICA OF SCREENSHOT 2 rmap-mrk1.jpg) */}
      {/* ========================================================================= */}
      {viewMode === 'RMAP' && (
        <div className="p-3 bg-[#00040A] border-b border-[#232936]">
          {/* Top Line from screenshot 2 */}
          <div className="flex items-center justify-between text-[11px] mb-2 font-mono">
            <span className="text-[#00E676] font-bold">&lt;HELP&gt; for explanation.</span>
            <span className="text-[#FF9E0B] font-bold">P164</span>
          </div>

          {/* Subheader bar from screenshot 2 */}
          <div className="flex items-center justify-between bg-[#8B0000] px-2 py-0.5 mb-2.5 rounded-t text-xs">
            <div className="flex items-center gap-2">
              <span className="bg-[#FF9E0B] text-black font-black px-2 py-0.5 rounded text-[11px]">
                {rawAsset.bloombergCode}
              </span>
              <span className="bg-[#990000] text-white px-2 py-0.5 rounded font-bold text-[10.5px]">
                11) Refresh
              </span>
              <span className="bg-[#0088CC] text-white px-2 py-0.5 rounded font-bold text-[10.5px]">
                98) Feedback
              </span>
            </div>
            <span className="text-white font-black uppercase text-xs tracking-wider">
              Relationship Map
            </span>
          </div>

          {/* MAIN RADIAL NETWORK LAYOUT (SCREENSHOT 2) */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 bg-[#030812] p-3 rounded-xl border border-[#16263D]">
            
            {/* LEFT COLUMN: NEWS & EVENTS (EXACT FROM SCREENSHOT 2) */}
            <div className="space-y-3">
              {/* News Box */}
              <div className="bg-[#0B1322] border border-[#1E2E48] rounded-lg p-2.5">
                <div className="text-gray-300 font-bold text-[11px] mb-2 flex items-center justify-between">
                  <span>News ({rawAsset.news.length}/40)</span>
                  <span className="text-[#38BDF8] text-[9.5px]">LIVE</span>
                </div>
                <div className="space-y-1.5 text-[10px]">
                  {rawAsset.news.map((item, idx) => (
                    <div key={idx} className="p-1.5 bg-[#121E33] hover:bg-[#1A2B47] text-gray-200 rounded transition-colors cursor-pointer leading-snug">
                      • {item}
                    </div>
                  ))}
                </div>
              </div>

              {/* Events Box */}
              <div className="bg-[#0B1322] border border-[#1E2E48] rounded-lg p-2.5">
                <div className="text-gray-300 font-bold text-[11px] mb-2 flex items-center justify-between">
                  <span>Events ({rawAsset.events.length}/7)</span>
                  <span className="text-[#FF9E0B] text-[9.5px]">SCHEDULED</span>
                </div>
                <div className="space-y-1.5 text-[10px]">
                  {rawAsset.events.map((ev, idx) => (
                    <div key={idx} className="p-1.5 bg-[#121E33] hover:bg-[#1A2B47] text-gray-200 rounded transition-colors cursor-pointer leading-snug">
                      📅 {ev}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CENTER & SATELLITE NODES (SCREENSHOT 2) */}
            <div className="lg:col-span-3 flex flex-col justify-between">
              
              {/* Top Satellites: Indices, Peers, Holders, Analysts */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                {/* Indices */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded-lg">
                  <div className="text-[#94A3B8] font-bold text-[10px] mb-1">Indices ({rawAsset.indices.length}/50)</div>
                  <div className="flex flex-wrap gap-1">
                    {rawAsset.indices.map((idx, i) => (
                      <span key={i} className="bg-[#064E3B] text-[#34D399] border border-[#059669] px-1.5 py-0.2 rounded text-[9px] font-bold">
                        {idx}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Peers */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded-lg">
                  <div className="text-[#94A3B8] font-bold text-[10px] mb-1">Peers ({rawAsset.peers.length}/27)</div>
                  <div className="space-y-0.5">
                    {rawAsset.peers.map((peer, i) => (
                      <div key={i} className="flex justify-between text-[9.5px]">
                        <span className="text-white font-bold">{peer.name}</span>
                        <span className={peer.change >= 0 ? "text-[#00E676]" : "text-[#FF3B30]"}>
                          {peer.change >= 0 ? '+' : ''}{peer.change}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Holders */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded-lg">
                  <div className="text-[#94A3B8] font-bold text-[10px] mb-1">Holders ({rawAsset.holders.length}/120)</div>
                  <div className="space-y-0.5 text-[9.5px]">
                    {rawAsset.holders.map((holder, i) => (
                      <div key={i} className="flex justify-between">
                        <span className="text-gray-300 truncate max-w-[70px]">{holder.name}</span>
                        <span className="text-[#38BDF8] font-bold">{holder.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Analysts */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded-lg">
                  <div className="text-[#94A3B8] font-bold text-[10px] mb-1">Analysts ({rawAsset.analysts.length}/21)</div>
                  <div className="space-y-0.5 text-[9.5px]">
                    {rawAsset.analysts.map((an, i) => (
                      <div key={i} className="flex justify-between">
                        <span className="text-gray-300 truncate max-w-[65px]">{an.firm}</span>
                        <span className="text-[#34D399] font-bold">{an.rating}</span>
                        <span className="text-white">{an.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* CENTER HUB EMITEN CARD (GREEN BOX FROM SCREENSHOT 2) */}
              <div className="flex justify-center my-3">
                <div className="bg-[#064E3B] border-2 border-[#10B981] p-3 rounded-xl text-center shadow-lg shadow-emerald-950/60 min-w-[240px]">
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="text-sm font-black text-white">{rawAsset.bloombergCode}</span>
                    <span className="text-[#00E676]">~/\_</span>
                  </div>
                  <div className="text-xs text-emerald-200 font-medium">{rawAsset.name}</div>
                  <div className="text-xs font-mono font-bold text-white mt-1">
                    Price: {rawAsset.currency === 'IDR' ? price.toLocaleString('id-ID') : price}  
                    <span className={cn("ml-2", isUp ? "text-[#00E676]" : "text-[#FF3B30]")}>
                      % Px Chg: {isUp ? '+' : ''}{pctChange.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* BOTTOM 4 SATELLITE CARDS: Options | Exchanges | CDSs | Balance Sheet (SCREENSHOT 2) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                {/* 1. Options */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded text-center">
                  <div className="text-[10px] text-gray-400 font-bold mb-1">Options</div>
                  <div className="h-16 flex items-center justify-center border border-[#16263D] rounded bg-[#03060C] text-[10px] text-emerald-400 font-bold">
                    C [ • ] P (CALL/PUT)
                  </div>
                </div>

                {/* 2. Exchanges */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded text-center">
                  <div className="text-[10px] text-gray-400 font-bold mb-1">Exchanges (9/23)</div>
                  <div className="h-16 flex flex-col justify-center border border-[#16263D] rounded bg-[#03060C] text-[9.5px] text-gray-300">
                    <span>IDX JAKARTA</span>
                    <span>SINGAPORE SGX</span>
                  </div>
                </div>

                {/* 3. CDSs Line Curve */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded text-center">
                  <div className="text-[10px] text-gray-400 font-bold mb-1">CDSs (Sovereign Spread)</div>
                  <div className="h-16 flex items-center justify-center border border-[#16263D] rounded bg-[#03060C]">
                    <svg viewBox="0 0 60 40" className="w-12 h-10">
                      <path d="M 5 35 Q 25 30 35 15 T 55 5" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
                      <circle cx="15" cy="32" r="2" fill="#38BDF8" />
                      <circle cx="35" cy="15" r="2" fill="#38BDF8" />
                      <circle cx="55" cy="5" r="2" fill="#38BDF8" />
                    </svg>
                  </div>
                </div>

                {/* 4. Balance Sheet Stacked Layers */}
                <div className="bg-[#08101E] border border-[#1E2E48] p-2 rounded text-center">
                  <div className="text-[10px] text-gray-400 font-bold mb-1">Balance Sheet</div>
                  <div className="h-16 flex items-center justify-center border border-[#16263D] rounded bg-[#03060C]">
                    <div className="flex items-end gap-1 h-10">
                      {[15, 20, 25, 32, 38].map((h, i) => (
                        <div key={i} className="w-2.5 bg-gradient-to-t from-orange-500 via-blue-500 to-emerald-400 rounded-t-xs" style={{ height: `${h}px` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. VIEW 3 & 4: GP CHART & BUBBLE MAP (PRESERVED FOR COMPLETION)          */}
      {/* ========================================================================= */}
      {viewMode === 'CHART' && (
        <div className="p-3 bg-[#000814] border-b border-[#232936]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-white">{rawAsset.bloombergCode} (GP Multi-Line Dual-Axes)</span>
            <span className="text-[#00E5FF] font-mono">Price: Rp {price.toLocaleString('id-ID')}</span>
          </div>
          <div className="h-56 bg-[#040A14] rounded border border-[#1E2E48] flex items-center justify-center">
            <svg viewBox="0 0 500 160" className="w-full h-full p-2">
              <path d="M 10 130 L 60 120 L 120 80 L 180 90 L 240 60 L 320 85 L 400 45 L 480 30" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
              <path d="M 10 110 L 70 100 L 150 120 L 230 90 L 300 110 L 390 70 L 480 50" fill="none" stroke="#00E5FF" strokeWidth="1.8" />
              <g transform="translate(430, 20)">
                <rect x="0" y="0" width="60" height="16" fill="#00D06C" rx="2" />
                <text x="30" y="11" fill="black" fontSize="9" fontWeight="bold" textAnchor="middle">Rp {price}</text>
              </g>
            </svg>
          </div>
        </div>
      )}

      {viewMode === 'MAP' && (
        <RealWorldMacroMap />
      )}

      {/* ========================================================================= */}
      {/* 8. AUTHENTIC BLOOMBERG FOOTER (EXACT FROM SCREENSHOT 2 rmap-mrk1.jpg)      */}
      {/* ========================================================================= */}
      <div className="bg-[#02050A] border-t border-[#1E2E48] p-2 text-[9.5px] text-[#64748B] flex flex-wrap items-center justify-between gap-2 font-mono">
        <div>
          Australia 61 2 9777 8600  Brazil 5511 3048 4500  Europe 44 20 7330 7500  Germany 49 69 9204 1210  Hong Kong 852 2977 6000
        </div>
        <div>
          Japan 81 3 3201 8900  Singapore 65 6212 1000  U.S. 1 212 318 2000  Copyright 2026 Bloomberg Finance L.P.  SN 653371 EDT
        </div>
      </div>

    </div>
  );
}
