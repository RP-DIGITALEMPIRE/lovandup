/**
 * Routes d'infrastructure (santé, contrat, invitations) et gestion de l'espace couple
 * (SSE, snapshot avec ETag, thème, statut couple, profil membre, météo 5 axes).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  BRAND,
  CANONICAL_TABS,
  DEFAULT_TAB,
  DEFAULT_THEME,
  ENABLE_TROUPLE,
  IMAGE_UPLOAD_POLICY,
  STATE_VERSION,
  THEMES,
  computeScoresFromCheckin,
  evaluateSpaceInvite,
  isThemeId,
  normalizeCognitiveLevel,
  todayISO,
  type CoupleStatusState,
  type CustomEventCategory,
  type Member,
  type MemberId,
  type MoodCheckin,
  type MoodEntry,
  type SpaceRecord,
  type StoryEvent,
} from '@lovandup/core';
import type { AuthTokenPayload } from '../auth/jwt.js';
import type { ApiRepository, SpaceSnapshotData } from '../db/repository.js';
import { readBody, sendJson, sendJsonWithEtag } from '../http/io.js';
import { assertValidSnapshotMedia } from '../http/validation.js';
import type { SseBroker } from '../realtime/sseBroker.js';

export const CONTRACT_VERSION = '2.0.0';

/** Routes publiques : santé, contrat multi-plateforme, vérification code d'invitation. */
export function handlePublicMetaRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  repo: ApiRepository,
): boolean {
  if (method === 'GET' && pathname === '/api/v1/health') {
    sendJson(req, res, 200, {
      ok: true,
      service: 'lovandup-api',
      brand: BRAND.name,
      contractVersion: CONTRACT_VERSION,
      stateVersion: STATE_VERSION,
      timestamp: new Date().toISOString(),
    });
    return true;
  }

  if (method === 'GET' && pathname === '/api/v1/meta/contract') {
    sendJsonWithEtag(
      req,
      res,
      200,
      {
        contractVersion: CONTRACT_VERSION,
        stateVersion: STATE_VERSION,
        featureFlags: { enableTrouple: ENABLE_TROUPLE },
        mediaPolicy: IMAGE_UPLOAD_POLICY,
        defaultTab: DEFAULT_TAB,
        defaultTheme: DEFAULT_THEME,
        tabs: CANONICAL_TABS,
        themes: THEMES,
      },
      'public, max-age=300',
    );
    return true;
  }

  const inviteMatch = pathname.match(/^\/api\/v1\/spaces\/invite\/([^/]+)$/);
  if (method === 'GET' && inviteMatch) {
    const code = decodeURIComponent(inviteMatch[1]);
    const space = repo.findSpaceByInviteCode(code) ?? undefined;
    const evalRes = evaluateSpaceInvite(space);
    if (evalRes.status === 'not_found') {
      sendJson(req, res, 200, { status: 'not_found' });
      return true;
    }
    if (evalRes.status === 'full') {
      sendJson(req, res, 200, { status: 'full', capacity: evalRes.capacity });
      return true;
    }
    const creatorName = evalRes.space.members.alex?.name || 'Ton partenaire';
    sendJson(req, res, 200, {
      status: 'valid',
      spaceId: evalRes.space.id,
      spaceName: `Espace de ${creatorName}`,
      remaining: evalRes.remaining,
      capacity: evalRes.capacity,
    });
    return true;
  }

  return false;
}

/** Routes d'espace couple : SSE, snapshot, thème, coupleStatus, profil membre, météo 5 axes. */
export async function handleSpaceCoreRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  spaceId: string,
  subPath: string,
  auth: AuthTokenPayload,
  repo: ApiRepository,
  broker: SseBroker,
): Promise<boolean> {
  // SSE Temps réel
  if (method === 'GET' && subPath === '/stream') {
    broker.subscribe(spaceId, res);
    return true;
  }

  // Snapshot complet (protégé par ETag pour économiser le transfert réseau)
  if (method === 'GET' && subPath === '/snapshot') {
    const snapshot = repo.getSnapshot(spaceId);
    if (!snapshot) {
      sendJson(req, res, 404, { error: 'Espace introuvable.' });
      return true;
    }
    sendJsonWithEtag(req, res, 200, snapshot, 'private, no-cache');
    return true;
  }

  // Synchronisation complète (utilisée par le pont hybride apps/web)
  if (method === 'PUT' && subPath === '/snapshot') {
    const body = await readBody(req);
    const current = repo.getSnapshot(spaceId);
    if (!current) {
      sendJson(req, res, 404, { error: 'Espace introuvable.' });
      return true;
    }

    const incomingEvents = Array.isArray(body.events) ? (body.events as StoryEvent[]) : undefined;
    const incomingChallenges = Array.isArray(body.truthDareChallenges)
      ? (body.truthDareChallenges as SpaceSnapshotData['truthDareChallenges'])
      : undefined;

    // Garantit que les photos synchronisées via snapshot respectent toutes la politique de compression
    assertValidSnapshotMedia({ events: incomingEvents, truthDareChallenges: incomingChallenges });

    if (typeof body.theme === 'string' && isThemeId(body.theme)) {
      repo.updateSpaceTheme(spaceId, body.theme);
    }
    if (body.space && typeof body.space === 'object') {
      const incoming = body.space as Partial<SpaceRecord>;
      const mergedMembers = incoming.members
        ? { ...current.space.members, [auth.memberId]: incoming.members[auth.memberId] ?? current.space.members[auth.memberId] }
        : current.space.members;
      repo.upsertSpace({
        ...current.space,
        startDate: incoming.startDate ?? current.space.startDate,
        coupleStatus: incoming.coupleStatus ?? current.space.coupleStatus,
        members: mergedMembers,
      });
    }
    const next = repo.saveSnapshotContent(spaceId, {
      moods: Array.isArray(body.moods) ? (body.moods as MoodEntry[]) : undefined,
      missions: Array.isArray(body.missions) ? (body.missions as SpaceSnapshotData['missions']) : undefined,
      events: incomingEvents,
      customEventCategories: Array.isArray(body.customEventCategories)
        ? (body.customEventCategories as CustomEventCategory[])
        : undefined,
      disputes: Array.isArray(body.disputes) ? (body.disputes as SpaceSnapshotData['disputes']) : undefined,
      plannedEvents: Array.isArray(body.plannedEvents)
        ? (body.plannedEvents as SpaceSnapshotData['plannedEvents'])
        : undefined,
      quizQuestions: Array.isArray(body.quizQuestions)
        ? (body.quizQuestions as SpaceSnapshotData['quizQuestions'])
        : undefined,
      truthDareChallenges: incomingChallenges,
      offeredCoupons: Array.isArray(body.offeredCoupons)
        ? (body.offeredCoupons as SpaceSnapshotData['offeredCoupons'])
        : undefined,
    });
    broker.publishSpaceUpdate(spaceId, 'snapshot.synced');
    sendJson(req, res, 200, next);
    return true;
  }

  // Thème actif
  if (method === 'PUT' && subPath === '/theme') {
    const body = await readBody(req);
    if (!isThemeId(body.theme)) {
      sendJson(req, res, 400, { error: 'Thème invalide.' });
      return true;
    }
    repo.updateSpaceTheme(spaceId, body.theme);
    broker.publishSpaceUpdate(spaceId, 'theme.updated');
    sendJson(req, res, 200, { ok: true, theme: body.theme });
    return true;
  }

  // Statut couple
  if (method === 'PUT' && subPath === '/couple-status') {
    const body = await readBody(req);
    const coupleStatus = body.coupleStatus as CoupleStatusState;
    repo.updateSpaceCoupleStatus(spaceId, coupleStatus);
    broker.publishSpaceUpdate(spaceId, 'coupleStatus.updated');
    sendJson(req, res, 200, repo.findSpaceById(spaceId));
    return true;
  }

  // Mise à jour profil membre
  const memberMatch = subPath.match(/^\/members\/(alex|sam|charlie)$/);
  if (method === 'PATCH' && memberMatch) {
    const targetId = memberMatch[1] as MemberId;
    if (targetId !== auth.memberId) {
      sendJson(req, res, 403, { error: 'Modification limitée à ton propre profil.' });
      return true;
    }
    const body = await readBody(req);
    const space = repo.findSpaceById(spaceId);
    if (!space) {
      sendJson(req, res, 404, { error: 'Espace introuvable.' });
      return true;
    }
    const cur = space.members[targetId];
    const updatedMember: Member = {
      ...cur,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : cur.name,
      emoji: typeof body.emoji === 'string' ? body.emoji : cur.emoji,
      color: typeof body.color === 'string' ? body.color : cur.color,
      bio: typeof body.bio === 'string' ? body.bio : cur.bio,
      loveLanguage: (body.loveLanguage as Member['loveLanguage']) ?? cur.loveLanguage,
      kiffs: Array.isArray(body.kiffs) ? body.kiffs.map(String) : cur.kiffs,
    };
    repo.upsertSpace({ ...space, members: { ...space.members, [targetId]: updatedMember } });
    repo.updateUserProfile(spaceId, targetId, { name: updatedMember.name, emoji: updatedMember.emoji });
    broker.publishSpaceUpdate(spaceId, 'member.updated');
    sendJson(req, res, 200, updatedMember);
    return true;
  }

  // Météo 5 axes (Cockpit)
  if (subPath === '/moods') {
    const snap = repo.getSnapshot(spaceId)!;
    if (method === 'GET') {
      sendJson(req, res, 200, { items: snap.moods });
      return true;
    }
    if (method === 'PUT') {
      const body = await readBody(req);
      const date = typeof body.date === 'string' ? body.date : todayISO();
      const memberId = (body.memberId as MemberId) || auth.memberId;
      const rawCheckin = body.checkin as MoodCheckin;
      if (!rawCheckin) {
        sendJson(req, res, 400, { error: 'Check-in 5 axes requis.' });
        return true;
      }

      const checkin: MoodCheckin = {
        somatic: rawCheckin.somatic,
        cognitive: normalizeCognitiveLevel(rawCheckin.cognitive),
        emotional: rawCheckin.emotional,
        relational: rawCheckin.relational,
        need: rawCheckin.need,
      };
      const computed = computeScoresFromCheckin(checkin);
      const entry: MoodEntry = {
        date,
        memberId,
        personal: computed.personal,
        relation: computed.relation,
        tag: computed.tag,
        checkin,
      };
      const filtered = snap.moods.filter((m) => !(m.date === date && m.memberId === memberId));
      const nextMoods = [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date));
      repo.saveSnapshotContent(spaceId, { moods: nextMoods });
      broker.publishSpaceUpdate(spaceId, 'mood.upserted');
      sendJson(req, res, 200, entry);
      return true;
    }
  }

  return false;
}
