/**
 * Routes métier des 4 domaines fonctionnels :
 *  - Catalogue 1 500 coupons (avec cache ETag) + Offrir
 *  - Moments (Storyline & Catégories personnalisées, validation stricte des photos compressées)
 *  - Douceur (Action / Mot doux + preuves photo compressées + points ceil(max/2)..max)
 *  - Coach (Tensions 5 statuts & Analyseur WhatsApp exécuté via @lovandup/core)
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  abandonDispute,
  addPartnerDisputeVision,
  analyzeChat,
  createDisputeDraft,
  createOfferedCoupon,
  createTruthDareChallenge,
  drawRandomCoupon,
  markCouponUsed,
  openDisputeForResolution,
  parseWhatsAppExport,
  queryCouponCatalog,
  refuseChallengeReward,
  requestChallengeComplement,
  respondToOfferedCoupon,
  submitChallengeAnswer,
  todayISO,
  uid,
  validateChallengeReward,
  validateDisputeRepair,
  type CouponCategory,
  type CouponHotLevel,
  type DisputeReason,
  type MemberId,
  type StoryEvent,
} from '@lovandup/core';
import type { AuthTokenPayload } from '../auth/jwt.js';
import type { ApiRepository } from '../db/repository.js';
import { readBody, sendJson, sendJsonWithEtag } from '../http/io.js';
import { assertValidOptionalImage } from '../http/validation.js';
import type { SseBroker } from '../realtime/sseBroker.js';

/** Catalogue public des 1 500 coupons (ETag activé hors tirage aléatoire). */
export function handleCatalogRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  url: URL,
): boolean {
  if (method !== 'GET' || url.pathname !== '/api/v1/catalogs/coupons') return false;

  const category = (url.searchParams.get('category') || undefined) as CouponCategory | undefined;
  const rawHot = url.searchParams.get('hotLevel');
  const hotLevel = rawHot ? (Number(rawHot) as CouponHotLevel) : undefined;
  const search = url.searchParams.get('search') || undefined;
  const isRandom = url.searchParams.get('random') === '1';

  if (isRandom && category) {
    const picked = drawRandomCoupon(category, hotLevel);
    sendJson(req, res, 200, { total: 1, items: [picked] });
    return true;
  }

  const limit = Number(url.searchParams.get('limit') || 40);
  const offset = Number(url.searchParams.get('offset') || 0);
  const result = queryCouponCatalog({ category, hotLevel, search, limit, offset });
  sendJsonWithEtag(req, res, 200, result, 'public, max-age=300');
  return true;
}

/** Analyseur WhatsApp Coach authentifié (exécuté côté serveur via @lovandup/core). */
export async function handleCoachAnalyzeRoute(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const body = await readBody(req);
  const rawText = String(body.rawText || '');
  if (!rawText.trim()) return sendJson(req, res, 400, { error: 'Texte de conversation vide.' });
  const parsed = parseWhatsAppExport(rawText);
  const analysis = analyzeChat(parsed);
  return sendJson(req, res, 200, analysis);
}

/** Routes métier scopées par espace : Moments, Douceur, Offrir, Coach. */
export async function handleSpaceDomainRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  spaceId: string,
  subPath: string,
  auth: AuthTokenPayload,
  repo: ApiRepository,
  broker: SseBroker,
): Promise<boolean> {
  // ── Moments (Storyline & Catégories personnalisées) ──────────────────────
  if (subPath === '/events') {
    const snap = repo.getSnapshot(spaceId)!;
    if (method === 'GET') {
      sendJson(req, res, 200, { items: snap.events });
      return true;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const title = String(body.title || '').trim();
      if (!title) {
        sendJson(req, res, 400, { error: 'Le titre du souvenir est requis.' });
        return true;
      }
      const image = assertValidOptionalImage(body.image, 'Photo du souvenir');
      const created: StoryEvent = {
        id: `ev-${uid()}`,
        title,
        date: typeof body.date === 'string' ? body.date : todayISO(),
        category: String(body.category || 'Petit bonheur'),
        description: String(body.description || ''),
        image,
        location: (body.location as StoryEvent['location']) ?? undefined,
      };
      repo.saveSnapshotContent(spaceId, { events: [created, ...snap.events] });
      broker.publishSpaceUpdate(spaceId, 'event.created');
      sendJson(req, res, 201, created);
      return true;
    }
  }

  const eventIdMatch = subPath.match(/^\/events\/([^/]+)$/);
  if (eventIdMatch) {
    const eventId = decodeURIComponent(eventIdMatch[1]);
    const snap = repo.getSnapshot(spaceId)!;
    if (method === 'DELETE') {
      repo.saveSnapshotContent(spaceId, { events: snap.events.filter((e) => e.id !== eventId) });
      broker.publishSpaceUpdate(spaceId, 'event.deleted');
      sendJson(req, res, 200, { ok: true });
      return true;
    }
    if (method === 'PATCH') {
      const body = await readBody(req);
      const nextImage =
        body.image !== undefined ? assertValidOptionalImage(body.image, 'Photo du souvenir') : undefined;
      const updated = snap.events.map((e) =>
        e.id === eventId
          ? {
              ...e,
              title: typeof body.title === 'string' ? body.title : e.title,
              date: typeof body.date === 'string' ? body.date : e.date,
              category: typeof body.category === 'string' ? body.category : e.category,
              description: typeof body.description === 'string' ? body.description : e.description,
              image: body.image !== undefined ? nextImage : e.image,
              location: (body.location as StoryEvent['location']) ?? e.location,
            }
          : e,
      );
      repo.saveSnapshotContent(spaceId, { events: updated });
      broker.publishSpaceUpdate(spaceId, 'event.updated');
      sendJson(req, res, 200, updated.find((e) => e.id === eventId));
      return true;
    }
  }

  if (method === 'POST' && subPath === '/custom-categories') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const color = String(body.color || '#2A5648');
    if (!name) {
      sendJson(req, res, 400, { error: 'Nom de catégorie requis.' });
      return true;
    }
    const snap = repo.getSnapshot(spaceId)!;
    const next = [...snap.customEventCategories.filter((c) => c.name.toLowerCase() !== name.toLowerCase()), { name, color }];
    repo.saveSnapshotContent(spaceId, { customEventCategories: next });
    broker.publishSpaceUpdate(spaceId, 'category.created');
    sendJson(req, res, 201, { name, color });
    return true;
  }

  // ── Douceur (Action ou Mot doux) ─────────────────────────────────────────
  if (subPath === '/challenges') {
    const snap = repo.getSnapshot(spaceId)!;
    if (method === 'GET') {
      sendJson(req, res, 200, { items: snap.truthDareChallenges });
      return true;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const created = createTruthDareChallenge({
        type: body.type === 'verite' ? 'verite' : 'action',
        prompt: String(body.prompt || ''),
        fromId: auth.memberId,
        toId: (body.toId as MemberId) || (auth.memberId === 'alex' ? 'sam' : 'alex'),
        points: Number(body.points ?? 10),
      });
      repo.saveSnapshotContent(spaceId, { truthDareChallenges: [created, ...snap.truthDareChallenges] });
      broker.publishSpaceUpdate(spaceId, 'challenge.created');
      sendJson(req, res, 201, created);
      return true;
    }
  }

  const challengeActionMatch = subPath.match(/^\/challenges\/([^/]+)\/(answer|validate|complement|refuse)$/);
  if (method === 'POST' && challengeActionMatch) {
    const challengeId = decodeURIComponent(challengeActionMatch[1]);
    const action = challengeActionMatch[2];
    const snap = repo.getSnapshot(spaceId)!;
    const target = snap.truthDareChallenges.find((c) => c.id === challengeId);
    if (!target) {
      sendJson(req, res, 404, { error: 'Demande Douceur introuvable.' });
      return true;
    }

    const body = await readBody(req);
    let updated = target;
    if (action === 'answer') {
      const proofImage = assertValidOptionalImage(body.proofImage, 'Photo preuve Douceur');
      updated = submitChallengeAnswer(target, auth.memberId, {
        responseText: typeof body.responseText === 'string' ? body.responseText : undefined,
        proofImage,
      });
    } else if (action === 'validate') {
      updated = validateChallengeReward(target, auth.memberId, Number(body.awardedPoints));
    } else if (action === 'complement') {
      updated = requestChallengeComplement(target, auth.memberId);
    } else if (action === 'refuse') {
      updated = refuseChallengeReward(target, auth.memberId);
    }

    const list = snap.truthDareChallenges.map((c) => (c.id === challengeId ? updated : c));
    repo.saveSnapshotContent(spaceId, { truthDareChallenges: list });
    broker.publishSpaceUpdate(spaceId, `challenge.${action}`);
    sendJson(req, res, 200, updated);
    return true;
  }

  const challengeDeleteMatch = subPath.match(/^\/challenges\/([^/]+)$/);
  if (method === 'DELETE' && challengeDeleteMatch) {
    const challengeId = decodeURIComponent(challengeDeleteMatch[1]);
    const snap = repo.getSnapshot(spaceId)!;
    repo.saveSnapshotContent(spaceId, {
      truthDareChallenges: snap.truthDareChallenges.filter((c) => c.id !== challengeId),
    });
    broker.publishSpaceUpdate(spaceId, 'challenge.deleted');
    sendJson(req, res, 200, { ok: true });
    return true;
  }

  // ── Offrir (Coupons Mignons / Sortie / Coquins) ──────────────────────────
  if (subPath === '/coupons') {
    const snap = repo.getSnapshot(spaceId)!;
    if (method === 'GET') {
      sendJson(req, res, 200, { items: snap.offeredCoupons });
      return true;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const created = createOfferedCoupon({
        templateId: String(body.templateId || ''),
        fromId: auth.memberId,
        toId: (body.toId as MemberId) || (auth.memberId === 'alex' ? 'sam' : 'alex'),
        proposedDate: String(body.proposedDate || todayISO()),
        note: typeof body.note === 'string' ? body.note : undefined,
      });
      repo.saveSnapshotContent(spaceId, { offeredCoupons: [created, ...snap.offeredCoupons] });
      broker.publishSpaceUpdate(spaceId, 'coupon.created');
      sendJson(req, res, 201, created);
      return true;
    }
  }

  const couponActionMatch = subPath.match(/^\/coupons\/([^/]+)\/(respond|use)$/);
  if (method === 'POST' && couponActionMatch) {
    const couponId = decodeURIComponent(couponActionMatch[1]);
    const action = couponActionMatch[2];
    const snap = repo.getSnapshot(spaceId)!;
    const target = snap.offeredCoupons.find((c) => c.id === couponId);
    if (!target) {
      sendJson(req, res, 404, { error: 'Coupon introuvable.' });
      return true;
    }

    const body = await readBody(req);
    const updated =
      action === 'respond'
        ? respondToOfferedCoupon(target, auth.memberId, {
            action: (body.action as 'accept' | 'accept_new_date' | 'refuse') || 'accept',
            newDate: typeof body.newDate === 'string' ? body.newDate : undefined,
          })
        : markCouponUsed(target);

    const list = snap.offeredCoupons.map((c) => (c.id === couponId ? updated : c));
    repo.saveSnapshotContent(spaceId, { offeredCoupons: list });
    broker.publishSpaceUpdate(spaceId, `coupon.${action}`);
    sendJson(req, res, 200, updated);
    return true;
  }

  const couponDeleteMatch = subPath.match(/^\/coupons\/([^/]+)$/);
  if (method === 'DELETE' && couponDeleteMatch) {
    const couponId = decodeURIComponent(couponDeleteMatch[1]);
    const snap = repo.getSnapshot(spaceId)!;
    repo.saveSnapshotContent(spaceId, {
      offeredCoupons: snap.offeredCoupons.filter((c) => c.id !== couponId),
    });
    broker.publishSpaceUpdate(spaceId, 'coupon.deleted');
    sendJson(req, res, 200, { ok: true });
    return true;
  }

  // ── Coach (Tensions 5 statuts) ───────────────────────────────────────────
  if (subPath === '/disputes') {
    const snap = repo.getSnapshot(spaceId)!;
    if (method === 'GET') {
      sendJson(req, res, 200, { items: snap.disputes });
      return true;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const created = createDisputeDraft({
        createdBy: auth.memberId,
        reason: (body.reason as DisputeReason) || 'Communication',
        tension: Number(body.tension ?? 3),
        description: String(body.description || ''),
        location: typeof body.location === 'string' ? body.location : undefined,
      });
      repo.saveSnapshotContent(spaceId, { disputes: [created, ...snap.disputes] });
      broker.publishSpaceUpdate(spaceId, 'dispute.created');
      sendJson(req, res, 201, created);
      return true;
    }
  }

  const disputeMatch = subPath.match(/^\/disputes\/([^/]+)$/);
  if (method === 'PATCH' && disputeMatch) {
    const disputeId = decodeURIComponent(disputeMatch[1]);
    const snap = repo.getSnapshot(spaceId)!;
    const target = snap.disputes.find((d) => d.id === disputeId);
    if (!target) {
      sendJson(req, res, 404, { error: 'Tension introuvable.' });
      return true;
    }

    const body = await readBody(req);
    const op = String(body.op || '');
    let updated = target;
    if (op === 'partner_vision') {
      updated = addPartnerDisputeVision(target, auth.memberId, String(body.vision || ''));
    } else if (op === 'open') {
      updated = openDisputeForResolution(target);
    } else if (op === 'validate_repair') {
      updated = validateDisputeRepair(target, auth.memberId, snap.space.joinedMemberIds, {
        gestures: Array.isArray(body.gestures) ? body.gestures.map(String) : [],
        note: String(body.note || ''),
        understanding: typeof body.understanding === 'string' ? body.understanding : undefined,
      });
    } else if (op === 'abandon') {
      updated = abandonDispute(target, auth.memberId);
    } else {
      sendJson(req, res, 400, { error: 'Opération Coach non reconnue.' });
      return true;
    }

    const list = snap.disputes.map((d) => (d.id === disputeId ? updated : d));
    repo.saveSnapshotContent(spaceId, { disputes: list });
    broker.publishSpaceUpdate(spaceId, `dispute.${op}`);
    sendJson(req, res, 200, updated);
    return true;
  }

  return false;
}
