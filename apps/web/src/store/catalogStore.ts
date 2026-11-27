import type { DateIdea, GivingIdea } from '../types';
import { GIVING_IDEAS } from '../data/givingsCatalog';
import { DATE_IDEAS } from '../data/dateIdeas';

export const CATALOGS_STORAGE_KEY = 'lovandup_catalogs';

export interface PlatformCatalogs {
  givings: GivingIdea[];
  dates: DateIdea[];
}

export function getDefaultCatalogs(): PlatformCatalogs {
  return {
    givings: JSON.parse(JSON.stringify(GIVING_IDEAS)),
    dates: JSON.parse(JSON.stringify(DATE_IDEAS)),
  };
}

export function loadCatalogs(): PlatformCatalogs {
  try {
    const raw = localStorage.getItem(CATALOGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlatformCatalogs>;
      return {
        givings: Array.isArray(parsed.givings) && parsed.givings.length > 0 ? parsed.givings : getDefaultCatalogs().givings,
        dates: Array.isArray(parsed.dates) && parsed.dates.length > 0 ? parsed.dates : getDefaultCatalogs().dates,
      };
    }
  } catch {
    /* ignore */
  }
  return getDefaultCatalogs();
}

export function saveCatalogs(catalogs: PlatformCatalogs) {
  localStorage.setItem(CATALOGS_STORAGE_KEY, JSON.stringify(catalogs));
}

export function resetCatalogs(): PlatformCatalogs {
  localStorage.removeItem(CATALOGS_STORAGE_KEY);
  return getDefaultCatalogs();
}
