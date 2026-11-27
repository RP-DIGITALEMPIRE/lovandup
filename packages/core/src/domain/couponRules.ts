import type {
  CouponCategory,
  CouponHotLevel,
  CouponTemplate,
  MemberId,
  OfferedCoupon,
} from '../types/index.js';
import { ALL_COUPONS } from '../data/couponsCatalog.js';
import { pick, uid } from '../lib/utils.js';

/** Filtre le catalogue canonique des 1 500 coupons par catégorie, niveau HOT et recherche. */
export function queryCouponCatalog(filters: {
  category?: CouponCategory;
  hotLevel?: CouponHotLevel;
  search?: string;
  limit?: number;
  offset?: number;
}): { total: number; items: CouponTemplate[] } {
  const q = filters.search?.trim().toLowerCase() ?? '';
  const filtered = ALL_COUPONS.filter((c) => {
    if (filters.category && c.category !== filters.category) return false;
    if (filters.category === 'coquin' && filters.hotLevel && c.hotLevel !== filters.hotLevel) return false;
    if (q && !c.title.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) return false;
    return true;
  });

  const offset = Math.max(0, filters.offset ?? 0);
  const limit = Math.min(200, Math.max(1, filters.limit ?? 40));
  return {
    total: filtered.length,
    items: filtered.slice(offset, offset + limit),
  };
}

/** Tire un coupon aléatoire dans une catégorie (et niveau HOT optionnel pour coquin). */
export function drawRandomCoupon(category: CouponCategory, hotLevel?: CouponHotLevel, excludeIds: string[] = []): CouponTemplate {
  const pool = ALL_COUPONS.filter(
    (c) => c.category === category && (category !== 'coquin' || !hotLevel || c.hotLevel === hotLevel),
  );
  const fresh = pool.filter((c) => !excludeIds.includes(c.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  return pick(candidates);
}

/** Crée une offre de coupon à destination du partenaire avec date d'activation proposée. */
export function createOfferedCoupon(input: {
  templateId: string;
  fromId: MemberId;
  toId: MemberId;
  proposedDate: string;
  note?: string;
  nowIso?: string;
}): OfferedCoupon {
  const template = ALL_COUPONS.find((t) => t.id === input.templateId);
  if (!template) throw new Error('Modèle de coupon introuvable dans le catalogue.');
  if (input.fromId === input.toId) throw new Error('Impossible de t’offrir un coupon à toi-même.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.proposedDate)) {
    throw new Error('La date d’activation doit être au format YYYY-MM-DD.');
  }

  return {
    id: `cpn-${uid()}`,
    templateId: template.id,
    category: template.category,
    hotLevel: template.hotLevel,
    title: template.title,
    description: template.description,
    points: template.points,
    fromId: input.fromId,
    toId: input.toId,
    proposedDate: input.proposedDate,
    note: input.note?.trim() || undefined,
    status: 'pending',
    createdAt: input.nowIso ?? new Date().toISOString(),
  };
}

/** Réponse du partenaire destinataire : accepter, accepter avec nouvelle date, ou refuser. */
export function respondToOfferedCoupon(
  coupon: OfferedCoupon,
  actorId: MemberId,
  decision: { action: 'accept' | 'accept_new_date' | 'refuse'; newDate?: string; nowIso?: string },
): OfferedCoupon {
  if (coupon.toId !== actorId) throw new Error('Seul le destinataire du coupon peut y répondre.');
  if (coupon.status !== 'pending') throw new Error('Ce coupon a déjà reçu une réponse.');

  const respondedAt = decision.nowIso ?? new Date().toISOString();

  if (decision.action === 'refuse') {
    return {
      ...coupon,
      status: 'refused',
      respondedAt,
    };
  }

  if (decision.action === 'accept_new_date') {
    if (!decision.newDate || !/^\d{4}-\d{2}-\d{2}$/.test(decision.newDate)) {
      throw new Error('Indique une nouvelle date valide (YYYY-MM-DD).');
    }
    return {
      ...coupon,
      status: 'accepted',
      acceptedDate: decision.newDate,
      dateChangedByPartner: decision.newDate !== coupon.proposedDate,
      respondedAt,
    };
  }

  return {
    ...coupon,
    status: 'accepted',
    acceptedDate: coupon.proposedDate,
    dateChangedByPartner: false,
    respondedAt,
  };
}

/** Marque un coupon accepté comme utilisé. */
export function markCouponUsed(coupon: OfferedCoupon, nowIso?: string): OfferedCoupon {
  if (coupon.status !== 'accepted') throw new Error('Seul un coupon accepté peut être marqué comme utilisé.');
  return {
    ...coupon,
    status: 'used',
    usedAt: nowIso ?? new Date().toISOString(),
  };
}
