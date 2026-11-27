/**
 * Service de télémétrie & pilotage Back-Office (`GET /api/v1/admin/overview`).
 *
 * Interroge en priorité le backend unifié SQLite/SSE (`services/api`).
 * Bascule de façon transparente sur une synthèse locale cohérente si l'API est éteinte.
 */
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
  type AppState,
} from '@lovandup/core';
import { loadAllSpaceContent, loadSpaces } from '../store/spacesStore';
import { loadUserAccounts } from '../lib/userAuth';

export interface AdminSpaceRow {
  id: string;
  inviteCode: string;
  mode: string;
  theme: string;
  startDate: string;
  createdAt: string;
  updatedAt: string;
  joinedCount: number;
  capacity: number;
  isComplete: boolean;
  coupleStatusLabel: string;
  members: Array<{ id: string; name: string; email?: string; color: string }>;
  moodsCount: number;
  eventsCount: number;
  challengesCount: number;
  couponsCount: number;
  disputesCount: number;
  photosCount: number;
  mediaBytes: number;
  avgRelation: number | null;
  sseConnections: number;
}

export interface AdminUserRow {
  id: string;
  email: string;
  spaceId: string;
  memberId: string;
  name: string;
  emoji: string;
  createdAt?: string;
}

export interface AdminRecentCoupon {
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
}

export interface AdminRecentChallenge {
  id: string;
  spaceCode: string;
  type: string;
  prompt: string;
  points: number;
  awardedPoints?: number;
  status: string;
  hasProofPhoto: boolean;
  createdAt: string;
}

export interface AdminRecentDispute {
  id: string;
  spaceCode: string;
  reason: string;
  tension: number;
  status: string;
  date: string;
  resolvedAt?: string;
}

export interface AdminTelemetryPayload {
  generatedAt: string;
  runtime: {
    service: string;
    brand: string;
    contractVersion: string;
    stateVersion: number;
    nodeVersion: string;
    uptimeSec: number;
    memoryRssMb: number;
    storage: {
      engine: string;
      journalMode: string;
      dbSizeBytes: number;
      cachedSnapshots: number;
    };
    sse: {
      totalConnections: number;
      activeSpaces: number;
    };
    mediaPolicy: typeof IMAGE_UPLOAD_POLICY;
    featureFlags: { enableTrouple: boolean };
    platforms: Array<{
      id: string;
      label: string;
      featuresImplemented: number;
      featuresTotal: number;
      status: string;
    }>;
  };
  kpis: {
    usersCount: number;
    spacesCount: number;
    completeSpaces: number;
    openInviteSpaces: number;
    fillRatePct: number;
    moodsCount: number;
    avgPersonalScore: number | null;
    avgRelationScore: number | null;
    eventsCount: number;
    challengesCount: number;
    challengesPending: number;
    challengesValidated: number;
    challengesRefused: number;
    challengesPointsAwarded: number;
    couponsOfferedCount: number;
    couponsPending: number;
    couponsAccepted: number;
    couponsUsed: number;
    couponsRefused: number;
    couponsDateChanged: number;
    disputesCount: number;
    disputesActive: number;
    disputesResolved: number;
    disputesAbandoned: number;
    avgDisputeRepairDays: number | null;
  };
  mediaAudit: {
    totalPhotos: number;
    eventPhotos: number;
    challengeProofPhotos: number;
    totalBytes: number;
    avgBytes: number;
    maxBytes: number;
    compliantTargetCount: number;
    compliantHardCount: number;
    complianceRatePct: number;
  };
  catalog: {
    total: number;
    mignon: number;
    sortie: number;
    coquin: number;
    hotDistribution: Record<number, number>;
    avgPointsByCategory: { mignon: number; sortie: number; coquin: number };
  };
  breakdowns: {
    disputesByStatus: Record<string, number>;
    disputesByReason: Record<string, number>;
    couponsByCategory: Record<string, number>;
    themesDistribution: Record<string, number>;
  };
  spaces: AdminSpaceRow[];
  users: AdminUserRow[];
  recentCoupons: AdminRecentCoupon[];
  recentChallenges: AdminRecentChallenge[];
  recentDisputes: AdminRecentDispute[];
}

export interface AdminTelemetryResult {
  source: 'api' | 'local';
  latencyMs: number;
  data: AdminTelemetryPayload;
}

const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');

/** Construit un payload de télémétrie identique à partir du registre local lorsque l'API est arrêtée. */
export function buildLocalFallbackTelemetry(activeState: AppState): AdminTelemetryPayload {
  const spaces = loadSpaces();
  const users = loadUserAccounts();
  const spaceContentMap = loadAllSpaceContent();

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

  const recentCoupons: AdminRecentCoupon[] = [];
  const recentChallenges: AdminRecentChallenge[] = [];
  const recentDisputes: AdminRecentDispute[] = [];

  const spaceRows: AdminSpaceRow[] = spaces.map((sp) => {
    const cap = capacityForMode(sp.mode);
    const joined = sp.joinedMemberIds.length;
    if (joined >= cap) completeSpaces++;
    else openInviteSpaces++;

    const isCurrent = sp.id === activeState.spaceId;
    const content = isCurrent ? activeState : spaceContentMap[sp.id];
    const moods = content?.moods ?? [];
    const events = content?.events ?? [];
    const challenges = content?.truthDareChallenges ?? [];
    const coupons = content?.offeredCoupons ?? [];
    const disputes = content?.disputes ?? [];
    const theme = isCurrent ? activeState.theme : 'editorial';
    themesDistribution[theme] = (themesDistribution[theme] ?? 0) + 1;

    let spRel = 0;
    for (const m of moods) {
      moodsCount++;
      personalSum += m.personal;
      relationSum += m.relation;
      spRel += m.relation;
    }

    let spPhotos = 0;
    let spBytes = 0;
    for (const ev of events) {
      eventsCount++;
      const b = inspectPhoto(ev.image, 'event');
      if (b > 0) {
        spPhotos++;
        spBytes += b;
      }
    }

    for (const ch of challenges) {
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
        spPhotos++;
        spBytes += b;
      }
      recentChallenges.push({
        id: ch.id,
        spaceCode: sp.inviteCode,
        type: ch.type,
        prompt: ch.prompt,
        points: ch.points,
        awardedPoints: ch.awardedPoints,
        status: ch.status,
        hasProofPhoto: Boolean(ch.proofImage),
        createdAt: ch.createdAt,
      });
    }

    for (const cp of coupons) {
      couponsOfferedCount++;
      couponsByCategory[cp.category] = (couponsByCategory[cp.category] ?? 0) + 1;
      if (cp.status === 'pending') couponsPending++;
      else if (cp.status === 'accepted') couponsAccepted++;
      else if (cp.status === 'used') couponsUsed++;
      else if (cp.status === 'refused') couponsRefused++;
      if (cp.dateChangedByPartner) couponsDateChanged++;
      recentCoupons.push({
        id: cp.id,
        spaceCode: sp.inviteCode,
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

    for (const d of disputes) {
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
        spaceCode: sp.inviteCode,
        reason: d.reason,
        tension: d.tension,
        status: d.status,
        date: d.date,
        resolvedAt: d.resolvedAt,
      });
    }

    const confirmed = sp.coupleStatus?.confirmed;
    return {
      id: sp.id,
      inviteCode: sp.inviteCode,
      mode: sp.mode,
      theme,
      startDate: sp.startDate,
      createdAt: sp.createdAt,
      updatedAt: new Date().toISOString(),
      joinedCount: joined,
      capacity: cap,
      isComplete: joined >= cap,
      coupleStatusLabel: confirmed ? getCoupleStatusLabel(confirmed.status, confirmed.customLabel) : 'Non confirmé',
      members: sp.joinedMemberIds.map((id) => ({
        id,
        name: sp.members[id]?.name ?? id,
        email: sp.members[id]?.email,
        color: sp.members[id]?.color ?? '#0F4C3A',
      })),
      moodsCount: moods.length,
      eventsCount: events.length,
      challengesCount: challenges.length,
      couponsCount: coupons.length,
      disputesCount: disputes.length,
      photosCount: spPhotos,
      mediaBytes: spBytes,
      avgRelation: moods.length > 0 ? Number((spRel / moods.length).toFixed(1)) : null,
      sseConnections: 0,
    };
  });

  let localBytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('lovandup_')) {
      localBytes += (k.length + (localStorage.getItem(k)?.length ?? 0)) * 2;
    }
  }

  const mignonItems = ALL_COUPONS.filter((c) => c.category === 'mignon');
  const sortieItems = ALL_COUPONS.filter((c) => c.category === 'sortie');
  const coquinItems = ALL_COUPONS.filter((c) => c.category === 'coquin');
  const avgPts = (list: typeof ALL_COUPONS) =>
    list.length ? Number((list.reduce((a, b) => a + b.points, 0) / list.length).toFixed(1)) : 0;
  const totalPhotos = eventPhotos + challengeProofPhotos;

  return {
    generatedAt: new Date().toISOString(),
    runtime: {
      service: 'local-browser-fallback',
      brand: BRAND.name,
      contractVersion: '2.0.0',
      stateVersion: STATE_VERSION,
      nodeVersion: 'navigateur',
      uptimeSec: 0,
      memoryRssMb: 0,
      storage: {
        engine: 'localStorage (repli local)',
        journalMode: 'LOCAL',
        dbSizeBytes: localBytes,
        cachedSnapshots: spaces.length,
      },
      sse: { totalConnections: 0, activeSpaces: 0 },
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
      spacesCount: spaces.length,
      completeSpaces,
      openInviteSpaces,
      fillRatePct: spaces.length > 0 ? Math.round((completeSpaces / spaces.length) * 100) : 0,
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
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      spaceId: u.spaceId,
      memberId: u.memberId,
      name: u.name,
      emoji: u.emoji,
      createdAt: u.createdAt,
    })),
    recentCoupons: recentCoupons.slice(0, 20),
    recentChallenges: recentChallenges.slice(0, 20),
    recentDisputes: recentDisputes.slice(0, 20),
  };
}

/** Récupère la télémétrie live depuis l'API unifiée, avec bascule transparente en local si hors-ligne. */
export async function fetchAdminTelemetry(fallbackState: AppState): Promise<AdminTelemetryResult> {
  const t0 = performance.now();
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${API_BASE}/api/v1/admin/overview`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as AdminTelemetryPayload;
    return { source: 'api', latencyMs: Math.max(1, Math.round(performance.now() - t0)), data };
  } catch {
    return {
      source: 'local',
      latencyMs: Math.max(1, Math.round(performance.now() - t0)),
      data: buildLocalFallbackTelemetry(fallbackState),
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

/** Télécharge l'export JSON complet de la base SQLite unifiée (null si API hors-ligne). */
export async function fetchAdminBackendExport(): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/admin/export`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Exporte un tableau en fichier CSV UTF-8 (avec BOM pour ouverture directe dans Excel / Numbers). */
export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | boolean | null | undefined>>): void {
  const escapeCell = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    return /[";,\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [headers.map(escapeCell).join(';'), ...rows.map((r) => r.map(escapeCell).join(';'))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
