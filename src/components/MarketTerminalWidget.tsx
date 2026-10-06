import React from 'react';
import { BloombergTerminalMaster } from './BloombergTerminalMaster';

interface MarketTerminalWidgetProps {
  selectedAssetSymbol?: string;
  assetQuotes?: Record<string, { price: number; change: number; pctChange: number }>;
  onNavigateBuy?: (symbol: string) => void;
  className?: string;
}

export function MarketTerminalWidget({ 
  selectedAssetSymbol,
  assetQuotes,
  onNavigateBuy, 
  className 
}: MarketTerminalWidgetProps) {
  return (
    <BloombergTerminalMaster 
      selectedAssetSymbol={selectedAssetSymbol}
      assetQuotes={assetQuotes}
      onNavigateBuy={onNavigateBuy} 
      className={className} 
    />
  );
}
