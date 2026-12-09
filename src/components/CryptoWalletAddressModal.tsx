import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  Search,
  Copy,
  Check,
  QrCode,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  ChevronRight,
  Wallet,
  X
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { AssetLogo } from './AssetLogo';
import {
  CryptoAssetWallet,
  getUserCryptoWallets,
  syncCryptoWalletsWithCloudAndServer,
  rotateUserCryptoAddress,
  truncateAddress
} from '../lib/cryptoAddressManager';

interface CryptoWalletAddressModalProps {
  onClose: () => void;
  initialSymbol?: string | null;
}

export function CryptoWalletAddressModal({ onClose, initialSymbol = null }: CryptoWalletAddressModalProps) {
  const { user } = useAuth();
  const activeUid = user?.uid || (typeof localStorage !== 'undefined' ? localStorage.getItem('pstock_active_uid') : null) || 'demo_user';
  const activeEmail = user?.email || 'dewanggamiliarder@gmail.com';
  const displayName = user?.displayName || (activeEmail ? activeEmail.split('@')[0] : 'Investor');

  const [wallets, setWallets] = useState<CryptoAssetWallet[]>(() => getUserCryptoWallets(activeUid, activeEmail));
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | 'Layer 1' | 'ERC-20 / EVM' | 'Meme & Alt'>('Semua');
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(() =>
    initialSymbol ? initialSymbol.toUpperCase().replace('USDT', '') : null
  );
  const [selectedNetworkId, setSelectedNetworkId] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);

  // Sync wallet addresses with server & cloud on mount
  useEffect(() => {
    let mounted = true;
    syncCryptoWalletsWithCloudAndServer(activeUid, activeEmail).then((synced) => {
      if (mounted && synced && synced.length > 0) {
        setWallets(synced);
      }
    });
    return () => {
      mounted = false;
    };
  }, [activeUid, activeEmail]);

  const selectedWallet = useMemo(() => {
    if (!selectedSymbol) return null;
    return wallets.find((w) => w.symbol === selectedSymbol) || null;
  }, [wallets, selectedSymbol]);

  useEffect(() => {
    if (selectedWallet) {
      const exists = selectedWallet.networks.some((n) => n.networkId === selectedNetworkId);
      if (!exists) {
        setSelectedNetworkId(selectedWallet.defaultNetworkId || selectedWallet.networks[0]?.networkId || '');
      }
    }
  }, [selectedWallet, selectedNetworkId]);

  const activeNetwork = useMemo(() => {
    if (!selectedWallet) return null;
    return (
      selectedWallet.networks.find((n) => n.networkId === selectedNetworkId) ||
      selectedWallet.networks[0] ||
      null
    );
  }, [selectedWallet, selectedNetworkId]);

  const filteredWallets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wallets.filter((w) => {
      const matchesCat = categoryFilter === 'Semua' || w.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        w.symbol.toLowerCase().includes(q) ||
        w.name.toLowerCase().includes(q) ||
        w.networks.some(
          (n) =>
            n.networkName.toLowerCase().includes(q) ||
            n.protocol.toLowerCase().includes(q) ||
            n.address.toLowerCase().includes(q)
        )
      );
    });
  }, [wallets, searchQuery, categoryFilter]);

  const handleCopy = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleRotateAddress = async () => {
    if (!selectedWallet || !activeNetwork || isRotating) return;
    setIsRotating(true);
    try {
      const updated = await rotateUserCryptoAddress(
        activeUid,
        activeEmail,
        selectedWallet.symbol,
        activeNetwork.networkId
      );
      setWallets(updated);
    } finally {
      setIsRotating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#F7F8FA] flex flex-col font-sans select-none">
      {/* Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between h-14 px-3 bg-white border-b border-gray-100 shrink-0">
        <button
          onClick={() => {
            if (selectedWallet && !initialSymbol) {
              setSelectedSymbol(null);
            } else {
              onClose();
            }
          }}
          className="w-10 h-10 rounded-full hover:bg-gray-100 active:scale-95 flex items-center justify-center text-gray-700 transition-transform cursor-pointer"
          aria-label="Kembali"
        >
          <ChevronLeft className="w-6 h-6 stroke-[1.8]" />
        </button>

        <h1 className="text-[15px] font-bold text-gray-900 tracking-tight">
          {selectedWallet ? `Alamat Wallet ${selectedWallet.symbol}` : 'Alamat Aset Crypto'}
        </h1>

        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full hover:bg-gray-100 active:scale-95 flex items-center justify-center text-gray-500 transition-transform cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-16">
        <div className="max-w-md mx-auto w-full">
          {/* DETAIL VIEW FOR SELECTED CRYPTO ASSET */}
          {selectedWallet && activeNetwork ? (
            <div className="p-4 space-y-3.5">
              {/* Asset Header Card */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AssetLogo symbol={`${selectedWallet.symbol}USDT`} size="lg" className="w-11 h-11 shrink-0" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-base font-extrabold text-gray-900">{selectedWallet.symbol}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#00AA5B] border border-emerald-200/70">
                        {activeNetwork.protocol}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{selectedWallet.name}</p>
                  </div>
                </div>
                {selectedWallet.networks.length > 1 && !initialSymbol && (
                  <button
                    onClick={() => setSelectedSymbol(null)}
                    className="text-xs font-bold text-[#00AA5B] hover:underline cursor-pointer"
                  >
                    Ganti Aset
                  </button>
                )}
              </div>

              {/* Owner Strip */}
              <div className="bg-white rounded-2xl border border-gray-100 px-4 py-3 flex items-center justify-between text-xs shadow-2xs">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Pemilik Wallet Terdaftar</p>
                  <p className="font-bold text-gray-900 truncate mt-0.5">{displayName}</p>
                  <p className="text-[11px] text-gray-500 truncate">{activeEmail}</p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-gray-100 text-gray-600 font-mono text-[10px] font-bold shrink-0 ml-2">
                  UID: {activeUid.slice(0, 12)}
                </span>
              </div>

              {/* Network Selector */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs space-y-2.5">
                <p className="text-xs font-bold text-gray-800">Pilih Jaringan (Network)</p>
                <div className="flex flex-wrap gap-2">
                  {selectedWallet.networks.map((net) => {
                    const isActive = net.networkId === activeNetwork.networkId;
                    return (
                      <button
                        key={net.networkId}
                        onClick={() => setSelectedNetworkId(net.networkId)}
                        className={cn(
                          'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95',
                          isActive
                            ? 'bg-[#00AA5B] text-white border-[#00AA5B] shadow-2xs'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/40'
                        )}
                      >
                        {net.networkName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* QR Code & Wallet Address Card */}
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs flex flex-col items-center space-y-4">
                <div className="p-3.5 bg-white rounded-2xl border-2 border-emerald-100 shadow-xs">
                  <QRCodeSVG
                    value={activeNetwork.address}
                    size={172}
                    level="M"
                    includeMargin={false}
                  />
                </div>

                <div className="w-full space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                      Alamat Deposit {selectedWallet.symbol} ({activeNetwork.protocol})
                    </span>
                    <button
                      onClick={handleRotateAddress}
                      disabled={isRotating}
                      className="text-[11px] font-bold text-[#00AA5B] hover:text-[#008e4c] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={cn('w-3 h-3', isRotating && 'animate-spin')} />
                      <span>{isRotating ? 'Membuat...' : 'Buat Alamat Baru'}</span>
                    </button>
                  </div>

                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-between gap-2.5">
                    <p className="text-xs font-mono font-bold text-gray-900 break-all select-all leading-relaxed">
                      {activeNetwork.address}
                    </p>
                    <button
                      onClick={() => handleCopy(activeNetwork.address, `detail-${activeNetwork.networkId}`)}
                      className={cn(
                        'shrink-0 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95',
                        copiedKey === `detail-${activeNetwork.networkId}`
                          ? 'bg-[#00AA5B] text-white'
                          : 'bg-emerald-50 text-[#00AA5B] hover:bg-emerald-100 border border-emerald-200/70'
                      )}
                    >
                      {copiedKey === `detail-${activeNetwork.networkId}` ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Optional Destination Tag / Memo */}
                {activeNetwork.memo && (
                  <div className="w-full space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
                        {activeNetwork.memoLabel || 'Memo / Tag'} (Wajib Diisi)
                      </span>
                    </div>
                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 flex items-center justify-between gap-2">
                      <p className="text-sm font-mono font-extrabold text-amber-950 select-all">
                        {activeNetwork.memo}
                      </p>
                      <button
                        onClick={() => handleCopy(activeNetwork.memo || '', `memo-${activeNetwork.networkId}`)}
                        className={cn(
                          'shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer',
                          copiedKey === `memo-${activeNetwork.networkId}`
                            ? 'bg-amber-600 text-white'
                            : 'bg-white text-amber-800 border border-amber-300 hover:bg-amber-100'
                        )}
                      >
                        {copiedKey === `memo-${activeNetwork.networkId}` ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Network Metadata */}
                <div className="w-full pt-2 border-t border-gray-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Minimum Deposit</span>
                    <span className="font-bold text-gray-900">{activeNetwork.minDeposit}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Konfirmasi Jaringan</span>
                    <span className="font-bold text-gray-900">{activeNetwork.confirmations} konfirmasi</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Estimasi Masuk</span>
                    <span className="font-bold text-[#00AA5B]">{activeNetwork.estimatedTime}</span>
                  </div>
                </div>
              </div>

              {/* Warning Box */}
              <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 flex items-start gap-2.5 text-[11.5px] text-amber-900 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Perhatian Pengiriman Aset</p>
                  <p className="text-amber-800 mt-0.5">
                    Kirimkan hanya aset <strong>{selectedWallet.symbol}</strong> melalui jaringan{' '}
                    <strong>{activeNetwork.networkName}</strong> ke alamat di atas. Mengirim aset melalui jaringan yang berbeda dapat menyebabkan aset hilang permanen.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* ALL CRYPTO ASSETS ADDRESS LIST */
            <div className="p-4 space-y-3">
              {/* User Wallet Identity Banner */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-[#00AA5B] shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-gray-400">Dompet Crypto Pribadi</p>
                    <p className="text-sm font-bold text-gray-900 truncate">{displayName}</p>
                    <p className="text-[11px] text-gray-500 truncate">{activeEmail}</p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 text-[#00AA5B] text-[10px] font-bold border border-emerald-200/60">
                    <ShieldCheck className="w-3 h-3" />
                    Terverifikasi
                  </span>
                  <p className="text-[10px] text-gray-400 mt-1 font-mono">{wallets.length} Aset</p>
                </div>
              </div>

              {/* Search & Category Pills */}
              <div className="bg-white rounded-2xl border border-gray-100 p-3 shadow-2xs space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari koin, jaringan, atau alamat..."
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-[#00AA5B] focus:bg-white transition-all"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {(['Semua', 'Layer 1', 'ERC-20 / EVM', 'Meme & Alt'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={cn(
                        'px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer',
                        categoryFilter === cat
                          ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                          : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Wallet Address List */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs divide-y divide-gray-100 overflow-hidden">
                {filteredWallets.length > 0 ? (
                  filteredWallets.map((wallet) => {
                    const primaryNet = wallet.networks[0];
                    if (!primaryNet) return null;
                    const copyId = `list-${wallet.symbol}`;
                    const isCopied = copiedKey === copyId;

                    return (
                      <div
                        key={wallet.symbol}
                        onClick={() => {
                          setSelectedSymbol(wallet.symbol);
                          setSelectedNetworkId(primaryNet.networkId);
                        }}
                        className="p-3.5 hover:bg-emerald-50/30 active:bg-emerald-50/60 transition-colors cursor-pointer flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <AssetLogo symbol={`${wallet.symbol}USDT`} size="md" className="w-9 h-9 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-extrabold text-gray-900">{wallet.symbol}</span>
                              <span className="text-[11px] text-gray-500 truncate">{wallet.name}</span>
                              <span className="text-[9.5px] font-bold px-1.5 py-0.2 rounded bg-gray-100 text-gray-600">
                                {primaryNet.protocol}
                                {wallet.networks.length > 1 ? ` +${wallet.networks.length - 1}` : ''}
                              </span>
                            </div>
                            <p className="text-[11px] font-mono text-gray-600 mt-0.5 truncate">
                              {truncateAddress(primaryNet.address, 10, 8)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(primaryNet.address, copyId);
                            }}
                            className={cn(
                              'px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-all cursor-pointer',
                              isCopied
                                ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                                : 'bg-emerald-50 text-[#00AA5B] border-emerald-200/70 hover:bg-emerald-100'
                            )}
                            title={`Salin alamat ${wallet.symbol}`}
                          >
                            {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{isCopied ? 'Disalin' : 'Salin'}</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSymbol(wallet.symbol);
                              setSelectedNetworkId(primaryNet.networkId);
                            }}
                            className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-200 cursor-pointer"
                            title="Lihat QR & Detail Jaringan"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>

                          <ChevronRight className="w-4 h-4 text-gray-300" />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-12 text-center text-xs text-gray-400">
                    Tidak ada aset crypto yang cocok dengan pencarian Anda.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
