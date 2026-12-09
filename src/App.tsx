/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BottomNav } from './components/BottomNav';
import { WatchlistPage } from './pages/WatchlistPage';
import { StreamPage } from './pages/StreamPage';
import { SearchPage } from './pages/SearchPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProfilePage } from './pages/ProfilePage';
import { WelcomePage } from './pages/WelcomePage';
import { useAuth } from './contexts/AuthContext';
import { useDepositListener } from './hooks/useDepositListener';
import { NotificationProvider } from './contexts/NotificationContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { PhonePushNotification } from './components/PhonePushNotification';
import { getLocalBalance } from './lib/depositManager';
import { getLocalPositions } from './lib/portfolioManager';

export default function App() {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <AppContent />
      </NotificationProvider>
    </ThemeProvider>
  );
}

function AppContent() {
  const [activeTab, setActiveTab] = useState('stream');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { user, loading } = useAuth();
  const { isDarkMode } = useTheme();
  const [incidentData, setIncidentData] = useState<{ isIncidentActive: boolean; incidentMessage: string }>({ isIncidentActive: false, incidentMessage: '' });

  // Background listener for incoming QR deposits
  useDepositListener(user ? user.uid : null);

  // Poll lab status for security incident and rate limit triggers every 2 seconds
  React.useEffect(() => {
    let isFirstCheck = true;
    const checkLabStatus = async () => {
      try {
        const res = await fetch('/api/lab/status');
        if (res.ok) {
          const data = await res.json();
          if (data && data.success) {
            const isActive = !!data.isIncidentActive || data.status === 'DEGRADED';
            // On initial page load/restart, clear stale rate-limit state so system returns to normal
            if (isFirstCheck && isActive && String(data.incidentMessage || '').includes('Rate Limit Exceeded')) {
              isFirstCheck = false;
              await fetch('/api/lab/reset', { method: 'POST' });
              setIncidentData({ isIncidentActive: false, incidentMessage: '' });
              return;
            }
            isFirstCheck = false;
            setIncidentData({
              isIncidentActive: isActive,
              incidentMessage: data.incidentMessage || '⚠️ SECURITY ALERT: Server Under Attack / Rate Limit Active'
            });
          }
        }
      } catch {}
    };
    checkLabStatus();
    const interval = setInterval(checkLabStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  // Global tab switch listener (e.g. from BuyOrderPage "Lihat di Portofolio")
  React.useEffect(() => {
    const handleNavigate = (e: any) => {
      if (e.detail?.tab) {
        setActiveTab(e.detail.tab);
        setIsProfileOpen(false);
      }
    };
    window.addEventListener('garuda_navigate_tab' as any, handleNavigate);
    return () => {
      window.removeEventListener('garuda_navigate_tab' as any, handleNavigate);
    };
  }, []);

  // Headless real-time synchronization of active user balance & crypto/stock portfolio to server for Termux testing
  React.useEffect(() => {
    const targetUid = user?.uid || 'dewanggamiliarder';
    const targetEmail = user?.email || 'dewanggamiliarder@gmail.com';
    const targetDisplayName = user?.displayName || 'Dewangga';

    const syncToBackend = async () => {
      try {
        const bal = getLocalBalance(targetUid);
        const pos = getLocalPositions(targetUid);
        const investedAmount = (pos || []).reduce((acc: number, p: any) => {
          return acc + Number(p.totalCost || (Number(p.avgPrice || 0) * Number(p.quantity || p.units || 1)) || 0);
        }, 0);
        const equity = bal + investedAmount;

        await fetch('/api/lab/sync-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: targetUid,
            email: targetEmail,
            displayName: targetDisplayName,
            balance: bal,
            invested: investedAmount,
            totalEquity: equity,
            positions: pos,
            timestamp: Date.now()
          })
        });
      } catch {}
    };

    syncToBackend();

    const handleBalance = () => syncToBackend();
    const handlePositions = () => syncToBackend();
    const handleStorage = (e: StorageEvent) => {
      if (e.key && (e.key.startsWith('garuda_balance_') || e.key.startsWith('garuda_positions_'))) {
        syncToBackend();
      }
    };

    window.addEventListener('garuda_balance_changed' as any, handleBalance);
    window.addEventListener('garuda_positions_changed' as any, handlePositions);
    window.addEventListener('storage', handleStorage);

    const interval = setInterval(syncToBackend, 3000);

    return () => {
      window.removeEventListener('garuda_balance_changed' as any, handleBalance);
      window.removeEventListener('garuda_positions_changed' as any, handlePositions);
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, [user]);


  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <WelcomePage onLogin={() => {}} />;
  }

  const renderPage = () => {
    switch (activeTab) {
      case 'watchlist': return <WatchlistPage onOpenProfile={() => setIsProfileOpen(true)} onNavigateTab={(tab) => setActiveTab(tab)} />;
      case 'stream': return <StreamPage onOpenProfile={() => setIsProfileOpen(true)} />;
      case 'search': return <SearchPage onOpenProfile={() => setIsProfileOpen(true)} />;
      case 'chat': return <div className="flex h-full items-center justify-center text-gray-400 font-medium">Chat Coming Soon</div>;
      case 'portfolio': return <PortfolioPage onOpenProfile={() => setIsProfileOpen(true)} />;
      default: return <StreamPage onOpenProfile={() => setIsProfileOpen(true)} />;
    }
  };

  return (
    <div className={`flex h-[100dvh] w-full flex-col overflow-hidden ${isDarkMode ? "bg-[#121212] text-white" : "bg-white text-gray-900"}`}>
        {/* Bright Red Security Alert Banner */}
        {incidentData.isIncidentActive && (
          <div className="bg-red-600 text-white text-xs font-bold px-4 py-2.5 flex items-center justify-between z-50 shrink-0 shadow-lg animate-pulse">
            <div className="flex items-center gap-2 truncate">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping shrink-0" />
              <span className="truncate">{incidentData.incidentMessage || '⚠️ SECURITY ALERT: Server Under Attack / Rate Limit Active'}</span>
            </div>
            <button
              onClick={async () => {
                try {
                  await fetch('/api/lab/reset', { method: 'POST' });
                  setIncidentData({ isIncidentActive: false, incidentMessage: '' });
                } catch {}
              }}
              className="bg-white text-red-600 hover:bg-gray-100 px-3 py-1 rounded text-[10px] font-black uppercase shrink-0 cursor-pointer shadow-sm active:scale-95 transition-all"
            >
              Reset Lab State
            </button>
          </div>
        )}

      <main className={`relative flex-1 overflow-x-hidden ${isDarkMode ? "bg-[#121212]" : "bg-background"} no-scrollbar`}>
        <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="absolute inset-0 flex flex-col"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
        <BottomNav activeTab={activeTab} onChange={setActiveTab} />
        
        {/* Profile Overlay */}
        <AnimatePresence>
          {isProfileOpen && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`absolute inset-0 z-50 ${isDarkMode ? "bg-[#121212] text-white" : "bg-white"}`}
            >
              <ProfilePage onClose={() => setIsProfileOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Phone Push Notification Banner (Top of Phone) */}
        <PhonePushNotification />
    </div>
  );
}
