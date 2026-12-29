import React from 'react';

interface ArrowLogoProps {
  compact?: boolean;
  className?: string;
}

export const ArrowLogo: React.FC<ArrowLogoProps> = ({ compact = false, className = '' }) => {
  if (compact) {
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <svg
          width="28"
          height="28"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="36" height="36" rx="9" fill="#1D4ED8" />
          <path
            d="M11 23L22 12M22 12H14M22 12V20"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="11" cy="11" r="2.2" fill="#93C5FD" />
        </svg>
        <span className="font-extrabold tracking-tight text-slate-900 dark:text-slate-50 text-base whitespace-nowrap">
          Arrow Escape
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-start select-none ${className}`}>
      <svg
        width="316"
        height="78"
        viewBox="0 0 316 78"
        fill="none"
        role="img"
        aria-label="Arrow Escape"
        className="w-full max-w-[316px] h-auto"
      >
        {/* Architectural Emblem Square */}
        <rect x="2" y="6" width="64" height="64" rx="16" fill="#1D4ED8" />
        <rect x="7" y="11" width="54" height="54" rx="12" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
        {/* Secondary Directional Mini Marks */}
        <path d="M18 22H26" stroke="#93C5FD" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M44 50L50 56" stroke="#60A5FA" strokeWidth="2.8" strokeLinecap="round" />
        {/* Hero Escaping Arrow */}
        <path
          d="M21 49L45 25M45 25H30M45 25V40"
          stroke="#FFFFFF"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Wordmark Typography */}
        <text
          x="82"
          y="39"
          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
          fontWeight="800"
          fontSize="31"
          letterSpacing="-0.03em"
          className="fill-slate-900 dark:fill-slate-50"
        >
          ARROW
        </text>
        <text
          x="82"
          y="67"
          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
          fontWeight="700"
          fontSize="24"
          letterSpacing="0.16em"
          className="fill-blue-700 dark:fill-blue-400"
        >
          ESCAPE
        </text>
      </svg>
    </div>
  );
};
