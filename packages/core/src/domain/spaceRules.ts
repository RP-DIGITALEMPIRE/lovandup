import type { Member, MemberId, RelationMode, SpaceRecord } from '../types/index.js';
import { ENABLE_TROUPLE } from '../config/features.js';
import { MEMBER_ORDER } from '../data/mockData.js';

/** Retourne la capacité d'un espace selon le mode actif et le feature flag ENABLE_TROUPLE. */
export function capacityForMode(mode: RelationMode): number {
  return ENABLE_TROUPLE && mode === 'trouple' ? 3 : 2;
}

/** Vérifie la disponibilité d'un espace pour un nouveau membre via son code d'invitation. */
export function evaluateSpaceInvite(space: SpaceRecord | undefined):
  | { status: 'not_found' }
  | { status: 'full'; space: SpaceRecord; capacity: number }
  | { status: 'valid'; space: SpaceRecord; capacity: number; remaining: number; nextSlot: MemberId } {
  if (!space) return { status: 'not_found' };
  const capacity = capacityForMode(space.mode);
  const allowedSlots = MEMBER_ORDER.slice(0, capacity);
  const joined = space.joinedMemberIds.filter((id) => allowedSlots.includes(id));

  if (joined.length >= capacity) {
    return { status: 'full', space, capacity };
  }

  const nextSlot = allowedSlots.find((id) => !joined.includes(id)) ?? 'sam';
  return {
    status: 'valid',
    space,
    capacity,
    remaining: capacity - joined.length,
    nextSlot,
  };
}

/** Retourne la liste ordonnée des membres actifs dans l'espace. */
export function getActiveSpaceMembers(space: Pick<SpaceRecord, 'mode' | 'joinedMemberIds' | 'members'>): Member[] {
  const capacity = capacityForMode(space.mode);
  const allowedIds = MEMBER_ORDER.slice(0, capacity);
  const joinedIds = space.joinedMemberIds.filter((id) => allowedIds.includes(id));
  const effectiveIds: MemberId[] = joinedIds.length > 0 ? joinedIds : ['alex'];
  return effectiveIds.map((id) => space.members[id]).filter(Boolean);
}
