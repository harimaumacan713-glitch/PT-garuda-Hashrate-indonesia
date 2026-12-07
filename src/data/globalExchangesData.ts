/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GlobalFinancialHub {
  id: string;
  name: string;
  shortName: string;
  city: string;
  country: string;
  flag: string;
  lat: number;
  lon: number;
  currency: string;
  primaryIndex: string;
  indexCode: string;
  timezoneOffsetHours: number; // UTC offset in hours
  timezoneName: string;
  openHourLocal: number; // e.g. 9 for 09:00
  openMinuteLocal: number;
  closeHourLocal: number; // e.g. 16 for 16:00
  closeMinuteLocal: number;
  closedDaysOfWeek: number[]; // 0 = Sun, 6 = Sat (Standard 0 & 6, Middle East 5 & 6)
  description: string;
}

export const GLOBAL_EXCHANGES: GlobalFinancialHub[] = [
  {
    id: 'IDX',
    name: 'Bursa Efek Indonesia (Indonesia Stock Exchange)',
    shortName: 'IDX Jakarta',
    city: 'Jakarta',
    country: 'Indonesia',
    flag: '🇮🇩',
    lat: -6.223,
    lon: 106.809,
    currency: 'IDR',
    primaryIndex: 'IHSG (Composite Index)',
    indexCode: '^JKSE',
    timezoneOffsetHours: 7,
    timezoneName: 'WIB (UTC+7)',
    openHourLocal: 9,
    openMinuteLocal: 0,
    closeHourLocal: 16,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Pusat pasar modal Republik Indonesia. Menyelenggarakan perdagangan saham, obligasi, sukuk, dan derivatif.'
  },
  {
    id: 'SGX',
    name: 'Singapore Exchange',
    shortName: 'SGX Singapore',
    city: 'Singapore',
    country: 'Singapore',
    flag: '🇸🇬',
    lat: 1.280,
    lon: 103.850,
    currency: 'SGD',
    primaryIndex: 'STI (Straits Times Index)',
    indexCode: '^STI',
    timezoneOffsetHours: 8,
    timezoneName: 'SGT (UTC+8)',
    openHourLocal: 9,
    openMinuteLocal: 0,
    closeHourLocal: 17,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Hub pasar modal terkemuka Asia Tenggara untuk foreign exchange, komoditas, dan sekuritas internasional.'
  },
  {
    id: 'HKEX',
    name: 'Hong Kong Exchanges and Clearing',
    shortName: 'HKEX Hong Kong',
    city: 'Hong Kong',
    country: 'Hong Kong SAR',
    flag: '🇭🇰',
    lat: 22.283,
    lon: 114.158,
    currency: 'HKD',
    primaryIndex: 'Hang Seng Index',
    indexCode: '^HSI',
    timezoneOffsetHours: 8,
    timezoneName: 'HKT (UTC+8)',
    openHourLocal: 9,
    openMinuteLocal: 30,
    closeHourLocal: 16,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Pintu gerbang modal internasional ke daratan Tiongkok dan salah satu bursa dengan kapitalisasi pasar terbesar di dunia.'
  },
  {
    id: 'JPX',
    name: 'Tokyo Stock Exchange (Japan Exchange Group)',
    shortName: 'JPX Tokyo',
    city: 'Tokyo',
    country: 'Japan',
    flag: '🇯🇵',
    lat: 35.682,
    lon: 139.774,
    currency: 'JPY',
    primaryIndex: 'Nikkei 225',
    indexCode: '^N225',
    timezoneOffsetHours: 9,
    timezoneName: 'JST (UTC+9)',
    openHourLocal: 9,
    openMinuteLocal: 0,
    closeHourLocal: 15,
    closeMinuteLocal: 30,
    closedDaysOfWeek: [0, 6],
    description: 'Bursa saham terbesar di Asia Pasifik berdasarkan nilai kapitalisasi pasar domestik.'
  },
  {
    id: 'SSE',
    name: 'Shanghai Stock Exchange',
    shortName: 'SSE Shanghai',
    city: 'Shanghai',
    country: 'China',
    flag: '🇨🇳',
    lat: 31.238,
    lon: 121.506,
    currency: 'CNY',
    primaryIndex: 'SSE Composite Index',
    indexCode: '000001.SS',
    timezoneOffsetHours: 8,
    timezoneName: 'CST (UTC+8)',
    openHourLocal: 9,
    openMinuteLocal: 30,
    closeHourLocal: 15,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Bursa saham utama Tiongkok daratan yang merepresentasikan perusahaan teknologi, energi, dan manufaktur raksasa.'
  },
  {
    id: 'ASX',
    name: 'Australian Securities Exchange',
    shortName: 'ASX Sydney',
    city: 'Sydney',
    country: 'Australia',
    flag: '🇦🇺',
    lat: -33.868,
    lon: 151.209,
    currency: 'AUD',
    primaryIndex: 'S&P/ASX 200',
    indexCode: '^AXJO',
    timezoneOffsetHours: 10,
    timezoneName: 'AEST (UTC+10)',
    openHourLocal: 10,
    openMinuteLocal: 0,
    closeHourLocal: 16,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Pusat kliring dan perdagangan komoditas sumber daya mineral, perbankan, dan ekuitas kawasan Pasifik Selatan.'
  },
  {
    id: 'NSE',
    name: 'National Stock Exchange of India',
    shortName: 'NSE Mumbai',
    city: 'Mumbai',
    country: 'India',
    flag: '🇮🇳',
    lat: 19.065,
    lon: 72.868,
    currency: 'INR',
    primaryIndex: 'NIFTY 50',
    indexCode: '^NSEI',
    timezoneOffsetHours: 5.5,
    timezoneName: 'IST (UTC+5:30)',
    openHourLocal: 9,
    openMinuteLocal: 15,
    closeHourLocal: 15,
    closeMinuteLocal: 30,
    closedDaysOfWeek: [0, 6],
    description: 'Bursa dengan volume perdagangan kontrak derivatif dan options nomor satu di dunia.'
  },
  {
    id: 'LSE',
    name: 'London Stock Exchange',
    shortName: 'LSE London',
    city: 'London',
    country: 'United Kingdom',
    flag: '🇬🇧',
    lat: 51.515,
    lon: -0.099,
    currency: 'GBP',
    primaryIndex: 'FTSE 100',
    indexCode: '^FTSE',
    timezoneOffsetHours: 0,
    timezoneName: 'GMT/BST (UTC+0)',
    openHourLocal: 8,
    openMinuteLocal: 0,
    closeHourLocal: 16,
    closeMinuteLocal: 30,
    closedDaysOfWeek: [0, 6],
    description: 'Pusat keuangan bersejarah dan bursa multinasional terpenting di benua Eropa.'
  },
  {
    id: 'FWB',
    name: 'Deutsche Börse (Frankfurt Stock Exchange)',
    shortName: 'Deutsche Börse',
    city: 'Frankfurt',
    country: 'Germany',
    flag: '🇩🇪',
    lat: 50.115,
    lon: 8.678,
    currency: 'EUR',
    primaryIndex: 'DAX 40',
    indexCode: '^GDAXI',
    timezoneOffsetHours: 1,
    timezoneName: 'CET (UTC+1)',
    openHourLocal: 9,
    openMinuteLocal: 0,
    closeHourLocal: 17,
    closeMinuteLocal: 30,
    closedDaysOfWeek: [0, 6],
    description: 'Jantung ekonomi zona Euro dengan likuiditas institusional tertinggi untuk industri otomotif dan rekayasa presisi.'
  },
  {
    id: 'SIX',
    name: 'SIX Swiss Exchange',
    shortName: 'SIX Zurich',
    city: 'Zurich',
    country: 'Switzerland',
    flag: '🇨🇭',
    lat: 47.373,
    lon: 8.530,
    currency: 'CHF',
    primaryIndex: 'SMI (Swiss Market Index)',
    indexCode: '^SSMI',
    timezoneOffsetHours: 1,
    timezoneName: 'CET (UTC+1)',
    openHourLocal: 9,
    openMinuteLocal: 0,
    closeHourLocal: 17,
    closeMinuteLocal: 30,
    closedDaysOfWeek: [0, 6],
    description: 'Hub perbankan privat dunia, instrumen obligasi global, dan saham farmasi blue-chip.'
  },
  {
    id: 'NYSE',
    name: 'New York Stock Exchange & NASDAQ',
    shortName: 'NYSE / NASDAQ',
    city: 'New York',
    country: 'United States',
    flag: '🇺🇸',
    lat: 40.707,
    lon: -74.009,
    currency: 'USD',
    primaryIndex: 'S&P 500 / NASDAQ 100',
    indexCode: '^GSPC',
    timezoneOffsetHours: -4,
    timezoneName: 'EDT (UTC-4)',
    openHourLocal: 9,
    openMinuteLocal: 30,
    closeHourLocal: 16,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Bursa efek terbesar di planet Bumi berdasarkan total kapitalisasi pasar, mencakup raksasa teknologi dan institusi global.'
  },
  {
    id: 'CME',
    name: 'Chicago Mercantile Exchange',
    shortName: 'CME Chicago',
    city: 'Chicago',
    country: 'United States',
    flag: '🇺🇸',
    lat: 41.879,
    lon: -87.636,
    currency: 'USD',
    primaryIndex: 'CME Global Derivatives',
    indexCode: 'CME',
    timezoneOffsetHours: -5,
    timezoneName: 'CDT (UTC-5)',
    openHourLocal: 17,
    openMinuteLocal: 0,
    closeHourLocal: 16,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [6], // Trades nearly 24h except Saturday
    description: 'Pusat perdagangan derivatif, suku bunga, emas, minyak, dan instrumen lindung nilai moneter terbesar dunia.'
  },
  {
    id: 'TSX',
    name: 'Toronto Stock Exchange',
    shortName: 'TSX Toronto',
    city: 'Toronto',
    country: 'Canada',
    flag: '🇨🇦',
    lat: 43.648,
    lon: -79.381,
    currency: 'CAD',
    primaryIndex: 'S&P/TSX Composite',
    indexCode: '^GSPTSE',
    timezoneOffsetHours: -4,
    timezoneName: 'EDT (UTC-4)',
    openHourLocal: 9,
    openMinuteLocal: 30,
    closeHourLocal: 16,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Bursa utama Amerika Utara untuk sektor pertambangan, energi terbarukan, dan perbankan Kanada.'
  },
  {
    id: 'TADAWUL',
    name: 'Saudi Tadawul Group',
    shortName: 'Tadawul Riyadh',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    flag: '🇸🇦',
    lat: 24.713,
    lon: 46.675,
    currency: 'SAR',
    primaryIndex: 'TASI Index',
    indexCode: '^TASI',
    timezoneOffsetHours: 3,
    timezoneName: 'AST (UTC+3)',
    openHourLocal: 10,
    openMinuteLocal: 0,
    closeHourLocal: 15,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [5, 6], // Middle East weekend: Friday & Saturday
    description: 'Pasar modal terbesar Timur Tengah yang menaungi emiten minyak terbesar dunia (Saudi Aramco).'
  },
  {
    id: 'B3',
    name: 'B3 (Brasil Bolsa Balcão)',
    shortName: 'B3 São Paulo',
    city: 'São Paulo',
    country: 'Brazil',
    flag: '🇧🇷',
    lat: -23.548,
    lon: -46.634,
    currency: 'BRL',
    primaryIndex: 'IBOVESPA',
    indexCode: '^BVSP',
    timezoneOffsetHours: -3,
    timezoneName: 'BRT (UTC-3)',
    openHourLocal: 10,
    openMinuteLocal: 0,
    closeHourLocal: 17,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Bursa efek terbesar di Amerika Latin untuk komoditas pertanian, bijih besi, dan perbankan emerging market.'
  },
  {
    id: 'JSE',
    name: 'Johannesburg Stock Exchange',
    shortName: 'JSE Johannesburg',
    city: 'Johannesburg',
    country: 'South Africa',
    flag: '🇿🇦',
    lat: -26.101,
    lon: 28.056,
    currency: 'ZAR',
    primaryIndex: 'FTSE/JSE Top 40',
    indexCode: '^J200',
    timezoneOffsetHours: 2,
    timezoneName: 'SAST (UTC+2)',
    openHourLocal: 9,
    openMinuteLocal: 0,
    closeHourLocal: 17,
    closeMinuteLocal: 0,
    closedDaysOfWeek: [0, 6],
    description: 'Pintu gerbang investasi modal korporasi dan komoditas platinum/emas di seluruh benua Afrika.'
  }
];

export interface ExchangeSessionStatus {
  isOpen: boolean;
  sessionLabel: string;
  localTimeStr: string;
  statusBadge: 'OPEN' | 'CLOSED' | 'PRE-MARKET';
}

export function getExchangeSessionStatus(hub: GlobalFinancialHub): ExchangeSessionStatus {
  const now = new Date();
  
  // Calculate local time at the exchange
  const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
  const localMs = utcMs + (hub.timezoneOffsetHours * 3600000);
  const localDate = new Date(localMs);

  const dayOfWeek = localDate.getDay();
  const hours = localDate.getHours();
  const minutes = localDate.getMinutes();
  const currentTotalMins = hours * 60 + minutes;

  const openTotalMins = hub.openHourLocal * 60 + hub.openMinuteLocal;
  const closeTotalMins = hub.closeHourLocal * 60 + hub.closeMinuteLocal;

  const isWeekend = hub.closedDaysOfWeek.includes(dayOfWeek);

  const localTimeStr = localDate.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  if (isWeekend) {
    return {
      isOpen: false,
      sessionLabel: 'Libur Akhir Pekan',
      localTimeStr,
      statusBadge: 'CLOSED'
    };
  }

  if (currentTotalMins >= openTotalMins && currentTotalMins < closeTotalMins) {
    return {
      isOpen: true,
      sessionLabel: 'Sesi Reguler Aktif',
      localTimeStr,
      statusBadge: 'OPEN'
    };
  } else if (currentTotalMins >= openTotalMins - 30 && currentTotalMins < openTotalMins) {
    return {
      isOpen: false,
      sessionLabel: 'Sesi Pra-Pembukaan',
      localTimeStr,
      statusBadge: 'PRE-MARKET'
    };
  } else {
    return {
      isOpen: false,
      sessionLabel: 'Pasar Tutup',
      localTimeStr,
      statusBadge: 'CLOSED'
    };
  }
}
