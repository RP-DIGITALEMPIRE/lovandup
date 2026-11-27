import { useEffect, useState } from 'react';
import { BRAND } from '../../config/brand';
import { loadDesignOverrides } from '../../theme/customTokens';
import { useApp } from '../../store/AppContext';
import { cx } from '../../lib/utils';
import type { ThemeId } from '../../theme/themes';

interface LogoProps {
  className?: string;
  /** Permet de forcer une variante (utile dans le sélecteur de profils de design). */
  variant?: ThemeId;
  /** Masque l'emblème SVG pour un usage ultra-compact */
  hideMark?: boolean;
}

/** Emblème géométrique flat-design propre à chaque profil de design. */
export function BrandMark({ variant, size = 24, className }: { variant: ThemeId; size?: number; className?: string }) {
  const props = { width: size, height: size, viewBox: '0 0 28 28', fill: 'none', className: cx('shrink-0', className), 'aria-hidden': true as const };

  if (variant === 'editorial') {
    // Deux anneaux entrelacés fins (lien) + pointe d'élévation terracotta
    return (
      <svg {...props}>
        <rect x="1" y="1" width="26" height="26" rx="7" className="fill-primary/10 stroke-primary/25" strokeWidth="1" />
        <circle cx="11.5" cy="15" r="5" className="stroke-primary" strokeWidth="1.7" />
        <circle cx="16.5" cy="15" r="5" className="stroke-success" strokeWidth="1.7" />
        <path d="M14 5.5L16.2 8.2H11.8L14 5.5Z" className="fill-accent" />
      </svg>
    );
  }

  if (variant === 'pop') {
    // Badge géométrique incliné + étincelle flat
    return (
      <svg {...props}>
        <rect x="2.5" y="2.5" width="23" height="23" rx="8" transform="rotate(-6 14 14)" className="fill-primary" />
        <circle cx="11" cy="15" r="4" fill="#FFFFFF" fillOpacity="0.92" />
        <circle cx="17" cy="13" r="4" className="fill-accent" />
      </svg>
    );
  }

  if (variant === 'nuit') {
    // Croissant nocturne minimaliste + astre d'or
    return (
      <svg {...props}>
        <rect x="1.5" y="1.5" width="25" height="25" rx="8" className="fill-surface stroke-line" strokeWidth="1.2" />
        <path d="M18.5 16.5A6.5 6.5 0 0 1 11 8a6.5 6.5 0 1 0 7.5 8.5Z" className="fill-primary/30 stroke-primary" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="18.2" cy="9.2" r="2" className="fill-accent" />
      </svg>
    );
  }

  // Variante `solaire` : double arche solaire ascendante
  return (
    <svg {...props}>
      <circle cx="14" cy="14" r="12.5" className="fill-primary/12" />
      <path d="M7.5 17.5C7.5 13.8 10.4 11 14 11C17.6 11 20.5 13.8 20.5 17.5" className="stroke-primary" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M11 17.5C11 15.8 12.3 14.5 14 14.5C15.7 14.5 17 15.8 17 17.5" className="stroke-accent" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M14 6.5L16.4 9H11.6L14 6.5Z" className="fill-success" />
    </svg>
  );
}

/**
 * Logo de l'application lov&Up — typographie Apple douce et cohérente
 * sur l'ensemble des 4 ambiances Liquid Glass, sans surcharge ornementale.
 */
export function Logo({ className, variant, hideMark = false }: LogoProps) {
  const { state } = useApp();
  const [brandOverride, setBrandOverride] = useState(() => loadDesignOverrides().brand);

  useEffect(() => {
    const sync = () => setBrandOverride(loadDesignOverrides().brand);
    window.addEventListener('lovandup:design-updated', sync);
    return () => window.removeEventListener('lovandup:design-updated', sync);
  }, []);

  const { logo } = BRAND;
  if (logo.imageSrc) {
    return <img src={logo.imageSrc} alt={logo.imageAlt} className={cx('h-7 w-auto', className)} />;
  }

  const start = brandOverride?.start ?? logo.parts.start;
  const symbol = brandOverride?.symbol ?? logo.parts.symbol;
  const end = brandOverride?.end ?? logo.parts.end;
  const activeVariant = variant ?? state.theme;

  return (
    <span className={cx('inline-flex items-center gap-2', className)} aria-label={`${start}${symbol}${end}`}>
      {!hideMark && <BrandMark variant={activeVariant} size={24} />}
      <span className="inline-flex items-baseline font-serif font-semibold leading-none tracking-[-0.03em] text-ink">
        <span className={activeVariant === 'editorial' ? 'text-primary' : 'text-ink'}>{start}</span>
        <span
          className={cx(
            'mx-[1.5px] font-medium',
            activeVariant === 'editorial' || activeVariant === 'nuit' ? 'text-accent' : 'text-primary',
          )}
        >
          {symbol}
        </span>
        <span className={activeVariant === 'editorial' ? 'font-bold text-primary' : 'font-semibold text-ink'}>
          {end}
        </span>
      </span>
    </span>
  );
}
