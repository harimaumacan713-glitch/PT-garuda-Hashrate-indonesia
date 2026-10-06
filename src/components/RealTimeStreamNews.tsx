import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Sliders, 
  ThumbsUp, 
  ThumbsDown, 
  Share2, 
  Bookmark, 
  ExternalLink, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Clock, 
  RefreshCw, 
  Building2, 
  Flame, 
  Sparkles,
  ChevronRight,
  Check
} from 'lucide-react';
import { NewsReaderModal, NewsItem } from './NewsReaderModal';
import { cn } from '../lib/utils';

interface RealTimeStreamNewsProps {
  symbol: string;
  displaySymbol: string;
  fullName: string;
  streamSearch: string;
  setStreamSearch: (s: string) => void;
  streamFilter: string;
  setStreamFilter: (f: string) => void;
}

export const RealTimeStreamNews: React.FC<RealTimeStreamNewsProps> = ({
  symbol,
  displaySymbol,
  fullName,
  streamSearch,
  setStreamSearch,
  streamFilter,
  setStreamFilter
}) => {
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string | number, boolean>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string | number, boolean>>({});
  const [lastRefreshed, setLastRefreshed] = useState<string>('Baru saja');
  const [copiedId, setCopiedId] = useState<string | number | null>(null);

  // Fallback emiten-specific real-time news generator
  const getFallbackNews = (sym: string): NewsItem[] => {
    const isTrue = sym.toUpperCase() === 'TRUE';
    const baseSym = sym.toUpperCase();

    if (isTrue) {
      return [
        {
          id: 'news_true_1',
          title: `$TRUE Melonjak +32.84% Tembus Level 89, Didorong Lonjakan Volume dan Sentimen Properti Baru`,
          summary: `Saham PT Triniti Dinamik Tbk ($TRUE) bergerak agresif di papan perdagangan BEI hari ini dengan kenaikan signifikan hingga mendekati batas auto-rejection atas (ARA). Volume perdagangan mencapai rekor 1.8M Lot ditopang minat beli investor institusi dan retail scalper.`,
          keyPoints: [
            'Harga melesat +22 poin (+32.84%) dari harga penutupan kemarin di 67.',
            'Akumulasi masif terlihat pada fraksi harga 85-90 dengan volume bid dominan.',
            'Sentimen positif dari rencana percepatan serah terima unit hunian vertikal dan efisiensi modal.'
          ],
          source: 'CNBC Indonesia',
          time: 'Baru saja',
          category: 'Kinerja Emiten',
          tags: ['TRUE', 'Developer Properti', 'Scalping Radar', 'IDX'],
          relatedStock: 'TRUE',
          sentiment: 'bullish',
          image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=400',
          likes: 142,
          comments: 38,
          shares: 24,
          url: 'https://www.cnbcindonesia.com/market'
        },
        {
          id: 'news_true_2',
          title: `Triniti Dinamik ($TRUE) Bidik Pertumbuhan Marketing Sales Double Digit di 2026`,
          summary: `Manajemen $TRUE optimis memacu penetrasi pasar residensial modern dengan mengoptimalkan insentif sektor properti pemerintah. Fokus ekspansi menyasar proyek transit-oriented development (TOD) dengan serapan tinggi.`,
          keyPoints: [
            'Target marketing sales diproyeksikan bertumbuh di atas 15% secara tahunan.',
            'Struktur modal kerja diperkuat melalui penataan arus kas operasional.',
            'Konsensus analis memperkirakan perbaikan margin laba kotor di kuartal mendatang.'
          ],
          source: 'Bisnis.com',
          time: '12 menit lalu',
          category: 'Aksi Korporasi',
          tags: ['TRUE', 'Marketing Sales', 'Properti'],
          relatedStock: 'TRUE',
          sentiment: 'bullish',
          image: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=400',
          likes: 87,
          comments: 19,
          shares: 11,
          url: 'https://www.bisnis.com/market'
        },
        {
          id: 'news_true_3',
          title: `Riset Pasar: Rotasi Sektor Properti dan Papan Akselerasi Mulai Menggeliat di BEI`,
          summary: `Aliran likuiditas harian bursa mulai mengarah ke saham-saham properti berkapitalisasi menengah dan kecil. $TRUE tercatat sebagai salah satu top gainers harian yang memimpin volume sektor.`,
          keyPoints: [
            'Sektor Developer Properti mencatatkan net buying harian tertinggi dalam dua pekan.',
            'Indikator teknikal RSI dan MACD menunjukkan momentum breakout konfirmasi.',
            'Pelaku pasar scalping memanfaatkan volatilitas tinggi pada antrean bid-ask.'
          ],
          source: 'Kontan',
          time: '35 menit lalu',
          category: 'Riset',
          tags: ['TRUE', 'Riset Pasar', 'Scalping'],
          relatedStock: 'TRUE',
          sentiment: 'bullish',
          image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&q=80&w=400',
          likes: 64,
          comments: 15,
          shares: 7,
          url: 'https://investasi.kontan.co.id'
        },
        {
          id: 'news_true_4',
          title: `Keterbukaan Informasi BEI: Laporan Bulanan Registrasi Pemegang Efek $TRUE`,
          summary: `Biro Administrasi Efek menyampaikan laporan kepemilikan saham $TRUE per penutupan periode terkini, memperlihatkan stabilitas porsi pemegang saham pengendali dan peningkatan rasio free float publik.`,
          keyPoints: [
            'Porsi kepemilikan investor publik meningkat mencerminkan likuiditas pasar yang lebih dinamis.',
            'Tidak ada perubahan pengendali utama perseroan.',
            'Pernyataan komitmen kepatuhan tata kelola sesuai regulasi OJK.'
          ],
          source: 'IDX Channel',
          time: '1 jam lalu',
          category: 'Laporan',
          tags: ['TRUE', 'Keterbukaan Informasi', 'BEI'],
          relatedStock: 'TRUE',
          sentiment: 'neutral',
          image: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=400',
          likes: 42,
          comments: 6,
          shares: 3,
          url: 'https://www.idxchannel.com'
        }
      ];
    }

    return [
      {
        id: `news_${baseSym}_1`,
        title: `Aliran Dana Asing Masuk Agresif ke $${baseSym}, Sentimen Pertumbuhan Kinerja Solid`,
        summary: `Saham $${baseSym} diperdagangkan aktif di pasar reguler dengan transaksi institusi mendominasi. Analis mempertahankan outlook positif didukung efisiensi operasional dan katalis fundamental.`,
        keyPoints: [
          `Volume perdagangan harian $${baseSym} di atas rata-rata 20 hari.`,
          'Net buy foreign investor mencatatkan tren inflow berkelanjutan.',
          'Konsensus analis merekomendasikan Overweight dengan potensi apresiasi harga.'
        ],
        source: 'CNBC Indonesia',
        time: 'Baru saja',
        category: 'Kinerja Emiten',
        tags: [baseSym, 'IHSG', 'Foreign Flow'],
        relatedStock: baseSym,
        sentiment: 'bullish',
        image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&q=80&w=400',
        likes: 110,
        comments: 24,
        shares: 15,
        url: 'https://www.cnbcindonesia.com/market'
      },
      {
        id: `news_${baseSym}_2`,
        title: `Kinerja Kuartalan $${baseSym} Diproyeksikan Melampaui Estimasi Konsensus Pasar`,
        summary: `Laporan riset sekuritas mencatat katalis pertumbuhan pendapatan $${baseSym} terdorong oleh diversifikasi lini bisnis baru dan manajemen margin laba yang disiplin.`,
        keyPoints: [
          'Pertumbuhan laba bersih diprediksi berada di kisaran 12-18% YoY.',
          'Rasio profitabilitas ROE dan ROA terjaga di atas rata-rata industri.',
          'Peluang pembagian dividen interim menarik bagi pemegang saham.'
        ],
        source: 'Bisnis.com',
        time: '18 menit lalu',
        category: 'Riset',
        tags: [baseSym, 'Dividen', 'Riset Analis'],
        relatedStock: baseSym,
        sentiment: 'bullish',
        image: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=400',
        likes: 78,
        comments: 14,
        shares: 8,
        url: 'https://www.bisnis.com/market'
      }
    ];
  };

  // Fetch real-time news from API
  const fetchNews = async () => {
    try {
      const res = await fetch(`/api/news?symbol=${symbol}&refresh=true`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.news) && json.news.length > 0) {
          // Merge API news with fallback emiten news so symbol-specific items are at the top
          const fallbacks = getFallbackNews(displaySymbol);
          const existingIds = new Set(fallbacks.map(f => f.id));
          const combined = [
            ...fallbacks,
            ...json.news.filter((item: NewsItem) => !existingIds.has(item.id))
          ];
          setNewsList(combined);
          setLastRefreshed('Baru saja');
          setLoading(false);
          return;
        }
      }
    } catch (e) {
      console.warn('News fetch fallback:', e);
    }

    setNewsList(getFallbackNews(displaySymbol));
    setLoading(false);
  };

  useEffect(() => {
    fetchNews();
    const interval = setInterval(fetchNews, 10000); // 10s auto update
    return () => clearInterval(interval);
  }, [symbol, displaySymbol]);

  // Handle like toggle
  const toggleLike = (id: string | number) => {
    setLikedIds(prev => ({ ...prev, [id]: !prev[id] }));
    setNewsList(prev => prev.map(n => {
      if (n.id === id) {
        return { ...n, likes: (likedIds[id] ? n.likes - 1 : n.likes + 1) };
      }
      return n;
    }));
  };

  // Handle share
  const handleShare = (news: NewsItem, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText?.(news.url || window.location.href);
    setCopiedId(news.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter news according to chips and search query
  const filteredNews = newsList.filter(news => {
    // Search query filter
    if (streamSearch) {
      const q = streamSearch.toLowerCase();
      const matchTitle = news.title.toLowerCase().includes(q);
      const matchSummary = news.summary.toLowerCase().includes(q);
      const matchTag = news.tags?.some(t => t.toLowerCase().includes(q));
      if (!matchTitle && !matchSummary && !matchTag) return false;
    }

    // Sub-filter tabs
    if (streamFilter === 'Berita') {
      return news.category?.toLowerCase().includes('berita') || news.category?.toLowerCase().includes('emiten') || news.category?.toLowerCase().includes('pasar');
    }
    if (streamFilter === 'Laporan') {
      return news.category?.toLowerCase().includes('laporan') || news.title.toLowerCase().includes('laporan') || news.title.toLowerCase().includes('keterbukaan');
    }
    if (streamFilter === 'Riset') {
      return news.category?.toLowerCase().includes('riset') || news.title.toLowerCase().includes('analis') || news.title.toLowerCase().includes('konsensus');
    }
    if (streamFilter === 'Ide' || streamFilter === 'Prediksi') {
      return news.tags?.some(t => t.toLowerCase().includes('scalping') || t.toLowerCase().includes('radar')) || news.sentiment === 'bullish';
    }

    return true;
  });

  return (
    <div className="pb-24 bg-white">
      {/* LIVE NEWS TICKER BANNER */}
      <div className="px-4 py-2 bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border-b border-emerald-100/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00AA5B] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00AA5B]" />
          </span>
          <span className="text-[10.5px] font-extrabold text-[#008040] uppercase tracking-wider">
            BERITA REAL-TIME & KETERBUKAAN IDX
          </span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-gray-500 font-medium">
          <Clock className="w-3 h-3 text-[#00AA5B]" />
          <span>{lastRefreshed}</span>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="px-4 pt-2 pb-1">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
          <Search className="w-4 h-4 text-gray-400" />
          <input 
            type="text"
            value={streamSearch}
            onChange={(e) => setStreamSearch(e.target.value)}
            placeholder={`Cari Berita & Keterbukaan ${displaySymbol}...`}
            className="w-full bg-transparent text-xs text-gray-800 outline-none placeholder:text-gray-400 font-medium"
          />
          {streamSearch && (
            <button 
              onClick={() => setStreamSearch('')}
              className="text-[10px] text-gray-400 hover:text-gray-600 font-bold"
            >
              Hapus
            </button>
          )}
        </div>
      </div>

      {/* NEWS CARDS LIST */}
      {loading ? (
        <div className="p-8 text-center text-gray-400 text-xs">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#00AA5B]" />
          <span>Memuat berita pasar modal teraktual...</span>
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="p-8 text-center text-gray-400 text-xs">
          <span>Tidak ada berita yang cocok dengan filter saat ini.</span>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {filteredNews.map((news) => {
            const isLiked = likedIds[news.id];
            const isBookmarked = bookmarkedIds[news.id];
            const isBullish = news.sentiment === 'bullish';
            const isBearish = news.sentiment === 'bearish';

            return (
              <article 
                key={news.id}
                onClick={() => setSelectedNews(news)}
                className="p-4 hover:bg-gray-50/70 transition-colors cursor-pointer"
              >
                {/* Meta Header */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Source pill */}
                    <span className="text-[11px] font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                      {news.source}
                    </span>
                    {/* Category pill */}
                    {news.category && (
                      <span className="text-[10px] font-semibold text-[#008040] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/50">
                        {news.category}
                      </span>
                    )}
                    {/* Sentiment pill */}
                    <span className={cn(
                      "text-[10px] font-extrabold px-1.5 py-0.5 rounded flex items-center gap-1",
                      isBullish ? "bg-emerald-50 text-[#00AA5B]" :
                      isBearish ? "bg-rose-50 text-rose-600" : "bg-gray-100 text-gray-600"
                    )}>
                      {isBullish ? <TrendingUp className="w-3 h-3" /> : isBearish ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                      {isBullish ? 'BULLISH' : isBearish ? 'BEARISH' : 'NETRAL'}
                    </span>
                  </div>

                  <span className="text-[11px] text-gray-400 font-normal shrink-0">
                    {news.time}
                  </span>
                </div>

                {/* News Title */}
                <h3 className="text-[14.5px] font-extrabold text-gray-900 leading-snug hover:text-[#00AA5B] transition-colors mb-1.5">
                  {news.title}
                </h3>

                {/* Summary */}
                <p className="text-[12.5px] text-gray-600 leading-relaxed line-clamp-2 mb-2 font-normal">
                  {news.summary}
                </p>

                {/* Tags */}
                {news.tags && news.tags.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
                    {news.tags.map((tag) => (
                      <span 
                        key={tag}
                        className={cn(
                          "text-[10.5px] font-semibold px-2 py-0.5 rounded-full transition-colors",
                          tag.toUpperCase() === displaySymbol.toUpperCase() 
                            ? "bg-[#00AA5B] text-white" 
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        )}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Action / Engagement Footer */}
                <div className="flex items-center justify-between pt-1 text-gray-400 text-xs">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(news.id);
                      }}
                      className={cn(
                        "flex items-center gap-1 transition-colors cursor-pointer",
                        isLiked ? "text-[#00AA5B] font-bold" : "hover:text-gray-700"
                      )}
                    >
                      <ThumbsUp className={cn("w-3.5 h-3.5", isLiked && "fill-[#00AA5B]")} />
                      <span className="text-[11px]">{news.likes}</span>
                    </button>

                    <button 
                      onClick={(e) => handleShare(news, e)}
                      className="flex items-center gap-1 hover:text-gray-700 transition-colors cursor-pointer"
                      title="Bagikan"
                    >
                      {copiedId === news.id ? (
                        <span className="text-[10.5px] text-[#00AA5B] font-bold">Tersalin!</span>
                      ) : (
                        <Share2 className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setBookmarkedIds(prev => ({ ...prev, [news.id]: !prev[news.id] }));
                      }}
                      className={cn(
                        "hover:text-gray-700 transition-colors cursor-pointer",
                        isBookmarked ? "text-[#00AA5B]" : ""
                      )}
                      title="Simpan"
                    >
                      <Bookmark className={cn("w-3.5 h-3.5", isBookmarked && "fill-[#00AA5B]")} />
                    </button>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-[#00AA5B] font-bold hover:underline">
                    <span>Baca Lengkap</span>
                    <ChevronRight className="w-3 h-3" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* READ FULL ARTICLE MODAL */}
      <NewsReaderModal 
        news={selectedNews} 
        onClose={() => setSelectedNews(null)} 
        isLiked={selectedNews ? likedIds[selectedNews.id] : false}
        onToggleLike={toggleLike}
      />
    </div>
  );
};
