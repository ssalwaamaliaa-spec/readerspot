import React from 'react';

export const HeroVectorIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 380 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto max-w-[360px]"
      aria-label="Ilustrasi vektor rak buku dan peminjaman QR readerspot"
    >
      {/* Clean Soft Backdrop */}
      <rect x="20" y="24" width="340" height="232" rx="24" fill="#F4F2EC" />

      {/* Bookshelf Frame */}
      <rect x="44" y="48" width="184" height="176" rx="14" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.5" />
      <line x1="44" y1="136" x2="228" y2="136" stroke="#18181B" strokeWidth="2.5" />

      {/* Top Shelf Books (Pop colors) */}
      <rect x="60" y="70" width="22" height="66" rx="4" fill="#4F46E5" stroke="#18181B" strokeWidth="2" />
      <rect x="85" y="78" width="18" height="58" rx="4" fill="#FF6B4A" stroke="#18181B" strokeWidth="2" />
      <rect x="106" y="64" width="24" height="72" rx="4" fill="#10B981" stroke="#18181B" strokeWidth="2" />
      <rect x="133" y="82" width="19" height="54" rx="4" fill="#F59E0B" stroke="#18181B" strokeWidth="2" />
      <rect x="157" y="72" width="22" height="64" rx="4" transform="rotate(-7 157 72)" fill="#0EA5E9" stroke="#18181B" strokeWidth="2" />

      {/* Book spine accents */}
      <line x1="65" y1="82" x2="77" y2="82" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <line x1="112" y1="78" x2="124" y2="78" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

      {/* Bottom Shelf Books + Plant */}
      <rect x="60" y="156" width="20" height="68" rx="4" fill="#8B5CF6" stroke="#18181B" strokeWidth="2" />
      <rect x="83" y="164" width="24" height="60" rx="4" fill="#F43F5E" stroke="#18181B" strokeWidth="2" />
      <rect x="112" y="198" width="58" height="13" rx="3" fill="#F59E0B" stroke="#18181B" strokeWidth="2" />
      <rect x="115" y="211" width="52" height="13" rx="3" fill="#4F46E5" stroke="#18181B" strokeWidth="2" />

      {/* Minimalist Plant Pot */}
      <path d="M188 198H210L206 224H192L188 198Z" fill="#FF6B4A" stroke="#18181B" strokeWidth="2" strokeLinejoin="round" />
      <path d="M199 198V178" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="192" cy="183" rx="7" ry="4" transform="rotate(-25 192 183)" fill="#10B981" stroke="#18181B" strokeWidth="1.8" />
      <ellipse cx="206" cy="181" rx="7" ry="4" transform="rotate(25 206 181)" fill="#10B981" stroke="#18181B" strokeWidth="1.8" />

      {/* Floating Clean Vector QR Card */}
      <rect x="242" y="66" width="102" height="134" rx="16" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.5" />
      <rect x="256" y="82" width="74" height="74" rx="10" fill="#F4F4F5" stroke="#18181B" strokeWidth="2" />
      {/* Vector QR grid */}
      <rect x="265" y="91" width="18" height="18" rx="3" fill="#18181B" />
      <rect x="270" y="96" width="8" height="8" rx="1" fill="#FFFFFF" />
      <rect x="303" y="91" width="18" height="18" rx="3" fill="#18181B" />
      <rect x="308" y="96" width="8" height="8" rx="1" fill="#FFFFFF" />
      <rect x="265" y="129" width="18" height="18" rx="3" fill="#18181B" />
      <rect x="270" y="134" width="8" height="8" rx="1" fill="#FFFFFF" />
      <rect x="289" y="112" width="10" height="10" rx="2" fill="#4F46E5" />
      <rect x="305" y="127" width="14" height="14" rx="2" fill="#FF6B4A" />
      <rect x="289" y="133" width="10" height="10" rx="2" fill="#18181B" />

      {/* Clean bar lines under QR */}
      <rect x="258" y="168" width="70" height="8" rx="4" fill="#18181B" />
      <rect x="270" y="182" width="46" height="6" rx="3" fill="#10B981" />
    </svg>
  );
};
