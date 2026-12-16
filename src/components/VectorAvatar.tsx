import React from 'react';
import type {
  AvatarAccessory,
  AvatarAnimal,
  AvatarBgColor,
  MemberAvatarConfig,
} from '../shared/types';

export const AVATAR_ANIMALS: Array<{ id: AvatarAnimal; label: string }> = [
  { id: 'cat', label: 'Kucing' },
  { id: 'fox', label: 'Rubah' },
  { id: 'owl', label: 'Burung Hantu' },
  { id: 'rabbit', label: 'Kelinci' },
  { id: 'bear', label: 'Beruang' },
  { id: 'panda', label: 'Panda' },
  { id: 'shiba', label: 'Shiba' },
  { id: 'koala', label: 'Koala' },
];

export const AVATAR_BGS: Array<{
  id: AvatarBgColor;
  label: string;
  hex: string;
}> = [
  { id: 'coral', label: 'Persik', hex: '#D59A8B' },
  { id: 'indigo', label: 'Sage Tua', hex: '#4E6A54' },
  { id: 'emerald', label: 'Sage Muda', hex: '#8FA893' },
  { id: 'amber', label: 'Krem Madu', hex: '#D6B672' },
  { id: 'sky', label: 'Kabut Biru', hex: '#7FA0A8' },
  { id: 'violet', label: 'Lavender', hex: '#9E90AC' },
];

export const AVATAR_ACCESSORIES: Array<{ id: AvatarAccessory; label: string }> = [
  { id: 'none', label: 'Polos' },
  { id: 'glasses', label: 'Kacamata' },
  { id: 'beret', label: 'Topi Baret' },
  { id: 'scarf', label: 'Syal' },
];

const BG_HEX_MAP: Record<AvatarBgColor, string> = {
  coral: '#D59A8B',
  indigo: '#4E6A54',
  emerald: '#8FA893',
  amber: '#D6B672',
  sky: '#7FA0A8',
  violet: '#9E90AC',
};

interface VectorAvatarProps {
  config: MemberAvatarConfig;
  size?: number;
  className?: string;
}

export const VectorAvatar: React.FC<VectorAvatarProps> = ({
  config,
  size = 44,
  className = '',
}) => {
  const bgHex = BG_HEX_MAP[config.bg] ?? '#4F46E5';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 rounded-full ${className}`}
      aria-label={`Avatar ${config.animal}`}
    >
      <circle cx="40" cy="40" r="40" fill={bgHex} />
      <circle cx="40" cy="40" r="36" fill="#FFFFFF" fillOpacity="0.14" />

      {/* Animal Ears */}
      {config.animal === 'cat' && (
        <>
          <path d="M19 34L22 14L35 25Z" fill="#FFF7ED" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M61 34L58 14L45 25Z" fill="#FFF7ED" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M23 29L24.5 19L32 25.5Z" fill="#FDA4AF" />
          <path d="M57 29L55.5 19L48 25.5Z" fill="#FDA4AF" />
        </>
      )}
      {config.animal === 'fox' && (
        <>
          <path d="M17 34L20 12L35 24Z" fill="#FB923C" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M63 34L60 12L45 24Z" fill="#FB923C" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M22 28L23 18L31 24Z" fill="#18181B" />
          <path d="M58 28L57 18L49 24Z" fill="#18181B" />
        </>
      )}
      {config.animal === 'owl' && (
        <>
          <path d="M20 28L16 17L29 22Z" fill="#B45309" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M60 28L64 17L51 22Z" fill="#B45309" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
        </>
      )}
      {config.animal === 'rabbit' && (
        <>
          <ellipse cx="29" cy="18" rx="6.5" ry="15" transform="rotate(-8 29 18)" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.4" />
          <ellipse cx="51" cy="18" rx="6.5" ry="15" transform="rotate(8 51 18)" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.4" />
          <ellipse cx="29" cy="18.5" rx="3" ry="9" transform="rotate(-8 29 18.5)" fill="#FBCFE8" />
          <ellipse cx="51" cy="18.5" rx="3" ry="9" transform="rotate(8 51 18.5)" fill="#FBCFE8" />
        </>
      )}
      {(config.animal === 'bear' || config.animal === 'panda' || config.animal === 'koala') && (
        <>
          <circle
            cx="21"
            cy="24"
            r={config.animal === 'koala' ? 10 : 8}
            fill={config.animal === 'panda' ? '#18181B' : config.animal === 'koala' ? '#94A3B8' : '#D97706'}
            stroke="#18181B"
            strokeWidth="2.4"
          />
          <circle
            cx="59"
            cy="24"
            r={config.animal === 'koala' ? 10 : 8}
            fill={config.animal === 'panda' ? '#18181B' : config.animal === 'koala' ? '#94A3B8' : '#D97706'}
            stroke="#18181B"
            strokeWidth="2.4"
          />
          {config.animal === 'koala' && (
            <>
              <circle cx="21" cy="24" r="5" fill="#F1F5F9" />
              <circle cx="59" cy="24" r="5" fill="#F1F5F9" />
            </>
          )}
        </>
      )}
      {config.animal === 'shiba' && (
        <>
          <path d="M18 33L22 15L34 25Z" fill="#F59E0B" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M62 33L58 15L46 25Z" fill="#F59E0B" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
        </>
      )}

      {/* Head Base */}
      {config.animal === 'cat' && (
        <ellipse cx="40" cy="45" rx="22" ry="19" fill="#FFF7ED" stroke="#18181B" strokeWidth="2.4" />
      )}
      {config.animal === 'fox' && (
        <>
          <ellipse cx="40" cy="45" rx="22" ry="19" fill="#FB923C" stroke="#18181B" strokeWidth="2.4" />
          <path d="M19 46C24 44 33 49 40 64C47 49 56 44 61 46C60 56 51 64 40 64C29 64 20 56 19 46Z" fill="#FFFFFF" />
        </>
      )}
      {config.animal === 'owl' && (
        <>
          <ellipse cx="40" cy="45" rx="22" ry="20" fill="#D97706" stroke="#18181B" strokeWidth="2.4" />
          <circle cx="31" cy="43" r="9.5" fill="#FEF3C7" stroke="#18181B" strokeWidth="2" />
          <circle cx="49" cy="43" r="9.5" fill="#FEF3C7" stroke="#18181B" strokeWidth="2" />
        </>
      )}
      {config.animal === 'rabbit' && (
        <ellipse cx="40" cy="47" rx="21" ry="18" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.4" />
      )}
      {config.animal === 'bear' && (
        <>
          <ellipse cx="40" cy="45" rx="22" ry="19.5" fill="#F59E0B" stroke="#18181B" strokeWidth="2.4" />
          <ellipse cx="40" cy="51" rx="9" ry="7" fill="#FEF3C7" />
        </>
      )}
      {config.animal === 'panda' && (
        <>
          <ellipse cx="40" cy="45" rx="22" ry="19.5" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.4" />
          <ellipse cx="31" cy="43" rx="6" ry="7" transform="rotate(-14 31 43)" fill="#18181B" />
          <ellipse cx="49" cy="43" rx="6" ry="7" transform="rotate(14 49 43)" fill="#18181B" />
        </>
      )}
      {config.animal === 'shiba' && (
        <>
          <ellipse cx="40" cy="45" rx="22" ry="19" fill="#F59E0B" stroke="#18181B" strokeWidth="2.4" />
          <path d="M20 46C25 45 34 45 40 50C46 45 55 45 60 46C59 57 51 64 40 64C29 64 21 57 20 46Z" fill="#FFFBEB" />
        </>
      )}
      {config.animal === 'koala' && (
        <ellipse cx="40" cy="45" rx="22" ry="19" fill="#CBD5E1" stroke="#18181B" strokeWidth="2.4" />
      )}

      {/* Eyes */}
      {config.animal === 'panda' ? (
        <>
          <circle cx="31.5" cy="42.5" r="2.2" fill="#FFFFFF" />
          <circle cx="48.5" cy="42.5" r="2.2" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <circle cx="31" cy="43" r="2.7" fill="#18181B" />
          <circle cx="49" cy="43" r="2.7" fill="#18181B" />
          <circle cx="32" cy="42" r="0.9" fill="#FFFFFF" />
          <circle cx="50" cy="42" r="0.9" fill="#FFFFFF" />
        </>
      )}

      {/* Blush */}
      <ellipse cx="24" cy="49" rx="3.5" ry="2" fill="#FDA4AF" fillOpacity="0.65" />
      <ellipse cx="56" cy="49" rx="3.5" ry="2" fill="#FDA4AF" fillOpacity="0.65" />

      {/* Nose & Mouth */}
      {config.animal === 'owl' ? (
        <path d="M37 47L43 47L40 52Z" fill="#F59E0B" stroke="#18181B" strokeWidth="1.8" strokeLinejoin="round" />
      ) : config.animal === 'koala' ? (
        <>
          <ellipse cx="40" cy="47" rx="4.2" ry="6" fill="#18181B" />
          <path d="M36 55Q40 58 44 55" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="40" cy="48.5" rx="3.2" ry="2.2" fill="#18181B" />
          <path d="M35.5 53.5Q40 57 44.5 53.5" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {/* Accessories */}
      {config.accessory === 'glasses' && (
        <g stroke="#18181B" strokeWidth="2.2" fill="none">
          <circle cx="31" cy="43" r="6.5" fill="#FFFFFF" fillOpacity="0.22" />
          <circle cx="49" cy="43" r="6.5" fill="#FFFFFF" fillOpacity="0.22" />
          <path d="M37.5 43H42.5" />
        </g>
      )}

      {config.accessory === 'beret' && (
        <g>
          <path
            d="M23 27C25 17 51 15 58 26C52 29 30 29 23 27Z"
            fill="#E11D48"
            stroke="#18181B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M40 16V19" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {config.accessory === 'scarf' && (
        <g>
          <path
            d="M23 61C29 65 51 65 57 61L59 68C50 71 30 71 21 68Z"
            fill="#0EA5E9"
            stroke="#18181B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect
            x="45"
            y="62"
            width="8"
            height="12"
            rx="3"
            fill="#0284C7"
            stroke="#18181B"
            strokeWidth="2"
          />
        </g>
      )}
    </svg>
  );
};
