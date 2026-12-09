import React from 'react';
import { cn } from '../lib/utils';

// Official list of specific verified users / institutions allowed to display Meta Verified badge
const VERIFIED_USER_HANDLES = new Set([
  'dewanggamiliarder',
  'dewangga',
  'dewanggainvestama',
  'dewangga investama',
  'brusasekuritas',
  'brusa sekuritas',
  'bursasekuritas',
  'bursa sekuritas',
  'garudaalpharesearch',
  'garuda alpha research',
  'garudainvest',
  'garuda invest',
  'teddyed'
]);

export function isMetaVerifiedUser(
  handleOrUsername?: string | null,
  displayNameOrEmail?: string | null,
  uid?: string | null
): boolean {
  const candidates = [handleOrUsername, displayNameOrEmail, uid]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase().replace(/^@+/, ''));

  for (const val of candidates) {
    if (VERIFIED_USER_HANDLES.has(val)) return true;
    const compact = val.replace(/\s+/g, '');
    if (VERIFIED_USER_HANDLES.has(compact)) return true;
    if (val === 'dewanggamiliarder@gmail.com' || val.startsWith('dewanggamiliarder@')) return true;
    if (val.includes('brusa sekuritas') || val.includes('brusasekuritas')) return true;
    if (val.includes('dewangga investama')) return true;
    if (val.includes('garuda alpha research')) return true;
  }

  return false;
}

interface MetaVerifiedBadgeProps {
  className?: string;
}

/**
 * Meta Verified official blue checkmark badge (#0095F6 scalloped seal + smooth white check)
 */
export const MetaVerifiedBadge: React.FC<MetaVerifiedBadgeProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    className={cn('inline-block shrink-0', className)}
    fill="none"
    aria-label="Meta Verified"
    role="img"
  >
    <title>Terverifikasi</title>
    {/* Official Meta Verified #0095F6 Scalloped Seal */}
    <path
      d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.67-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91c-1.31.67-2.19 1.91-2.19 3.34s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
      fill="#0095F6"
    />
    {/* Crisp Meta Rounded White Checkmark */}
    <path
      d="M8.5 12.3l2.3 2.3 4.8-5.1"
      stroke="#FFFFFF"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
