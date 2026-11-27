import type { AppState, CoupleStatusKey } from '../types/index.js';
import { addDays, daysBetween, todayISO } from '../lib/utils.js';

export interface CoupleStatusOption {
  id: CoupleStatusKey;
  label: string;
  description: string;
}

export const COUPLE_STATUS_OPTIONS: CoupleStatusOption[] = [
  { id: 'rencontre', label: 'Début d’histoire', description: 'On apprend à se connaître, tout commence.' },
  { id: 'en_couple', label: 'En couple', description: 'Relation officielle et engagée.' },
  { id: 'sous_le_meme_toit', label: 'Sous le même toit', description: 'On partage le même quotidien.' },
  { id: 'fiances', label: 'Fiancés', description: 'Un grand projet se prépare à deux.' },
  { id: 'pacses', label: 'Pacsés', description: 'Engagement civil officialisé.' },
  { id: 'maries', label: 'Mariés', description: 'Unis officiellement pour la suite.' },
  { id: 'parents', label: 'En famille', description: 'Couple & aventure parentale.' },
  { id: 'distance', label: 'À distance', description: 'Loin des yeux, proches au quotidien.' },
  { id: 'libre', label: 'Statut personnalisé', description: 'Définissez votre propre intitulé.' },
];

export function getCoupleStatusLabel(status: CoupleStatusKey, customLabel?: string): string {
  if (status === 'libre' && customLabel?.trim()) return customLabel.trim();
  return COUPLE_STATUS_OPTIONS.find((o) => o.id === status)?.label ?? 'En couple';
}

export type AppCoupleStatusId =
  | 'nouvel_elan'
  | 'turbulence'
  | 'reequilibrage'
  | 'lien_solide'
  | 'complicite_rayonnante'
  | 'alchimie_durable';

export interface ComputedCoupleStatus {
  id: AppCoupleStatusId;
  label: string;
  subtitle: string;
  tone: 'primary' | 'success' | 'accent' | 'muted';
  vitalityScore: number; // 0..100
  avgRelation: number | null; // 0..20
  trend: 'up' | 'stable' | 'down';
  durationLabel: string;
  metrics: string[];
}

function formatDuration(days: number): string {
  if (days < 30) return `${Math.max(1, days)} j`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} mois`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem > 0 ? `${years} an${years > 1 ? 's' : ''} ${rem} mois` : `${years} an${years > 1 ? 's' : ''}`;
}

/**
 * Calcule automatiquement le statut relationnel lov&Up à partir :
 * - des notes de météo relationnelle (global + 7 derniers jours + tendance)
 * - de l'historique du couple (ancienneté, souvenirs Storyline, missions Givings réalisées)
 * - de la dynamique FightClub (tensions ouvertes vs résolues)
 */
export function computeAppCoupleStatus(state: AppState): ComputedCoupleStatus {
  const today = todayISO();
  const daysTogether = Math.max(1, daysBetween(state.startDate, today));
  const durationLabel = formatDuration(daysTogether);

  const moods = state.moods;
  const recentCutoff = addDays(today, -7);
  const prevCutoff = addDays(today, -14);

  const recentMoods = moods.filter((m) => m.date >= recentCutoff);
  const prevMoods = moods.filter((m) => m.date >= prevCutoff && m.date < recentCutoff);

  const avg = (arr: typeof moods) =>
    arr.length ? arr.reduce((sum, m) => sum + m.relation, 0) / arr.length : null;

  const avgAll = avg(moods);
  const avgRecent = avg(recentMoods) ?? avgAll;
  const avgPrev = avg(prevMoods);

  let trend: 'up' | 'stable' | 'down' = 'stable';
  if (avgRecent !== null && avgPrev !== null) {
    if (avgRecent - avgPrev >= 0.7) trend = 'up';
    else if (avgPrev - avgRecent >= 0.7) trend = 'down';
  }

  const openDisputes = state.disputes.filter(
    (d) => d.status === 'draft_1' || d.status === 'draft_2' || d.status === 'open',
  );
  const resolvedDisputes = state.disputes.filter((d) => d.status === 'resolved');
  const highTensionOpen = openDisputes.filter((d) => d.tension >= 4).length;
  const doneMissions = state.missions.filter((m) => m.status === 'done').length;
  const eventsCount = state.events.length;

  // Indice de vitalité sur 100
  const baseScore = avgRecent !== null ? (avgRecent / 20) * 72 : 52;
  const historyBonus = Math.min(12, eventsCount * 2 + Math.min(6, Math.floor(daysTogether / 60)));
  const careBonus = Math.min(10, doneMissions * 3 + resolvedDisputes.length * 2);
  const tensionPenalty = openDisputes.reduce((acc, d) => acc + d.tension * 4, 0);
  const trendBonus = trend === 'up' ? 4 : trend === 'down' ? -4 : 0;
  const vitalityScore = Math.round(Math.max(12, Math.min(100, baseScore + historyBonus + careBonus + trendBonus - tensionPenalty)));

  const metrics: string[] = [];
  if (avgRecent !== null) metrics.push(`Relation ${avgRecent.toFixed(1).replace('.', ',')}/20`);
  metrics.push(`${durationLabel} ensemble`);
  if (eventsCount > 0) metrics.push(`${eventsCount} souvenir${eventsCount > 1 ? 's' : ''}`);
  if (doneMissions > 0) metrics.push(`${doneMissions} attention${doneMissions > 1 ? 's' : ''}`);
  if (openDisputes.length > 0) {
    metrics.push(`${openDisputes.length} tension${openDisputes.length > 1 ? 's' : ''} ouverte${openDisputes.length > 1 ? 's' : ''}`);
  } else if (resolvedDisputes.length > 0) {
    metrics.push(`${resolvedDisputes.length} apaisée${resolvedDisputes.length > 1 ? 's' : ''}`);
  }

  // Cas 1 : Pas encore assez de données
  if (moods.length < 3) {
    return {
      id: 'nouvel_elan',
      label: 'Nouvel élan',
      subtitle: 'Enregistrez quelques humeurs du jour pour affiner automatiquement votre dynamique relationnelle.',
      tone: 'accent',
      vitalityScore,
      avgRelation: avgRecent,
      trend,
      durationLabel,
      metrics,
    };
  }

  // Cas 2 : Turbulence marquée
  if ((avgRecent !== null && avgRecent < 10.5) || openDisputes.length >= 2 || highTensionOpen >= 1) {
    return {
      id: 'turbulence',
      label: 'Zone de turbulence',
      subtitle: 'Des tensions ou une baisse de note demandent de l’écoute. Prenez un temps posé sur FightClub.',
      tone: 'primary',
      vitalityScore,
      avgRelation: avgRecent,
      trend,
      durationLabel,
      metrics,
    };
  }

  // Cas 3 : En rééquilibrage
  if ((avgRecent !== null && avgRecent < 13.5) || openDisputes.length === 1) {
    return {
      id: 'reequilibrage',
      label: 'En rééquilibrage',
      subtitle: 'Quelques ajustements en cours : une petite attention ciblée peut vite relancer la dynamique.',
      tone: 'accent',
      vitalityScore,
      avgRelation: avgRecent,
      trend,
      durationLabel,
      metrics,
    };
  }

  // Cas 4 : Alchimie durable (très haute note + ancienneté + histoire active)
  if (
    avgRecent !== null &&
    avgRecent >= 16.2 &&
    daysTogether >= 180 &&
    (eventsCount >= 4 || doneMissions >= 2) &&
    openDisputes.length === 0
  ) {
    return {
      id: 'alchimie_durable',
      label: 'Alchimie durable',
      subtitle: 'Une relation profondément ancrée dans la durée, portée par vos notes élevées et vos attentions.',
      tone: 'success',
      vitalityScore,
      avgRelation: avgRecent,
      trend,
      durationLabel,
      metrics,
    };
  }

  // Cas 5 : Complicité rayonnante
  if (avgRecent !== null && avgRecent >= 15.5 && openDisputes.length === 0) {
    return {
      id: 'complicite_rayonnante',
      label: 'Complicité rayonnante',
      subtitle: 'Vos notes relationnelles et votre régularité traduisent un très bel équilibre au quotidien.',
      tone: 'success',
      vitalityScore,
      avgRelation: avgRecent,
      trend,
      durationLabel,
      metrics,
    };
  }

  // Cas 6 : Lien solide
  return {
    id: 'lien_solide',
    label: 'Lien solide',
    subtitle: 'Une base stable et sereine, nourrie par votre suivi régulier.',
    tone: 'success',
    vitalityScore,
    avgRelation: avgRecent,
    trend,
    durationLabel,
    metrics,
  };
}
