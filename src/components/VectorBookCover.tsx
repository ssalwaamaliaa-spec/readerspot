import React from 'react';
import type { Book } from '../shared/types';

interface VectorBookCoverProps {
  book: Book;
  size?: 'sm' | 'md' | 'lg';
}

export const VectorBookCover: React.FC<VectorBookCoverProps> = ({
  book,
  size = 'md',
}) => {
  const dimensions =
    size === 'sm'
      ? 'w-16 h-22 rounded-lg p-2'
      : size === 'lg'
        ? 'w-40 h-54 rounded-xl p-4'
        : 'w-28 h-38 rounded-xl p-3';

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-zinc-900/15 flex flex-col justify-between select-none ${dimensions}`}
      style={{ backgroundColor: book.coverColor }}
    >
      {/* Clean book spine fold line */}
      <div className="absolute inset-y-0 left-2 w-px bg-white/25" aria-hidden="true" />

      {/* Top DDC tag */}
      <div className="relative z-10 flex items-center justify-between text-white/90">
        <span className="font-mono text-[10px] font-medium tracking-tight tabular-nums">
          {book.ddcCode}
        </span>
      </div>

      {/* Minimalist Vector Motif */}
      <div className="relative z-10 flex items-center justify-center my-auto">
        <svg
          viewBox="0 0 64 64"
          className={size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-16 h-16' : 'w-11 h-11'}
          fill="none"
          aria-hidden="true"
        >
          {book.coverMotif === 'circuit' && (
            <g stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="18" y="18" width="28" height="28" rx="6" fill="#FFFFFF" fillOpacity="0.16" />
              <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
              <path d="M32 10V18M32 46V54M10 32H18M46 32H54" />
            </g>
          )}
          {book.coverMotif === 'mind' && (
            <g stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="32" cy="32" r="18" fill="#FFFFFF" fillOpacity="0.16" />
              <circle cx="32" cy="32" r="8" />
              <path d="M32 10V14M32 50V54M10 32H14M50 32H54" />
            </g>
          )}
          {book.coverMotif === 'lantern' && (
            <g stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round">
              <path d="M22 24H42L38 46H26L22 24Z" fill="#FFFFFF" fillOpacity="0.18" />
              <path d="M26 18H38M32 12V18M28 50H36" strokeLinecap="round" />
            </g>
          )}
          {book.coverMotif === 'compass' && (
            <g stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round">
              <circle cx="32" cy="32" r="19" fill="#FFFFFF" fillOpacity="0.14" />
              <polygon points="32,18 37,32 32,46 27,32" fill="#FFFFFF" fillOpacity="0.9" />
            </g>
          )}
          {book.coverMotif === 'wave' && (
            <g stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round">
              <path d="M12 24C18 18 26 18 32 24C38 30 46 30 52 24" />
              <path d="M12 34C18 28 26 28 32 34C38 40 46 40 52 34" />
              <path d="M12 44C18 38 26 38 32 44C38 50 46 50 52 44" opacity="0.7" />
            </g>
          )}
          {book.coverMotif === 'atom' && (
            <g stroke="#FFFFFF" strokeWidth="2.2">
              <ellipse cx="32" cy="32" rx="20" ry="8" transform="rotate(30 32 32)" />
              <ellipse cx="32" cy="32" rx="20" ry="8" transform="rotate(-30 32 32)" />
              <circle cx="32" cy="32" r="4" fill="#FFFFFF" />
            </g>
          )}
          {book.coverMotif === 'gear' && (
            <g stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round">
              <circle cx="32" cy="32" r="14" fill="#FFFFFF" fillOpacity="0.16" />
              <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
              <path d="M32 11V17M32 47V53M11 32H17M47 32H53" strokeLinecap="round" />
            </g>
          )}
          {book.coverMotif === 'palette' && (
            <g stroke="#FFFFFF" strokeWidth="2.4">
              <rect x="14" y="16" width="36" height="32" rx="8" fill="#FFFFFF" fillOpacity="0.16" />
              <circle cx="25" cy="28" r="3.5" fill="#FFFFFF" />
              <circle cx="39" cy="28" r="3.5" fill="#FFFFFF" fillOpacity="0.7" />
              <circle cx="32" cy="39" r="3.5" fill="#FFFFFF" fillOpacity="0.5" />
            </g>
          )}
          {book.coverMotif === 'quill' && (
            <g stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M46 14C34 16 24 26 20 44L34 40C42 32 47 22 46 14Z" fill="#FFFFFF" fillOpacity="0.18" />
              <path d="M16 50L26 40" />
            </g>
          )}
          {book.coverMotif === 'globe' && (
            <g stroke="#FFFFFF" strokeWidth="2.2">
              <circle cx="32" cy="32" r="18" fill="#FFFFFF" fillOpacity="0.14" />
              <ellipse cx="32" cy="32" rx="8" ry="18" />
              <path d="M14 32H50" />
            </g>
          )}
        </svg>
      </div>

      {/* Bottom Spine Title */}
      {size !== 'sm' && (
        <div className="relative z-10 text-white">
          <p className="text-[11px] font-semibold leading-tight line-clamp-2">
            {book.title}
          </p>
        </div>
      )}
    </div>
  );
};
