import type { DisputeReason, DisputeStatus } from '../types/index.js';

export interface DisputeReasonMeta {
  id: DisputeReason;
  label: string;
  subtitle: string;
  hex: string;
}

export const DISPUTE_REASONS: DisputeReasonMeta[] = [
  { id: 'Communication', label: 'Communication', subtitle: 'Malentendu, ton, écoute', hex: '#4E6E8E' },
  { id: 'Décision', label: 'Désaccord décision', subtitle: 'Choix commun, priorité', hex: '#7A5E8A' },
  { id: 'Quotidien', label: 'Quotidien', subtitle: 'Organisation, tâches, rythme', hex: '#2C4A3E' },
  { id: 'Jalousie', label: 'Jalousie', subtitle: 'Confiance, insécurité', hex: '#C8765A' },
  { id: 'Argent', label: 'Argent', subtitle: 'Budget, dépenses, projets', hex: '#C88A4B' },
  { id: 'Fatigue', label: 'Fatigue', subtitle: 'Charge mentale, stress', hex: '#5B8A72' },
  { id: 'Autre', label: 'Autre', subtitle: 'Autre sujet à poser', hex: '#64748B' },
];

export const DISPUTE_REASON_META_MAP: Record<DisputeReason, DisputeReasonMeta> = DISPUTE_REASONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DisputeReason, DisputeReasonMeta>,
);

export const DISPUTE_LOCATION_PRESETS = [
  'À la maison',
  'En voiture',
  'Au restaurant',
  'Par message / tél.',
  'Chez des proches',
  'En voyage',
];

export const REPAIR_GESTURES = [
  'Un câlin',
  'Une excuse sincère',
  'Une reconnaissance',
  'Une écoute attentive',
  'Un geste d’attention',
  'Un compromis concret',
];

export const TENSION_LABELS = ['Petit agacement', 'Frottement', 'Vraie friction', 'Grosse tension', 'Orage'];

/** Mots absolus qui enveniment souvent une dispute (détection bienveillante). */
export const ABSOLUTE_WORDS = /\b(toujours|jamais|tout le temps|à chaque fois|n'importe quoi)\b/i;

/** Longueur minimale du compromis optionnel ou de la note de réparation. */
export const MIN_UNDERSTANDING_LENGTH = 10;

export const DISPUTE_STATUS_META: Record<
  DisputeStatus,
  { label: string; shortLabel: string; stepIndex: number; tone: 'accent' | 'primary' | 'success' | 'muted' }
> = {
  draft_1: {
    label: 'Création 1 · En attente',
    shortLabel: 'Création 1',
    stepIndex: 0,
    tone: 'accent',
  },
  draft_2: {
    label: 'Création 2 · Visions posées',
    shortLabel: 'Création 2',
    stepIndex: 1,
    tone: 'accent',
  },
  open: {
    label: 'Tension ouverte',
    shortLabel: 'Ouverte',
    stepIndex: 2,
    tone: 'primary',
  },
  resolved: {
    label: 'Résolue',
    shortLabel: 'Résolue',
    stepIndex: 3,
    tone: 'success',
  },
  abandoned: {
    label: 'Abandonnée',
    shortLabel: 'Abandonnée',
    stepIndex: -1,
    tone: 'muted',
  },
};

/** Retourne vrai si la tension est encore active (en création ou ouverte). */
export function isDisputeActive(status: DisputeStatus): boolean {
  return status === 'draft_1' || status === 'draft_2' || status === 'open';
}
