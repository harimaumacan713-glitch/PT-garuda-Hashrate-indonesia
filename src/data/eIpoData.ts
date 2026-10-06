// DATA E-IPO (INITIAL PUBLIC OFFERING) - BURSA EFEK INDONESIA (IDX)
// Structured with realistic prospectus data, order mechanism, and official branding

export interface EIPOCandidate {
  id: string;
  ticker: string;
  name: string;
  sector: string;
  subSector?: string;
  lineOfBusiness?: string;
  address?: string;
  website?: string;
  syariah?: boolean;
  isSuspended?: boolean;
  suspensionNotice?: string;
  status: 'Book Building' | 'Offering' | 'Allotment' | 'Closed';
  statusPhaseText?: string; // e.g. "Penawaran Awal"
  statusColor: string;
  priceRange: string;
  minPrice: number;
  maxPrice: number;
  finalPrice?: number;
  lotSize: number; // 100 shares per lot
  bookBuildingPeriod: string;
  offeringPeriod: string;
  allotmentDate: string;
  distributionDate: string;
  listingDate: string;
  totalSharesOffered: string;
  sharesOfferedLot?: string;
  percentageShares: string;
  targetFund: string;
  adminParticipant?: string;
  underwriters: string[];
  warrantBonus?: string;
  description: string;
  descriptionParagraphs?: string[];
  useOfFunds: { purpose: string; percentage: string }[];
  financialHighlights: {
    revenue: string;
    netProfit: string;
    totalAssets: string;
    totalEquity: string;
    peRatio: string;
    pbvRatio: string;
  };
  logo: string;
}

const svgDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim().replace(/\n\s*/g, ''))}`;

// 1. SWAP Official Style Logo (Matching green leaf / swirl in user screenshot)
export const LOGO_SWAP_EIPO = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <circle cx="50" cy="50" r="48" fill="#F4FBF7" stroke="#E2F5EA" stroke-width="2"/>
  <!-- SWAP iconic double lime/emerald swirl leaf icon -->
  <g transform="translate(50, 50)">
    <!-- Left Leaf / Swirl -->
    <path d="M-6 -30 C-22 -14, -22 18, -6 32 C-2 35, 2 34, 1 28 C0 15, -4 -5, 2 -22 C4 -28, -2 -32, -6 -30 Z" fill="#84CC16"/>
    <!-- Right Leaf / Swirl -->
    <path d="M6 30 C22 14, 22 -18, 6 -32 C2 -35, -2 -34, -1 -28 C0 -15, 4 5, -2 22 C-4 28, 2 32, 6 30 Z" fill="#22C55E"/>
    <!-- Center white energy spark -->
    <circle cx="0" cy="0" r="4" fill="#FFFFFF"/>
  </g>
</svg>
`);

// 2. DAAZ Logo
export const LOGO_DAAZ_EIPO = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <circle cx="50" cy="50" r="48" fill="#1E293B"/>
  <text x="50" y="58" fill="#F59E0B" font-family="'Helvetica Neue', Arial, sans-serif" font-size="21" font-weight="900" text-anchor="middle" letter-spacing="1">DAAZ</text>
  <circle cx="50" cy="74" r="3" fill="#10B981"/>
</svg>
`);

// 3. BOAT Logo
export const LOGO_BOAT_EIPO = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <circle cx="50" cy="50" r="48" fill="#0284C7"/>
  <path d="M25 56 L50 68 L75 56 L68 74 L32 74 Z" fill="#FFFFFF"/>
  <polygon points="50,22 50,50 32,50" fill="#E0F2FE"/>
  <polygon points="53,28 53,50 68,50" fill="#FFFFFF"/>
</svg>
`);

// 4. AADI (Adaro Andalan Indonesia) Logo
export const LOGO_AADI_EIPO = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <circle cx="50" cy="50" r="48" fill="#005A36"/>
  <text x="50" y="58" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="20" font-weight="900" text-anchor="middle" letter-spacing="1">AADI</text>
  <rect x="30" y="66" width="40" height="3.5" rx="1.5" fill="#EAB308"/>
</svg>
`);

export const EIPO_DATA: EIPOCandidate[] = [
  {
    id: 'eipo-swap',
    ticker: 'SWAP',
    name: 'PT Swayasa Prakarsa Tbk',
    sector: 'Kesehatan',
    subSector: 'Jasa & Peralatan Kesehatan',
    lineOfBusiness: 'Manufaktur Produk Kesehatan Berbasis Riset',
    address: 'Padukuhan Babadan, Desa/Kalurahan Purwomartani, Kec. Kalasan, Kab. Sleman, DI Yogyakarta Kode Pos: 55571.',
    website: 'https://www.swayasaprakarsa.com',
    syariah: true,
    isSuspended: true,
    suspensionNotice: 'SAHAM SWAP DI-SUSPEND / DIBEKUKAN SEMENTARA (BANNED OLEH BEI)',
    status: 'Book Building',
    statusPhaseText: 'Penawaran Awal',
    statusColor: 'bg-emerald-50 text-[#00AA5B] border-emerald-200',
    priceRange: 'Rp130 - Rp140',
    minPrice: 130,
    maxPrice: 140,
    lotSize: 100,
    bookBuildingPeriod: '24 Aug - 27 Aug',
    offeringPeriod: '02 Sep - 08 Sep',
    allotmentDate: '08 Sep 2026',
    distributionDate: '09 Sep 2026',
    listingDate: '10 Sep 2026',
    totalSharesOffered: '323.000.000 Lembar',
    sharesOfferedLot: '3,230,000 Lot',
    percentageShares: '30.3%',
    targetFund: 'Rp 41,99 Miliar - Rp 45,22 Miliar',
    adminParticipant: 'AD - SUKADANA PRIMA SEKURITAS',
    underwriters: ['AD - SUKADANA PRIMA SEKURITAS'],
    description: 'Perseroan didirikan berdasarkan Akta Pendirian Perseroan Terbatas PT Swayasa Prakarsa No. 09 tanggal 12 Januari 2012 dan mulai berjalan secara komersial pada tahun 2014. Perseroan didirikan sebagai motor komersialisasi hasil riset Universitas Gadjah Mada (UGM), sekaligus sebagai bagian dari upaya dalam rangka mendukung hilirisasi dan komersialisasi hasil riset serta inovasi untuk ditransformasikan menjadi produk industri yang kompetitif.',
    descriptionParagraphs: [
      'Perseroan didirikan berdasarkan Akta Pendirian Perseroan Terbatas PT Swayasa Prakarsa No. 09 tanggal 12 Januari 2012 dan mulai berjalan secara komersial pada tahun 2014. Perseroan didirikan sebagai motor komersialisasi hasil riset Universitas Gadjah Mada (UGM), sekaligus sebagai bagian dari upaya dalam rangka mendukung hilirisasi dan komersialisasi hasil riset serta inovasi untuk ditransformasikan menjadi produk industri yang kompetitif.',
      'Kegiatan usaha Perseroan yang saat ini telah benar-benar dijalankan adalah bergerak dalam bidang industri manufaktur produk kesehatan berbasis riset. Pengembangan usaha Perseroan dilakukan secara bertahap melalui pembentukan beberapa unit usaha strategis. Pengembangan tersebut diawali dengan Unit Gama Herbal Indonesia yang menjalankan kegiatan produksi produk herbal. Selanjutnya, pada tahun 2017, Perseroan memperluas kegiatan usahanya melalui Unit Gamafood yang menjalankan kegiatan produksi makanan kesehatan. Kemudian, pada tahun 2022, Perseroan mendirikan Unit Distribusi IMEDEV untuk mendukung kegiatan distribusi dan memperkuat rantai nilai usaha Perseroan.'
    ],
    useOfFunds: [
      { purpose: 'Pembangunan fasilitas produksi manufaktur kesehatan herbal & alat kesehatan', percentage: '60%' },
      { purpose: 'Riset klinis & inovasi produk kesehatan berbasis riset UGM', percentage: '25%' },
      { purpose: 'Modal kerja operasional & perluasan jaringan distribusi IMEDEV', percentage: '15%' }
    ],
    financialHighlights: {
      revenue: 'Rp 84,2 Miliar',
      netProfit: 'Rp 11,4 Miliar',
      totalAssets: 'Rp 145,8 Miliar',
      totalEquity: 'Rp 98,2 Miliar',
      peRatio: '14.2x - 15.3x',
      pbvRatio: '1.4x - 1.6x'
    },
    logo: LOGO_SWAP_EIPO
  },
  {
    id: 'eipo-daaz',
    ticker: 'DAAZ',
    name: 'PT Daaz Bara Lestari Tbk',
    sector: 'Energi, Komoditas & Logistik Pertambangan',
    subSector: 'Perdagangan Besar Bahan Bakar Padat',
    lineOfBusiness: 'Perdagangan Komoditas & Logistik Maritim',
    address: 'Menara Sudirman Lt. 18, Jl. Jend. Sudirman Kav. 60, Jakarta Selatan 12190',
    website: 'https://www.daazbara.com',
    syariah: true,
    isSuspended: false,
    status: 'Book Building',
    statusPhaseText: 'Penawaran Awal',
    statusColor: 'bg-amber-50 text-amber-700 border-amber-200',
    priceRange: 'Rp 835 - Rp 900',
    minPrice: 835,
    maxPrice: 900,
    lotSize: 100,
    bookBuildingPeriod: '18 Agu - 27 Agu',
    offeringPeriod: '02 Sep - 06 Sep',
    allotmentDate: '08 Sep 2026',
    distributionDate: '09 Sep 2026',
    listingDate: '10 Sep 2026',
    totalSharesOffered: '650.000.000 Lembar',
    sharesOfferedLot: '6,500,000 Lot',
    percentageShares: '18.5%',
    targetFund: 'Rp 542 Miliar - Rp 585 Miliar',
    adminParticipant: 'HP - HENAN PUTIHRAI SEKURITAS',
    underwriters: ['PT Henan Putihrai Sekuritas (HP)', 'PT Ciptadana Sekuritas Asia (KI)'],
    warrantBonus: '5 : 2 (Setiap 5 saham baru berhak 2 Waran Seri I)',
    description: 'PT Daaz Bara Lestari Tbk bergerak di bidang perdagangan komoditas bijih nikel, batu bara, serta penyediaan armada logistik kapal tongkang dan jasa pertambangan terintegrasi.',
    descriptionParagraphs: [
      'PT Daaz Bara Lestari Tbk didirikan dengan visi menjadi pemimpin perdagangan komoditas mineral dan energi yang handal di kawasan Asia Tenggara.',
      'Perseroan mengoperasikan rantai pasok terintegrasi dari tambang, pengangkutan jalur laut (tug & barge), hingga pengiriman ke smelter dan PLTU nasional.'
    ],
    useOfFunds: [
      { purpose: 'Pembelian armada kapal tugboat & barge pengangkut nikel', percentage: '55%' },
      { purpose: 'Modal kerja pengadaan pasokan bijih nikel kadar tinggi', percentage: '35%' },
      { purpose: 'Pengembangan dermaga jetty di Sulawesi Tenggara', percentage: '10%' }
    ],
    financialHighlights: {
      revenue: 'Rp 4,21 Triliun (+44% YoY)',
      netProfit: 'Rp 286 Miliar',
      totalAssets: 'Rp 3,12 Triliun',
      totalEquity: 'Rp 1,45 Triliun',
      peRatio: '7.8x - 8.4x',
      pbvRatio: '1.5x - 1.7x'
    },
    logo: LOGO_DAAZ_EIPO
  },
  {
    id: 'eipo-boat',
    ticker: 'BOAT',
    name: 'PT Newport Marine Services Tbk',
    sector: 'Pelayaran & Jasa Penunjang Lepas Pantai',
    subSector: 'Angkutan Laut Domestik & Lepas Pantai',
    lineOfBusiness: 'Jasa Kapal Penunjang Operasi Migas Lepas Pantai',
    address: 'Plaza Simatupang Lt. 9, Jl. TB Simatupang Kav. IS-1, Jakarta Selatan 12310',
    website: 'https://www.newportmarine.co.id',
    syariah: true,
    isSuspended: false,
    status: 'Offering',
    statusPhaseText: 'Penawaran Umum',
    statusColor: 'bg-blue-50 text-blue-700 border-blue-200',
    priceRange: 'Rp 100 (Final Price)',
    minPrice: 100,
    maxPrice: 100,
    finalPrice: 100,
    lotSize: 100,
    bookBuildingPeriod: '10 Agu - 16 Agu',
    offeringPeriod: '25 Agu - 31 Agu',
    allotmentDate: '02 Sep 2026',
    distributionDate: '03 Sep 2026',
    listingDate: '04 Sep 2026',
    totalSharesOffered: '1.000.499.900 Lembar',
    sharesOfferedLot: '10,004,999 Lot',
    percentageShares: '28.57%',
    targetFund: 'Rp 100,05 Miliar',
    adminParticipant: 'NI - BNI SEKURITAS',
    underwriters: ['PT BNI Sekuritas (NI)'],
    description: 'PT Newport Marine Services Tbk merupakan penyedia kapal penunjang kegiatan minyak dan gas bumi lepas pantai (Anchor Handling Tug Supply & Crew Boats) dengan rekam jejak operasi di seluruh perairan Indonesia.',
    descriptionParagraphs: [
      'PT Newport Marine Services Tbk didirikan untuk menyediakan solusi armada maritim berkualitas tinggi bagi kontraktor kontrak kerja sama (KKKS) minyak dan gas bumi di Indonesia.',
      'Armada perseroan telah mengantongi standar keselamatan maritim internasional dan beroperasi penuh mendukung pengeboran lepas pantai.'
    ],
    useOfFunds: [
      { purpose: 'Pelunasan sebagian pinjaman perbankan untuk efisiensi bunga', percentage: '70%' },
      { purpose: 'Modal kerja pemeliharaan berkala (docking) armada kapal', percentage: '30%' }
    ],
    financialHighlights: {
      revenue: 'Rp 178 Miliar',
      netProfit: 'Rp 24 Miliar',
      totalAssets: 'Rp 492 Miliar',
      totalEquity: 'Rp 220 Miliar',
      peRatio: '14.5x',
      pbvRatio: '1.6x'
    },
    logo: LOGO_BOAT_EIPO
  },
  {
    id: 'eipo-aadi',
    ticker: 'AADI',
    name: 'PT Adaro Andalan Indonesia Tbk',
    sector: 'Energi & Pertambangan Batu Bara Terbesar',
    subSector: 'Pertambangan Batu Bara',
    lineOfBusiness: 'Pertambangan & Logistik Batu Bara Berkelanjutan',
    address: 'Menara Karya Lt. 23, Jl. H.R. Rasuna Said Blok X-5 Kav. 1-2, Jakarta Selatan 12950',
    website: 'https://www.adaroandalan.com',
    syariah: false,
    isSuspended: false,
    status: 'Closed',
    statusPhaseText: 'Tercatat di BEI',
    statusColor: 'bg-gray-100 text-gray-600 border-gray-200',
    priceRange: 'Rp 5.550 (Listing)',
    minPrice: 5550,
    maxPrice: 5550,
    finalPrice: 5550,
    lotSize: 100,
    bookBuildingPeriod: 'Selesai',
    offeringPeriod: 'Selesai',
    allotmentDate: 'Selesai',
    distributionDate: 'Selesai',
    listingDate: 'Tercatat di BEI',
    totalSharesOffered: '778.689.200 Lembar',
    sharesOfferedLot: '7,786,892 Lot',
    percentageShares: '10.00%',
    targetFund: 'Rp 4,32 Triliun',
    adminParticipant: 'LG - TRIMEGAH SEKURITAS INDONESIA TBK',
    underwriters: ['PT Trimegah Sekuritas Indonesia Tbk (LG)'],
    description: 'Spin-off bisnis batu bara termal Grup Adaro yang memegang konsesi tambang batubara bermutu tinggi dengan cash cost terendah dan dividen yield tinggi.',
    descriptionParagraphs: [
      'PT Adaro Andalan Indonesia Tbk merupakan entitas strategis Grup Adaro yang mengelola aset pertambangan batu bara termal kelas dunia dan infrastruktur energi terintegrasi.',
      'Perseroan fokus pada efisiensi operasional tertinggi dan komitmen ESG dalam transisi energi masa depan.'
    ],
    useOfFunds: [
      { purpose: 'Pengembangan infrastruktur logistik dan jalur rel angkut', percentage: '50%' },
      { purpose: 'Investasi diversifikasi energi bersih terbarukan', percentage: '50%' }
    ],
    financialHighlights: {
      revenue: 'Rp 38,4 Triliun',
      netProfit: 'Rp 14,2 Triliun',
      totalAssets: 'Rp 64,8 Triliun',
      totalEquity: 'Rp 48,1 Triliun',
      peRatio: '4.2x',
      pbvRatio: '1.2x'
    },
    logo: LOGO_AADI_EIPO
  }
];
