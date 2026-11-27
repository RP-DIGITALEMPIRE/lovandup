import type { AppState, Member, MemberId, RelationMode, SpaceRecord } from '../types';
import { ENABLE_TROUPLE } from '../config/features';
import { DEMO_MEMBERS, MEMBER_ORDER } from '../data/mockData';
import {
  RAPH_HORTENSE_CUSTOM_CATEGORIES,
  RH_ENRICH_FLAG,
  RH_EVENTS_50_FLAG,
  RH_SPACE_ID,
  buildRaphHortenseEvents,
  buildRaphHortenseMoods,
  buildRaphHortensePlanned,
  buildRaphHortenseQuizzes,
  buildRaphHortenseSpaceRecord,
  detectRaphHortenseSlots,
  isRaphHortenseSpace,
} from '../data/raphHortenseSeed';
import { addDays, genInviteCode, todayISO, uid } from '../lib/utils';

export const SPACES_STORAGE_KEY = 'lovandup_spaces';
export const SPACE_DATA_STORAGE_KEY = 'lovandup_space_data';

export interface SpaceContentSnapshot {
  moods: AppState['moods'];
  missions: AppState['missions'];
  events: AppState['events'];
  customEventCategories?: AppState['customEventCategories'];
  disputes: AppState['disputes'];
  plannedEvents?: AppState['plannedEvents'];
  quizQuestions?: AppState['quizQuestions'];
  truthDareChallenges?: AppState['truthDareChallenges'];
  offeredCoupons?: AppState['offeredCoupons'];
}

export function loadAllSpaceContent(): Record<string, SpaceContentSnapshot> {
  try {
    const raw = localStorage.getItem(SPACE_DATA_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, SpaceContentSnapshot>;
  } catch {
    /* ignore */
  }
  return {};
}

export function saveAllSpaceContent(map: Record<string, SpaceContentSnapshot>) {
  localStorage.setItem(SPACE_DATA_STORAGE_KEY, JSON.stringify(map));
}

export function loadSpaceContent(spaceId: string): SpaceContentSnapshot | null {
  return loadAllSpaceContent()[spaceId] ?? null;
}

export function saveSpaceContent(spaceId: string, content: SpaceContentSnapshot) {
  if (!spaceId) return;
  try {
    const map = loadAllSpaceContent();
    map[spaceId] = content;
    saveAllSpaceContent(map);
  } catch {
    /* quota */
  }
}

export function deleteSpaceById(spaceId: string) {
  saveSpaces(loadSpaces().filter((s) => s.id !== spaceId));
  const map = loadAllSpaceContent();
  if (spaceId in map) {
    delete map[spaceId];
    saveAllSpaceContent(map);
  }
}

export const capacityForMode = (mode: RelationMode) => (ENABLE_TROUPLE && mode === 'trouple' ? 3 : 2);

export function buildInviteUrl(code: string): string {
  const clean = code.trim().toUpperCase();
  if (typeof window === 'undefined') return `/?invite=${clean}`;
  return `${window.location.origin}/?invite=${clean}`;
}

export function extractInviteCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('invite')?.trim().toUpperCase();
  return code && code.length >= 4 ? code : null;
}

export function clearInviteParamFromUrl() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('invite')) {
    url.searchParams.delete('invite');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
}

/** Espaces pré-remplis pour tester immédiatement l'inscription par lien (1 ouvert + 1 déjà complet). */
function seedSpaces(): SpaceRecord[] {
  const today = todayISO();
  const baseMembers = () => JSON.parse(JSON.stringify(DEMO_MEMBERS)) as Record<MemberId, Member>;

  const openMembers = baseMembers();
  openMembers.alex = {
    ...openMembers.alex,
    name: 'Camille',
    emoji: 'bird',
    color: '#7C6FD6',
    loveLanguage: 'temps',
    kiffs: ['Les dimanches au marché', 'Les playlists vinyle soul', 'Le chocolat noir aux noisettes'],
    email: 'camille@lovandup.app',
    bio: 'Toujours partante pour un café ou un week-end improvisé.',
    joinedAt: addDays(today, -3),
  };

  const fullMembers = baseMembers();
  fullMembers.alex = {
    ...fullMembers.alex,
    name: 'Léo',
    emoji: 'mountain',
    color: '#2C4A3E',
    email: 'leo@lovandup.app',
    joinedAt: addDays(today, -40),
  };
  fullMembers.sam = {
    ...fullMembers.sam,
    name: 'Nina',
    emoji: 'bloom',
    color: '#D97A54',
    email: 'nina@lovandup.app',
    joinedAt: addDays(today, -39),
  };

  return [
    buildRaphHortenseSpaceRecord(today),
    {
      id: 'space-open-demo',
      inviteCode: 'LOVE26',
      mode: 'couple',
      startDate: addDays(today, -180),
      createdAt: addDays(today, -3),
      joinedMemberIds: ['alex'],
      members: openMembers,
      inviteUsedBy: [],
    },
    {
      id: 'space-full-demo',
      inviteCode: 'FULL26',
      mode: 'couple',
      startDate: addDays(today, -420),
      createdAt: addDays(today, -40),
      joinedMemberIds: ['alex', 'sam'],
      members: fullMembers,
      inviteUsedBy: [{ memberId: 'sam', name: 'Nina', joinedAt: addDays(today, -39) }],
    },
  ];
}

export function loadSpaces(): SpaceRecord[] {
  try {
    const raw = localStorage.getItem(SPACES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SpaceRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  const seeded = seedSpaces();
  saveSpaces(seeded);
  return seeded;
}

export function saveSpaces(spaces: SpaceRecord[]) {
  try {
    localStorage.setItem(SPACES_STORAGE_KEY, JSON.stringify(spaces));
    window.dispatchEvent(new Event('lovandup:spaces-updated'));
  } catch {
    /* quota */
  }
}

export function findSpaceByCode(code: string): SpaceRecord | undefined {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return undefined;
  return loadSpaces().find((s) => s.inviteCode.toUpperCase() === normalized);
}

export type InviteCheckResult =
  | { status: 'not_found' }
  | { status: 'full'; space: SpaceRecord; capacity: number }
  | { status: 'valid'; space: SpaceRecord; capacity: number; remaining: number; nextSlot: MemberId };

export function checkInviteCode(code: string): InviteCheckResult {
  const space = findSpaceByCode(code);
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

export interface RegistrationProfileInput {
  name: string;
  email: string;
  birthDate?: string;
  bio?: string;
  emoji: string;
  color: string;
  loveLanguage: Member['loveLanguage'];
  kiffs: string[];
}

/** Crée un nouvel espace (1 membre inscrit : le créateur) et génère son lien d'invitation unique. */
export function createSpaceWithCreator(
  mode: RelationMode,
  startDate: string,
  profile: RegistrationProfileInput,
): SpaceRecord {
  const spaces = loadSpaces();
  let code = genInviteCode();
  while (spaces.some((s) => s.inviteCode === code)) {
    code = genInviteCode();
  }

  const emptyPartner = (id: MemberId): Member => ({
    id,
    name: 'Partenaire',
    emoji: 'heart',
    color: id === 'sam' ? '#527565' : '#D97A54',
    loveLanguage: 'temps',
    kiffs: [],
  });

  const members: Record<MemberId, Member> = {
    alex: {
      id: 'alex',
      name: profile.name.trim(),
      email: profile.email.trim(),
      birthDate: profile.birthDate || undefined,
      bio: profile.bio?.trim() || undefined,
      emoji: profile.emoji,
      color: profile.color,
      loveLanguage: profile.loveLanguage,
      kiffs: profile.kiffs.map((k) => k.trim()),
      joinedAt: todayISO(),
    },
    sam: emptyPartner('sam'),
    charlie: emptyPartner('charlie'),
  };

  const record: SpaceRecord = {
    id: `space-${uid()}`,
    inviteCode: code,
    mode,
    startDate,
    createdAt: todayISO(),
    joinedMemberIds: ['alex'],
    members,
    inviteUsedBy: [],
  };

  saveSpaces([record, ...spaces]);
  return record;
}

/**
 * Rejoint un espace existant via son code/lien d'invitation.
 * Règle métier stricte : si le couple (2/2) ou trouple (3/3) est déjà au complet,
 * l'inscription est refusée et le lien reste verrouillé.
 */
export function joinSpaceByCode(
  code: string,
  profile: RegistrationProfileInput,
): { ok: true; space: SpaceRecord; assignedId: MemberId; isNowFull: boolean } | { ok: false; reason: 'not_found' | 'full'; space?: SpaceRecord } {
  const check = checkInviteCode(code);
  if (check.status === 'not_found') return { ok: false, reason: 'not_found' };
  if (check.status === 'full') return { ok: false, reason: 'full', space: check.space };

  const assignedId = check.nextSlot;
  const now = todayISO();
  const updatedMember: Member = {
    id: assignedId,
    name: profile.name.trim(),
    email: profile.email.trim(),
    birthDate: profile.birthDate || undefined,
    bio: profile.bio?.trim() || undefined,
    emoji: profile.emoji,
    color: profile.color,
    loveLanguage: profile.loveLanguage,
    kiffs: profile.kiffs.map((k) => k.trim()),
    joinedAt: now,
  };

  const updatedSpace: SpaceRecord = {
    ...check.space,
    joinedMemberIds: [...check.space.joinedMemberIds, assignedId],
    members: {
      ...check.space.members,
      [assignedId]: updatedMember,
    },
    inviteUsedBy: [...check.space.inviteUsedBy, { memberId: assignedId, name: updatedMember.name, joinedAt: now }],
  };

  const spaces = loadSpaces().map((s) => (s.id === updatedSpace.id ? updatedSpace : s));
  saveSpaces(spaces);

  const isNowFull = updatedSpace.joinedMemberIds.length >= capacityForMode(updatedSpace.mode);
  return { ok: true, space: updatedSpace, assignedId, isNowFull };
}

/**
 * Synchronise les modifications du membre actif (profil, mode, code) dans le registre
 * SANS jamais écraser ni retirer les autres partenaires déjà inscrits dans l'espace.
 */
export function syncStateToSpaceRegistry(state: AppState) {
  if (!state.spaceId) return;
  const spaces = loadSpaces();
  const idx = spaces.findIndex((s) => s.id === state.spaceId);
  if (idx === -1) {
    const record: SpaceRecord = {
      id: state.spaceId,
      inviteCode: state.inviteCode,
      mode: state.mode,
      startDate: state.startDate,
      createdAt: todayISO(),
      joinedMemberIds: state.joinedMemberIds,
      members: state.members,
      inviteUsedBy: [],
      coupleStatus: state.coupleStatus,
    };
    saveSpaces([record, ...spaces]);
    return;
  }
  const existing = spaces[idx];
  const mergedJoined = Array.from(new Set<MemberId>([...existing.joinedMemberIds, ...state.joinedMemberIds]));
  const mergedMembers: Record<MemberId, Member> = {
    ...existing.members,
    [state.activeMemberId]: state.members[state.activeMemberId],
  };
  const updated: SpaceRecord = {
    ...existing,
    inviteCode: state.inviteCode,
    mode: state.mode,
    startDate: state.startDate,
    joinedMemberIds: mergedJoined,
    members: mergedMembers,
    coupleStatus: state.coupleStatus ?? existing.coupleStatus,
  };
  const next = [...spaces];
  next[idx] = updated;
  saveSpaces(next);
}

/**
 * Réconcilie un espace avec la table des comptes (`lovandup_users`) :
 * si un partenaire est déjà inscrit sur cet espace mais absent de `joinedMemberIds`
 * (ex: suite à une désynchronisation d'onglet), il est automatiquement rattaché.
 */
export function reconcileSpaceWithAccounts(
  spaceId: string,
  accounts: { spaceId: string; memberId: MemberId; name: string; emoji: string; email: string; createdAt: string }[],
): SpaceRecord | null {
  const spaces = loadSpaces();
  const idx = spaces.findIndex((s) => s.id === spaceId);
  if (idx === -1) return null;

  const existing = spaces[idx];
  const spaceAccounts = accounts.filter((a) => a.spaceId === spaceId);
  if (spaceAccounts.length === 0) return existing;

  let changed = false;
  const joined = [...existing.joinedMemberIds];
  const members: Record<MemberId, Member> = { ...existing.members };

  for (const acc of spaceAccounts) {
    if (!joined.includes(acc.memberId)) {
      joined.push(acc.memberId);
      changed = true;
    }
    const cur = members[acc.memberId];
    if (!cur || cur.name === 'Partenaire' || !cur.email) {
      members[acc.memberId] = {
        id: acc.memberId,
        name: acc.name,
        emoji: acc.emoji,
        color: cur?.color ?? (acc.memberId === 'sam' ? '#527565' : '#D97A54'),
        loveLanguage: cur?.loveLanguage ?? 'temps',
        kiffs: cur?.kiffs ?? [],
        email: acc.email,
        birthDate: cur?.birthDate,
        bio: cur?.bio,
        joinedAt: cur?.joinedAt ?? acc.createdAt,
      };
      changed = true;
    }
  }

  if (!changed) return existing;
  const updated: SpaceRecord = { ...existing, joinedMemberIds: joined, members };
  const next = [...spaces];
  next[idx] = updated;
  saveSpaces(next);
  return updated;
}

/** Réinitialise le registre aux espaces de démonstration. */
export function resetSpacesRegistry() {
  const seeded = seedSpaces();
  saveSpaces(seeded);
  return seeded;
}

/**
 * Enrichit une seule fois l'espace du couple Raphaël & Hortense (existant ou pré-créé)
 * avec 20 jours d'historique météo 5 axes, souvenirs, moments 7-7-7 et quiz,
 * sans jamais écraser un vote déjà saisi aujourd'hui.
 */
export function ensureRaphHortenseHistorySeeded(): string | null {
  try {
    const alreadyBase = Boolean(localStorage.getItem(RH_ENRICH_FLAG));
    const alreadyEvents50 = Boolean(localStorage.getItem(RH_EVENTS_50_FLAG));
    if (alreadyBase && alreadyEvents50) return null;

    const today = todayISO();
    const spaces = loadSpaces();
    let target = spaces.find((sp) => isRaphHortenseSpace(sp.members, sp.joinedMemberIds));

    if (!target) {
      target = buildRaphHortenseSpaceRecord(today);
      saveSpaces([target, ...spaces]);
    }

    const { raphId, hortenseId } = detectRaphHortenseSlots(target.members);
    const existing = loadSpaceContent(target.id);

    // 1. Humeurs 20 jours (si pas encore injectées)
    const existingMoods = existing?.moods ?? [];
    let mergedMoods = existingMoods;
    if (!alreadyBase) {
      const seedMoods = buildRaphHortenseMoods(raphId, hortenseId, today);
      const existingKeys = new Set(existingMoods.map((m) => `${m.date}:${m.memberId}`));
      mergedMoods = [...existingMoods, ...seedMoods.filter((m) => !existingKeys.has(`${m.date}:${m.memberId}`))].sort(
        (a, b) => a.date.localeCompare(b.date),
      );
    }

    // 2. 50 souvenirs Storyline + 3 catégories personnalisées (sans écraser les souvenirs existants)
    const existingEvents = existing?.events ?? [];
    let mergedEvents = existingEvents;
    if (!alreadyEvents50) {
      const seedEvents = buildRaphHortenseEvents(today);
      const existingTitles = new Set(existingEvents.map((e) => e.title.trim().toLowerCase()));
      const existingIds = new Set(existingEvents.map((e) => e.id));
      mergedEvents = [
        ...existingEvents,
        ...seedEvents.filter((e) => !existingIds.has(e.id) && !existingTitles.has(e.title.trim().toLowerCase())),
      ];
    }

    const existingCustomCats = existing?.customEventCategories ?? [];
    const seenCats = new Set(existingCustomCats.map((c) => c.name.toLowerCase()));
    const mergedCustomCats = [
      ...existingCustomCats,
      ...RAPH_HORTENSE_CUSTOM_CATEGORIES.filter((c) => !seenCats.has(c.name.toLowerCase())),
    ];

    const existingPlanned = existing?.plannedEvents ?? [];
    const mergedPlanned =
      alreadyBase || existingPlanned.length >= 2
        ? existingPlanned
        : [...existingPlanned, ...buildRaphHortensePlanned(raphId, hortenseId, today)];

    const existingQuizzes = existing?.quizQuestions ?? [];
    const mergedQuizzes =
      alreadyBase || existingQuizzes.length >= 2
        ? existingQuizzes
        : [...existingQuizzes, ...buildRaphHortenseQuizzes(raphId, hortenseId, today)];

    saveSpaceContent(target.id, {
      moods: mergedMoods,
      missions: existing?.missions ?? [],
      events: mergedEvents,
      customEventCategories: mergedCustomCats,
      disputes: existing?.disputes ?? [],
      plannedEvents: mergedPlanned,
      quizQuestions: mergedQuizzes,
    });

    // Ajoute aussi le coupleStatus confirmé si non encore défini
    if (!target.coupleStatus?.confirmed && !target.coupleStatus?.pending) {
      const updatedSpaces = loadSpaces().map((sp) =>
        sp.id === target!.id
          ? {
              ...sp,
              coupleStatus: {
                confirmed: {
                  status: 'en_couple' as const,
                  confirmedAt: addDays(today, -20),
                  proposedBy: raphId,
                  approvedBy: [raphId, hortenseId],
                },
              },
            }
          : sp,
      );
      saveSpaces(updatedSpaces);
    }

    localStorage.setItem(RH_ENRICH_FLAG, target.id || RH_SPACE_ID);
    localStorage.setItem(RH_EVENTS_50_FLAG, target.id || RH_SPACE_ID);
    return target.id;
  } catch {
    return null;
  }
}
