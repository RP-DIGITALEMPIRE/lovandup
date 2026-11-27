import type { AvatarId } from '../config/avatars.js';

export type ThemeId = 'editorial' | 'solaire' | 'pop' | 'nuit';

export interface ThemeColorPalette {
  paper: string;
  surface: string;
  line: string;
  ink: string;
  muted: string;
  primary: string;
  success: string;
  accent: string;
  isDark: boolean;
}

export interface DesignProfile {
  id: ThemeId;
  label: string;
  subtitle: string;
  metaColor: string;
  preview: [string, string, string, string];
  fontSummary: string;
  shapeSummary: string;
  previewRadius: string;
  avatars: AvatarId[];
  palette: ThemeColorPalette;
}

/**
 * Source de vérité unique des 4 thèmes harmonisés (Liquid Glass iOS/Web + Material 3 Android).
 * Les tokens Swift (`DesignTokens.swift`) et Kotlin (`DesignTokens.kt`) sont générés à partir d'ici.
 */
export const THEMES: DesignProfile[] = [
  {
    id: 'editorial',
    label: 'Liquid Glass · Sauge',
    subtitle: 'Lumineux · Verre dépoli, sauge & pêche douce',
    metaColor: '#F3F6F5',
    preview: ['#F3F6F5', '#2A5648', '#428468', '#DA805A'],
    fontSummary: 'SF Pro × Plus Jakarta',
    shapeSummary: 'Verre dépoli & squircles iOS',
    previewRadius: '16px',
    avatars: ['leaf', 'feather', 'bloom', 'bird', 'mountain', 'sun', 'moon', 'wave', 'compass', 'heart', 'gem', 'orb'],
    palette: {
      paper: '#F3F6F5',
      surface: '#FFFFFF',
      line: '#D6DEDA',
      ink: '#18221E',
      muted: '#606C67',
      primary: '#2A5648',
      success: '#428468',
      accent: '#DA805A',
      isDark: false,
    },
  },
  {
    id: 'solaire',
    label: 'Liquid Glass · Solaire',
    subtitle: 'Chaleureux · Verre clair, corail & sable',
    metaColor: '#FAF6F2',
    preview: ['#FAF6F2', '#DA664E', '#5C8E7A', '#F0A260'],
    fontSummary: 'SF Pro × Plus Jakarta',
    shapeSummary: 'Verre dépoli & squircles iOS',
    previewRadius: '16px',
    avatars: ['sun', 'bloom', 'wave', 'heart', 'leaf', 'bird', 'mountain', 'compass', 'feather', 'moon', 'gem', 'orb'],
    palette: {
      paper: '#FAF6F2',
      surface: '#FFFFFF',
      line: '#E8DED4',
      ink: '#29201B',
      muted: '#74645A',
      primary: '#DA664E',
      success: '#5C8E7A',
      accent: '#F0A260',
      isDark: false,
    },
  },
  {
    id: 'pop',
    label: 'Liquid Glass · Rosé',
    subtitle: 'Frais · Verre lavande, framboise & menthe',
    metaColor: '#F7F5FC',
    preview: ['#F7F5FC', '#DE4872', '#269688', '#F2BA48'],
    fontSummary: 'SF Pro × Plus Jakarta',
    shapeSummary: 'Verre dépoli & squircles iOS',
    previewRadius: '16px',
    avatars: ['gem', 'heart', 'compass', 'sun', 'orb', 'bloom', 'wave', 'bird', 'leaf', 'mountain', 'feather', 'moon'],
    palette: {
      paper: '#F7F5FC',
      surface: '#FFFFFF',
      line: '#DDD7EB',
      ink: '#211B2E',
      muted: '#6C647E',
      primary: '#DE4872',
      success: '#269688',
      accent: '#F2BA48',
      isDark: false,
    },
  },
  {
    id: 'nuit',
    label: 'Liquid Glass · Nocturne',
    subtitle: 'Intime · Verre fumé sombre, ambre & or doux',
    metaColor: '#121618',
    preview: ['#121618', '#EA8E6E', '#76B69E', '#F2C076'],
    fontSummary: 'SF Pro × Plus Jakarta',
    shapeSummary: 'Verre fumé & reflets doux',
    previewRadius: '16px',
    avatars: ['moon', 'compass', 'orb', 'wave', 'feather', 'gem', 'bird', 'mountain', 'heart', 'leaf', 'bloom', 'sun'],
    palette: {
      paper: '#121618',
      surface: '#1C2225',
      line: '#30393D',
      ink: '#F2F5F4',
      muted: '#9CA7A3',
      primary: '#EA8E6E',
      success: '#76B69E',
      accent: '#F2C076',
      isDark: true,
    },
  },
];

export const DEFAULT_THEME: ThemeId = 'editorial';

export const isThemeId = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);

export function getDesignProfile(id: ThemeId): DesignProfile {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
