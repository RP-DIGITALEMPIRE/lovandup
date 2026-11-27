/**
 * Surcharges de design administrables depuis le Back-Office.
 * Permet d'ajuster en direct les couleurs principales et le nom/slogan sans recompiler.
 */
export const DESIGN_OVERRIDES_KEY = 'lovandup_design_overrides';

export interface DesignOverrides {
  colors?: {
    primary?: string; // hex #RRGGBB
    success?: string;
    accent?: string;
    paper?: string;
  };
  brand?: {
    start?: string;
    symbol?: string;
    end?: string;
    tagline?: string;
  };
}

function hexToRgbChannels(hex: string): string | null {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export function loadDesignOverrides(): DesignOverrides {
  try {
    const raw = localStorage.getItem(DESIGN_OVERRIDES_KEY);
    if (raw) return JSON.parse(raw) as DesignOverrides;
  } catch {
    /* ignore */
  }
  return {};
}

export function applyDesignOverrides(overrides: DesignOverrides = loadDesignOverrides()) {
  const root = document.documentElement;
  const keys: Array<keyof NonNullable<DesignOverrides['colors']>> = ['primary', 'success', 'accent', 'paper'];
  keys.forEach((k) => {
    const hex = overrides.colors?.[k];
    const rgb = hex ? hexToRgbChannels(hex) : null;
    if (rgb) {
      root.style.setProperty(`--color-${k}`, rgb);
    } else {
      root.style.removeProperty(`--color-${k}`);
    }
  });

  if (overrides.brand) {
    const name = `${overrides.brand.start ?? 'lov'}${overrides.brand.symbol ?? '&'}${overrides.brand.end ?? 'Up'}`;
    const tag = overrides.brand.tagline ?? 'Le pouls de votre relation';
    document.title = `${name} — ${tag}`;
  } else {
    document.title = 'lov&Up — Le pouls de votre relation';
  }
}

export function saveDesignOverrides(overrides: DesignOverrides) {
  localStorage.setItem(DESIGN_OVERRIDES_KEY, JSON.stringify(overrides));
  applyDesignOverrides(overrides);
  window.dispatchEvent(new Event('lovandup:design-updated'));
}

export function clearDesignOverrides() {
  localStorage.removeItem(DESIGN_OVERRIDES_KEY);
  applyDesignOverrides({});
  window.dispatchEvent(new Event('lovandup:design-updated'));
}
