import type { MemberId, TruthDareChallenge } from '../types/index.js';
import { clamp, uid } from '../lib/utils.js';

/** Bornes officielles des points misés dans la vue Douceur (Action ou Mot doux). */
export const CHALLENGE_POINTS_MIN = 2;
export const CHALLENGE_POINTS_MAX = 100;

/** Borne minimale de validation discrétionnaire : la moitié arrondie au supérieur. */
export function minChallengeAwardPoints(maxPoints: number): number {
  const safeMax = clamp(Math.round(maxPoints), CHALLENGE_POINTS_MIN, CHALLENGE_POINTS_MAX);
  return Math.max(1, Math.ceil(safeMax / 2));
}

export function normalizeChallengePoints(points: number): number {
  return clamp(Math.round(Number.isFinite(points) ? points : 10), CHALLENGE_POINTS_MIN, CHALLENGE_POINTS_MAX);
}

/** Crée une nouvelle carte Action ou Mot doux avec règles métier normalisées. */
export function createTruthDareChallenge(input: {
  type: 'action' | 'verite';
  prompt: string;
  fromId: MemberId;
  toId: MemberId;
  points: number;
  nowIso?: string;
}): TruthDareChallenge {
  const cleanPrompt = input.prompt.trim();
  if (!cleanPrompt) throw new Error('Le message ou défi Douceur ne peut pas être vide.');
  if (input.fromId === input.toId) throw new Error('Le destinataire doit être différent de l’expéditeur.');

  return {
    id: `td-${uid()}`,
    type: input.type,
    prompt: cleanPrompt,
    fromId: input.fromId,
    toId: input.toId,
    createdAt: input.nowIso ?? new Date().toISOString(),
    status: 'pending_answer',
    points: normalizeChallengePoints(input.points),
  };
}

/** Soumet la réponse ou la preuve d'une demande Douceur. */
export function submitChallengeAnswer(
  challenge: TruthDareChallenge,
  actorId: MemberId,
  answer: { responseText?: string; proofImage?: string; nowIso?: string },
): TruthDareChallenge {
  if (challenge.toId !== actorId) throw new Error('Seul le partenaire destinataire peut répondre à cette demande.');
  if (challenge.status !== 'pending_answer') throw new Error('Cette demande n’attend plus de réponse.');

  const text = answer.responseText?.trim() || undefined;
  const image = answer.proofImage || undefined;
  if (!text && !image) throw new Error('Ajoute une réponse ou une preuve photo pour soumettre.');

  return {
    ...challenge,
    responseText: text,
    proofImage: image,
    answeredAt: answer.nowIso ?? new Date().toISOString(),
    status: 'pending_validation',
  };
}

/**
 * Valide une réponse Douceur en attribuant un nombre de points compris
 * entre `ceil(max / 2)` et `max` (règle métier partagée Web / iOS / Android).
 */
export function validateChallengeReward(
  challenge: TruthDareChallenge,
  actorId: MemberId,
  awardedPoints: number,
  nowIso?: string,
): TruthDareChallenge {
  if (challenge.fromId !== actorId) throw new Error('Seul l’auteur de la demande peut valider les points.');
  if (challenge.status !== 'pending_validation') throw new Error('Aucune réponse en attente de validation.');

  const minPts = minChallengeAwardPoints(challenge.points);
  const maxPts = challenge.points;
  const rounded = Math.round(awardedPoints);
  if (rounded < minPts || rounded > maxPts) {
    throw new Error(`Les points attribués doivent être compris entre ${minPts} et ${maxPts}.`);
  }

  return {
    ...challenge,
    status: 'validated',
    awardedPoints: rounded,
    validatedAt: nowIso ?? new Date().toISOString(),
  };
}

/** Demande un complément au partenaire (retour à `pending_answer`). */
export function requestChallengeComplement(
  challenge: TruthDareChallenge,
  actorId: MemberId,
): TruthDareChallenge {
  if (challenge.fromId !== actorId) throw new Error('Seul l’auteur de la demande peut demander un complément.');
  if (challenge.status !== 'pending_validation') throw new Error('Impossible de demander un complément dans cet état.');
  return {
    ...challenge,
    status: 'pending_answer',
  };
}

/** Refuse définitivement la réponse Douceur (0 point attribué). */
export function refuseChallengeReward(
  challenge: TruthDareChallenge,
  actorId: MemberId,
  nowIso?: string,
): TruthDareChallenge {
  if (challenge.fromId !== actorId) throw new Error('Seul l’auteur de la demande peut refuser cette réponse.');
  if (challenge.status !== 'pending_validation') throw new Error('Impossible de refuser dans cet état.');
  return {
    ...challenge,
    status: 'refused',
    awardedPoints: 0,
    validatedAt: nowIso ?? new Date().toISOString(),
  };
}
