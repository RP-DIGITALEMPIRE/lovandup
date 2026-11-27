/**
 * Route de télémétrie et de pilotage Back-Office (`GET /api/v1/admin/overview`).
 *
 * Agrège en temps réel les métriques de tous les espaces SQLite, comptes utilisateurs
 * (hors empreintes cryptographiques), activité Douceur / Offrir / Coach / Moments,
 * audit de conformité de compression photo et connexions SSE actives.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  ALL_COUPONS,
  BRAND,
  ENABLE_TROUPLE,
  IMAGE_UPLOAD_POLICY,
  STATE_VERSION,
  capacityForMode,
  daysBetween,
  estimateDataUrlBytes,
  getCoupleStatusLabel,
  isDisputeActive,
} from '@lovandup/core';
import type { ApiRepository } from '../db/repository.js';
import { sendJson, toPublicUser } from '../http/io.js';
import type { SseBroker } from '../realtime/sseBroker.js';
import { CONTRACT_VERSION } from './spaceRoutes.js';

export function handleAdminRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  repo: ApiRepository,
  broker: SseBroker,
): boolean {
  if (method === 'GET' && pathname === '/api/v1/admin/export') {
    const snapshots = repo.listAllSnapshots();
    const users = repo.listAllUsers().map(toPublicUser);
    sendJson(req, res, 200, {
      exportedAt: new Date().toISOString(),
      service: 'lovandup-api',
      brand: BRAND.name,
      contractVersion: CONTRACT_VERSION,
      stateVersion: STATE_VERSION,
      users,
      snapshots,
    });
    return true;
  }

  if (method !== 'GET' || pathname !== '/api/v1/admin/overview') return false;

  const snapshots = repo.listAllSnapshots();
  const users = repo.listAllUsers().map(toPublicUser);
  const sseStats = broker.getStats();
  const storage = repo.getStorageStats();

  let completeSpaces = 0;
  let openInviteSpaces = 0;
  let moodsCount = 0;
  let personalSum = 0;
  let relationSum = 0;
  let eventsCount = 0;
  let challengesCount = 0;
  let challengesPending = 0;
  let challengesValidated = 0;
  let challengesRefused = 0;
  let challengesPointsAwarded = 0;

  let couponsOfferedCount = 0;
  let couponsPending = 0;
  let couponsAccepted = 0;
  let couponsUsed = 0;
  let couponsRefused = 0;
  let couponsDateChanged = 0;

  let disputesCount = 0;
  let disputesActive = 0;
  let disputesResolved = 0;
  let disputesAbandoned = 0;
  const repairDurations: number[] = [];

  const disputesByStatus: Record<string, number> = {
    draft_1: 0,
    draft_2: 0,
    open: 0,
    resolved: 0,
    abandoned: 0,
  };
  const disputesByReason: Record<string, number> = {};
  const couponsByCategory: Record<string, number> = { mignon: 0, sortie: 0, coquin: 0 };
  const themesDistribution: Record<string, number> = {};

  // Audit de compression photo sur l'ensemble des médias persistés
  let eventPhotos = 0;
  let challengeProofPhotos = 0;
  let totalMediaBytes = 0;
  let maxMediaBytes = 0;
  let compliantTargetCount = 0;
  let compliantHardCount = 0;

  const inspectPhoto = (raw: string | undefined, kind: 'event' | 'challenge'): number => {
    if (!raw || !raw.trim()) return 0;
    const bytes = raw.startsWith('data:') ? estimateDataUrlBytes(raw) : raw.length;
    if (kind === 'event') eventPhotos++;
    else challengeProofPhotos++;
    totalMediaBytes += bytes;
    if (bytes > maxMediaBytes) maxMediaBytes = bytes;
    if (bytes <= IMAGE_UPLOAD_POLICY.targetMaxBytes) compliantTargetCount++;
    if (bytes <= IMAGE_UPLOAD_POLICY.hardMaxBytes) compliantHardCount++;
    return bytes;
  };

  const recentCoupons: Array<{
    id: string;
    spaceCode: string;
    title: string;
    category: string;
    hotLevel?: number;
    points: number;
    status: string;
    proposedDate: string;
    acceptedDate?: string;
    dateChangedByPartner?: boolean;
    createdAt: string;
  }> = [];

  const recentChallenges: Array<{
    id: string;
    spaceCode: string;
    type: string;
    prompt: string;
    points: number;
    awardedPoints?: number;
    status: string;
    hasProofPhoto: boolean;
    createdAt: string;
  }> = [];

  const recentDisputes: Array<{
    id: string;
    spaceCode: string;
    reason: string;
    tension: number;
    status: string;
    date: string;
    resolvedAt?: string;
  }> = [];

  const spaceRows = snapshots.map((snap) => {
    const cap = capacityForMode(snap.space.mode);
    const joined = snap.space.joinedMemberIds.length;
    if (joined >= cap) completeSpaces++;
    else openInviteSpaces++;

    themesDistribution[snap.theme] = (themesDistribution[snap.theme] ?? 0) + 1;

    let spaceRelSum = 0;
    for (const m of snap.moods) {
      moodsCount++;
      personalSum += m.personal;
      relationSum += m.relation;
      spaceRelSum += m.relation;
    }

    let spacePhotos = 0;
    let spaceMediaBytes = 0;
    for (const ev of snap.events) {
      eventsCount++;
      const b = inspectPhoto(ev.image, 'event');
      if (b > 0) {
        spacePhotos++;
        spaceMediaBytes += b;
      }
    }

    for (const ch of snap.truthDareChallenges) {
      challengesCount++;
      if (ch.status === 'validated') {
        challengesValidated++;
        challengesPointsAwarded += ch.awardedPoints ?? ch.points;
      } else if (ch.status === 'refused') {
        challengesRefused++;
      } else {
        challengesPending++;
      }
      const b = inspectPhoto(ch.proofImage, 'challenge');
      if (b > 0) {
        spacePhotos++;
        spaceMediaBytes += b;
      }
      recentChallenges.push({
        id: ch.id,
        spaceCode: snap.space.inviteCode,
        type: ch.type,
        prompt: ch.prompt,
        points: ch.points,
        awardedPoints: ch.awardedPoints,
        status: ch.status,
        hasProofPhoto: Boolean(ch.proofImage),
        createdAt: ch.createdAt,
      });
    }

    for (const cp of snap.offeredCoupons) {
      couponsOfferedCount++;
      couponsByCategory[cp.category] = (couponsByCategory[cp.category] ?? 0) + 1;
      if (cp.status === 'pending') couponsPending++;
      else if (cp.status === 'accepted') couponsAccepted++;
      else if (cp.status === 'used') couponsUsed++;
      else if (cp.status === 'refused') couponsRefused++;
      if (cp.dateChangedByPartner) couponsDateChanged++;

      recentCoupons.push({
        id: cp.id,
        spaceCode: snap.space.inviteCode,
        title: cp.title,
        category: cp.category,
        hotLevel: cp.hotLevel,
        points: cp.points,
        status: cp.status,
        proposedDate: cp.proposedDate,
        acceptedDate: cp.acceptedDate,
        dateChangedByPartner: cp.dateChangedByPartner,
        createdAt: cp.createdAt,
      });
    }

    for (const d of snap.disputes) {
      disputesCount++;
      disputesByStatus[d.status] = (disputesByStatus[d.status] ?? 0) + 1;
      disputesByReason[d.reason] = (disputesByReason[d.reason] ?? 0) + 1;
      if (isDisputeActive(d.status)) disputesActive++;
      else if (d.status === 'resolved') {
        disputesResolved++;
        if (d.resolvedAt) repairDurations.push(Math.max(0, daysBetween(d.date, d.resolvedAt)));
      } else if (d.status === 'abandoned') {
        disputesAbandoned++;
      }
      recentDisputes.push({
        id: d.id,
        spaceCode: snap.space.inviteCode,
        reason: d.reason,
        tension: d.tension,
        status: d.status,
        date: d.date,
        resolvedAt: d.resolvedAt,
      });
    }

    const confirmedStatus = snap.space.coupleStatus?.confirmed;
    return {
      id: snap.space.id,
      inviteCode: snap.space.inviteCode,
      mode: snap.space.mode,
      theme: snap.theme,
      startDate: snap.space.startDate,
      createdAt: snap.space.createdAt,
      updatedAt: snap.updatedAt,
      joinedCount: joined,
      capacity: cap,
      isComplete: joined >= cap,
      coupleStatusLabel: confirmedStatus
        ? getCoupleStatusLabel(confirmedStatus.status, confirmedStatus.customLabel)
        : 'Non confirmé',
      members: snap.space.joinedMemberIds.map((id) => ({
        id,
        name: snap.space.members[id]?.name ?? id,
        email: snap.space.members[id]?.email,
        color: snap.space.members[id]?.color ?? '#0F4C3A',
      })),
      moodsCount: snap.moods.length,
      eventsCount: snap.events.length,
      challengesCount: snap.truthDareChallenges.length,
      couponsCount: snap.offeredCoupons.length,
      disputesCount: snap.disputes.length,
      photosCount: spacePhotos,
      mediaBytes: spaceMediaBytes,
      avgRelation: snap.moods.length > 0 ? Number((spaceRelSum / snap.moods.length).toFixed(1)) : null,
      sseConnections: sseStats.connectionsBySpace[snap.space.id] ?? 0,
    };
  });

  // Inventaire catalogue officiel 1 500 coupons
  const mignonItems = ALL_COUPONS.filter((c) => c.category === 'mignon');
  const sortieItems = ALL_COUPONS.filter((c) => c.category === 'sortie');
  const coquinItems = ALL_COUPONS.filter((c) => c.category === 'coquin');
  const avgPts = (list: typeof ALL_COUPONS) =>
    list.length ? Number((list.reduce((a, b) => a + b.points, 0) / list.length).toFixed(1)) : 0;

  const totalPhotos = eventPhotos + challengeProofPhotos;
  const mem = process.memoryUsage();

  recentCoupons.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  recentChallenges.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  recentDisputes.sort((a, b) => b.date.localeCompare(a.date));

  sendJson(req, res, 200, {
    generatedAt: new Date().toISOString(),
    runtime: {
      service: 'lovandup-api',
      brand: BRAND.name,
      contractVersion: CONTRACT_VERSION,
      stateVersion: STATE_VERSION,
      nodeVersion: process.version,
      uptimeSec: Math.round(process.uptime()),
      memoryRssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      storage,
      sse: {
        totalConnections: sseStats.totalConnections,
        activeSpaces: sseStats.activeSpaces,
      },
      mediaPolicy: IMAGE_UPLOAD_POLICY,
      featureFlags: { enableTrouple: ENABLE_TROUPLE },
      platforms: [
        { id: 'web', label: 'Web App (React PWA)', featuresImplemented: 8, featuresTotal: 8, status: 'operational' },
        { id: 'ios', label: 'iOS Natif (SwiftUI)', featuresImplemented: 8, featuresTotal: 8, status: 'operational' },
        { id: 'android', label: 'Android Natif (Compose M3)', featuresImplemented: 8, featuresTotal: 8, status: 'operational' },
      ],
    },
    kpis: {
      usersCount: users.length,
      spacesCount: snapshots.length,
      completeSpaces,
      openInviteSpaces,
      fillRatePct: snapshots.length > 0 ? Math.round((completeSpaces / snapshots.length) * 100) : 0,
      moodsCount,
      avgPersonalScore: moodsCount > 0 ? Number((personalSum / moodsCount).toFixed(1)) : null,
      avgRelationScore: moodsCount > 0 ? Number((relationSum / moodsCount).toFixed(1)) : null,
      eventsCount,
      challengesCount,
      challengesPending,
      challengesValidated,
      challengesRefused,
      challengesPointsAwarded,
      couponsOfferedCount,
      couponsPending,
      couponsAccepted,
      couponsUsed,
      couponsRefused,
      couponsDateChanged,
      disputesCount,
      disputesActive,
      disputesResolved,
      disputesAbandoned,
      avgDisputeRepairDays:
        repairDurations.length > 0
          ? Number((repairDurations.reduce((a, b) => a + b, 0) / repairDurations.length).toFixed(1))
          : null,
    },
    mediaAudit: {
      totalPhotos,
      eventPhotos,
      challengeProofPhotos,
      totalBytes: totalMediaBytes,
      avgBytes: totalPhotos > 0 ? Math.round(totalMediaBytes / totalPhotos) : 0,
      maxBytes: maxMediaBytes,
      compliantTargetCount,
      compliantHardCount,
      complianceRatePct: totalPhotos > 0 ? Math.round((compliantTargetCount / totalPhotos) * 100) : 100,
    },
    catalog: {
      total: ALL_COUPONS.length,
      mignon: mignonItems.length,
      sortie: sortieItems.length,
      coquin: coquinItems.length,
      hotDistribution: {
        1: coquinItems.filter((c) => c.hotLevel === 1).length,
        2: coquinItems.filter((c) => c.hotLevel === 2).length,
        3: coquinItems.filter((c) => c.hotLevel === 3).length,
        4: coquinItems.filter((c) => c.hotLevel === 4).length,
      },
      avgPointsByCategory: {
        mignon: avgPts(mignonItems),
        sortie: avgPts(sortieItems),
        coquin: avgPts(coquinItems),
      },
    },
    breakdowns: {
      disputesByStatus,
      disputesByReason,
      couponsByCategory,
      themesDistribution,
    },
    spaces: spaceRows,
    users,
    recentCoupons: recentCoupons.slice(0, 20),
    recentChallenges: recentChallenges.slice(0, 20),
    recentDisputes: recentDisputes.slice(0, 20),
  });
  return true;
}
