import React from 'react';

export const HeroVectorIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 380 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto max-w-[340px]"
      aria-label="Ilustrasi vektor rak buku dan tanaman sage readerspot"
    >
      {/* Soft Cream Backdrop */}
      <rect x="20" y="18" width="340" height="224" rx="24" fill="#F2EFE5" />

      {/* Bookshelf Frame */}
      <rect x="44" y="42" width="184" height="174" rx="14" fill="#FBF8F1" stroke="#2F3E32" strokeWidth="2.2" />
      <line x1="44" y1="128" x2="228" y2="128" stroke="#2F3E32" strokeWidth="2.2" />

      {/* Top Shelf Books (Soft Sage & Warm Cream Botanical Tones) */}
      <rect x="60" y="64" width="22" height="64" rx="4" fill="#6F8C74" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="85" y="72" width="18" height="56" rx="4" fill="#E3B3A6" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="106" y="58" width="24" height="70" rx="4" fill="#9EB79F" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="133" y="76" width="19" height="52" rx="4" fill="#E5CA88" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="157" y="66" width="22" height="62" rx="4" transform="rotate(-7 157 66)" fill="#4E6A54" stroke="#2F3E32" strokeWidth="1.8" />

      {/* Book spine accents */}
      <line x1="65" y1="76" x2="77" y2="76" stroke="#FBF8F1" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="112" y1="72" x2="124" y2="72" stroke="#FBF8F1" strokeWidth="1.8" strokeLinecap="round" />

      {/* Bottom Shelf Books + Botanical Plant */}
      <rect x="60" y="148" width="20" height="68" rx="4" fill="#8EA792" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="83" y="156" width="24" height="60" rx="4" fill="#D59A8B" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="112" y="190" width="58" height="13" rx="3" fill="#E5CA88" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="115" y="203" width="52" height="13" rx="3" fill="#4E6A54" stroke="#2F3E32" strokeWidth="1.8" />

      {/* Minimalist Ceramic Pot with Sage Leaves & Tiny Flower */}
      <path d="M188 190H210L206 216H192L188 190Z" fill="#D59A8B" stroke="#2F3E32" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M199 190V166" stroke="#2F3E32" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="192" cy="176" rx="7" ry="4" transform="rotate(-25 192 176)" fill="#8EA792" stroke="#2F3E32" strokeWidth="1.6" />
      <ellipse cx="206" cy="174" rx="7" ry="4" transform="rotate(25 206 174)" fill="#8EA792" stroke="#2F3E32" strokeWidth="1.6" />
      <circle cx="199" cy="164" r="3.2" fill="#F2CEC3" stroke="#2F3E32" strokeWidth="1.4" />

      {/* Floating Clean Vector QR Card */}
      <rect x="242" y="60" width="102" height="134" rx="16" fill="#FBF8F1" stroke="#2F3E32" strokeWidth="2.2" />
      <rect x="256" y="76" width="74" height="74" rx="10" fill="#EEF3ED" stroke="#2F3E32" strokeWidth="1.8" />
      <rect x="265" y="85" width="18" height="18" rx="3" fill="#2F3E32" />
      <rect x="270" y="90" width="8" height="8" rx="1" fill="#FBF8F1" />
      <rect x="303" y="85" width="18" height="18" rx="3" fill="#2F3E32" />
      <rect x="308" y="90" width="8" height="8" rx="1" fill="#FBF8F1" />
      <rect x="265" y="123" width="18" height="18" rx="3" fill="#2F3E32" />
      <rect x="270" y="128" width="8" height="8" rx="1" fill="#FBF8F1" />
      <rect x="289" y="106" width="10" height="10" rx="2" fill="#4E6A54" />
      <rect x="305" y="121" width="14" height="14" rx="2" fill="#D59A8B" />
      <rect x="289" y="127" width="10" height="10" rx="2" fill="#2F3E32" />

      {/* Clean bar lines under QR */}
      <rect x="258" y="162" width="70" height="8" rx="4" fill="#2F3E32" />
      <rect x="270" y="176" width="46" height="6" rx="3" fill="#738C78" />
    </svg>
  );
};
