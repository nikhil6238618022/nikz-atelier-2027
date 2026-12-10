import React from 'react';
import { BrandName } from '../data/flagships';

interface BrandLogoProps {
  brand: BrandName;
  className?: string;
  showText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  brand,
  className = 'h-4',
  showText = false,
}) => {
  switch (brand) {
    case 'Apple':
      return (
        <span className="inline-flex items-center gap-1.5">
          <svg
            viewBox="0 0 24 28"
            fill="currentColor"
            className={className}
            aria-label="Apple logo"
          >
            <path d="M19.66 14.84c-.03-3.22 2.63-4.78 2.75-4.85-1.5-2.19-3.83-2.49-4.65-2.53-1.96-.2-3.86 1.17-4.86 1.17-1.01 0-2.55-1.15-4.2-1.12-2.14.03-4.13 1.26-5.23 3.18-2.25 3.9-.57 9.65 1.6 12.8 1.07 1.54 2.34 3.27 4.01 3.21 1.62-.07 2.23-1.04 4.18-1.04 1.95 0 2.51 1.04 4.21 1.01 1.74-.03 2.84-1.56 3.89-3.11 1.24-1.8 1.74-3.55 1.77-3.64-.04-.02-3.44-1.32-3.47-5.08zM16.47 5.38c.88-1.07 1.48-2.55 1.31-4.04-1.27.05-2.83.85-3.74 1.91-.81.94-1.53 2.46-1.34 3.9 1.42.11 2.88-.71 3.77-1.77z" />
          </svg>
          {showText && <span className="font-display font-semibold">Apple</span>}
        </span>
      );

    case 'Samsung':
      return (
        <span className="inline-flex items-center gap-1.5">
          <svg
            viewBox="0 0 116 24"
            fill="currentColor"
            className={className}
            aria-label="Samsung logo"
          >
            <text
              x="0"
              y="18"
              fontFamily="Inter, Arial, sans-serif"
              fontWeight="800"
              fontSize="17"
              letterSpacing="1.8"
            >
              SAMSUNG
            </text>
          </svg>
          {showText && <span className="sr-only">Samsung</span>}
        </span>
      );

    case 'OnePlus':
      return (
        <span className="inline-flex items-center gap-1.5">
          <svg
            viewBox="0 0 28 28"
            fill="none"
            className={className}
            aria-label="OnePlus logo"
          >
            <path
              d="M4 7h12v17H4V7z"
              stroke="currentColor"
              strokeWidth="2.4"
            />
            <path
              d="M21 3v9M16.5 7.5H25.5"
              stroke="#F50514"
              strokeWidth="2.5"
              strokeLinecap="square"
            />
            <path
              d="M10.2 11.5v8.5M8.2 13.5l2-2"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {showText && <span className="font-display font-semibold">OnePlus</span>}
        </span>
      );

    case 'Vivo':
      return (
        <span className="inline-flex items-center gap-1.5">
          <svg
            viewBox="0 0 72 24"
            fill="currentColor"
            className={className}
            aria-label="Vivo logo"
          >
            <text
              x="0"
              y="18"
              fontFamily="Space Grotesk, Inter, sans-serif"
              fontWeight="700"
              fontSize="21"
              letterSpacing="1.5"
            >
              vivo
            </text>
          </svg>
          {showText && <span className="sr-only">Vivo</span>}
        </span>
      );

    case 'Motorola':
      return (
        <span className="inline-flex items-center gap-1.5">
          <svg
            viewBox="0 0 28 28"
            fill="none"
            className={className}
            aria-label="Motorola logo"
          >
            <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="2" />
            <path
              d="M7.5 21.5L11.2 7.5L14 14.5L16.8 7.5L20.5 21.5C19.2 18.2 17.8 17 16.4 17C15.1 17 14.5 18.3 14 19.6C13.5 18.3 12.9 17 11.6 17C10.2 17 8.8 18.2 7.5 21.5Z"
              fill="currentColor"
            />
          </svg>
          {showText && <span className="font-display font-semibold">Motorola</span>}
        </span>
      );
  }
};
