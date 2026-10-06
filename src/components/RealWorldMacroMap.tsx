import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Defensive safeguard for Leaflet: prevent crash when el is undefined or destroyed during transitions
if (typeof window !== 'undefined' && L && L.DomUtil) {
  const originalGetPosition = L.DomUtil.getPosition;
  L.DomUtil.getPosition = function (el: any) {
    if (!el) {
      return new L.Point(0, 0);
    }
    try {
      return el._leaflet_pos || new L.Point(0, 0);
    } catch {
      return new L.Point(0, 0);
    }
  };

  const originalSetPosition = L.DomUtil.setPosition;
  L.DomUtil.setPosition = function (el: any, point: any) {
    if (!el) return;
    try {
      el._leaflet_pos = point;
      if (originalSetPosition) {
        originalSetPosition.call(L.DomUtil, el, point);
      }
    } catch {
      // safe fallback
    }
  };
}
import { 
  Globe, TrendingUp, TrendingDown, RefreshCw, ZoomIn, ZoomOut, 
  Maximize2, Minimize2, Compass, Layers, Shield, Activity, 
  DollarSign, ArrowUpRight, ArrowDownRight, Info, Check, Filter,
  Satellite, Map as MapIcon, Eye
} from 'lucide-react';
import { cn } from '../lib/utils';

export type MapTileStyle = 'DARK' | 'SATELLITE' | 'STREET';
export type MapMetricMode = 'SENTIMENT' | 'INTEREST_RATE' | 'GDP' | 'INFLATION' | 'BONDS' | 'RESERVES';

export interface MacroLocation {
  id: string;
  name: string;
  code: string;
  flag: string;
  lat: number;
  lng: number;
  centralBank: string;
  rate: number;
  rateChange: string;
  gdpYoY: number;
  cpiYoY: number;
  bond10Y: number;
  fxReservesUsd: number; // in Billions USD
  sentimentScore: number; // 0 to 100
  sentimentLabel: 'EXTREME GREED' | 'GREED' | 'NEUTRAL' | 'FEAR' | 'EXTREME FEAR';
  marketStatus: 'BULLISH' | 'MODERATE' | 'CAUTIOUS' | 'BEARISH';
  currency: string;
  fxVsUsd: number;
  fxVsIdr: number;
  keySummary: string;
}

export const REAL_MACRO_LOCATIONS: MacroLocation[] = [
  {
    id: 'ID',
    name: 'Indonesia',
    code: 'IDN',
    flag: '🇮🇩',
    lat: -6.2088,
    lng: 106.8456,
    centralBank: 'Bank Indonesia (BI)',
    rate: 6.00,
    rateChange: '-25 bps (Pemangkasan BI-Rate)',
    gdpYoY: 5.05,
    cpiYoY: 2.12,
    bond10Y: 6.54,
    fxReservesUsd: 150.2,
    sentimentScore: 68,
    sentimentLabel: 'GREED',
    marketStatus: 'BULLISH',
    currency: 'IDR (Rupiah)',
    fxVsUsd: 15465,
    fxVsIdr: 1,
    keySummary: 'Kondisi makro Indonesia sangat kokoh dengan cadangan devisa rekor $150.2 Miliar, inflasi terkendali 2.12%, dan IHSG didukung kuat oleh aliran dana asing.'
  },
  {
    id: 'US',
    name: 'United States',
    code: 'USA',
    flag: '🇺🇸',
    lat: 40.7128,
    lng: -74.0060,
    centralBank: 'Federal Reserve (Fed)',
    rate: 4.75,
    rateChange: '-50 bps (Fed Rate Cut Cycle)',
    gdpYoY: 2.80,
    cpiYoY: 2.45,
    bond10Y: 4.18,
    fxReservesUsd: 242.5,
    sentimentScore: 74,
    sentimentLabel: 'EXTREME GREED',
    marketStatus: 'BULLISH',
    currency: 'USD (US Dollar)',
    fxVsUsd: 1.00,
    fxVsIdr: 15465,
    keySummary: 'Siklus pelonggaran moneter The Fed berlanjut, memicu reli likuiditas di pasar ekuitas global dan emerging markets Asia.'
  },
  {
    id: 'CN',
    name: 'China',
    code: 'CHN',
    flag: '🇨🇳',
    lat: 31.2304,
    lng: 121.4737,
    centralBank: 'People\'s Bank of China (PBOC)',
    rate: 3.35,
    rateChange: '-20 bps (Stimulus Jumbo)',
    gdpYoY: 4.70,
    cpiYoY: 0.60,
    bond10Y: 2.14,
    fxReservesUsd: 3280.0,
    sentimentScore: 76,
    sentimentLabel: 'EXTREME GREED',
    marketStatus: 'BULLISH',
    currency: 'CNY (Yuan)',
    fxVsUsd: 7.02,
    fxVsIdr: 2203,
    keySummary: 'Paket stimulus moneter dan fiskal masif dari Beijing mendongkrak pasar saham Shanghai dan harga komoditas tambang global.'
  },
  {
    id: 'JP',
    name: 'Japan',
    code: 'JPN',
    flag: '🇯🇵',
    lat: 35.6762,
    lng: 139.6503,
    centralBank: 'Bank of Japan (BOJ)',
    rate: 0.25,
    rateChange: '+15 bps (Normalisasi Kebijakan)',
    gdpYoY: 1.20,
    cpiYoY: 2.80,
    bond10Y: 0.86,
    fxReservesUsd: 1235.0,
    sentimentScore: 52,
    sentimentLabel: 'NEUTRAL',
    marketStatus: 'MODERATE',
    currency: 'JPY (Yen)',
    fxVsUsd: 143.50,
    fxVsIdr: 107.8,
    keySummary: 'Normalisasi suku bunga BOJ menstabilkan volatilitas Yen carry trade terhadap pasar negara berkembang.'
  },
  {
    id: 'EU',
    name: 'Eurozone (Germany & EU)',
    code: 'EUR',
    flag: '🇪🇺',
    lat: 50.1109,
    lng: 8.6821,
    centralBank: 'European Central Bank (ECB)',
    rate: 3.50,
    rateChange: '-25 bps (Pemangkasan Bertahap)',
    gdpYoY: 0.60,
    cpiYoY: 2.20,
    bond10Y: 2.22,
    fxReservesUsd: 1180.0,
    sentimentScore: 48,
    sentimentLabel: 'NEUTRAL',
    marketStatus: 'CAUTIOUS',
    currency: 'EUR (Euro)',
    fxVsUsd: 1.114,
    fxVsIdr: 17230,
    keySummary: 'Pelonggaran moneter ECB mengimbangi perlambatan manufaktur industri Jerman.'
  },
  {
    id: 'GB',
    name: 'United Kingdom',
    code: 'GBR',
    flag: '🇬🇧',
    lat: 51.5074,
    lng: -0.1278,
    centralBank: 'Bank of England (BOE)',
    rate: 5.00,
    rateChange: '-25 bps (Pivot Dimulai)',
    gdpYoY: 0.90,
    cpiYoY: 2.20,
    bond10Y: 3.98,
    fxReservesUsd: 185.0,
    sentimentScore: 50,
    sentimentLabel: 'NEUTRAL',
    marketStatus: 'MODERATE',
    currency: 'GBP (British Pound)',
    fxVsUsd: 1.335,
    fxVsIdr: 20650,
    keySummary: 'Poundsterling bertahan stabil didukung inflasi jasa yang melandai.'
  },
  {
    id: 'SG',
    name: 'Singapore',
    code: 'SGP',
    flag: '🇸🇬',
    lat: 1.3521,
    lng: 103.8198,
    centralBank: 'Monetary Authority of Singapore (MAS)',
    rate: 3.25,
    rateChange: 'S$NEER Band Pertahankan',
    gdpYoY: 2.90,
    cpiYoY: 2.40,
    bond10Y: 2.65,
    fxReservesUsd: 382.5,
    sentimentScore: 66,
    sentimentLabel: 'GREED',
    marketStatus: 'BULLISH',
    currency: 'SGD (Singapore Dollar)',
    fxVsUsd: 1.285,
    fxVsIdr: 12035,
    keySummary: 'Sentra keuangan ASEAN dengan arus investasi langsung (FDI) terbesar menuju pasar modal Indonesia.'
  },
  {
    id: 'IN',
    name: 'India',
    code: 'IND',
    flag: '🇮🇳',
    lat: 19.0760,
    lng: 72.8777,
    centralBank: 'Reserve Bank of India (RBI)',
    rate: 6.50,
    rateChange: 'Tahan Suku Bunga (Netral)',
    gdpYoY: 6.70,
    cpiYoY: 3.65,
    bond10Y: 6.78,
    fxReservesUsd: 692.0,
    sentimentScore: 78,
    sentimentLabel: 'EXTREME GREED',
    marketStatus: 'BULLISH',
    currency: 'INR (Indian Rupee)',
    fxVsUsd: 83.75,
    fxVsIdr: 184.6,
    keySummary: 'Pertumbuhan ekonomi tercepat di antara negara G20, pendorong utama permintaan ekspor batubara dan CPO Indonesia.'
  },
  {
    id: 'SA',
    name: 'Saudi Arabia',
    code: 'SAU',
    flag: '🇸🇦',
    lat: 24.7136,
    lng: 46.6753,
    centralBank: 'Saudi Central Bank (SAMA)',
    rate: 5.50,
    rateChange: '-50 bps (Tied to Fed Cut)',
    gdpYoY: 2.60,
    cpiYoY: 1.60,
    bond10Y: 4.45,
    fxReservesUsd: 460.0,
    sentimentScore: 58,
    sentimentLabel: 'GREED',
    marketStatus: 'MODERATE',
    currency: 'SAR (Riyal)',
    fxVsUsd: 3.75,
    fxVsIdr: 4124,
    keySummary: 'Kebijakan kuota minyak OPEC+ dan diversifikasi aset Vision 2030 menopang likuiditas kawasan Timur Tengah.'
  },
  {
    id: 'AU',
    name: 'Australia',
    code: 'AUS',
    flag: '🇦🇺',
    lat: -33.8688,
    lng: 151.2093,
    centralBank: 'Reserve Bank of Australia (RBA)',
    rate: 4.35,
    rateChange: 'Holding Suku Bunga',
    gdpYoY: 1.50,
    cpiYoY: 3.80,
    bond10Y: 4.12,
    fxReservesUsd: 64.0,
    sentimentScore: 52,
    sentimentLabel: 'NEUTRAL',
    marketStatus: 'MODERATE',
    currency: 'AUD (Australian Dollar)',
    fxVsUsd: 0.688,
    fxVsIdr: 10640,
    keySummary: 'Pasar komoditas bijih besi dan gas alam cair Australia bergerak seirama dengan siklus pertumbuhan Asia Pasifik.'
  },
  {
    id: 'CH',
    name: 'Switzerland',
    code: 'CHE',
    flag: '🇨🇭',
    lat: 47.3769,
    lng: 8.5417,
    centralBank: 'Swiss National Bank (SNB)',
    rate: 1.00,
    rateChange: '-25 bps (Suku Bunga Rendah)',
    gdpYoY: 1.80,
    cpiYoY: 1.10,
    bond10Y: 0.42,
    fxReservesUsd: 885.0,
    sentimentScore: 55,
    sentimentLabel: 'NEUTRAL',
    marketStatus: 'MODERATE',
    currency: 'CHF (Swiss Franc)',
    fxVsUsd: 0.845,
    fxVsIdr: 18300,
    keySummary: 'Aset safe haven paling likuid di dunia di tengah ketidakpastian geopolitik global.'
  },
  {
    id: 'BR',
    name: 'Brazil',
    code: 'BRA',
    flag: '🇧🇷',
    lat: -23.5505,
    lng: -46.6333,
    centralBank: 'Banco Central do Brasil (BCB)',
    rate: 10.75,
    rateChange: '+25 bps (Kenaikan Selic)',
    gdpYoY: 3.30,
    cpiYoY: 4.24,
    bond10Y: 12.15,
    fxReservesUsd: 360.0,
    sentimentScore: 56,
    sentimentLabel: 'GREED',
    marketStatus: 'MODERATE',
    currency: 'BRL (Brazilian Real)',
    fxVsUsd: 5.45,
    fxVsIdr: 2835,
    keySummary: 'Suku bunga riil tinggi di kelas obligasi pasar berkembang dengan surplus perdagangan pertanian yang kuat.'
  }
];

interface RealWorldMacroMapProps {
  className?: string;
  onSelectCountry?: (loc: MacroLocation) => void;
}

export function RealWorldMacroMap({ className, onSelectCountry }: RealWorldMacroMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  const [tileStyle, setTileStyle] = useState<MapTileStyle>('DARK');
  const [metricMode, setMetricMode] = useState<MapMetricMode>('SENTIMENT');
  const [selectedCountryId, setSelectedCountryId] = useState<string>('ID');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Selected Country Object
  const selectedLocation = useMemo(() => {
    return REAL_MACRO_LOCATIONS.find(l => l.id === selectedCountryId) || REAL_MACRO_LOCATIONS[0];
  }, [selectedCountryId]);

  // Format metric value text on marker
  const getMarkerBadgeText = (loc: MacroLocation) => {
    switch (metricMode) {
      case 'SENTIMENT':
        return `${loc.sentimentScore} (${loc.sentimentLabel.slice(0, 5)})`;
      case 'INTEREST_RATE':
        return `${loc.rate.toFixed(2)}%`;
      case 'GDP':
        return `+${loc.gdpYoY.toFixed(1)}%`;
      case 'INFLATION':
        return `${loc.cpiYoY.toFixed(2)}%`;
      case 'BONDS':
        return `${loc.bond10Y.toFixed(2)}%`;
      case 'RESERVES':
        return `$${loc.fxReservesUsd >= 1000 ? `${(loc.fxReservesUsd / 1000).toFixed(1)}T` : `${loc.fxReservesUsd}B`}`;
    }
  };

  const getMarkerColor = (loc: MacroLocation) => {
    switch (metricMode) {
      case 'SENTIMENT':
        if (loc.sentimentScore >= 70) return '#00E676';
        if (loc.sentimentScore >= 55) return '#38BDF8';
        if (loc.sentimentScore >= 45) return '#F59E0B';
        return '#EF4444';
      case 'INTEREST_RATE':
        if (loc.rate >= 8) return '#EF4444';
        if (loc.rate >= 5) return '#F59E0B';
        if (loc.rate >= 3) return '#38BDF8';
        return '#00E676';
      case 'GDP':
        if (loc.gdpYoY >= 4) return '#00E676';
        if (loc.gdpYoY >= 2) return '#38BDF8';
        return '#F59E0B';
      case 'INFLATION':
        if (loc.cpiYoY <= 2.5) return '#00E676';
        if (loc.cpiYoY <= 3.5) return '#F59E0B';
        return '#EF4444';
      case 'BONDS':
        if (loc.bond10Y >= 6) return '#F59E0B';
        return '#38BDF8';
      case 'RESERVES':
        return loc.fxReservesUsd >= 1000 ? '#00E676' : '#38BDF8';
    }
  };

  // Switch Tile Layer: CartoDB Dark vs Real Esri Satellite Imagery vs OpenStreetMap
  const updateTileLayer = (style: MapTileStyle) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    let url = '';
    let attribution = '';
    let maxZoom = 19;
    let subdomains = 'abcd';

    if (style === 'SATELLITE') {
      // Real Esri World Imagery (Real High-Res Satellite Photos of Earth)
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = '&copy; Esri, Maxar, Earthstar Geographics';
      subdomains = '';
    } else if (style === 'STREET') {
      // OpenStreetMap Real Streets & Borders
      url = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
      attribution = '&copy; OpenStreetMap contributors';
      subdomains = 'abc';
    } else {
      // CartoDB Dark Matter (Bloomberg Terminal Dark Theme Real Map)
      url = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
      attribution = '&copy; OpenStreetMap &copy; CARTO';
      subdomains = 'abcd';
    }

    const layer = L.tileLayer(url, {
      subdomains,
      maxZoom,
      attribution
    }).addTo(map);

    tileLayerRef.current = layer;
    setTileStyle(style);
  };

  // Initialize Real Leaflet Map with Real Geodata
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    let isMounted = true;
    let timer1: any = null;
    let timer2: any = null;

    let map: L.Map | null = null;
    try {
      // Real world map centered on Indonesia and Asia-Pacific
      map = L.map(mapContainerRef.current, {
        center: [-2.0, 115.0],
        zoom: 3,
        minZoom: 2,
        maxZoom: 10,
        zoomControl: false,
        attributionControl: false
      });

      // Default to CartoDB Dark Matter Real World Map
      const initialLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
        maxZoom: 19
      }).addTo(map);

      tileLayerRef.current = initialLayer;
      mapInstanceRef.current = map;

      // Force Leaflet to compute container size cleanly after mount
      timer1 = setTimeout(() => {
        if (isMounted && mapInstanceRef.current && mapContainerRef.current) {
          try {
            mapInstanceRef.current.invalidateSize();
          } catch {}
        }
      }, 150);

      timer2 = setTimeout(() => {
        if (isMounted && mapInstanceRef.current && mapContainerRef.current) {
          try {
            mapInstanceRef.current.invalidateSize();
          } catch {}
        }
      }, 600);
    } catch (initErr) {
      console.warn('[RealWorldMacroMap] Leaflet map initialization notice:', initErr);
    }

    return () => {
      isMounted = false;
      clearTimeout(timer1);
      clearTimeout(timer2);
      if (map) {
        try {
          map.stop();
          markersRef.current.forEach(m => {
            try { m.remove(); } catch {}
          });
          markersRef.current = [];
          map.remove();
        } catch (cleanupErr) {
          console.warn('[RealWorldMacroMap] Leaflet cleanup notice:', cleanupErr);
        }
      }
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Update Markers whenever metricMode or selectedCountryId changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapContainerRef.current) return;

    let isMounted = true;

    // Clear existing markers
    markersRef.current.forEach(m => {
      try {
        m.remove();
      } catch {}
    });
    markersRef.current = [];

    // Add each country's glowing interactive marker
    REAL_MACRO_LOCATIONS.forEach(loc => {
      if (!isMounted || !mapInstanceRef.current) return;

      const isSelected = loc.id === selectedCountryId;
      const color = getMarkerColor(loc);
      const badgeText = getMarkerBadgeText(loc);

      // Custom HTML Marker matching Bloomberg Terminal aesthetic
      const customIcon = L.divIcon({
        className: 'custom-bloomberg-marker',
        html: `
          <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer; transform: translate(-50%, -50%);">
            <!-- Pulsing outer ring -->
            <div style="
              position: absolute; 
              top: 50%; 
              left: 50%; 
              transform: translate(-50%, -50%); 
              width: ${isSelected ? '38px' : '26px'}; 
              height: ${isSelected ? '38px' : '26px'}; 
              border-radius: 50%; 
              background-color: ${color}; 
              opacity: ${isSelected ? '0.4' : '0.2'}; 
              animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
            "></div>

            <!-- Inner glowing circle node with flag -->
            <div style="
              width: ${isSelected ? '28px' : '22px'}; 
              height: ${isSelected ? '28px' : '22px'}; 
              border-radius: 50%; 
              background: #060D1A; 
              border: 2px solid ${color}; 
              display: flex; 
              align-items: center; 
              justify-content: center; 
              font-size: ${isSelected ? '14px' : '11px'}; 
              box-shadow: 0 0 14px ${color}A0;
              transition: all 0.2s ease;
            ">
              ${loc.flag}
            </div>

            <!-- Metric value badge tag underneath -->
            <div style="
              margin-top: 3px; 
              background: rgba(3, 8, 16, 0.95); 
              border: 1px solid ${isSelected ? color : '#334155'}; 
              color: ${isSelected ? '#FFFFFF' : color}; 
              font-size: 9px; 
              font-weight: 800; 
              font-family: monospace; 
              padding: 1px 5px; 
              border-radius: 4px; 
              white-space: nowrap; 
              box-shadow: 0 2px 5px rgba(0,0,0,0.8);
            ">
              ${badgeText}
            </div>
          </div>
        `,
        iconSize: [60, 45],
        iconAnchor: [30, 22]
      });

      try {
        const marker = L.marker([loc.lat, loc.lng], { icon: customIcon }).addTo(map);

        // Popup on Click
        const popupContent = `
          <div style="font-family: monospace; font-size: 11px; color: #E2E8F0; background: #050B14; padding: 6px; border-radius: 6px;">
            <div style="font-weight: 900; color: #FFFFFF; font-size: 12px; margin-bottom: 2px;">
              ${loc.flag} ${loc.name} (${loc.code})
            </div>
            <div style="color: #00E676; font-size: 10px; margin-bottom: 4px;">
              ${loc.sentimentLabel} (${loc.sentimentScore}/100)
            </div>
            <div style="color: #94A3B8; font-size: 9.5px;">
              Bank: <b>${loc.centralBank}</b><br/>
              Rate: <b>${loc.rate.toFixed(2)}%</b> | GDP: <b>+${loc.gdpYoY.toFixed(1)}%</b><br/>
              Inflasi: <b>${loc.cpiYoY.toFixed(2)}%</b> | FX: <b>$${loc.fxReservesUsd}B</b>
            </div>
          </div>
        `;

        marker.bindPopup(popupContent, {
          className: 'bloomberg-leaflet-popup',
          closeButton: false,
          autoPan: false
        });

        marker.on('click', () => {
          setSelectedCountryId(loc.id);
          try {
            if (mapInstanceRef.current) {
              mapInstanceRef.current.flyTo([loc.lat, loc.lng], Math.max(mapInstanceRef.current.getZoom(), 4), {
                duration: 1.0
              });
              setTimeout(() => {
                if (mapInstanceRef.current) {
                  try {
                    marker.openPopup();
                  } catch {}
                }
              }, 300);
            }
          } catch {}
          if (onSelectCountry) {
            onSelectCountry(loc);
          }
        });

        markersRef.current.push(marker);
      } catch (markerErr) {
        console.warn('[RealWorldMacroMap] Marker creation notice:', markerErr);
      }
    });

    return () => {
      isMounted = false;
      markersRef.current.forEach(m => {
        try { m.remove(); } catch {}
      });
      markersRef.current = [];
    };
  }, [metricMode, selectedCountryId]);

  // Re-invalidate size whenever fullscreen changes
  useEffect(() => {
    if (mapInstanceRef.current && mapContainerRef.current) {
      const timer = setTimeout(() => {
        try {
          mapInstanceRef.current?.invalidateSize();
        } catch {}
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isFullscreen]);

  // Fly to country when selected from list/chips
  const handleSelectCountry = (loc: MacroLocation) => {
    setSelectedCountryId(loc.id);
    if (mapInstanceRef.current && mapContainerRef.current) {
      try {
        mapInstanceRef.current.flyTo([loc.lat, loc.lng], 4.5, {
          duration: 1.0
        });
        const marker = markersRef.current.find((_, i) => REAL_MACRO_LOCATIONS[i].id === loc.id);
        if (marker) {
          setTimeout(() => {
            try {
              if (mapInstanceRef.current) marker.openPopup();
            } catch {}
          }, 300);
        }
      } catch {}
    }
    if (onSelectCountry) {
      onSelectCountry(loc);
    }
  };

  const handleResetView = () => {
    if (mapInstanceRef.current && mapContainerRef.current) {
      try {
        mapInstanceRef.current.flyTo([-2.0, 115.0], 3, { duration: 1.0 });
      } catch {}
    }
  };

  const handleZoomIn = () => {
    if (mapInstanceRef.current && mapContainerRef.current) {
      try {
        mapInstanceRef.current.zoomIn();
      } catch {}
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current && mapContainerRef.current) {
      try {
        mapInstanceRef.current.zoomOut();
      } catch {}
    }
  };

  return (
    <div className={cn("bg-[#02060D] text-white font-mono select-none border-b border-[#1E293B]", className)}>
      
      {/* 1. TOP HEADER & MAP TILE SWITCHER (DARK | SATELLITE | STREET) */}
      <div className="bg-[#050B14] border-b border-[#1E293B] p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#FF9E0B] text-black px-2 py-0.5 rounded font-black text-[11px] tracking-wider uppercase shadow-xs">
            PETA ASLI DUNIA <span className="font-normal ml-1">LEAFLET GIS</span>
          </div>
          <span className="text-[#00E5FF] font-bold hidden sm:inline text-xs">
            REAL GEODATA WORLD MAP & SENTIMENT
          </span>
          <div className="flex items-center gap-1 bg-[#102A1E] text-[#00E676] px-2 py-0.5 rounded text-[10px] border border-[#047857]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00E676] animate-ping" />
            <span>PETA NYATA BUMI</span>
          </div>
        </div>

        {/* Real Tile Style Switcher: Satelit Asli vs Dark vs Street */}
        <div className="flex items-center gap-1 bg-[#0A1220] p-1 rounded-lg border border-[#1E293B] text-[10px]">
          <span className="text-[#64748B] px-1 font-bold">Peta:</span>
          <button
            onClick={() => updateTileLayer('DARK')}
            className={cn(
              "px-2 py-0.5 rounded font-bold transition-all cursor-pointer",
              tileStyle === 'DARK' ? "bg-[#00E5FF] text-black" : "text-gray-400 hover:text-white"
            )}
          >
            ⬛ Dark Matter
          </button>
          <button
            onClick={() => updateTileLayer('SATELLITE')}
            className={cn(
              "px-2 py-0.5 rounded font-bold transition-all cursor-pointer flex items-center gap-1",
              tileStyle === 'SATELLITE' ? "bg-[#00D06C] text-black" : "text-gray-400 hover:text-white"
            )}
          >
            <Satellite className="w-3 h-3" />
            <span>🛰️ Satelit Asli</span>
          </button>
          <button
            onClick={() => updateTileLayer('STREET')}
            className={cn(
              "px-2 py-0.5 rounded font-bold transition-all cursor-pointer flex items-center gap-1",
              tileStyle === 'STREET' ? "bg-[#FF9E0B] text-black" : "text-gray-400 hover:text-white"
            )}
          >
            <MapIcon className="w-3 h-3" />
            <span>🗺️ OSM Jalan</span>
          </button>
        </div>
      </div>

      {/* 2. METRIC TABS TOOLBAR */}
      <div className="bg-[#08101E] border-b border-[#1E293B] px-3 py-1.5 flex items-center justify-between overflow-x-auto no-scrollbar gap-2 text-[10.5px]">
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[#64748B] uppercase font-bold mr-1">Layer Data:</span>
          {[
            { id: 'SENTIMENT', label: '🔥 Market Sentiment (Greed/Fear)' },
            { id: 'INTEREST_RATE', label: '🏦 Suku Bunga Bank Sentral' },
            { id: 'GDP', label: '📈 Pertumbuhan GDP' },
            { id: 'INFLATION', label: '🏷️ Inflasi CPI' },
            { id: 'BONDS', label: '📄 Yield Obligasi 10Y' },
            { id: 'RESERVES', label: '💰 Cadangan Devisa' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setMetricMode(tab.id as MapMetricMode)}
              className={cn(
                "px-2.5 py-1 rounded font-bold transition-all uppercase whitespace-nowrap cursor-pointer",
                metricMode === tab.id
                  ? "bg-[#00E5FF] text-black shadow-xs font-black"
                  : "bg-[#101826] text-[#94A3B8] hover:text-white hover:bg-[#1A2638]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Reset View Button */}
        <button
          onClick={handleResetView}
          className="bg-[#1E293B] hover:bg-[#334155] text-white px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Compass className="w-3 h-3 text-[#38BDF8]" />
          <span>Fokus Indonesia</span>
        </button>
      </div>

      {/* 3. REAL LEAFLET MAP CANVAS CONTAINER */}
      <div className="relative w-full overflow-hidden bg-[#00050A]">
        {/* Real Leaflet Map Mount Point with guaranteed explicit height */}
        <div 
          ref={mapContainerRef} 
          className="w-full relative z-[1]"
          style={{ height: isFullscreen ? '520px' : '360px', width: '100%' }}
        />

        {/* Floating Map Zoom & Action Controls */}
        <div className="absolute top-3 left-3 flex flex-col gap-1 z-[400]">
          <button
            onClick={handleZoomIn}
            className="w-8 h-8 bg-[#0A1220]/95 border border-[#334155] text-white font-bold flex items-center justify-center rounded-lg hover:bg-[#16253D] shadow-xl active:scale-95 transition-transform"
            title="Perbesar Peta"
          >
            +
          </button>
          <button
            onClick={handleZoomOut}
            className="w-8 h-8 bg-[#0A1220]/95 border border-[#334155] text-white font-bold flex items-center justify-center rounded-lg hover:bg-[#16253D] shadow-xl active:scale-95 transition-transform"
            title="Perkecil Peta"
          >
            -
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="w-8 h-8 bg-[#0A1220]/95 border border-[#334155] text-[#00E5FF] flex items-center justify-center rounded-lg hover:bg-[#16253D] shadow-xl active:scale-95 transition-transform mt-1"
            title={isFullscreen ? "Perkecil Tampilan" : "Perbesar Peta Layar Penuh"}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Floating Quick Legend at Bottom-Right */}
        <div className="absolute bottom-3 right-3 bg-[#050C18]/95 border border-[#1E293B] rounded-lg p-2 text-[9.5px] z-[400] backdrop-blur-xs font-mono shadow-2xl">
          <div className="text-[#94A3B8] font-bold mb-1">LEGENDA PETA NYATA</div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#00E676]" /> <span>Bullish / Suku Bunga Rendah / Greed</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#38BDF8]" /> <span>Kuat / Pertumbuhan Solid</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> <span>Netral / Moderat</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#EF4444]" /> <span>Hawkish / Fear</span></div>
          </div>
        </div>
      </div>

      {/* 4. HORIZONTAL COUNTRY CHIPS BAR */}
      <div className="bg-[#050B14] border-t border-b border-[#1E293B] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
        <span className="text-[#64748B] text-[10px] uppercase font-bold shrink-0">Klik Negara:</span>
        {REAL_MACRO_LOCATIONS.map(loc => {
          const isSel = loc.id === selectedCountryId;
          const color = getMarkerColor(loc);

          return (
            <button
              key={loc.id}
              onClick={() => handleSelectCountry(loc)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer border",
                isSel
                  ? "bg-[#00E5FF] text-black border-[#00E5FF] shadow-xs font-black"
                  : "bg-[#0D1524] border-[#1E293B] text-[#94A3B8] hover:text-white hover:border-[#334155]"
              )}
            >
              <span>{loc.flag}</span>
              <span>{loc.code}</span>
              <span style={{ color: isSel ? '#000000' : color }} className="font-mono text-[10.5px]">
                {getMarkerBadgeText(loc)}
              </span>
            </button>
          );
        })}
      </div>

      {/* 5. SELECTED COUNTRY BLOOMBERG MACRO & SENTIMENT DOSSIER */}
      <div className="p-3 bg-[#03070E]">
        {/* Country Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#08101E] border border-[#1E293B] rounded-xl mb-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{selectedLocation.flag}</span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white">{selectedLocation.name}</h3>
                <span className="text-[10px] bg-[#16263D] text-[#00E5FF] px-1.5 py-0.2 rounded font-bold">
                  {selectedLocation.code}
                </span>
                <span className={cn(
                  "text-[10px] font-black px-2 py-0.2 rounded-full border",
                  selectedLocation.marketStatus === 'BULLISH'
                    ? "bg-[#064E3B] text-[#34D399] border-[#059669]"
                    : selectedLocation.marketStatus === 'CAUTIOUS'
                    ? "bg-[#7F1D1D] text-[#FCA5A5] border-[#DC2626]"
                    : "bg-[#78350F] text-[#FCD34D] border-[#D97706]"
                )}>
                  {selectedLocation.sentimentLabel} ({selectedLocation.sentimentScore}/100)
                </span>
              </div>
              <div className="text-[11px] text-[#94A3B8] mt-0.5">
                Bank Sentral: <strong className="text-white">{selectedLocation.centralBank}</strong> | Kurs: 1 USD = {selectedLocation.fxVsUsd.toLocaleString()} {selectedLocation.currency.split(' ')[0]} (Rp {selectedLocation.fxVsIdr.toLocaleString('id-ID')})
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] text-[#94A3B8]">Cadangan Devisa:</div>
            <div className="text-sm font-black text-[#00E676] font-mono">
              ${selectedLocation.fxReservesUsd >= 1000 ? `${(selectedLocation.fxReservesUsd / 1000).toFixed(2)} T` : `${selectedLocation.fxReservesUsd.toFixed(1)} B`} USD
            </div>
          </div>
        </div>

        {/* 6 Grid Real-Time Macro Indicators */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {/* 1. Suku Bunga Acuan */}
          <div className="bg-[#08101E] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[9.5px] text-[#94A3B8] uppercase font-bold flex justify-between">
              <span>Suku Bunga</span>
              <span className="text-[#00E5FF]">RATE</span>
            </div>
            <div className="text-base font-black text-white font-mono mt-0.5">
              {selectedLocation.rate.toFixed(2)}%
            </div>
            <div className="text-[9px] text-[#00E676] font-semibold truncate mt-0.5">
              {selectedLocation.rateChange}
            </div>
          </div>

          {/* 2. Pertumbuhan GDP */}
          <div className="bg-[#08101E] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[9.5px] text-[#94A3B8] uppercase font-bold flex justify-between">
              <span>GDP Growth</span>
              <span className="text-[#00E5FF]">YoY</span>
            </div>
            <div className="text-base font-black text-[#00E676] font-mono mt-0.5">
              +{selectedLocation.gdpYoY.toFixed(2)}%
            </div>
            <div className="text-[9px] text-[#94A3B8] mt-0.5">
              Pertumbuhan Riil
            </div>
          </div>

          {/* 3. Inflasi CPI */}
          <div className="bg-[#08101E] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[9.5px] text-[#94A3B8] uppercase font-bold flex justify-between">
              <span>Inflasi CPI</span>
              <span className="text-[#FF9E0B]">YoY</span>
            </div>
            <div className="text-base font-black text-[#FF9E0B] font-mono mt-0.5">
              {selectedLocation.cpiYoY.toFixed(2)}%
            </div>
            <div className="text-[9px] text-[#94A3B8] mt-0.5">
              Daya Beli Konsumen
            </div>
          </div>

          {/* 4. Yield Obligasi 10Y */}
          <div className="bg-[#08101E] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[9.5px] text-[#94A3B8] uppercase font-bold flex justify-between">
              <span>Yield 10-Tahun</span>
              <span className="text-[#38BDF8]">SOV</span>
            </div>
            <div className="text-base font-black text-white font-mono mt-0.5">
              {selectedLocation.bond10Y.toFixed(2)}%
            </div>
            <div className="text-[9px] text-[#00E676] mt-0.5">
              Sovereign Benchmark
            </div>
          </div>

          {/* 5. Market Sentiment Index */}
          <div className="bg-[#08101E] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[9.5px] text-[#94A3B8] uppercase font-bold flex justify-between">
              <span>Sentiment Index</span>
              <span className="text-[#00E676]">F&G</span>
            </div>
            <div className="text-base font-black text-[#00E676] font-mono mt-0.5">
              {selectedLocation.sentimentScore}/100
            </div>
            <div className="text-[9px] text-emerald-400 font-bold mt-0.5">
              {selectedLocation.sentimentLabel}
            </div>
          </div>

          {/* 6. Status Transmisi Pasar */}
          <div className="bg-[#08101E] p-2.5 rounded-lg border border-[#1E293B]">
            <div className="text-[9.5px] text-[#94A3B8] uppercase font-bold flex justify-between">
              <span>Transmisi Pasar</span>
              <span className="text-[#00E5FF]">IHSG</span>
            </div>
            <div className="text-sm font-black text-[#00E5FF] font-mono mt-0.5 truncate">
              {selectedLocation.marketStatus}
            </div>
            <div className="text-[9px] text-[#94A3B8] mt-0.5">
              Sentimen Positif
            </div>
          </div>
        </div>

        {/* Macro Analysis Summary */}
        <div className="mt-2.5 p-2.5 bg-[#08101E] border border-emerald-900/50 rounded-xl flex items-start gap-2">
          <Info className="w-4 h-4 text-[#00E676] shrink-0 mt-0.5" />
          <div className="text-xs text-gray-300 leading-relaxed font-sans">
            {selectedLocation.keySummary}
          </div>
        </div>
      </div>

    </div>
  );
}
