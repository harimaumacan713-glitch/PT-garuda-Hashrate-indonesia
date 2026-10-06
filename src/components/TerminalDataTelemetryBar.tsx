import React from 'react';
import { useSourceHealth, useTerminalStore } from '../datalayer';
import { Activity, Radio, Wifi, WifiOff, RefreshCw, Database } from 'lucide-react';
import { cn } from '../lib/utils';

interface TerminalDataTelemetryBarProps {
  className?: string;
  compact?: boolean;
}

export function TerminalDataTelemetryBar({ className, compact = false }: TerminalDataTelemetryBarProps) {
  const sources = useSourceHealth();
  const store = useTerminalStore();

  const sourceList = Object.values(sources);
  const activeCount = sourceList.filter(s => s.status === 'REALTIME').length;
  const hasError = sourceList.some(s => s.status === 'SOURCE_ERROR' || s.status === 'CONNECTION_ERROR');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'REALTIME': return 'bg-emerald-500 text-emerald-400';
      case 'DELAYED': return 'bg-amber-500 text-amber-400';
      case 'CONNECTION_ERROR':
      case 'SOURCE_ERROR': return 'bg-rose-500 text-rose-400';
      default: return 'bg-gray-500 text-gray-400';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'REALTIME': return 'LIVE';
      case 'DELAYED': return 'DELAY';
      case 'CONNECTION_ERROR': return 'CONN_ERR';
      case 'SOURCE_ERROR': return 'SRC_ERR';
      default: return 'CONNECTING';
    }
  };

  return (
    <div className={cn(
      "bg-[#090D14] border-y border-[#1E293B] text-[10px] font-mono text-gray-400 select-none overflow-x-hidden",
      compact ? "px-2 py-1" : "px-3 py-1.5",
      className
    )}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        {/* Left: Overall Terminal Data Pipeline Status */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-gray-300">
            <Radio className={cn("w-3 h-3", hasError ? "text-rose-400" : "text-emerald-400 animate-pulse")} />
            <span className="font-bold text-gray-200">SCS DATA LAYER</span>
          </div>

          <span className="text-[#334155]">|</span>

          {/* Aggregated Status Badge */}
          <span className={cn(
            "px-1.5 py-0.2 rounded text-[9px] font-bold flex items-center gap-1",
            hasError ? "bg-rose-950/80 text-rose-300 border border-rose-800" : "bg-emerald-950/80 text-emerald-300 border border-emerald-800"
          )}>
            <span className={cn("w-1.5 h-1.5 rounded-full", hasError ? "bg-rose-500" : "bg-emerald-400 animate-ping")} />
            <span>{hasError ? 'DEGRADED' : 'ALL SYSTEMS LIVE'}</span>
          </span>
        </div>

        {/* Center / Right: Individual Source Health Badges */}
        <div className="flex items-center gap-2 text-[9px] overflow-x-auto no-scrollbar">
          {sourceList.map(src => {
            const isLive = src.status === 'REALTIME';
            const isErr = src.status === 'SOURCE_ERROR' || src.status === 'CONNECTION_ERROR';
            return (
              <div 
                key={src.name} 
                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#121824] border border-[#1E293B] shrink-0"
                title={`${src.name}: ${src.status} ${src.lastErrorMessage ? `(${src.lastErrorMessage})` : ''}`}
              >
                <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", isLive ? "bg-emerald-400" : (isErr ? "bg-rose-500" : "bg-amber-400"))} />
                <span className="text-gray-300 font-semibold">{src.name.split(' ')[0]}</span>
                <span className={cn(
                  "font-mono font-bold text-[8px]",
                  isLive ? "text-emerald-400" : (isErr ? "text-rose-400" : "text-amber-400")
                )}>
                  {getStatusLabel(src.status)}
                </span>
              </div>
            );
          })}

          {/* Sync Timestamp */}
          <span className="text-gray-500 text-[8.5px] font-mono hidden sm:inline">
            Sync: {new Date(store.lastSyncTimestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
      </div>
    </div>
  );
}
