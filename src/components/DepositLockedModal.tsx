import React from 'react';
import { Lock, ShieldAlert, CheckCircle2, X } from 'lucide-react';

interface DepositLockedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DepositLockedModal({ isOpen, onClose }: DepositLockedModalProps) {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200 text-center relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Lock Icon Emblem */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mb-4 shadow-xs">
          <Lock className="w-8 h-8 stroke-[2.2]" />
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/80 text-amber-800 text-[11px] font-bold mb-2.5">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
          <span>Pemeliharaan Sistem</span>
        </div>

        {/* Title */}
        <h3 className="text-lg font-black text-gray-900 tracking-tight mb-2">
          Menu Deposit Sedang Dikunci
        </h3>

        {/* Description */}
        <p className="text-xs text-gray-500 leading-relaxed mb-5">
          Untuk sementara waktu, akses menu dan layanan transaksi deposit (RDN Bank Jago, QRIS, dan Bank Transfer) sedang dikunci untuk pemeliharaan sistem berkala.
        </p>

        {/* Security Checklist */}
        <div className="bg-gray-50 rounded-2xl p-3.5 space-y-2 text-left mb-6 border border-gray-100">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#00AA5B] shrink-0 mt-0.5" />
            <span className="text-[11.5px] text-gray-700 font-medium">Saldo dan portofolio saham Anda tetap aman 100%.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#00AA5B] shrink-0 mt-0.5" />
            <span className="text-[11.5px] text-gray-700 font-medium">Fitur perdagangan saham (Jual & Beli) tetap aktif normal.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#00AA5B] shrink-0 mt-0.5" />
            <span className="text-[11.5px] text-gray-700 font-medium">Layanan penarikan dana (Withdraw) tetap dapat digunakan.</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onClose}
          className="w-full py-3 px-4 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold transition-all active:scale-[0.98] shadow-md cursor-pointer"
        >
          Saya Mengerti
        </button>
      </div>
    </div>
  );
}
