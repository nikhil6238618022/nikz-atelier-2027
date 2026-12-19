import React, { useId } from 'react';

interface NikzLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showTagline?: boolean;
  auraIntensity?: 'subtle' | 'god';
  onIgnite?: () => void;
  overdrive?: boolean;
}

/**
 * HAUTE ATELIER EDITION:
 * NIKZ Winged Sovereign Crest & Engraved 18K Champagne Gold + Platinum Wordmark.
 */
export const NikzLogo: React.FC<NikzLogoProps> = ({
  size = 'md',
  showTagline = false,
  auraIntensity = size === 'hero' || size === 'lg' ? 'god' : 'subtle',
  onIgnite,
  overdrive = false,
}) => {
  const isHero = size === 'hero' || size === 'lg';
  const iconDim =
    size === 'sm'
      ? 'h-8 w-8'
      : size === 'md'
      ? 'h-10 w-10'
      : size === 'lg'
      ? 'h-16 w-16'
      : 'h-24 w-24 sm:h-28 sm:w-28';

  const textClass =
    size === 'sm'
      ? 'text-base tracking-[0.2em]'
      : size === 'md'
      ? 'text-lg tracking-[0.22em]'
      : size === 'lg'
      ? 'text-4xl tracking-[0.22em]'
      : 'text-5xl sm:text-6xl tracking-[0.24em]';

  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const uid = `nikz-${size}-${rawUid}`;

  return (
    <div
      onClick={onIgnite}
      className={`group relative inline-flex select-none items-center ${
        isHero ? 'flex-col gap-4 sm:flex-row sm:gap-6' : 'gap-3'
      } ${onIgnite ? 'cursor-pointer' : ''}`}
    >
      <div className={`relative flex shrink-0 items-center justify-center ${iconDim}`}>
        {/* Subtle Champagne Aureole (Zero Cluttered Rotating Squares) */}
        <div
          className={`pointer-events-none absolute -inset-2 rounded-full transition duration-500 ${
            auraIntensity === 'god'
              ? 'bg-[radial-gradient(circle,rgba(230,198,125,0.28)_0%,rgba(230,198,125,0.06)_55%,transparent_75%)] blur-md'
              : 'bg-[radial-gradient(circle,rgba(230,198,125,0.2)_0%,transparent_70%)] blur-sm group-hover:scale-110'
          } ${overdrive ? 'scale-125 brightness-150' : ''}`}
        />

        <svg
          viewBox="0 0 100 100"
          fill="none"
          className={`relative z-10 h-full w-full transition-transform duration-300 ${
            overdrive ? 'scale-105' : 'group-hover:scale-105'
          } drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]`}
          aria-label="NIKZ Sovereign Chronometer Seal"
        >
          <defs>
            <linearGradient id={`${uid}-rim`} x1="12" y1="8" x2="88" y2="92" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF7DF" />
              <stop offset="45%" stopColor="#E6C67D" />
              <stop offset="100%" stopColor="#9C6F21" />
            </linearGradient>
            <radialGradient id={`${uid}-dial`} cx="50%" cy="42%" r="54%">
              <stop offset="0%" stopColor="#1B1813" />
              <stop offset="65%" stopColor="#0A090D" />
              <stop offset="100%" stopColor="#040406" />
            </radialGradient>
            <linearGradient id={`${uid}-goldMono`} x1="52" y1="35" x2="73" y2="65" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF7DF" />
              <stop offset="50%" stopColor="#E6C67D" />
              <stop offset="100%" stopColor="#B8862D" />
            </linearGradient>
          </defs>

          {/* Outer Precision Machined Gold Bezel */}
          <circle
            cx="50"
            cy="50"
            r="46.5"
            stroke={`url(#${uid}-rim)`}
            strokeOpacity="0.42"
            strokeWidth="0.9"
          />
          <circle
            cx="50"
            cy="50"
            r="42.5"
            fill={`url(#${uid}-dial)`}
            stroke={`url(#${uid}-rim)`}
            strokeWidth="2.2"
          />

          {/* Subtle Inner Guilloché Hairline Ring */}
          <circle
            cx="50"
            cy="50"
            r="33.5"
            stroke="rgba(230,198,125,0.22)"
            strokeWidth="0.8"
          />

          {/* Horological Cardinal Indices (12, 3, 6, 9) */}
          <path d="M50 8.5L53 12.5L50 16.5L47 12.5Z" fill={`url(#${uid}-rim)`} />
          <rect x="49.3" y="84" width="1.4" height="4.5" rx="0.7" fill="#E6C67D" fillOpacity="0.65" />
          <rect x="11.5" y="49.3" width="4.5" height="1.4" rx="0.7" fill="#E6C67D" fillOpacity="0.65" />
          <rect x="84" y="49.3" width="4.5" height="1.4" rx="0.7" fill="#E6C67D" fillOpacity="0.65" />

          {/* Diagonal Minute Indices */}
          <line x1="25" y1="25" x2="27.5" y2="27.5" stroke="#E6C67D" strokeOpacity="0.38" strokeWidth="1.1" />
          <line x1="75" y1="25" x2="72.5" y2="27.5" stroke="#E6C67D" strokeOpacity="0.38" strokeWidth="1.1" />
          <line x1="25" y1="75" x2="27.5" y2="72.5" stroke="#E6C67D" strokeOpacity="0.38" strokeWidth="1.1" />
          <line x1="75" y1="75" x2="72.5" y2="72.5" stroke="#E6C67D" strokeOpacity="0.38" strokeWidth="1.1" />

          {/* Bespoke Architectural Serif Monogram ("N" Silk Ivory & "Z" 18K Gold) */}
          <path
            d="M27.5 64V36H32.2L43.4 54.4V36H47.6V64H43L31.7 45.4V64H27.5Z"
            fill="#FAF6ED"
          />
          <path
            d="M52.5 36H72.5V40.4L58.6 59.6H72.8V64H52V59.6L66 40.4H52.5V36Z"
            fill={`url(#${uid}-goldMono)`}
          />

          {/* Subtle Hallmark Meridian Dot */}
          <circle cx="50" cy="74" r="1.4" fill="#E6C67D" fillOpacity="0.75" />
        </svg>
      </div>

      <div className={`relative leading-none ${isHero ? 'text-center sm:text-left' : ''}`}>
        <div className={`relative font-atelier font-bold ${textClass}`}>
          <span className="nikz-holo-text drop-shadow-[0_2px_18px_rgba(230,198,125,0.32)]">
            NIKZ
          </span>
        </div>

        {isHero && (
          <div className="mt-2 h-[1px] w-full bg-gradient-to-r from-transparent via-[#E6C67D]/75 to-transparent sm:bg-gradient-to-r sm:from-[#E6C67D]/85 sm:via-[#FFF7DF]/60 sm:to-transparent" />
        )}

        {showTagline && (
          <div
            className={`font-mono text-[#E6C67D]/90 ${
              isHero
                ? 'mt-2 text-[10px] tracking-[0.34em]'
                : 'mt-1 text-[8px] tracking-[0.24em]'
            }`}
          >
            MAISON 2027 • 4K ATELIER
          </div>
        )}
      </div>
    </div>
  );
};
