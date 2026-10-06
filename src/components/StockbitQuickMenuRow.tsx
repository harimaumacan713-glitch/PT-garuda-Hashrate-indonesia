import React from 'react';
import { cn } from '../lib/utils';
import { QuickMenuType } from './MarketQuickMenuModal';

interface StockbitQuickMenuRowProps {
  onSelectMenu: (menu: QuickMenuType) => void;
  className?: string;
}

export function StockbitQuickMenuRow({ onSelectMenu, className }: StockbitQuickMenuRowProps) {
  return (
    <div className={cn("py-3 bg-white select-none", className)}>
      <div className="flex items-start gap-6 px-4 overflow-x-auto no-scrollbar">
        
        {/* 1. RUNNING TRADE */}
        <button
          onClick={() => onSelectMenu('RUNNING_TRADE')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Lavender/Purple Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#F5F1FD] flex items-center justify-center transition-colors group-hover:bg-[#EFE9FC]">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#7C3AED" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              {/* Top button stem and bar */}
              <line x1="13.5" y1="2" x2="13.5" y2="4.5" />
              <line x1="11" y1="2" x2="16" y2="2" />
              {/* Timer circle */}
              <circle cx="13.5" cy="14" r="7.5" />
              {/* Hands pointing to ~2 o'clock */}
              <line x1="13.5" y1="14" x2="13.5" y2="9.5" />
              <line x1="13.5" y1="14" x2="16.5" y2="12" />
              {/* Two speed lines on the left */}
              <line x1="3" y1="11.5" x2="6.5" y2="11.5" />
              <line x1="1.5" y1="15.5" x2="5.5" y2="15.5" />
            </svg>
          </div>
          <span className="text-[12px] font-normal text-gray-500 text-center leading-[1.2] mt-2">
            Running<br />Trade
          </span>
        </button>

        {/* 2. TOP BROKER */}
        <button
          onClick={() => onSelectMenu('TOP_BROKER')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Soft Green Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#EEFBF3] flex items-center justify-center transition-colors group-hover:bg-[#E3F8EB]">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#22C55E" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              {/* Open shirt collar lapels */}
              <path d="M10 8.5 L6.5 5.5" />
              <path d="M14 8.5 L17.5 5.5" />
              {/* Necktie knot */}
              <path d="M9.8 8.5 L14.2 8.5 L13.5 11 L10.5 11 Z" />
              {/* Necktie blade */}
              <path d="M10.5 11 L9.2 17.5 L12 20.5 L14.8 17.5 L13.5 11 Z" />
            </svg>
          </div>
          <span className="text-[12px] font-normal text-gray-500 text-center leading-[1.2] mt-2">
            Top<br />Broker
          </span>
        </button>

        {/* 3. BROKER ACTIVITY */}
        <button
          onClick={() => onSelectMenu('BROKER_ACTIVITY')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Soft Rose/Pink Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#FFF0F2] flex items-center justify-center transition-colors group-hover:bg-[#FEE5E8]">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#E11D48" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              {/* Monitor / presentation screen */}
              <rect x="3.5" y="4.5" width="13.5" height="10.5" rx="2" />
              {/* Trend line inside */}
              <path d="M6.5 11.5 L9.5 8.5 L12.5 10.5" />
              {/* Small necktie on bottom-right corner */}
              <path d="M16.5 11.5 H19.5 L19 13.5 H17 Z" />
              <path d="M17 13.5 L16 17.8 L18 20.5 L20 17.8 L19 13.5 Z" />
            </svg>
          </div>
          <span className="text-[12px] font-normal text-gray-500 text-center leading-[1.2] mt-2">
            Broker<br />Activity
          </span>
        </button>

        {/* 4. TOP STOCK */}
        <button
          onClick={() => onSelectMenu('TOP_STOCK')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Soft Peach/Orange Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#FFF7ED] flex items-center justify-center transition-colors group-hover:bg-[#FFEDD5]">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#D97706" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              {/* 3-Step Podium */}
              <path d="M3.5 20.5 H20.5 V15 H15.5 V12 H8.5 V15 H3.5 Z" />
              <line x1="8.5" y1="15" x2="8.5" y2="20.5" />
              <line x1="15.5" y1="15" x2="15.5" y2="20.5" />
              {/* Japanese Candlestick on 1st Place */}
              <line x1="12" y1="4.5" x2="12" y2="6.5" />
              <rect x="10.5" y="6.5" width="3" height="3.5" rx="0.5" />
              <line x1="12" y1="10" x2="12" y2="12" />
            </svg>
          </div>
          <span className="text-[12px] font-normal text-gray-500 text-center leading-[1.2] mt-2">
            Top<br />Stock
          </span>
        </button>

        {/* 5. INSIDER ACTIVITY */}
        <button
          onClick={() => onSelectMenu('INSIDER_ACTIVITY')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Soft Blue Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#F0F8FF] flex items-center justify-center transition-colors group-hover:bg-[#E0F2FE]">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#0284C7" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              {/* Briefcase top handle */}
              <path d="M9 6.5 V4.5 C9 3.7 9.7 3 10.5 3 H13.5 C14.3 3 15 3.7 15 4.5 V6.5" />
              {/* Briefcase body */}
              <rect x="3.5" y="6.5" width="17" height="14" rx="2.5" />
              {/* Horizontal Exchange Arrows (⇄) */}
              <path d="M8 11.5 H16" />
              <path d="M13.5 9.5 L16 11.5 L13.5 13.5" />
              <path d="M16 15.5 H8" />
              <path d="M10.5 13.5 L8 15.5 L10.5 17.5" />
            </svg>
          </div>
          <span className="text-[12px] font-normal text-gray-500 text-center leading-[1.2] mt-2">
            Insider<br />Activity
          </span>
        </button>

        {/* 6. SCREENER */}
        <button
          onClick={() => onSelectMenu('SCREENER')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Soft Lilac Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#FAF5FF] flex items-center justify-center transition-colors group-hover:bg-[#F3E8FF]">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#9333EA" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <circle cx="9" cy="7" r="2.5" />
              <line x1="4" y1="17" x2="20" y2="17" />
              <circle cx="15" cy="17" r="2.5" />
            </svg>
          </div>
          <span className="text-[12px] font-normal text-gray-500 text-center leading-[1.2] mt-2">
            Screener<br />Saham
          </span>
        </button>

        {/* 7. PAPAN KHUSUS */}
        <button
          onClick={() => onSelectMenu('PAPAN_KHUSUS')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Soft Teal Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#F0FDFA] flex items-center justify-center transition-colors group-hover:bg-[#CCFBF1]">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#0D9488" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              <path d="M12 3 L20 6.5 V12 C20 16.5 16.5 20 12 21 C7.5 20 4 16.5 4 12 V6.5 L12 3 Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <circle cx="12" cy="16" r="0.8" fill="#0D9488" />
            </svg>
          </div>
          <span className="text-[12px] font-normal text-gray-500 text-center leading-[1.2] mt-2">
            Papan<br />Khusus
          </span>
        </button>

        {/* 8. GLOBAL TERMINAL (PART 2) */}
        <button
          onClick={() => onSelectMenu('GLOBAL_TERMINAL')}
          className="flex flex-col items-center shrink-0 group cursor-pointer active:scale-95 transition-transform w-[64px] text-center"
        >
          {/* Soft Emerald/Teal Circle */}
          <div className="w-[52px] h-[52px] rounded-full bg-[#ECFDF5] border border-emerald-200/60 flex items-center justify-center transition-colors group-hover:bg-[#D1FAE5] relative">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#059669" 
              strokeWidth="1.85" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-6 h-6"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <span className="text-[12px] font-bold text-emerald-700 text-center leading-[1.2] mt-2">
            Global<br />Terminal
          </span>
        </button>

      </div>
    </div>
  );
}
