import type { TabId } from '../types/index.js';

/**
 * Définition canonique des 5 onglets de navigation lov&Up.
 * Consommée à l'identique par Web (Lucide), iOS (SF Symbols) et Android (Material Icons).
 */
export interface CanonicalTabSpec {
  id: TabId;
  label: string;
  sfSymbol: string;
  materialIcon: string;
  isCenterHero: boolean;
  enabled: boolean;
}

export const CANONICAL_TABS: CanonicalTabSpec[] = [
  { id: 'games', label: 'Douceur', sfSymbol: 'sparkles', materialIcon: 'auto_awesome', isCenterHero: false, enabled: true },
  { id: 'moments', label: 'Moments', sfSymbol: 'calendar.badge.clock', materialIcon: 'calendar_month', isCenterHero: false, enabled: true },
  { id: 'today', label: 'Cockpit', sfSymbol: 'heart.text.square.fill', materialIcon: 'favorite', isCenterHero: true, enabled: true },
  { id: 'coach', label: 'Coach', sfSymbol: 'hands.and.sparkles.fill', materialIcon: 'volunteer_activism', isCenterHero: false, enabled: true },
  { id: 'partners', label: 'Offrir', sfSymbol: 'gift.fill', materialIcon: 'card_giftcard', isCenterHero: false, enabled: true },
];

export const DEFAULT_TAB: TabId = 'today';
