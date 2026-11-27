/**
 * Pont thèmes Web : la source de vérité des 4 ambiances vit dans `@lovandup/core`,
 * ce module ajoute uniquement l'application DOM (`data-theme`, `meta[name="theme-color"]`).
 */
import {
  DEFAULT_THEME,
  THEMES,
  getDesignProfile,
  isThemeId,
  type DesignProfile,
  type ThemeId,
} from '@lovandup/core';

export { DEFAULT_THEME, THEMES, getDesignProfile, isThemeId };
export type { DesignProfile, ThemeId };

/** Applique un profil de design au document Web. */
export function applyTheme(id: ThemeId) {
  const theme = getDesignProfile(id);
  document.documentElement.dataset.theme = theme.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.metaColor);
}

/**
 * Accès aux tokens couleur depuis le JS (SVG, styles inline…).
 * Ex : token('primary') -> "rgb(var(--color-primary))"
 */
export type ColorToken =
  | 'paper'
  | 'surface'
  | 'line'
  | 'track'
  | 'ink'
  | 'muted'
  | 'primary'
  | 'success'
  | 'accent';

export const token = (name: ColorToken, alpha?: number) =>
  alpha === undefined ? `rgb(var(--color-${name}))` : `rgb(var(--color-${name}) / ${alpha})`;
