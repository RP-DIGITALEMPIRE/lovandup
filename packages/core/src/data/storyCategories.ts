import type { CustomEventCategory, DefaultEventCategory, EventCategory, EventLocation } from '../types/index.js';

/** Habillage visuel des catégories natives de souvenirs (tokens sémantiques, zéro emoji). */
export const EVENT_CATEGORIES: Record<DefaultEventCategory, { dot: string; banner: string; iconColor: string; hex: string }> = {
  'Première fois': { dot: 'bg-accent', banner: 'from-accent/25 to-primary/10', iconColor: 'text-accent', hex: '#C8765A' },
  Anniversaire: { dot: 'bg-primary', banner: 'from-primary/20 to-accent/10', iconColor: 'text-primary', hex: '#2C4A3E' },
  Voyage: { dot: 'bg-success', banner: 'from-success/20 to-accent/10', iconColor: 'text-success', hex: '#5B8A72' },
  'Étape clé': { dot: 'bg-ink', banner: 'from-ink/12 to-success/15', iconColor: 'text-ink', hex: '#334E68' },
  'Petit bonheur': { dot: 'bg-accent', banner: 'from-accent/20 to-success/12', iconColor: 'text-accent', hex: '#D98C4A' },
};

export const EVENT_CATEGORY_LIST = Object.keys(EVENT_CATEGORIES) as DefaultEventCategory[];

/** Palette flat-design proposée lors de la création d'une catégorie personnalisée. */
export const CUSTOM_CATEGORY_SWATCHES = [
  '#2C4A3E', // Sauge profond
  '#C8765A', // Terracotta
  '#4E6E8E', // Bleu minéral
  '#C88A4B', // Ambre doré
  '#7A5E8A', // Prune doux
  '#5B8A72', // Vert forêt
];

export interface StoryCategoryStyle {
  hex: string;
  isCustom: boolean;
}

export function getStoryCategoryStyle(
  category: EventCategory,
  customCategories: CustomEventCategory[] = [],
): StoryCategoryStyle {
  if (category in EVENT_CATEGORIES) {
    return { hex: EVENT_CATEGORIES[category as DefaultEventCategory].hex, isCustom: false };
  }
  const found = customCategories.find((c) => c.name.toLowerCase() === category.toLowerCase());
  return { hex: found?.color ?? '#4E6E8E', isCustom: true };
}

/** Formate proprement un lieu (Restaurant · Ville, Pays). */
export function formatEventLocation(loc?: EventLocation): string {
  if (!loc) return '';
  const place = loc.place?.trim();
  const city = loc.city?.trim();
  const country = loc.country?.trim();
  const area = [city, country].filter(Boolean).join(', ');
  return [place, area].filter(Boolean).join(' · ');
}
