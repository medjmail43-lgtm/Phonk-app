import React from 'react';

interface VoidLogoProps {
  size?: number;
  accent?: string;
  accent2?: string;
  className?: string;
}

export const VoidLogo: React.FC<VoidLogoProps> = ({
  size = 32,
  accent = '#A855F7',
  accent2 = '#FF3155',
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="16" fill="#09090D" />
    <rect
      x="1"
      y="1"
      width="62"
      height="62"
      rx="15"
      stroke={accent}
      strokeOpacity="0.45"
      strokeWidth="1.5"
    />
    <path
      d="M12 26 A21 21 0 0 1 52 26"
      stroke={accent}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M52 38 A21 21 0 0 1 12 38"
      stroke={accent2}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M17 18 L32 50 L47 18 L40 22.5 L32 39 L24 22.5 Z"
      fill="#FFFFFF"
    />
    <path d="M10 29 L15 32 L10 35 Z" fill={accent2} />
    <path d="M54 29 L49 32 L54 35 Z" fill={accent} />
    <path
      d="M25 23.5 Q32 18 39 23.5 Q32 28.5 25 23.5 Z"
      fill="#09090D"
      stroke={accent2}
      strokeWidth="1.4"
    />
    <polygon points="32,20.5 34,23.5 32,26.5 30,23.5" fill={accent2} />
  </svg>
);
