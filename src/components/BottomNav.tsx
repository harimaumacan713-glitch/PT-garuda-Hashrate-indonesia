import React from 'react';
import { Star, FileText, Search, MessageSquare, PieChart } from 'lucide-react';
import { cn } from '../lib/utils';
import { useTheme } from '../contexts/ThemeContext';

type BottomNavProps = {
  activeTab: string;
  onChange: (tab: string) => void;
};

const PortfolioIcon = ({ className, strokeWidth = 1.75 }: { className?: string; strokeWidth?: number }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth={strokeWidth} 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 12V5" />
    <path d="M12 12h7" />
  </svg>
);

const tabs = [
  { id: 'watchlist', label: 'Watchlist', icon: Star },
  { id: 'stream', label: 'Stream', icon: FileText },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'portfolio', label: 'Portfolio', icon: PortfolioIcon },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  const { isDarkMode } = useTheme();

  return (
    <nav className={cn(
      "flex h-14 w-full items-center justify-around px-2 shrink-0 z-40 select-none border-t transition-colors",
      isDarkMode ? "bg-[#1E1E1E] border-gray-800 text-white" : "bg-white border-gray-100 text-gray-900"
    )}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 w-16 py-1 transition-all active:scale-95 cursor-pointer",
              isActive ? "text-[#00AA5B]" : isDarkMode ? "text-gray-400 hover:text-gray-200" : "text-gray-400 hover:text-gray-600"
            )}
          >
            <Icon 
              className={cn("h-5 w-5 transition-transform", isActive ? "stroke-[#00AA5B]" : isDarkMode ? "stroke-gray-400" : "stroke-gray-400")} 
              strokeWidth={isActive ? 2.2 : 1.75} 
            />
            <span className={cn(
              "text-[10px] tracking-tight leading-tight",
              isActive ? "font-bold text-[#00AA5B]" : isDarkMode ? "font-normal text-gray-400" : "font-normal text-gray-500"
            )}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
