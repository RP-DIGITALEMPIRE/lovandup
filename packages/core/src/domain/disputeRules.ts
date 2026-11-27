import type { Dispute, DisputeReason, MemberId, ReceivedRepairValidation } from '../types/index.js';
import { todayISO, uid } from '../lib/utils.js';

/** Crée une nouvelle tension au statut initial `draft_1`. */
export function createDisputeDraft(input: {
  createdBy: MemberId;
  reason: DisputeReason;
  tension: number;
  description: string;
  location?: string;
  date?: string;
}): Dispute {
  const cleanDescription = input.description.trim();
  if (!cleanDescription) throw new Error('Décris brièvement ton ressenti avant d’ouvrir le sujet.');
  return {
    id: `disp-${uid()}`,
    date: input.date ?? todayISO(),
    location: input.location?.trim() || undefined,
    reason: input.reason,
    tension: Math.max(1, Math.min(5, Math.round(input.tension))),
    description: cleanDescription,
    createdBy: input.createdBy,
    partnerVersions: {},
    repairsReceived: {},
    status: 'draft_1',
    understanding: '',
    actions: [],
  };
}

/** Enregistre la vision complémentaire d'un partenaire et fait passer la tension à `draft_2`. */
export function addPartnerDisputeVision(
  dispute: Dispute,
  partnerId: MemberId,
  visionText: string,
): Dispute {
  if (partnerId === dispute.createdBy) throw new Error('Le créateur a déjà posé sa vision initiale.');
  const clean = visionText.trim();
  if (!clean) throw new Error('La vision complémentaire ne peut pas être vide.');

  return {
    ...dispute,
    partnerVersions: {
      ...(dispute.partnerVersions ?? {}),
      [partnerId]: clean,
    },
    status: dispute.status === 'draft_1' ? 'draft_2' : dispute.status,
  };
}

/** Ouvre officiellement une tension (passage à `open`) pour engager les réparations. */
export function openDisputeForResolution(dispute: Dispute): Dispute {
  if (dispute.status === 'resolved' || dispute.status === 'abandoned') {
    throw new Error('Une tension clôturée ne peut plus être réouverte.');
  }
  return { ...dispute, status: 'open' };
}

/** Enregistre la validation des réparations reçues par `memberId` ; clôture en `resolved` dès que tous les membres ont validé. */
export function validateDisputeRepair(
  dispute: Dispute,
  memberId: MemberId,
  activeMemberIds: MemberId[],
  payload: { gestures: string[]; note: string; understanding?: string; nowIso?: string },
): Dispute {
  const validatedAt = payload.nowIso ?? new Date().toISOString();
  const entry: ReceivedRepairValidation = {
    gestures: payload.gestures,
    note: payload.note.trim(),
    validatedAt,
  };

  const nextRepairs: Partial<Record<MemberId, ReceivedRepairValidation>> = {
    ...(dispute.repairsReceived ?? {}),
    [memberId]: entry,
  };

  const allValidated = activeMemberIds.every((id) => Boolean(nextRepairs[id]));
  return {
    ...dispute,
    repairsReceived: nextRepairs,
    understanding: payload.understanding?.trim() || dispute.understanding,
    status: allValidated ? 'resolved' : 'open',
    resolvedAt: allValidated ? validatedAt : dispute.resolvedAt,
  };
}

/** Abandonne une tension (statut final `abandoned`). */
export function abandonDispute(dispute: Dispute, actorId: MemberId, nowIso?: string): Dispute {
  return {
    ...dispute,
    status: 'abandoned',
    abandonedBy: actorId,
    abandonedAt: nowIso ?? new Date().toISOString(),
  };
}
