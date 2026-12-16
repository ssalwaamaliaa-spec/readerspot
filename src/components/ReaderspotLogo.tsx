import React from 'react';

interface ReaderspotLogoProps {
  size?: number;
  className?: string;
}

export const ReaderspotLogo: React.FC<ReaderspotLogoProps> = ({
  size = 38,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Soft cream circular medallion */}
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="#EEF3ED"
        stroke="#C9D7C8"
        strokeWidth="1.5"
      />

      {/* Delicate stem & sage leaf rising gracefully from book spine */}
      <path
        d="M32 33C32 23 36 16 44 12"
        stroke="#4E6A54"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M34 25C29 19 29 12 36 9C40 15 39 21 34 25Z"
        fill="#9BB49D"
        stroke="#4E6A54"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M34 25L35.5 14"
        stroke="#4E6A54"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Second smaller leaf */}
      <path
        d="M36 27C41 21 48 21 51 26C46 30 40 30 36 27Z"
        fill="#B9CCB9"
        stroke="#4E6A54"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Tiny delicate blossom flower #1 (top right) */}
      <g transform="translate(46 13)">
        <circle cx="0" cy="-3.2" r="2.1" fill="#F2CEC3" stroke="#9B6B5F" strokeWidth="1" />
        <circle cx="3" cy="-0.9" r="2.1" fill="#F2CEC3" stroke="#9B6B5F" strokeWidth="1" />
        <circle cx="1.9" cy="2.6" r="2.1" fill="#F2CEC3" stroke="#9B6B5F" strokeWidth="1" />
        <circle cx="-1.9" cy="2.6" r="2.1" fill="#F2CEC3" stroke="#9B6B5F" strokeWidth="1" />
        <circle cx="-3" cy="-0.9" r="2.1" fill="#F2CEC3" stroke="#9B6B5F" strokeWidth="1" />
        <circle cx="0" cy="0" r="1.6" fill="#E8C26E" />
      </g>

      {/* Tiny accent flower #2 (left of leaf) */}
      <g transform="translate(22 18) scale(0.72)">
        <circle cx="0" cy="-3" r="2" fill="#FBF8F1" stroke="#9B6B5F" strokeWidth="1.1" />
        <circle cx="2.9" cy="-0.8" r="2" fill="#FBF8F1" stroke="#9B6B5F" strokeWidth="1.1" />
        <circle cx="1.8" cy="2.5" r="2" fill="#FBF8F1" stroke="#9B6B5F" strokeWidth="1.1" />
        <circle cx="-1.8" cy="2.5" r="2" fill="#FBF8F1" stroke="#9B6B5F" strokeWidth="1.1" />
        <circle cx="-2.9" cy="-0.8" r="2" fill="#FBF8F1" stroke="#9B6B5F" strokeWidth="1.1" />
        <circle cx="0" cy="0" r="1.5" fill="#E8C26E" />
      </g>

      {/* Elegant Open Book (Main Object) */}
      <path
        d="M12 31.5C12 29.8 13.4 28.5 15.1 28.6C21 28.9 27.5 30.8 32 34.4C36.5 30.8 43 28.9 48.9 28.6C50.6 28.5 52 29.8 52 31.5V46.5C52 47.9 50.8 49 49.4 49C43.2 49 36.8 50.4 32 53C27.2 50.4 20.8 49 14.6 49C13.2 49 12 47.9 12 46.5V31.5Z"
        fill="#FBF8F1"
        stroke="#2F3E32"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Book center spine crease */}
      <path
        d="M32 34.4V52.8"
        stroke="#4E6A54"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Subtle page lines */}
      <path
        d="M17.5 35.5C21.5 36 25.2 37.2 28 38.8M17.5 41C21.5 41.4 25.2 42.5 28 43.9"
        stroke="#9BB49D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M46.5 35.5C42.5 36 38.8 37.2 36 38.8M46.5 41C42.5 41.4 38.8 42.5 36 43.9"
        stroke="#9BB49D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
};
