import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface WelcomePageProps {
  onLogin: () => void;
}

const CAROUSEL_SLIDES = [
  {
    title: 'Beli Saham di BrusaSCS Aja',
    subtitle: 'Swipe. Order. Done. Semudah itu.\nTanpa harus baca manual.'
  },
  {
    title: 'Fitur Charting Kelas Dunia',
    subtitle: 'Analisis teknikal lengkap dengan ratusan indikator\ndan gambar grafik interaktif real-time.'
  },
  {
    title: 'Komunitas Stream & Diskusi Saham',
    subtitle: 'Temukan ide trading, analisis $BBCA, dan insight\nbersama ribuan investor terverifikasi.'
  },
  {
    title: 'Buka Rekening RDN 100% Online',
    subtitle: 'Proses kilat tanpa kirim dokumen fisik,\naman, terpercaya, dan bebas ribet.'
  },
  {
    title: 'Pantau IHSG & Portofolio Real-time',
    subtitle: 'Tracking gain/loss, dividen, dan antrian order\nsecara live detik demi detik.'
  },
  {
    title: 'Riset Fundamental & Financials Lengkap',
    subtitle: 'Akses laporan keuangan, rasio PE/PBV,\nhingga aksi korporasi emiten terlengkap.'
  },
  {
    title: 'Order Otomatis & Smart Trading',
    subtitle: 'Pasang Auto Order, Stop Loss, dan Take Profit\nuntuk mengamankan profit Anda 24/7.'
  }
];

export function WelcomePage({ onLogin }: WelcomePageProps) {
  const { 
    loginWithEmail, 
    registerWithEmail, 
    loginWithGoogle 
  } = useAuth();

  const [view, setView] = useState<'welcome' | 'login' | 'register'>('welcome');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Auto rotate carousel gently
  useEffect(() => {
    if (view !== 'welcome') return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [view]);

  const formatAuthError = (err: any) => {
    const msg = String(err?.message || '');
    const code = String(err?.code || '');
    
    if (code.includes('popup-closed-by-user') || msg.includes('popup-closed-by-user')) {
      return 'Jendela login Google ditutup sebelum selesai.';
    }
    if (code.includes('email-already-in-use') || msg.includes('email-already-in-use')) {
      return 'Email ini sudah terdaftar. Silakan masukkan password Anda untuk masuk.';
    }
    if (code.includes('invalid-email') || msg.includes('invalid-email')) {
      return 'Format alamat email tidak valid.';
    }
    if (code.includes('weak-password') || msg.includes('weak-password')) {
      return 'Password terlalu singkat, minimal 6 karakter.';
    }
    if (code.includes('wrong-password') || code.includes('user-not-found') || code.includes('invalid-credential') || msg.includes('invalid-credential')) {
      return 'Email atau password belum sesuai. Periksa kembali data akun Anda.';
    }
    return msg || 'Gagal melakukan autentikasi. Silakan coba kembali.';
  };

  const handleEmailLogin = async () => {
    if (!email.trim() || !password) {
      setError('Harap masukkan email dan kata sandi.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await loginWithEmail(email.trim(), password);
      onLogin();
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailRegister = async () => {
    if (!email.trim() || !password) {
      setError('Harap masukkan email dan kata sandi.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await registerWithEmail(email.trim(), password);
      onLogin();
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError('');
      await loginWithGoogle();
      onLogin();
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // VIEW: LOGIN / REGISTER FORM
  // ==========================================
  if (view === 'login' || view === 'register') {
    const isLogin = view === 'login';
    return (
      <div className="flex flex-col h-full bg-white px-6 pt-8 pb-6 overflow-y-auto no-scrollbar animate-in fade-in duration-200">
        {/* Top Header */}
        <div className="flex items-center justify-between mb-6">
          <button 
            onClick={() => {
              setError('');
              setView('welcome');
            }}
            className="flex items-center gap-1.5 text-gray-600 hover:text-gray-900 font-semibold text-sm transition-colors cursor-pointer p-1 -ml-1"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Kembali</span>
          </button>
          
          {/* Brand Logo in header */}
          <div className="flex items-center">
            <span className="text-[17px] font-black tracking-tight text-gray-900">Stock</span>
            <span className="text-[17px] font-black tracking-tight text-[#00B26A]">bit</span>
            <div className="ml-0.5 flex flex-col gap-0.5 mb-1.5">
              <div className="flex gap-0.5">
                <span className="w-1 h-1 bg-[#00B26A] rounded-2xs"></span>
                <span className="w-1 h-1 bg-[#9333EA] rounded-2xs"></span>
              </div>
              <div className="flex gap-0.5">
                <span className="w-1 h-1 bg-[#3B82F6] rounded-2xs"></span>
                <span className="w-1 h-1 bg-[#F59E0B] rounded-2xs"></span>
              </div>
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-1 tracking-tight">
          {isLogin ? 'Masuk ke Akun' : 'Daftar Akun Baru'}
        </h1>
        <p className="text-xs text-gray-500 mb-6 leading-relaxed">
          {isLogin 
            ? 'Masuk menggunakan akun Google atau email Anda.' 
            : 'Daftar menggunakan akun Google atau email Anda untuk mulai berinvestasi.'}
        </p>

        {/* Primary Action: Google Sign In */}
        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-800 font-bold py-3.5 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-50 active:scale-[0.99] transition-all shadow-xs disabled:opacity-50 text-[13px] mb-5 cursor-pointer"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>{isLogin ? 'Masuk dengan Akun Google' : 'Daftar dengan Akun Google'}</span>
        </button>

        <div className="relative flex py-2 items-center mb-5">
          <div className="flex-grow border-t border-gray-200"></div>
          <span className="flex-shrink mx-3 text-gray-400 text-[11px] font-semibold uppercase tracking-wider">
            atau gunakan email
          </span>
          <div className="flex-grow border-t border-gray-200"></div>
        </div>

        {/* Input Fields */}
        <div className="space-y-3.5 mb-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#00B26A] text-sm bg-gray-50/50 focus:bg-white transition-colors"
              placeholder="nama@email.com"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-gray-700">Kata Sandi</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[11px] text-gray-500 hover:text-gray-800 flex items-center gap-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPassword ? 'Sembunyikan' : 'Lihat'}</span>
              </button>
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#00B26A] text-sm bg-gray-50/50 focus:bg-white transition-colors"
              placeholder="Minimal 6 karakter"
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">{error}</div>
          </div>
        )}

        <button
          onClick={isLogin ? handleEmailLogin : handleEmailRegister}
          disabled={loading || !email.trim() || !password}
          className="w-full bg-[#00B26A] text-white font-bold py-3.5 rounded-xl disabled:opacity-50 hover:bg-[#009659] active:scale-[0.99] transition-all text-sm shadow-md mb-4 cursor-pointer"
        >
          {loading ? 'Memproses...' : isLogin ? 'Masuk' : 'Daftar Akun'}
        </button>

        <div className="text-center mt-auto pb-4">
          <button
            onClick={() => {
              setError('');
              setView(isLogin ? 'register' : 'login');
            }}
            className="text-xs text-gray-600 hover:text-[#00B26A] transition-colors cursor-pointer"
          >
            {isLogin ? (
              <span>Belum punya akun? <strong className="text-[#00B26A] font-bold">Daftar di sini</strong></span>
            ) : (
              <span>Sudah punya akun? <strong className="text-[#00B26A] font-bold">Masuk di sini</strong></span>
            )}
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: WELCOME / LANDING PAGE (EXACT AS SCREENSHOT)
  // ==========================================
  return (
    <div className="flex flex-col h-full bg-white select-none justify-between overflow-hidden relative">
      {/* TOP HEADER: Stockbit Logo & Indonesian Language Toggle Pill */}
      <header className="flex items-center justify-between px-6 pt-8 pb-2 shrink-0 z-20">
        {/* Stockbit Logo */}
        <div className="flex items-center cursor-default">
          <div className="relative flex items-center">
            <span className="text-[22px] font-black tracking-tight text-[#111827]">
              BrusaSCS
            </span>
            {/* Pixel / Bar Mark Icon next to Logo */}
            <div className="ml-1 -mt-2 flex flex-col gap-[2px]">
              <div className="flex gap-[2px]">
                <div className="w-[4px] h-[4px] bg-[#00B26A] rounded-[1px]"></div>
                <div className="w-[4px] h-[4px] bg-[#9333EA] rounded-[1px]"></div>
              </div>
              <div className="flex gap-[2px]">
                <div className="w-[4px] h-[4px] bg-[#2563EB] rounded-[1px]"></div>
                <div className="w-[4px] h-[4px] bg-[#F59E0B] rounded-[1px]"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Indonesian Flag Language Selector Pill */}
        <div className="flex items-center justify-start bg-white border border-gray-200/90 rounded-full w-[46px] h-[26px] p-[2.5px] shadow-2xs">
          <div className="w-[20px] h-[20px] rounded-full overflow-hidden border border-gray-200 shadow-2xs flex flex-col shrink-0">
            <div className="bg-[#E53E3E] h-1/2 w-full"></div>
            <div className="bg-white h-1/2 w-full"></div>
          </div>
        </div>
      </header>

      {/* CENTERPIECE: Stockbit Smartphone Vector Art & Floating Line-Art Icons */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 relative my-auto">
        <div className="relative w-full max-w-[320px] h-[290px] flex items-center justify-center">
          {/* Mint Pastel Backdrop Circle */}
          <div className="absolute w-[240px] h-[240px] rounded-full bg-[#E6FBF3] -z-10 transition-transform duration-700"></div>

          {/* Floating Line-Art Graphics Around Phone */}
          {/* 1. Left Circle 'o' */}
          <div className="absolute left-10 top-14 w-2.5 h-2.5 rounded-full border-[1.75px] border-[#1F2937]/90"></div>

          {/* 2. Left Hollow Candlestick / Bar */}
          <div className="absolute left-6 top-24 w-3.5 h-10 border-[2px] border-[#1F2937]/90 rounded-[2px] transform -rotate-6"></div>

          {/* 3. Left Purple Plus '+' */}
          <div className="absolute left-4 bottom-24 text-[#9333EA] text-base font-black select-none">+</div>

          {/* 4. Left Big Sparkling Mint Star */}
          <svg className="absolute left-6 bottom-14 w-7 h-7 text-[#00B26A] fill-current" viewBox="0 0 24 24">
            <path d="M12 0 C12 6.6 17.4 12 24 12 C17.4 12 12 17.4 12 24 C12 17.4 6.6 12 0 12 C6.6 12 12 0 12 0 Z" />
          </svg>

          {/* 5. Left Small Sparkle Star */}
          <svg className="absolute left-10 bottom-8 w-4 h-4 text-[#34D399] fill-current" viewBox="0 0 24 24">
            <path d="M12 0 C12 6.6 17.4 12 24 12 C17.4 12 12 17.4 12 24 C12 17.4 6.6 12 0 12 C6.6 12 12 0 12 0 Z" />
          </svg>

          {/* 6. Right Dual Hollow Candlestick Bars */}
          <div className="absolute right-7 top-14 flex items-end gap-1.5 transform rotate-6">
            <div className="w-3.5 h-12 border-[2px] border-[#1F2937]/90 rounded-[2px]"></div>
            <div className="w-3.5 h-8 border-[2px] border-[#1F2937]/90 rounded-[2px]"></div>
          </div>

          {/* 7. Right Mint Sparkle Star */}
          <svg className="absolute right-9 top-32 w-5 h-5 text-[#00B26A] fill-current" viewBox="0 0 24 24">
            <path d="M12 0 C12 6.6 17.4 12 24 12 C17.4 12 12 17.4 12 24 C12 17.4 6.6 12 0 12 C6.6 12 12 0 12 0 Z" />
          </svg>

          {/* 8. Right Circle 'o' */}
          <div className="absolute right-9 bottom-28 w-2.5 h-2.5 rounded-full border-[1.75px] border-[#1F2937]/90"></div>

          {/* 9. Right Sparkling Star */}
          <svg className="absolute right-7 bottom-16 w-5 h-5 text-[#00B26A] fill-current" viewBox="0 0 24 24">
            <path d="M12 0 C12 6.6 17.4 12 24 12 C17.4 12 12 17.4 12 24 C12 17.4 6.6 12 0 12 C6.6 12 12 0 12 0 Z" />
          </svg>

          {/* Center Smartphone Graphic */}
          <div className="relative w-[158px] h-[215px] bg-white border-[2.75px] border-[#1F2937] rounded-[22px] shadow-xs flex flex-col items-center pt-3 pb-3 px-3 z-10 overflow-hidden">
            {/* Top Speaker / Notch Pill */}
            <div className="w-12 h-[5px] bg-[#1F2937] rounded-full mb-3 shrink-0"></div>

            {/* Inside Screen Graphic Content */}
            <div className="w-full flex-1 flex flex-col justify-between relative">
              {/* Pastel Mint Circle */}
              <div className="w-7 h-7 rounded-full bg-[#D1FAE5] mt-1 ml-1"></div>

              {/* Purple Chart Line Vector */}
              <svg 
                className="w-full h-16 my-auto overflow-visible" 
                viewBox="0 0 130 60" 
                fill="none"
              >
                <path 
                  d="M 5,42 L 18,33 L 28,34 L 56,34 L 66,44 L 80,18 L 94,30 L 112,6" 
                  stroke="#7E57C2" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                />
              </svg>

              {/* Green "Beli" Button */}
              <button 
                type="button"
                className="w-full bg-[#00B26A] hover:bg-[#009659] text-white font-bold text-[13px] py-2 rounded-lg text-center shadow-2xs transition-colors cursor-pointer select-none"
              >
                Beli
              </button>
            </div>
          </div>

          {/* Under-phone Horizontal Baseline */}
          <div className="absolute -bottom-1 left-4 right-4 flex items-center justify-center">
            <div className="w-[90%] h-[2.5px] bg-[#1F2937] rounded-full"></div>
          </div>
        </div>

        {/* Base Divider Platform Line below illustration (matching screenshot) */}
        <div className="w-[88%] max-w-[340px] h-[2.5px] bg-[#1F2937] rounded-full mt-4"></div>
      </div>

      {/* TEXT CONTENT & SLIDER DOTS */}
      <div className="px-6 text-center shrink-0 mb-4">
        {/* Slide Title */}
        <h2 className="text-[19px] sm:text-[21px] font-bold text-[#111827] mb-2 tracking-tight transition-all duration-300">
          {CAROUSEL_SLIDES[currentSlide].title}
        </h2>

        {/* Slide Subtitle */}
        <p className="text-[12px] sm:text-[13px] text-gray-500 font-normal leading-relaxed whitespace-pre-line min-h-[38px] transition-all duration-300">
          {CAROUSEL_SLIDES[currentSlide].subtitle}
        </p>

        {/* Pagination Dots (matching 7 horizontal dots from screenshot) */}
        <div className="flex items-center justify-center gap-1.5 mt-4">
          {CAROUSEL_SLIDES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                currentSlide === idx 
                  ? 'w-5 h-1.5 bg-[#00B26A]' 
                  : 'w-1.5 h-1.5 bg-gray-300 hover:bg-gray-400'
              }`}
            />
          ))}
        </div>
      </div>

      {/* BOTTOM ACTION BUTTONS: Daftar (Green Fill) & Masuk (Green Text) */}
      <footer className="px-6 pb-10 pt-2 flex flex-col gap-3 shrink-0">
        {/* Primary Action: Daftar */}
        <button
          onClick={() => {
            setError('');
            setView('register');
          }}
          className="w-full bg-[#00B26A] hover:bg-[#009e5e] active:bg-[#008f54] text-white font-bold text-[14px] py-3.5 rounded-xl shadow-xs transition-all active:scale-[0.99] cursor-pointer"
        >
          Daftar
        </button>

        {/* Secondary Action: Masuk */}
        <button
          onClick={() => {
            setError('');
            setView('login');
          }}
          className="w-full text-[#00B26A] hover:text-[#009e5e] active:text-[#008f54] font-bold text-[14px] py-2 transition-colors cursor-pointer text-center"
        >
          Masuk
        </button>
      </footer>
    </div>
  );
}
