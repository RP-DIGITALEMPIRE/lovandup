import { cx } from '../../lib/utils';
import type { CognitiveLoad, EmotionalColor, IntentionalNeed, RelationalLevel, SomaticLevel } from '../../types';

/** 1. Logo de rubrique « Corps & Énergie » (batterie flat-design 6 barres, couleur fixe de rubrique). */
export function SomaticBatteryMark({ level, size = 28, className }: { level: SomaticLevel; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cx('shrink-0 text-primary', className)}
    >
      <rect x="2" y="7" width="21" height="14" rx="3.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.8" />
      <rect x="24" y="11" width="2.2" height="6" rx="1.1" fill="currentColor" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={4.4 + i * 2.8}
          y="9.8"
          width="1.9"
          height="8.4"
          rx="0.9"
          fill="currentColor"
          fillOpacity={i < level ? 0.92 : 0.16}
        />
      ))}
    </svg>
  );
}

/** 2. Logo de rubrique « Bande passante mentale » (cerveau flat-design, couleur fixe de rubrique). */
export function CognitiveMindMark({ load: _load, size = 28, className }: { load?: CognitiveLoad; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cx('shrink-0 text-primary', className)}
    >
      <path
        d="M14 6.2C12.2 4.9 9.4 5.5 8.4 7.5C6.6 7.9 5.4 9.6 5.6 11.5C4.6 12.8 4.7 14.8 5.9 16C5.6 18 7 19.9 9 20.3C9.9 21.7 12.2 22.1 14 21Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 6.2C15.8 4.9 18.6 5.5 19.6 7.5C21.4 7.9 22.6 9.6 22.4 11.5C23.4 12.8 23.3 14.8 22.1 16C22.4 18 21 19.9 19 20.3C18.1 21.7 15.8 22.1 14 21Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 10.4C10.8 10.4 11.5 11.2 11.5 12.2M18.4 10.4C17.2 10.4 16.5 11.2 16.5 12.2M9.2 15.5C10.5 15.2 11.5 15.9 11.6 17M18.8 15.5C17.5 15.2 16.5 15.9 16.4 17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 4. Logo de rubrique « Notre lien » (anneaux entrelacés dynamiques, couleur fixe de rubrique). */
export function RelationalRingsMark({ level, size = 28, className }: { level: RelationalLevel; size?: number; className?: string }) {
  const offset = 5.2 - (level - 1) * 0.65;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cx('shrink-0 text-primary', className)}
    >
      <circle
        cx={14 - offset}
        cy="14"
        r="6.2"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx={14 + offset}
        cy="14"
        r="6.2"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/** 3. Logo de rubrique « Humeur intérieure » (cœur épuré + onde émotionnelle, couleur fixe). */
export function MoodSectionMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cx('shrink-0 text-primary', className)}
    >
      <path
        d="M14 22.8C14 22.8 5.2 17.2 5.2 10.9C5.2 7.9 7.5 5.6 10.4 5.6C12.1 5.6 13.4 6.5 14 7.7C14.6 6.5 15.9 5.6 17.6 5.6C20.5 5.6 22.8 7.9 22.8 10.9C22.8 17.2 14 22.8 14 22.8Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8.6 13.4H11.2L12.7 10.6L15.1 15.8L16.7 13.4H19.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 5. Logo de rubrique « Besoin prioritaire » (étoile-boussole d'intention, couleur fixe liée à la rubrique). */
export function NeedSectionMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cx('shrink-0 text-primary', className)}
    >
      <path
        d="M14 4.5L16.7 11.3L23.5 14L16.7 16.7L14 23.5L11.3 16.7L4.5 14L11.3 11.3L14 4.5Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="2.2" fill="currentColor" />
    </svg>
  );
}

/** 3. Emblèmes flat-design sur mesure pour les émotions intérieures. */
export function EmotionLogo({ id, size = 26, active = false }: { id: EmotionalColor; size?: number; active?: boolean }) {
  const props = { width: size, height: size, viewBox: '0 0 28 28', fill: 'none', 'aria-hidden': true as const, className: 'shrink-0' };
  const stroke = active ? '#FFFFFF' : 'currentColor';
  const fillOpacity = active ? 0.28 : 0.18;

  switch (id) {
    case 'accable':
      return (
        <svg {...props}>
          <path d="M6.5 11.5C8.5 8.5 11 7.2 14 7.2C17 7.2 19.5 8.5 21.5 11.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M14 11V19.5M10.5 16.2L14 19.8L17.5 16.2" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.5 22.5H20.5" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case 'euphorique':
      return (
        <svg {...props}>
          <path
            d="M14 3.5L16.5 11.5L24.5 14L16.5 16.5L14 24.5L11.5 16.5L3.5 14L11.5 11.5L14 3.5Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="21" cy="7" r="1.4" fill={stroke} />
          <circle cx="7" cy="21" r="1.4" fill={stroke} />
        </svg>
      );
    case 'serein':
      return (
        <svg {...props}>
          <circle cx="14" cy="14" r="9" fill={stroke} fillOpacity={fillOpacity} stroke={stroke} strokeWidth="1.7" />
          <path d="M8.5 13C10 11.2 12 11.2 14 13C16 14.8 18 14.8 19.5 13" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9.5 17C11 15.6 13 15.6 14.5 17C16 18.4 17.5 18.4 18.5 17" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'joyeux':
      return (
        <svg {...props}>
          <circle cx="14" cy="14" r="5.2" fill={stroke} fillOpacity={fillOpacity} stroke={stroke} strokeWidth="1.8" />
          <path
            d="M14 4V6.4M14 21.6V24M4 14H6.4M21.6 14H24M6.9 6.9L8.6 8.6M19.4 19.4L21.1 21.1M21.1 6.9L19.4 8.6M8.6 19.4L6.9 21.1"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'reconnaissant':
      return (
        <svg {...props}>
          <path
            d="M14 21.5C14 21.5 6.8 16.8 6.8 11.4C6.8 8.9 8.7 7 11.1 7C12.5 7 13.6 7.8 14 8.8C14.4 7.8 15.5 7 16.9 7C19.3 7 21.2 8.9 21.2 11.4C21.2 16.8 14 21.5 14 21.5Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="13.5" r="1.8" fill={stroke} />
        </svg>
      );
    case 'neutre':
      return (
        <svg {...props}>
          <circle cx="14" cy="14" r="9.5" fill={stroke} fillOpacity={fillOpacity} stroke={stroke} strokeWidth="1.8" />
          <path d="M8.5 14H19.5" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2" fill={stroke} />
        </svg>
      );
    case 'stresse':
      return (
        <svg {...props}>
          <circle cx="14" cy="14" r="9.5" fill={stroke} fillOpacity={fillOpacity} stroke={stroke} strokeWidth="1.7" />
          <path
            d="M7 14.5H10L11.8 10L14.2 18L16.2 12L18 14.5H21"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'irritable':
      return (
        <svg {...props}>
          <path
            d="M15.8 4.5L7.8 15.2H13.6L12.2 23.5L20.2 12.8H14.4L15.8 4.5Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'triste':
      return (
        <svg {...props}>
          <path
            d="M8.5 16.5H19.5A4 4 0 0 0 19.8 8.6A5.5 5.5 0 0 0 9.2 10.2A3.4 3.4 0 0 0 8.5 16.5Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M11 20L10.2 22.5M15.5 20L14.7 22.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

/** 5. Emblèmes flat-design sur mesure pour les 5 besoins prioritaires. */
export function NeedLogo({ id, size = 24, active = false }: { id: IntentionalNeed; size?: number; active?: boolean }) {
  const props = { width: size, height: size, viewBox: '0 0 28 28', fill: 'none', 'aria-hidden': true as const, className: 'shrink-0' };
  const stroke = active ? '#FFFFFF' : 'currentColor';
  const fillOpacity = active ? 0.28 : 0.16;

  switch (id) {
    case 'reconfort':
      return (
        <svg {...props}>
          <path
            d="M6.5 16.5C6.5 11.2 9.8 7.5 14 7.5C18.2 7.5 21.5 11.2 21.5 16.5V19.5H6.5V16.5Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="14" r="2.2" fill={stroke} />
        </svg>
      );
    case 'tendresse':
      return (
        <svg {...props}>
          <path
            d="M14 21.8C14 21.8 6.5 17 6.5 11.4C6.5 8.8 8.5 6.8 11 6.8C12.5 6.8 13.6 7.6 14 8.6C14.4 7.6 15.5 6.8 17 6.8C19.5 6.8 21.5 8.8 21.5 11.4C21.5 17 14 21.8 14 21.8Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'legerete':
      return (
        <svg {...props}>
          <path
            d="M14 4.5L16.3 11.7L23.5 14L16.3 16.3L14 23.5L11.7 16.3L4.5 14L11.7 11.7L14 4.5Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="20.5" cy="7.5" r="1.4" fill={stroke} />
        </svg>
      );
    case 'calme':
      return (
        <svg {...props}>
          <path
            d="M19.8 16.2A7 7 0 0 1 11.8 8.2A7 7 0 1 0 19.8 16.2Z"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M16.5 7.5H20.5M18.5 5.5V9.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'savoure':
      return (
        <svg {...props}>
          <path d="M5.5 18.5H22.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M8.5 18.5A5.5 5.5 0 0 1 19.5 18.5"
            fill={stroke}
            fillOpacity={fillOpacity}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path d="M14 6.5V9.2M8.2 9.5L10 11.3M19.8 9.5L18 11.3" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
  }
}

/** Slider stylisé flat-design avec piste progressive, crans cliquables et curseur tactile. */
export function StylishAxisSlider({
  min,
  max,
  value,
  onChange,
  accentColor,
  stops,
  minLabel,
  maxLabel,
  ariaLabel,
}: {
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
  accentColor: string;
  stops: { value: number; label: string }[];
  minLabel?: string;
  maxLabel?: string;
  ariaLabel: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div className="space-y-2">
      <div className="relative flex h-8 items-center">
        {/* Piste de fond */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-track">
          {/* Remplissage actif */}
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{ width: `${pct}%`, background: accentColor }}
          />
        </div>

        {/* Crans discrets */}
        <div className="pointer-events-none absolute inset-x-0 flex items-center justify-between px-1">
          {stops.map((s) => {
            const passed = s.value <= value;
            return (
              <span
                key={s.value}
                className="h-1.5 w-1.5 rounded-full transition-colors"
                style={{ background: passed ? '#FFFFFF' : 'rgba(0,0,0,0.18)' }}
              />
            );
          })}
        </div>

        {/* Pastille curseur visuelle */}
        <div
          className="pointer-events-none absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-surface shadow-md transition-all duration-150"
          style={{ left: `calc(${pct}% + ${12 - pct * 0.24}px)`, background: accentColor }}
        >
          <span className="h-2 w-2 rounded-full bg-white" />
        </div>

        {/* Input range natif transparent au-dessus pour un drag ultra-fluide tactile & clavier */}
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          aria-label={ariaLabel}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      {/* Repères cliquables sous le slider */}
      <div className="flex items-center justify-between gap-1">
        {stops.map((s) => {
          const active = s.value === value;
          return (
            <button
              key={s.value}
              type="button"
              onClick={() => onChange(s.value)}
              className={cx(
                'tap rounded-pill px-1.5 py-0.5 text-[10px] font-semibold tabular-nums transition-colors',
                active ? 'font-bold text-ink' : 'text-muted hover:text-ink',
              )}
              style={active ? { color: accentColor } : undefined}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {(minLabel || maxLabel) && (
        <div className="flex items-center justify-between text-[10px] font-semibold text-muted">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  );
}
