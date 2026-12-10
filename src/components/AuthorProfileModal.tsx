import React, { useState } from 'react';
import { X, Calendar, UserPlus, Check, MessageSquare, Share2 } from 'lucide-react';
import { UserProfileAvatar } from './UserProfileAvatar';
import { MetaVerifiedBadge, isMetaVerifiedUser } from './MetaVerifiedBadge';
import { cn } from '../lib/utils';

export interface AuthorProfileData {
  author: string;
  authorName: string;
  avatarId?: string;
  photoUrl?: string | null;
  isVerified?: boolean;
  bio?: string;
  followers?: string;
  postsCount?: number;
}

interface AuthorProfileModalProps {
  authorData: AuthorProfileData | null;
  onClose: () => void;
  posts?: any[];
}

export function AuthorProfileModal({ authorData, onClose, posts = [] }: AuthorProfileModalProps) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState<'Ideas' | 'Replies' | 'Charts'>('Ideas');

  if (!authorData) return null;

  const authorPosts = posts.filter(
    p => p.author?.toLowerCase().replace(/^@+/, '') === authorData.author?.toLowerCase().replace(/^@+/, '')
  );

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom-6 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-white">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-gray-900">Profil Investor</span>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          {/* Profile Card Header */}
          <div className="p-5 border-b border-gray-100">
            <div className="flex items-start justify-between mb-4">
              <UserProfileAvatar 
                avatarId={authorData.avatarId || 'avatar_1'} 
                customPhotoUrl={authorData.photoUrl} 
                size="lg" 
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsFollowing(!isFollowing)}
                  className={cn(
                    "flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer",
                    isFollowing 
                      ? "bg-gray-100 text-gray-700 hover:bg-gray-200" 
                      : "bg-[#00B26A] text-white hover:bg-[#009E5E]"
                  )}
                >
                  {isFollowing ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Mengikuti</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Ikuti</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Name & Handle */}
            <div className="flex items-center gap-1.5 mb-0.5">
              <h3 className="text-base font-bold text-gray-900">{authorData.authorName || authorData.author}</h3>
              {(authorData.isVerified && isMetaVerifiedUser(authorData.author, authorData.authorName)) || isMetaVerifiedUser(authorData.author, authorData.authorName) ? (
                <MetaVerifiedBadge className="w-4 h-4" />
              ) : null}
            </div>
            <p className="text-xs text-gray-500 font-medium mb-2.5">@{authorData.author}</p>

            <p className="text-xs text-gray-700 leading-relaxed mb-3">
              {authorData.bio || 'Trader & Investor Aktif Komunitas Garuda Invest. Fokus analisis teknikal dan fundamental bursa saham & kripto.'}
            </p>

            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-4">
              <Calendar className="w-3.5 h-3.5" />
              <span>Bergabung sejak 2024</span>
            </div>

            {/* Counts */}
            <div className="grid grid-cols-3 gap-2 py-2 px-3 bg-gray-50/80 rounded-2xl text-center border border-gray-100">
              <div>
                <p className="text-sm font-bold text-gray-900">{authorPosts.length || authorData.postsCount || 1}</p>
                <p className="text-[10px] text-gray-500">Postingan</p>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">{authorData.followers || '1.2k'}</p>
                <p className="text-[10px] text-gray-500">Pengikut</p>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">42</p>
                <p className="text-[10px] text-gray-500">Mengikuti</p>
              </div>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex items-center px-4 border-b border-gray-100">
            {(['Ideas', 'Replies', 'Charts'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "py-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer",
                  activeTab === tab 
                    ? "border-[#00B26A] text-[#00B26A]" 
                    : "border-transparent text-gray-500 hover:text-gray-700"
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Posts list */}
          <div className="divide-y divide-gray-100">
            {authorPosts.length > 0 ? (
              authorPosts.map((p, idx) => (
                <div key={`auth-p-${p.id || idx}`} className="p-4 hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="text-xs font-bold text-gray-900">{authorData.authorName}</span>
                    <span className="text-[10px] text-gray-400">{p.time || 'Baru saja'}</span>
                  </div>
                  {p.text && (
                    <p className="text-xs text-gray-800 leading-relaxed mb-2 whitespace-pre-line">
                      {p.text}
                    </p>
                  )}
                  {p.newsReport && (
                    <div className="mb-2 rounded-xl border border-gray-200/90 bg-white overflow-hidden flex items-stretch">
                      <div className="w-16 bg-[#f3f4f6] flex items-center justify-center shrink-0">
                        <span className="text-[11px] font-bold text-gray-900">{p.newsReport.ticker || 'INFO'}</span>
                      </div>
                      <div className="p-2 flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-gray-900 line-clamp-2">{p.newsReport.title}</h4>
                      </div>
                    </div>
                  )}
                  {p.mediaUrl && (
                    <div className="rounded-xl overflow-hidden border border-gray-100 mb-2 bg-gray-50/40">
                      <img src={p.mediaUrl} alt="Post media" referrerPolicy="no-referrer" className="w-full h-auto block" />
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="py-10 text-center text-xs text-gray-400">
                Belum ada postingan terbaru
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
