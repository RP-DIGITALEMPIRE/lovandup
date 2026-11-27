import { CalendarHeart, Feather, Gift, HeartHandshake, HeartPulse, type LucideIcon } from 'lucide-react';
import type { TabId } from '../types';

/**
 * Configuration de la barre de navigation.
 * - Réordonner le tableau change l'ordre des onglets.
 * - `enabled: false` masque un onglet sans toucher au code.
 * - L'association onglet → écran se trouve dans src/App.tsx (TAB_SCREENS).
 */
export interface TabConfig {
  id: TabId;
  label: string;
  icon: LucideIcon;
  enabled: boolean;
}

export const TABS: TabConfig[] = [
  { id: 'games', label: 'Douceur', icon: Feather, enabled: true },
  { id: 'moments', label: 'Moments', icon: CalendarHeart, enabled: true },
  { id: 'today', label: 'Cockpit', icon: HeartPulse, enabled: true },
  { id: 'coach', label: 'Coach', icon: HeartHandshake, enabled: true },
  { id: 'partners', label: 'Offrir', icon: Gift, enabled: true },
];

export const ENABLED_TABS = TABS.filter((t) => t.enabled);
export const DEFAULT_TAB: TabId = 'today';
