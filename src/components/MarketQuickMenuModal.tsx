import React, { useState, useEffect } from 'react';
import { 
  X, 
  Clock, 
  Briefcase, 
  TrendingUp, 
  BarChart2, 
  Sliders, 
  ShieldAlert, 
  Play, 
  Pause, 
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  ExternalLink,
  Filter
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AssetMeta } from '../lib/assetsData';
import { GlobalMarketTerminal } from './GlobalMarketTerminal';

export type QuickMenuType = 
  | 'RUNNING_TRADE' 
  | 'TOP_BROKER' 
  | 'BROKER_ACTIVITY' 
  | 'TOP_STOCK' 
  | 'INSIDER_ACTIVITY' 
  | 'SCREENER' 
  | 'PAPAN_KHUSUS'
  | 'GLOBAL_TERMINAL';

interface MarketQuickMenuModalProps {
  type: QuickMenuType | null;
  onClose: () => void;
  onSelectAsset?: (asset: AssetMeta) => void;
  allAssets: AssetMeta[];
}

interface TradeTick {
  id: string;
  time: string;
  symbol: string;
  price: number;
  change: number;
  lot: number;
  action: 'BUY' | 'SELL';
  buyerBroker: string;
  sellerBroker: string;
}

const BROKERS = ['YP', 'CC', 'PD', 'NI', 'BK', 'AK', 'RX', 'CS', 'KZ', 'GR', 'AZ', 'MG', 'CP', 'EP', 'XC'];

export function MarketQuickMenuModal({
  type,
  onClose,
  onSelectAsset,
  allAssets
}: MarketQuickMenuModalProps) {
  if (!type) return null;

  if (type === 'GLOBAL_TERMINAL') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
        <div className="w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl">
          <GlobalMarketTerminal onClose={onClose} standalone={true} />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-gray-100 flex flex-col max-h-[85vh] overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            {type === 'RUNNING_TRADE' && (
              <div className="w-8 h-8 rounded-full bg-[#F3E8FF] flex items-center justify-center text-[#9333EA]">
                <Clock className="w-4 h-4" />
              </div>
            )}
            {type === 'TOP_BROKER' && (
              <div className="w-8 h-8 rounded-full bg-[#DCFCE7] flex items-center justify-center text-[#16A34A]">
                <Briefcase className="w-4 h-4" />
              </div>
            )}
            {type === 'BROKER_ACTIVITY' && (
              <div className="w-8 h-8 rounded-full bg-[#FFE4E6] flex items-center justify-center text-[#E11D48]">
                <BarChart2 className="w-4 h-4" />
              </div>
            )}
            {type === 'TOP_STOCK' && (
              <div className="w-8 h-8 rounded-full bg-[#FEF3C7] flex items-center justify-center text-[#D97706]">
                <TrendingUp className="w-4 h-4" />
              </div>
            )}
            {type === 'INSIDER_ACTIVITY' && (
              <div className="w-8 h-8 rounded-full bg-[#E0F2FE] flex items-center justify-center text-[#0284C7]">
                <Sparkles className="w-4 h-4" />
              </div>
            )}
            {type === 'SCREENER' && (
              <div className="w-8 h-8 rounded-full bg-[#EDE9FE] flex items-center justify-center text-[#7C3AED]">
                <Sliders className="w-4 h-4" />
              </div>
            )}
            {type === 'PAPAN_KHUSUS' && (
              <div className="w-8 h-8 rounded-full bg-[#CFFAFE] flex items-center justify-center text-[#0891B2]">
                <ShieldAlert className="w-4 h-4" />
              </div>
            )}

            <div>
              <h3 className="text-base font-extrabold text-gray-900 leading-tight">
                {type === 'RUNNING_TRADE' && 'Running Trade Real-Time'}
                {type === 'TOP_BROKER' && 'Top Broker (IDX)'}
                {type === 'BROKER_ACTIVITY' && 'Broker Summary & Flow'}
                {type === 'TOP_STOCK' && 'Top Stocks (Gainers / Volume)'}
                {type === 'INSIDER_ACTIVITY' && 'Insider & Corporate Actions'}
                {type === 'SCREENER' && 'Stock Screener & Filter'}
                {type === 'PAPAN_KHUSUS' && 'Papan Khusus & Pemantauan'}
              </h3>
              <p className="text-[11px] font-medium text-gray-400">
                Data Bursa Efek Indonesia (IDX) Live
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Router */}
        <div className="flex-1 overflow-y-auto">
          {type === 'RUNNING_TRADE' && <RunningTradeView allAssets={allAssets} onSelectAsset={onSelectAsset} onClose={onClose} />}
          {type === 'TOP_BROKER' && <TopBrokerView />}
          {type === 'BROKER_ACTIVITY' && <BrokerActivityView allAssets={allAssets} onSelectAsset={onSelectAsset} onClose={onClose} />}
          {type === 'TOP_STOCK' && <TopStockView allAssets={allAssets} onSelectAsset={onSelectAsset} onClose={onClose} />}
          {type === 'INSIDER_ACTIVITY' && <InsiderActivityView />}
          {type === 'SCREENER' && <ScreenerView allAssets={allAssets} onSelectAsset={onSelectAsset} onClose={onClose} />}
          {type === 'PAPAN_KHUSUS' && <PapanKhususView allAssets={allAssets} onSelectAsset={onSelectAsset} onClose={onClose} />}
        </div>
      </div>
    </div>
  );
}

// 1. RUNNING TRADE VIEW
function RunningTradeView({ 
  allAssets, 
  onSelectAsset, 
  onClose 
}: { 
  allAssets: AssetMeta[]; 
  onSelectAsset?: (asset: AssetMeta) => void;
  onClose: () => void;
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [filterSymbol, setFilterSymbol] = useState('');
  const [ticks, setTicks] = useState<TradeTick[]>(() => {
    const idxSymbols = ['CUAN', 'SINI', 'BUMI', 'JARR', 'DEWA', 'BBCA', 'BBRI', 'ANTM', 'ADRO', 'GOTO', 'BREN'];
    return Array.from({ length: 14 }).map((_, i) => {
      const sym = idxSymbols[i % idxSymbols.length];
      const isBuy = Math.random() > 0.45;
      const basePrices: Record<string, number> = {
        CUAN: 945, SINI: 16800, BUMI: 202, JARR: 4190, DEWA: 382,
        BBCA: 10250, BBRI: 5125, ANTM: 1840, ADRO: 3650, GOTO: 68, BREN: 7500
      };
      const p = basePrices[sym] || 1000;
      return {
        id: `init-${i}-${Date.now()}`,
        time: new Date(Date.now() - (14 - i) * 1200).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace('.', ':'),
        symbol: sym,
        price: p,
        change: Math.floor((Math.random() - 0.3) * 15),
        lot: Math.floor(Math.random() * 850) + 15,
        action: isBuy ? 'BUY' : 'SELL',
        buyerBroker: BROKERS[Math.floor(Math.random() * BROKERS.length)],
        sellerBroker: BROKERS[Math.floor(Math.random() * BROKERS.length)]
      };
    });
  });

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      const idxSymbols = ['CUAN', 'SINI', 'BUMI', 'JARR', 'DEWA', 'BBCA', 'BBRI', 'ANTM', 'ADRO', 'GOTO', 'BREN', 'TLKM', 'ASII', 'AMMN'];
      const sym = idxSymbols[Math.floor(Math.random() * idxSymbols.length)];
      const basePrices: Record<string, number> = {
        CUAN: 945, SINI: 16800, BUMI: 202, JARR: 4190, DEWA: 382,
        BBCA: 10250, BBRI: 5125, ANTM: 1840, ADRO: 3650, GOTO: 68, BREN: 7500,
        TLKM: 2900, ASII: 4950, AMMN: 8350
      };
      const p = basePrices[sym] || 1000;
      const isBuy = Math.random() > 0.45;
      const newTick: TradeTick = {
        id: `tick-${Date.now()}-${Math.random()}`,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace('.', ':'),
        symbol: sym,
        price: p + (Math.random() > 0.6 ? 25 : 0),
        change: Math.floor((Math.random() - 0.25) * 20),
        lot: Math.floor(Math.random() * 1200) + 20,
        action: isBuy ? 'BUY' : 'SELL',
        buyerBroker: BROKERS[Math.floor(Math.random() * BROKERS.length)],
        sellerBroker: BROKERS[Math.floor(Math.random() * BROKERS.length)]
      };

      setTicks(prev => [newTick, ...prev.slice(0, 40)]);
    }, 850);

    return () => clearInterval(interval);
  }, [isPlaying]);

  const filteredTicks = filterSymbol 
    ? ticks.filter(t => t.symbol.toLowerCase().includes(filterSymbol.toLowerCase()))
    : ticks;

  return (
    <div className="p-3 text-xs">
      {/* Controls Bar */}
      <div className="flex items-center justify-between gap-2 mb-3 bg-gray-50 p-2 rounded-xl border border-gray-100">
        <div className="flex items-center gap-2 flex-1">
          <Search className="w-3.5 h-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Cari kode saham (e.g. CUAN, BBCA)..."
            value={filterSymbol}
            onChange={(e) => setFilterSymbol(e.target.value)}
            className="bg-transparent text-xs w-full focus:outline-hidden font-bold uppercase text-gray-800 placeholder:normal-case placeholder:font-normal placeholder:text-gray-400"
          />
        </div>

        <button
          onClick={() => setIsPlaying(!isPlaying)}
          className={cn(
            "flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer",
            isPlaying 
              ? "bg-amber-50 text-amber-700 hover:bg-amber-100" 
              : "bg-[#DCFCE7] text-[#16A34A] hover:bg-green-100"
          )}
        >
          {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{isPlaying ? 'Jeda' : 'Lanjut'}</span>
        </button>
      </div>

      {/* Table Header */}
      <div className="grid grid-cols-12 text-[10px] font-bold text-gray-400 border-b border-gray-100 pb-1.5 px-1">
        <div className="col-span-2">Waktu</div>
        <div className="col-span-2">Saham</div>
        <div className="col-span-3 text-right">Harga</div>
        <div className="col-span-2 text-right">Lot</div>
        <div className="col-span-3 text-right">B / S</div>
      </div>

      {/* Stream List */}
      <div className="divide-y divide-gray-50 font-mono">
        {filteredTicks.map((tick) => {
          const isBuy = tick.action === 'BUY';
          const assetObj = allAssets.find(a => a.symbol === tick.symbol);
          return (
            <div
              key={tick.id}
              onClick={() => {
                if (assetObj && onSelectAsset) {
                  onSelectAsset(assetObj);
                  onClose();
                }
              }}
              className="grid grid-cols-12 py-1.5 px-1 hover:bg-gray-50 items-center cursor-pointer transition-colors"
            >
              <div className="col-span-2 text-gray-400 text-[10px]">{tick.time}</div>
              <div className="col-span-2 font-bold text-gray-900 font-sans flex items-center gap-1">
                <span>{tick.symbol}</span>
              </div>
              <div className={cn(
                "col-span-3 text-right font-bold",
                isBuy ? "text-[#00AA5B]" : "text-[#E11D48]"
              )}>
                {tick.price.toLocaleString('id-ID')}
              </div>
              <div className="col-span-2 text-right text-gray-700 font-medium">
                {tick.lot.toLocaleString('id-ID')}
              </div>
              <div className="col-span-3 text-right text-[10px] text-gray-500 font-sans">
                <span className="font-bold text-gray-700">{tick.buyerBroker}</span>
                <span className="text-gray-300 mx-0.5">→</span>
                <span className="font-bold text-gray-700">{tick.sellerBroker}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 2. TOP BROKER VIEW
function TopBrokerView() {
  const [tab, setTab] = useState<'BUY' | 'SELL'>('BUY');

  const topBuyers = [
    { code: 'YP', name: 'Mirae Asset Sekuritas', netVal: 'Rp 642.8 M', lot: '1.42M', avg: 'Rp 4,520', share: '18.4%' },
    { code: 'CC', name: 'Mandiri Sekuritas', netVal: 'Rp 510.3 M', lot: '980K', avg: 'Rp 5,210', share: '14.6%' },
    { code: 'PD', name: 'Indo Premier Sekuritas', netVal: 'Rp 385.1 M', lot: '812K', avg: 'Rp 4,740', share: '11.0%' },
    { code: 'NI', name: 'BNI Sekuritas', netVal: 'Rp 290.4 M', lot: '640K', avg: 'Rp 4,535', share: '8.3%' },
    { code: 'BK', name: 'J.P. Morgan Sekuritas', netVal: 'Rp 245.9 M', lot: '490K', avg: 'Rp 5,020', share: '7.1%' },
    { code: 'AK', name: 'UBS Sekuritas Indonesia', netVal: 'Rp 210.0 M', lot: '410K', avg: 'Rp 5,120', share: '6.0%' },
    { code: 'RX', name: 'Macquarie Sekuritas', netVal: 'Rp 180.5 M', lot: '320K', avg: 'Rp 5,640', share: '5.2%' },
  ];

  const topSellers = [
    { code: 'MG', name: 'Semesta Indovest', netVal: 'Rp 580.2 M', lot: '1.25M', avg: 'Rp 4,640', share: '16.6%' },
    { code: 'GR', name: 'Panin Sekuritas', netVal: 'Rp 440.7 M', lot: '890K', avg: 'Rp 4,950', share: '12.6%' },
    { code: 'XC', name: 'Ajaib Sekuritas Asia', netVal: 'Rp 365.0 M', lot: '740K', avg: 'Rp 4,930', share: '10.4%' },
    { code: 'CP', name: 'KB Valbury Sekuritas', netVal: 'Rp 280.1 M', lot: '580K', avg: 'Rp 4,830', share: '8.0%' },
    { code: 'EP', name: 'MNC Sekuritas', netVal: 'Rp 230.4 M', lot: '460K', avg: 'Rp 5,010', share: '6.6%' },
    { code: 'CS', name: 'Credit Suisse Indonesia', netVal: 'Rp 195.2 M', lot: '380K', avg: 'Rp 5,140', share: '5.6%' },
    { code: 'KZ', name: 'CLSA Sekuritas Indonesia', netVal: 'Rp 170.8 M', lot: '310K', avg: 'Rp 5,510', share: '4.9%' },
  ];

  const list = tab === 'BUY' ? topBuyers : topSellers;

  return (
    <div className="p-4 space-y-3">
      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-xl">
        <button
          onClick={() => setTab('BUY')}
          className={cn(
            "py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer",
            tab === 'BUY' ? "bg-white text-[#00AA5B] shadow-xs" : "text-gray-500 hover:text-gray-900"
          )}
        >
          Top Net Buyer (Akumulasi)
        </button>
        <button
          onClick={() => setTab('SELL')}
          className={cn(
            "py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer",
            tab === 'SELL' ? "bg-white text-[#E11D48] shadow-xs" : "text-gray-500 hover:text-gray-900"
          )}
        >
          Top Net Seller (Distribusi)
        </button>
      </div>

      {/* List */}
      <div className="space-y-2">
        {list.map((item, idx) => (
          <div key={item.code} className="p-2.5 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <span className="w-5 text-[11px] font-bold text-gray-400 text-center">#{idx + 1}</span>
              <div className="w-8 h-8 rounded-lg bg-gray-100 font-extrabold text-gray-800 flex items-center justify-center font-mono">
                {item.code}
              </div>
              <div>
                <div className="font-bold text-gray-900">{item.name}</div>
                <div className="text-[10px] text-gray-400">Share: {item.share} • Lot: {item.lot}</div>
              </div>
            </div>

            <div className="text-right">
              <div className={cn("font-bold font-mono", tab === 'BUY' ? "text-[#00AA5B]" : "text-[#E11D48]")}>
                {item.netVal}
              </div>
              <div className="text-[10px] text-gray-400 font-mono">Avg: {item.avg}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. BROKER ACTIVITY VIEW
function BrokerActivityView({ 
  allAssets, 
  onSelectAsset, 
  onClose 
}: { 
  allAssets: AssetMeta[]; 
  onSelectAsset?: (asset: AssetMeta) => void;
  onClose: () => void;
}) {
  const stockBrokers = [
    { symbol: 'BBCA', name: 'Bank Central Asia', status: 'Big Accumulation', buyer: 'BK, AK, ZP', seller: 'YP, PD', val: '+Rp 214.2 M' },
    { symbol: 'CUAN', name: 'Petrindo Jaya Kreasi', status: 'Accumulation', buyer: 'YP, CC, NI', seller: 'MG, GR', val: '+Rp 82.5 M' },
    { symbol: 'BREN', name: 'Barito Renewables', status: 'Big Accumulation', buyer: 'CC, YP, CS', seller: 'PD, XC', val: '+Rp 145.0 M' },
    { symbol: 'SINI', name: 'Singaraja Putra', status: 'Distribution', buyer: 'XC, PD', seller: 'YP, MG', val: '-Rp 38.1 M' },
    { symbol: 'BUMI', name: 'Bumi Resources', status: 'Neutral / Trade', buyer: 'YP, PD', seller: 'CC, NI', val: '+Rp 12.0 M' },
    { symbol: 'BBRI', name: 'Bank Rakyat Indonesia', status: 'Accumulation', buyer: 'RX, BK', seller: 'YP, CC', val: '+Rp 96.4 M' },
    { symbol: 'DEWA', name: 'Darma Henwa', status: 'Accumulation', buyer: 'YP, NI', seller: 'XC, PD', val: '+Rp 45.2 M' }
  ];

  return (
    <div className="p-4 space-y-2.5">
      <div className="text-[11px] text-gray-500 mb-2">
        Analisis pergerakan dana besar (Smart Money) dan broker asing vs ritel hari ini.
      </div>

      <div className="space-y-2">
        {stockBrokers.map(item => {
          const isAcc = item.status.includes('Accumulation');
          const isDist = item.status.includes('Distribution');
          const assetObj = allAssets.find(a => a.symbol === item.symbol);
          return (
            <div 
              key={item.symbol}
              onClick={() => {
                if (assetObj && onSelectAsset) {
                  onSelectAsset(assetObj);
                  onClose();
                }
              }}
              className="p-3 rounded-xl border border-gray-100 hover:border-[#00AA5B]/40 hover:bg-green-50/20 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-gray-900 text-sm">{item.symbol}</span>
                  <span className="text-xs text-gray-500">{item.name}</span>
                </div>
                <span className={cn(
                  "text-[10px] font-extrabold px-2 py-0.5 rounded-md",
                  isAcc ? "bg-green-50 text-[#00AA5B]" : isDist ? "bg-rose-50 text-[#E11D48]" : "bg-gray-100 text-gray-700"
                )}>
                  {item.status}
                </span>
              </div>

              <div className="grid grid-cols-2 text-[11px] text-gray-500">
                <div>
                  <span className="text-gray-400">Buyer Utama:</span> <span className="font-bold text-gray-800">{item.buyer}</span>
                </div>
                <div className="text-right">
                  <span className="text-gray-400">Net Flow:</span>{' '}
                  <span className={cn("font-bold font-mono", isAcc ? "text-[#00AA5B]" : isDist ? "text-[#E11D48]" : "text-gray-800")}>
                    {item.val}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 4. TOP STOCK VIEW
function TopStockView({ 
  allAssets, 
  onSelectAsset, 
  onClose 
}: { 
  allAssets: AssetMeta[]; 
  onSelectAsset?: (asset: AssetMeta) => void;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState<'GAINERS' | 'LOSERS' | 'ACTIVE'>('GAINERS');

  const topGainers = [
    { symbol: 'SINI', name: 'Singaraja Putra Tbk', price: 16800, change: '+2,325', pct: '+16.06%' },
    { symbol: 'JARR', name: 'Jhonlin Agro Raya Tbk', price: 4190, change: '+300', pct: '+7.71%' },
    { symbol: 'CUAN', name: 'Petrindo Jaya Kreasi Tbk', price: 945, change: '+45', pct: '+5.00%' },
    { symbol: 'DEWA', name: 'Darma Henwa Tbk', price: 382, change: '+12', pct: '+3.24%' },
    { symbol: 'GOTO', name: 'GoTo Gojek Tokopedia Tbk', price: 68, change: '+2', pct: '+3.03%' },
    { symbol: 'ANTM', name: 'Aneka Tambang Tbk', price: 1840, change: '+45', pct: '+2.51%' },
  ];

  const topLosers = [
    { symbol: 'LABA', name: 'Green Power Group Tbk', price: 93, change: '-8', pct: '-7.92%' },
    { symbol: 'GIAA', name: 'Garuda Indonesia Tbk', price: 76, change: '-4', pct: '-5.00%' },
    { symbol: 'BUKA', name: 'Bukalapak.com Tbk', price: 115, change: '-5', pct: '-4.17%' },
    { symbol: 'ADRO', name: 'Adaro Energy Indonesia Tbk', price: 3650, change: '-20', pct: '-0.54%' },
  ];

  const mostActive = [
    { symbol: 'BUMI', name: 'Bumi Resources Tbk', price: 202, change: '0', pct: '0.00%', vol: '1.42B Lot' },
    { symbol: 'GOTO', name: 'GoTo Gojek Tokopedia Tbk', price: 68, change: '+2', pct: '+3.03%', vol: '980M Lot' },
    { symbol: 'DEWA', name: 'Darma Henwa Tbk', price: 382, change: '+12', pct: '+3.24%', vol: '620M Lot' },
    { symbol: 'BBRI', name: 'Bank Rakyat Indonesia Tbk', price: 5125, change: '+75', pct: '+1.49%', vol: '410M Lot' },
    { symbol: 'CUAN', name: 'Petrindo Jaya Kreasi Tbk', price: 945, change: '+45', pct: '+5.00%', vol: '380M Lot' },
  ];

  const items = filter === 'GAINERS' ? topGainers : filter === 'LOSERS' ? topLosers : mostActive;

  return (
    <div className="p-4 space-y-3">
      {/* Category Pills */}
      <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
        <button
          onClick={() => setFilter('GAINERS')}
          className={cn(
            "flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer",
            filter === 'GAINERS' ? "bg-white text-[#00AA5B] shadow-xs" : "text-gray-500 hover:text-gray-900"
          )}
        >
          Top Gainer
        </button>
        <button
          onClick={() => setFilter('LOSERS')}
          className={cn(
            "flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer",
            filter === 'LOSERS' ? "bg-white text-[#E11D48] shadow-xs" : "text-gray-500 hover:text-gray-900"
          )}
        >
          Top Loser
        </button>
        <button
          onClick={() => setFilter('ACTIVE')}
          className={cn(
            "flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer",
            filter === 'ACTIVE' ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-900"
          )}
        >
          Most Active
        </button>
      </div>

      {/* List */}
      <div className="space-y-1 divide-y divide-gray-50">
        {items.map((item, idx) => {
          const isUp = item.pct.startsWith('+');
          const isZero = item.pct === '0.00%';
          const assetObj = allAssets.find(a => a.symbol === item.symbol);

          return (
            <div
              key={item.symbol}
              onClick={() => {
                if (assetObj && onSelectAsset) {
                  onSelectAsset(assetObj);
                  onClose();
                }
              }}
              className="py-2.5 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-gray-400 w-4">#{idx + 1}</span>
                <div>
                  <div className="font-extrabold text-gray-900 text-sm">{item.symbol}</div>
                  <div className="text-[11px] text-gray-500 truncate max-w-[160px]">{item.name}</div>
                </div>
              </div>

              <div className="text-right">
                <div className="font-black text-gray-900 text-sm font-mono">
                  {item.price.toLocaleString('id-ID')}
                </div>
                <div className={cn(
                  "text-[11px] font-bold",
                  isZero ? "text-gray-500" : isUp ? "text-[#00AA5B]" : "text-[#E11D48]"
                )}>
                  {item.change} ({item.pct})
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 5. INSIDER ACTIVITY VIEW
function InsiderActivityView() {
  const activities = [
    {
      symbol: 'BREN',
      insider: 'PT Barito Pacific Tbk (Pengendali)',
      type: 'Pembelian Saham (Buy)',
      volume: '15.420.000 Lembar',
      avgPrice: 'Rp 7.425',
      date: '16 Sep 2026',
      totalVal: 'Rp 114.5 M'
    },
    {
      symbol: 'BBCA',
      insider: 'Jahja Setiaatmadja (Presiden Direktur)',
      type: 'Eksekusi MESOP / Pembelian',
      volume: '500.000 Lembar',
      avgPrice: 'Rp 10.150',
      date: '15 Sep 2026',
      totalVal: 'Rp 5.07 M'
    },
    {
      symbol: 'CUAN',
      insider: 'Prajogo Pangestu (Ultimate Shareholder)',
      type: 'Peningkatan Kepemilikan',
      volume: '8.250.000 Lembar',
      avgPrice: 'Rp 930',
      date: '14 Sep 2026',
      totalVal: 'Rp 7.67 M'
    },
    {
      symbol: 'ASII',
      insider: 'Jardine Cycle & Carriage Ltd',
      type: 'Rebalancing Kepemilikan',
      volume: '2.000.000 Lembar',
      avgPrice: 'Rp 4.980',
      date: '12 Sep 2026',
      totalVal: 'Rp 9.96 M'
    }
  ];

  return (
    <div className="p-4 space-y-3">
      <div className="text-[11px] text-gray-500">
        Laporan keterbukaan informasi transaksi direksi, komisaris, dan pemegang saham pengendali (≥5%).
      </div>

      <div className="space-y-2.5">
        {activities.map((act, i) => (
          <div key={i} className="p-3 rounded-xl border border-gray-100 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-sm text-gray-900">{act.symbol}</span>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-green-50 text-[#00AA5B]">
                {act.type}
              </span>
            </div>
            <div className="text-xs font-bold text-gray-800">{act.insider}</div>
            <div className="grid grid-cols-2 text-[11px] text-gray-500 pt-1 border-t border-gray-50">
              <div>Jumlah: <span className="font-bold text-gray-700">{act.volume}</span></div>
              <div className="text-right">Total: <span className="font-bold text-[#00AA5B] font-mono">{act.totalVal}</span></div>
            </div>
            <div className="text-[10px] text-gray-400 text-right">Tanggal Lapor: {act.date}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 6. SCREENER VIEW
function ScreenerView({ 
  allAssets, 
  onSelectAsset, 
  onClose 
}: { 
  allAssets: AssetMeta[]; 
  onSelectAsset?: (asset: AssetMeta) => void;
  onClose: () => void;
}) {
  const [selectedFilter, setSelectedFilter] = useState<'DIVIDEND' | 'UNDERVALUED' | 'BREAKOUT' | 'SYARIAH'>('DIVIDEND');

  const screenerPresets = [
    { id: 'DIVIDEND', name: 'Dividen Tinggi (>5%)', count: 12, desc: 'Saham dengan dividen yield rutin dan kas tebal' },
    { id: 'UNDERVALUED', name: 'Undervalued (PBV < 1)', count: 18, desc: 'Saham berfundamental solid dengan valuasi diskon' },
    { id: 'BREAKOUT', name: 'Volume Spike & Breakout', count: 8, desc: 'Saham yang menembus resistensi volume tinggi' },
    { id: 'SYARIAH', name: 'Saham Syariah (ISSI/JII)', count: 45, desc: 'Saham yang lolos kriteria DPS OJK' },
  ];

  const results: Record<string, string[]> = {
    DIVIDEND: ['ADRO', 'PTBA', 'HEXA', 'UNTR', 'ITMG', 'BJBR'],
    UNDERVALUED: ['BUMI', 'DEWA', 'PGAS', 'BBTN', 'ERAA', 'BSDE'],
    BREAKOUT: ['CUAN', 'SINI', 'JARR', 'BREN'],
    SYARIAH: ['ANTM', 'AMMN', 'BRIS', 'ICBP', 'INDF', 'KLBF', 'TLKM']
  };

  const symbols = results[selectedFilter] || [];

  return (
    <div className="p-4 space-y-3">
      {/* Filters Horizontal Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {screenerPresets.map(preset => (
          <button
            key={preset.id}
            onClick={() => setSelectedFilter(preset.id as any)}
            className={cn(
              "whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border",
              selectedFilter === preset.id
                ? "bg-[#00AA5B] text-white border-[#00AA5B] shadow-sm"
                : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
            )}
          >
            {preset.name}
          </button>
        ))}
      </div>

      <div className="text-[11px] text-gray-500">
        {screenerPresets.find(p => p.id === selectedFilter)?.desc}
      </div>

      {/* Results List */}
      <div className="space-y-1 divide-y divide-gray-50">
        {symbols.map(sym => {
          const assetObj = allAssets.find(a => a.symbol === sym);
          if (!assetObj) return null;
          return (
            <div
              key={sym}
              onClick={() => {
                if (onSelectAsset) {
                  onSelectAsset(assetObj);
                  onClose();
                }
              }}
              className="py-2.5 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl cursor-pointer transition-colors"
            >
              <div>
                <div className="font-extrabold text-gray-900 text-sm">{assetObj.symbol}</div>
                <div className="text-[11px] text-gray-500 truncate max-w-[200px]">{assetObj.name}</div>
              </div>

              <div className="text-right">
                <div className="font-bold text-gray-900 text-sm font-mono">
                  Rp {assetObj.basePrice.toLocaleString('id-ID')}
                </div>
                <div className="text-[10px] text-gray-400 font-medium">{assetObj.sector}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 7. PAPAN KHUSUS VIEW
function PapanKhususView({ 
  allAssets, 
  onSelectAsset, 
  onClose 
}: { 
  allAssets: AssetMeta[]; 
  onSelectAsset?: (asset: AssetMeta) => void;
  onClose: () => void;
}) {
  const fcaStocks = allAssets.filter(a => a.specialBoards && a.specialBoards.length > 0);

  return (
    <div className="p-4 space-y-3">
      <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-[11px] text-amber-800 space-y-1">
        <div className="font-bold flex items-center gap-1.5 text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600" />
          Papan Pemantauan Khusus (FCA & Notasi)
        </div>
        <p>
          Saham dalam papan ini diperdagangkan dengan mekanisme Periodic Call Auction (FCA) atau memiliki notasi khusus dari Bursa Efek Indonesia.
        </p>
      </div>

      <div className="space-y-2">
        {fcaStocks.slice(0, 15).map(asset => (
          <div
            key={asset.symbol}
            onClick={() => {
              if (onSelectAsset) {
                onSelectAsset(asset);
                onClose();
              }
            }}
            className="p-2.5 rounded-xl border border-gray-100 hover:border-gray-200 flex items-center justify-between cursor-pointer transition-colors"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-gray-900">{asset.symbol}</span>
                {asset.specialBoards?.map(badge => (
                  <span key={badge} className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-sm bg-rose-50 text-[#E11D48] border border-rose-200">
                    {badge}
                  </span>
                ))}
              </div>
              <div className="text-[11px] text-gray-500 truncate max-w-[200px]">{asset.name}</div>
            </div>

            <div className="text-right">
              <div className="font-bold text-gray-900 font-mono text-sm">
                Rp {asset.basePrice.toLocaleString('id-ID')}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
