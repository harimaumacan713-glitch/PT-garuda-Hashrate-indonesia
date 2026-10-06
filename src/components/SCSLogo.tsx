import React from 'react';
import { cn } from '../lib/utils';
import { SCS_LOGO_DATA_URL } from '../assets/scsLogoData';

interface SCSLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
}

export function SCSLogo({ className, size = 'md', showText = false }: SCSLogoProps) {
  const sizeMap = {
    xs: 'w-5 h-5 min-w-[20px]',
    sm: 'w-7 h-7 min-w-[28px]',
    md: 'w-8 h-8 min-w-[32px]',
    lg: 'w-11 h-11 min-w-[44px]',
    xl: 'w-14 h-14 min-w-[56px]',
  };

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      {/* Circular Emblem Icon */}
      <div 
        className={cn(
          "rounded-full bg-[#121212] overflow-hidden flex items-center justify-center shrink-0 border border-gray-800 shadow-xs",
          sizeMap[size]
        )}
      >
        <img 
          src={SCS_LOGO_DATA_URL || "/scs_logo.png"} 
          alt="SCS Stock Crypto Sekuritas" 
          className="w-full h-full object-cover scale-[1.08]"
          onError={(e) => {
            // High-fidelity vector SVG fallback
            e.currentTarget.style.display = 'none';
          }}
        />
        {/* SVG Fallback */}
        <svg 
          viewBox="0 0 100 100" 
          fill="none" 
          className="w-full h-full p-1"
          style={{ display: 'none' }}
        >
          {/* Sphere ribbons */}
          <circle cx="50" cy="38" r="24" fill="#181818" />
          <path d="M30 40 C35 25, 65 25, 70 40 C65 48, 35 48, 30 40 Z" fill="#00C853" />
          <path d="M34 32 C45 22, 65 38, 68 46 C60 52, 40 40, 34 32 Z" fill="#FF3B30" />
          <path d="M32 46 C40 54, 60 54, 68 46" stroke="#00C853" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 28 C48 38, 58 48, 66 38" stroke="#FF3B30" strokeWidth="4.5" strokeLinecap="round" />
          {/* SCS Monogram */}
          <text x="28" y="76" fill="#FFFFFF" fontFamily="sans-serif" fontSize="20" fontWeight="900" textAnchor="middle">S</text>
          {/* C with Bitcoin */}
          <text x="50" y="76" fill="#FFFFFF" fontFamily="sans-serif" fontSize="20" fontWeight="900" textAnchor="middle">C</text>
          <text x="50" y="73" fill="#FFFFFF" fontFamily="sans-serif" fontSize="10" fontWeight="bold" textAnchor="middle">₿</text>
          <text x="72" y="76" fill="#FFFFFF" fontFamily="sans-serif" fontSize="20" fontWeight="900" textAnchor="middle">S</text>
          {/* Subtitle */}
          <text x="50" y="88" fill="#E0E0E0" fontFamily="sans-serif" fontSize="5" fontWeight="600" textAnchor="middle" letterSpacing="0.6">STOCK CRYPTO SEKURITAS</text>
        </svg>
      </div>

      {showText && (
        <span className="font-black text-gray-900 tracking-tight text-base">
          SCSStockCrypto
        </span>
      )}
    </div>
  );
}
