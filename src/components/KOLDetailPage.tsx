import React, { useState, useEffect } from 'react';
import { ArrowLeft, Info, Plus, Trash2, Edit3, X, ShieldCheck, Camera, Building2, MapPin, Calendar } from 'lucide-react';
import { cn } from '../lib/utils';
import { KOLItem } from './WatchlistKOL';
import { useAuth } from '../contexts/AuthContext';

export interface PortfolioCompany {
  id: string;
  companyName: string;
  companyLogo?: string;
  role: string;
  employmentType: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  location: string;
  description: string;
}

const DEFAULT_PORTFOLIO_COMPANIES: Record<string, PortfolioCompany[]> = {
  'dewangga': [
    {
      id: 'c1',
      companyName: 'PT SCS Stock Crypto Sekuritas Indonesia',
      companyLogo: '',
      role: 'Founder & CEO',
      employmentType: 'Full-time',
      startDate: '2025',
      endDate: 'Present',
      isCurrent: true,
      location: 'Indonesia',
      description: 'Crypto trading and financial technology company.'
    },
    {
      id: 'c2',
      companyName: 'PT Dewangga Multi Investama',
      companyLogo: '',
      role: 'CEO & Founder',
      employmentType: 'Full-time',
      startDate: '2021',
      endDate: 'Present',
      isCurrent: true,
      location: 'Jakarta, Indonesia',
      description: 'Leading investment holding and venture capital firm across Southeast Asia.'
    }
  ],
  '1': [
    {
      id: 'c10',
      companyName: 'PT Akademi Crypto Nusantara',
      companyLogo: '',
      role: 'Co-Founder',
      employmentType: 'Full-time',
      startDate: '2023',
      endDate: 'Present',
      isCurrent: true,
      location: 'Jakarta, Indonesia',
      description: 'Crypto education and market research platform.'
    }
  ]
};

interface KOLDetailPageProps {
  kol: KOLItem;
  onBack: () => void;
  onSelectAsset?: (symbol: string) => void;
}

export function KOLDetailPage({ kol, onBack, onSelectAsset }: KOLDetailPageProps) {
  const { user } = useAuth();
  const currentUserEmail = user?.email || localStorage.getItem('pstock_user_email') || '';
  const isOwner = currentUserEmail === 'dewanggamiliarder@gmail.com';

  // Companies state per profile
  const [companies, setCompanies] = useState<PortfolioCompany[]>(() => {
    try {
      const saved = localStorage.getItem(`scs_kol_companies_${kol.id}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_PORTFOLIO_COMPANIES[kol.id] || DEFAULT_PORTFOLIO_COMPANIES['1'] || [];
  });

  // Profile bio & avatar state
  const [bio, setBio] = useState<string>(() => {
    return localStorage.getItem(`scs_kol_bio_${kol.id}`) || kol.visitors ? 'Professional leader & entrepreneur.' : '';
  });

  const [avatar, setAvatar] = useState<string>(() => {
    return localStorage.getItem(`scs_kol_avatar_${kol.id}`) || kol.avatar;
  });

  // Modals state
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editBio, setEditBio] = useState(bio);
  const [editName, setEditName] = useState(kol.name);
  const [editAvatarPreview, setEditAvatarPreview] = useState(avatar);

  // Company Form Modal state (Add / Edit)
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  
  const [formName, setFormName] = useState('');
  const [formLogo, setFormLogo] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formEmploymentType, setFormEmploymentType] = useState('Full-time');
  const [formStartDate, setFormStartDate] = useState('2025');
  const [formEndDate, setFormEndDate] = useState('Present');
  const [formIsCurrent, setFormIsCurrent] = useState(true);
  const [formLocation, setFormLocation] = useState('Indonesia');
  const [formDescription, setFormDescription] = useState('');

  // Delete confirmation modal state
  const [companyToDelete, setCompanyToDelete] = useState<PortfolioCompany | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(`scs_kol_companies_${kol.id}`, JSON.stringify(companies));
      localStorage.setItem(`scs_kol_bio_${kol.id}`, bio);
      localStorage.setItem(`scs_kol_avatar_${kol.id}`, avatar);
    } catch {}
  }, [companies, bio, avatar, kol.id]);

  // Handle native file picker for profile avatar
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setEditAvatarPreview(result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle native file picker for company logo
  const handleCompanyLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setFormLogo(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setBio(editBio);
    setAvatar(editAvatarPreview);
    kol.name = editName.trim() || kol.name;
    kol.avatar = editAvatarPreview;

    try {
      localStorage.setItem(`scs_kol_avatar_${kol.id}`, editAvatarPreview);
      localStorage.setItem(`scs_kol_name_${kol.id}`, kol.name);
      localStorage.setItem(`scs_kol_bio_${kol.id}`, editBio);

      const savedKols = localStorage.getItem('scs_watchlist_kol_data');
      if (savedKols) {
        const parsed = JSON.parse(savedKols);
        const updated = parsed.map((k: any) => k.id === kol.id ? { ...k, name: kol.name, avatar: editAvatarPreview } : k);
        localStorage.setItem('scs_watchlist_kol_data', JSON.stringify(updated));
      }
    } catch {}

    setShowEditProfileModal(false);
  };

  const openAddCompanyModal = () => {
    setEditingCompanyId(null);
    setFormName('');
    setFormLogo('');
    setFormRole('');
    setFormEmploymentType('Full-time');
    setFormStartDate('2025');
    setFormEndDate('Present');
    setFormIsCurrent(true);
    setFormLocation('Indonesia');
    setFormDescription('');
    setShowCompanyModal(true);
  };

  const openEditCompanyModal = (comp: PortfolioCompany) => {
    setEditingCompanyId(comp.id);
    setFormName(comp.companyName);
    setFormLogo(comp.companyLogo || '');
    setFormRole(comp.role);
    setFormEmploymentType(comp.employmentType || 'Full-time');
    setFormStartDate(comp.startDate);
    setFormEndDate(comp.endDate);
    setFormIsCurrent(comp.isCurrent);
    setFormLocation(comp.location);
    setFormDescription(comp.description);
    setShowCompanyModal(true);
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const companyData: PortfolioCompany = {
      id: editingCompanyId || Date.now().toString(),
      companyName: formName.trim(),
      companyLogo: formLogo.trim(),
      role: formRole.trim() || 'Founder & CEO',
      employmentType: formEmploymentType,
      startDate: formStartDate.trim() || '2025',
      endDate: formIsCurrent ? 'Present' : (formEndDate.trim() || '2025'),
      isCurrent: formIsCurrent,
      location: formLocation.trim() || 'Indonesia',
      description: formDescription.trim()
    };

    if (editingCompanyId) {
      setCompanies(companies.map(c => c.id === editingCompanyId ? companyData : c));
    } else {
      setCompanies([companyData, ...companies]);
    }

    setShowCompanyModal(false);
  };

  const confirmDeleteCompany = () => {
    if (!companyToDelete) return;
    setCompanies(companies.filter(c => c.id !== companyToDelete.id));
    setCompanyToDelete(null);
  };

  return (
    <div className="flex flex-col h-full bg-white select-none overflow-y-auto no-scrollbar animate-fade-in z-50">
      {/* TOP HEADER */}
      <header className="flex h-14 items-center justify-between px-4 bg-white sticky top-0 z-30 border-b border-gray-100">
        <button 
          onClick={onBack}
          className="p-1 text-gray-700 hover:text-black active:scale-95 transition-transform cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>

        <h1 className="text-[16px] font-extrabold text-gray-900 tracking-tight">
          {kol.name}
        </h1>

        <button 
          onClick={() => {
            if (isOwner) {
              setShowEditProfileModal(true);
            } else {
              alert(`Informasi Profil & Portfolio Resmi ${kol.name} di BrusaSCS.`);
            }
          }}
          className="p-1 text-gray-700 hover:text-black active:scale-95 transition-transform cursor-pointer"
          aria-label="Informasi"
        >
          <Info className="w-5 h-5" strokeWidth={1.75} />
        </button>
      </header>

      {/* PROFILE DETAILS SECTION */}
      <div className="px-5 pt-4 pb-4">
        <div className="flex items-start gap-4 mb-3">
          {/* Avatar */}
          <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-gray-200 shadow-xs bg-gray-100">
            <img src={avatar} alt={kol.name} className="w-full h-full object-cover" />
          </div>

          {/* Name, Badge & Visitors */}
          <div className="flex flex-col flex-1">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-gray-900 tracking-tight">{kol.name}</h2>
              {isOwner && (
                <button
                  onClick={() => setShowEditProfileModal(true)}
                  className="text-[11px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Kelola Profil & Portfolio
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                #{kol.rank} Cuan, Cuan, Cuan
              </span>
              <div className="flex items-center gap-1 text-gray-500 text-xs font-medium">
                <svg className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                </svg>
                <span>{kol.visitors}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Social Icons (X & TikTok) */}
        <div className="flex items-center gap-3 mb-3 text-gray-800">
          <div className="w-6 h-6 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-black shadow-2xs">
            𝕏
          </div>
          <div className="w-6 h-6 rounded-full bg-black text-white flex items-center justify-center text-xs font-black shadow-2xs">
            ♪
          </div>
        </div>

        {/* Bio Text */}
        <p className="text-xs text-gray-600 font-medium leading-relaxed mb-4">
          {bio}
        </p>

        {/* Disclaimer Box */}
        <div className="flex items-center gap-2.5 bg-gray-100/90 rounded-xl px-3.5 py-2.5 mb-5 text-gray-600 text-xs font-medium">
          <Info className="w-4 h-4 text-gray-500 shrink-0" />
          <span>Bukan saran investasi. Aset kripto mengandung risiko. Lakukan riset sebelum berinvestasi.</span>
        </div>
      </div>

      {/* PORTFOLIO SECTION HEADER */}
      <div className="px-5 pb-3 flex items-center justify-between border-b border-gray-100">
        <h3 className="text-sm font-extrabold text-gray-900 tracking-tight">
          Portfolio {kol.name}
        </h3>
        {isOwner && (
          <button
            onClick={openAddCompanyModal}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Perusahaan
          </button>
        )}
      </div>

      {/* PORTFOLIO COMPANIES LIST */}
      <div className="flex-1 px-5 py-4 pb-16">
        {companies.length === 0 ? (
          <div className="py-12 px-6 text-center flex flex-col items-center justify-center bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 my-4">
            <Building2 className="w-10 h-10 text-gray-300 mb-2" />
            <p className="text-sm font-bold text-gray-700 mb-1">Belum ada perusahaan</p>
            <p className="text-xs text-gray-400 mb-4">Tambahkan perusahaan atau bisnis yang Anda pimpin.</p>
            {isOwner && (
              <button
                onClick={openAddCompanyModal}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Tambah Perusahaan
              </button>
            )}
          </div>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-200">
            {companies.map((comp) => (
              <div key={comp.id} className="relative flex items-start gap-4 group bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-2xs hover:shadow-xs transition-all">
                {/* Timeline Dot on left */}
                <div className="absolute -left-6 top-5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white ring-2 ring-emerald-200"></div>

                {/* Company Logo Thumbnail / Fallback Initials */}
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-900 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm border border-gray-200">
                  {comp.companyLogo ? (
                    <img src={comp.companyLogo} alt={comp.companyName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{comp.companyName.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'SCS'}</span>
                  )}
                </div>

                {/* Company Details */}
                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-black text-gray-950 tracking-tight truncate">{comp.role}</h4>
                    {isOwner && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditCompanyModal(comp)}
                          className="p-1 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                          title="Edit Perusahaan"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setCompanyToDelete(comp)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Perusahaan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <span className="text-xs font-bold text-gray-800 mt-0.5 truncate">{comp.companyName} · {comp.employmentType}</span>
                  <div className="flex items-center gap-1 text-xs text-gray-500 font-medium mt-1">
                    <Calendar className="w-3 h-3 text-gray-400 shrink-0" />
                    <span>{comp.startDate} – {comp.endDate}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-500 font-medium mt-0.5">
                    <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                    <span>{comp.location}</span>
                  </div>
                  {comp.description && (
                    <p className="text-xs text-gray-600 font-normal mt-2 leading-relaxed bg-gray-50 p-2.5 rounded-xl border border-gray-100">{comp.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* EDIT PROFILE MODAL */}
      {showEditProfileModal && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900">Kelola Profil & Portfolio {kol.name}</h3>
              <button onClick={() => setShowEditProfileModal(false)} className="text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Profile Picture Upload using native file picker */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">Foto Profil</label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-200 bg-gray-100 shrink-0">
                    <img src={editAvatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                  <label className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors">
                    <Camera className="w-4 h-4" /> Ubah Foto Profil
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleAvatarFileChange} 
                      className="hidden" 
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nama Profil</label>
                <input 
                  type="text" 
                  value={editName} 
                  onChange={(e) => setEditName(e.target.value)} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Bio / Deskripsi</label>
                <textarea 
                  value={editBio} 
                  onChange={(e) => setEditBio(e.target.value)} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 h-24"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowEditProfileModal(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer shadow-xs"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT COMPANY MODAL */}
      {showCompanyModal && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900">
                {editingCompanyId ? 'Edit Perusahaan' : 'Tambah Perusahaan'}
              </h3>
              <button onClick={() => setShowCompanyModal(false)} className="text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCompany} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nama Perusahaan</label>
                <input 
                  type="text" 
                  value={formName} 
                  onChange={(e) => setFormName(e.target.value)} 
                  placeholder="Contoh: PT SCS Stock Crypto Sekuritas Indonesia" 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              {/* Company Logo Native File Picker */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">Logo Perusahaan</label>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-900 text-white font-black text-xs flex items-center justify-center border border-gray-200 shrink-0">
                    {formLogo ? (
                      <img src={formLogo} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <span>LOGO</span>
                    )}
                  </div>
                  <label className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors">
                    <Camera className="w-4 h-4" /> Upload Logo
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleCompanyLogoFileChange} 
                      className="hidden" 
                    />
                  </label>
                  {formLogo && (
                    <button
                      type="button"
                      onClick={() => setFormLogo('')}
                      className="text-xs text-red-600 hover:underline cursor-pointer font-bold"
                    >
                      Hapus Logo
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Jabatan</label>
                  <input 
                    type="text" 
                    value={formRole} 
                    onChange={(e) => setFormRole(e.target.value)} 
                    placeholder="Contoh: Founder & CEO" 
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tipe Pekerjaan</label>
                  <select 
                    value={formEmploymentType} 
                    onChange={(e) => setFormEmploymentType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Self-employed">Self-employed</option>
                    <option value="Freelance">Freelance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tahun Mulai</label>
                  <input 
                    type="text" 
                    value={formStartDate} 
                    onChange={(e) => setFormStartDate(e.target.value)} 
                    placeholder="Contoh: 2025" 
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tahun Selesai</label>
                  <input 
                    type="text" 
                    value={formEndDate} 
                    onChange={(e) => setFormEndDate(e.target.value)} 
                    placeholder="Contoh: Present" 
                    disabled={formIsCurrent}
                    className={cn("w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500", formIsCurrent && "bg-gray-100 text-gray-400")}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="isCurrentPresent" 
                  checked={formIsCurrent} 
                  onChange={(e) => {
                    setFormIsCurrent(e.target.checked);
                    if (e.target.checked) setFormEndDate('Present');
                  }}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="isCurrentPresent" className="text-xs font-bold text-gray-700 cursor-pointer">
                  Saya masih bekerja di peran ini (Present)
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Lokasi</label>
                <input 
                  type="text" 
                  value={formLocation} 
                  onChange={(e) => setFormLocation(e.target.value)} 
                  placeholder="Contoh: Jakarta, Indonesia" 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Deskripsi Singkat</label>
                <textarea 
                  value={formDescription} 
                  onChange={(e) => setFormDescription(e.target.value)} 
                  placeholder="Contoh: Crypto trading and financial technology company." 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 h-20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowCompanyModal(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer shadow-xs"
                >
                  Simpan Perusahaan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {companyToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl animate-scale-up text-center">
            <h3 className="text-base font-bold text-gray-900 mb-2">Hapus Perusahaan</h3>
            <p className="text-xs text-gray-600 mb-6">
              Apakah Anda yakin ingin menghapus perusahaan <span className="font-bold">{companyToDelete.companyName}</span>?
            </p>
            <div className="flex items-center justify-center gap-3">
              <button 
                onClick={() => setCompanyToDelete(null)}
                className="flex-1 px-4 py-2 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button 
                onClick={confirmDeleteCompany}
                className="flex-1 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer shadow-xs"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
