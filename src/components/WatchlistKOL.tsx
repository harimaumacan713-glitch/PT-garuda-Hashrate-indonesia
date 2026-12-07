import React, { useState, useEffect } from 'react';
import { ChevronRight, Info, Plus, Trash2, Edit3, X, Check, ShieldCheck } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { KOLDetailPage } from './KOLDetailPage';

export interface KOLItem {
  id: string;
  name: string;
  rank: number;
  visitors: string;
  avatar: string;
  assets: { symbol: string; name: string; bg: string }[];
}

const DEFAULT_KOL_LIST: KOLItem[] = [];

interface WatchlistKOLProps {
  onSelectKOL?: (kol: KOLItem) => void;
  className?: string;
}

export function WatchlistKOL({ onSelectKOL, className }: WatchlistKOLProps) {
  const { user } = useAuth();
  const currentUserEmail = user?.email || localStorage.getItem('pstock_user_email') || '';
  const isOwner = currentUserEmail === 'dewanggamiliarder@gmail.com';

  const [kolList, setKolList] = useState<KOLItem[]>(() => {
    try {
      const saved = localStorage.getItem('scs_watchlist_kol_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.some((p: any) => ['1', 'dewangga', '2', '3'].includes(p.id))) {
          localStorage.removeItem('scs_watchlist_kol_data');
          return [];
        }
        return parsed;
      }
    } catch {}
    return DEFAULT_KOL_LIST;
  });

  const [showManageModal, setShowManageModal] = useState(false);
  const [editingItem, setEditingItem] = useState<KOLItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedKOL, setSelectedKOL] = useState<KOLItem | null>(null);

  // New KOL form state
  const [newName, setNewName] = useState('');
  const [newVisitors, setNewVisitors] = useState('');
  const [newAvatar, setNewAvatar] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('scs_watchlist_kol_data', JSON.stringify(kolList));
    } catch {}
  }, [kolList]);

  if (selectedKOL) {
    return (
      <div className={cn("bg-white h-full relative overflow-hidden flex flex-col", className)}>
        <KOLDetailPage kol={selectedKOL} onBack={() => setSelectedKOL(null)} />
      </div>
    );
  }

  const handleAddKOL = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) {
      alert('Hanya akun dewanggamiliarder@gmail.com yang dapat mengatur Watchlist KOL.');
      return;
    }
    if (!newName.trim()) return;

    const newItem: KOLItem = {
      id: Date.now().toString(),
      name: newName.trim(),
      rank: kolList.length + 1,
      visitors: newVisitors.trim() || '100,0k dikunjungi',
      avatar: newAvatar.trim() || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      assets: [
        { symbol: 'BTC', name: 'Bitcoin', bg: 'bg-amber-500 text-white' },
        { symbol: 'ETH', name: 'Ethereum', bg: 'bg-blue-600 text-white' }
      ]
    };

    const updated = [...kolList, newItem];
    setKolList(updated);
    setNewName('');
    setNewVisitors('');
    setNewAvatar('');
    setShowAddModal(false);
  };

  const handleDeleteKOL = (id: string) => {
    if (!isOwner) {
      alert('Hanya akun dewanggamiliarder@gmail.com yang dapat mengatur Watchlist KOL.');
      return;
    }
    const updated = kolList.filter(item => item.id !== id).map((item, idx) => ({ ...item, rank: idx + 1 }));
    setKolList(updated);
  };

  return (
    <div className={cn("bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-xs select-none", className)}>
      {/* Header Row */}
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-black tracking-tight text-gray-900">Watchlist KOL</h2>
          {isOwner && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-200">
              <ShieldCheck className="w-3 h-3" /> Admin Owner
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isOwner && (
            <button
              onClick={() => setShowAddModal(true)}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Kelola KOL
            </button>
          )}
          <button 
            onClick={() => {
              if (isOwner) {
                setShowManageModal(true);
              } else {
                alert('Menampilkan seluruh Watchlist KOL terverifikasi BrusaSCS.');
              }
            }}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer flex items-center gap-0.5"
          >
            <span>Lihat Semua</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Disclaimer Box */}
      <div className="flex items-center gap-2.5 bg-gray-100/80 rounded-xl px-3.5 py-2.5 mb-5 text-gray-600 text-xs font-medium">
        <Info className="w-4 h-4 text-gray-500 shrink-0" />
        <span>Bukan saran investasi. Aset kripto mengandung risiko. Lakukan riset sebelum berinvestasi.</span>
      </div>

      {/* KOL Horizontal Row Cards or Empty State */}
      {kolList.length === 0 ? (
        <div className="py-6 text-center text-gray-400 text-xs font-medium flex flex-col items-center justify-center">
          <p>Belum ada profil KOL di Watchlist.</p>
          {isOwner && (
            <button
              onClick={() => setShowAddModal(true)}
              className="mt-2 text-xs font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah KOL Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3.5 overflow-x-auto no-scrollbar pb-1 pt-0.5">
          {kolList.map((kol) => {
            const currentAvatar = localStorage.getItem(`scs_kol_avatar_${kol.id}`) || kol.avatar;
            const currentName = localStorage.getItem(`scs_kol_name_${kol.id}`) || kol.name;
            return (
              <div 
                key={kol.id}
                onClick={() => {
                  if (onSelectKOL) onSelectKOL(kol);
                  setSelectedKOL(kol);
                }}
                className="shrink-0 w-[165px] sm:w-[190px] bg-gray-50/70 hover:bg-gray-50 border border-gray-200/80 rounded-2xl p-3.5 flex flex-col items-center text-center relative group transition-all cursor-pointer shadow-2xs hover:shadow-xs"
              >
                {/* Rank Badge */}
                <div className="absolute top-3 right-3 bg-emerald-100 text-emerald-800 font-extrabold text-[11px] px-2 py-0.5 rounded-full border border-emerald-200">
                  #{kol.rank}
                </div>

                {/* Avatar with Green Ring */}
                <div className="relative mb-3">
                  <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full p-0.5 bg-gradient-to-tr from-emerald-500 to-emerald-300 shadow-sm">
                    <img src={currentAvatar} alt={currentName} className="w-full h-full object-cover rounded-full bg-white" />
                  </div>
                </div>

                {/* Name */}
                <h3 className="text-sm font-black text-gray-900 tracking-tight mb-2">
                  {currentName}
                </h3>

                {/* Asset Pills */}
                <div className="flex items-center justify-center gap-1 mb-3">
                  {kol.assets.map((asset, idx) => (
                    <span 
                      key={idx} 
                      className={cn("text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-2xs", asset.bg)}
                    >
                      {asset.symbol}
                    </span>
                  ))}
                </div>

                {/* Visitor Stats */}
                <div className="flex items-center gap-1.5 text-gray-500 text-[11px] font-medium mt-auto pt-1 border-t border-gray-200/60 w-full justify-center">
                  <svg className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                  </svg>
                  <span>{kol.visitors}</span>
                </div>

                {/* Owner quick delete/edit button overlay on hover */}
                {isOwner && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteKOL(kol.id);
                    }}
                    className="absolute top-3 left-3 p-1.5 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Hapus KOL"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ADD KOL MODAL (ADMIN ONLY) */}
      {showAddModal && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-scale-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900">Tambah KOL Watchlist Baru</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddKOL} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nama KOL</label>
                <input 
                  type="text" 
                  value={newName} 
                  onChange={(e) => setNewName(e.target.value)} 
                  placeholder="Contoh: Rivan Kurniawan" 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Jumlah Pengunjung</label>
                <input 
                  type="text" 
                  value={newVisitors} 
                  onChange={(e) => setNewVisitors(e.target.value)} 
                  placeholder="Contoh: 145,2k dikunjungi" 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">URL Avatar Foto</label>
                <input 
                  type="text" 
                  value={newAvatar} 
                  onChange={(e) => setNewAvatar(e.target.value)} 
                  placeholder="https://images.unsplash.com/..." 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer shadow-xs"
                >
                  Simpan KOL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
