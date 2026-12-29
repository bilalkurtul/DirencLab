import React from 'react';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#0F172A" />
    <rect x="2" y="2" width="60" height="60" rx="12" stroke="#1E293B" strokeWidth="2" />
    <line x1="6" y1="32" x2="15" y2="32" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
    <line x1="49" y1="32" x2="58" y2="32" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
    <rect x="14" y="20" width="36" height="24" rx="7" fill="#E9D5B4" stroke="#B45309" strokeWidth="2" />
    <rect x="20" y="20" width="4.5" height="24" fill="#9A3412" />
    <rect x="27.5" y="20" width="4.5" height="24" fill="#0F172A" />
    <rect x="35" y="20" width="4.5" height="24" fill="#0F766E" />
    <rect x="42.5" y="20" width="3.5" height="24" fill="#D97706" />
    <rect x="18" y="22.5" width="28" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.28" />
  </svg>
);
