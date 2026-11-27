/** @lovandup-feature:offrir */
import { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Gift,
  Heart,
  Send,
  Shuffle,
  Ticket,
  Trash2,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  Button,
  Card,
  Chip,
  Confetti,
  EmptyState,
  FlatAvatarGlyph,
  HorizontalRail,
  IconButton,
  SectionHeader,
  useToast,
} from '../ui';
import {
  ALL_COUPONS,
  COUPON_CATEGORIES,
  COUPON_CATEGORY_MAP,
  HOT_LEVELS,
  getCouponsForCategory,
} from '../../data/couponsCatalog';
import { addDays, cx, formatDate, todayISO, uid } from '../../lib/utils';
import type {
  CouponCategory,
  CouponHotLevel,
  CouponTemplate,
  OfferedCoupon,
  OfferedCouponStatus,
} from '../../types';
import type { TabScreenProps } from '../../App';

const CATEGORY_ICONS: Record<CouponCategory, LucideIcon> = {
  mignon: Heart,
  sortie: Compass,
  coquin: Flame,
};

type HistoryFilter = 'all' | OfferedCouponStatus;

function pickRandomCoupon(list: CouponTemplate[], excludeId?: string): CouponTemplate {
  if (list.length <= 1) return list[0];
  const filtered = excludeId ? list.filter((c) => c.id !== excludeId) : list;
  return filtered[Math.floor(Math.random() * filtered.length)] ?? list[0];
}

function HotFlamesBadge({ level }: { level: CouponHotLevel }) {
  return (
    <span className="inline-flex items-center gap-0.5 rounded-pill bg-primary/12 px-2 py-0.5 text-[10px] font-bold text-primary">
      {Array.from({ length: level }).map((_, i) => (
        <Flame key={i} size={10} className="fill-primary text-primary" />
      ))}
      <span className="ml-0.5">{level} HOT</span>
    </span>
  );
}

/** Carte d'un coupon reçu en attente de réponse du partenaire (Accepter / Changer la date / Refuser). */
function ReceivedCouponCard({
  coupon: c,
  senderName,
  senderColor,
  senderEmoji,
  today,
  onAcceptSameDate,
  onAcceptNewDate,
  onRefuse,
}: {
  coupon: OfferedCoupon;
  senderName: string;
  senderColor: string;
  senderEmoji: string;
  today: string;
  onAcceptSameDate: () => void;
  onAcceptNewDate: (nextDate: string) => void;
  onRefuse: () => void;
}) {
  const meta = COUPON_CATEGORY_MAP[c.category];
  const CatIcon = CATEGORY_ICONS[c.category];
  const [changingDate, setChangingDate] = useState(false);
  const [newDate, setNewDate] = useState(c.proposedDate);
  const [confirmRefuse, setConfirmRefuse] = useState(false);

  const handleRefuse = () => {
    if (!confirmRefuse) {
      setConfirmRefuse(true);
      window.setTimeout(() => setConfirmRefuse(false), 3000);
      return;
    }
    onRefuse();
  };

  return (
    <Card padding="none" className="overflow-hidden border-primary/45 shadow-lift">
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: `${meta.hex}18`, color: meta.hex }}
            >
              <CatIcon size={11} /> {meta.shortLabel}
            </span>
            {c.hotLevel && <HotFlamesBadge level={c.hotLevel} />}
            <span className="inline-flex items-center gap-1 rounded-pill bg-paper px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
              <Trophy size={10} /> {c.points} pts
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
            <span>De</span>
            <span
              className="grid h-4 w-4 place-items-center rounded-full text-white"
              style={{ backgroundColor: senderColor }}
            >
              <FlatAvatarGlyph id={senderEmoji} size={9} />
            </span>
            <span className="text-ink">{senderName}</span>
          </span>
        </div>

        <div>
          <h3 className="font-serif text-[19px] font-semibold leading-snug text-ink">{c.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink/85">{c.description}</p>
          {c.note && (
            <p className="mt-2 rounded-control bg-paper px-3 py-2 text-xs italic text-muted">
              Mot de {senderName} : « {c.note} »
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-control border border-line bg-paper px-3 py-2 text-xs">
          <Calendar size={14} className="shrink-0 text-primary" />
          <span className="text-muted">Date d’activation proposée :</span>
          <b className="text-ink">{formatDate(c.proposedDate, { weekday: 'short', day: 'numeric', month: 'long' })}</b>
        </div>
      </div>

      {/* Zone de décision */}
      <div className="space-y-2 border-t border-dashed border-line bg-paper/70 p-3.5">
        {!changingDate ? (
          <>
            <Button variant="success" size="sm" block onClick={onAcceptSameDate} icon={<CheckCircle2 size={15} />}>
              Accepter le coupon et la date
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setChangingDate(true)}
                icon={<CalendarClock size={13} />}
              >
                Changer la date
              </Button>
              <Button
                variant={confirmRefuse ? 'danger' : 'ghost'}
                size="sm"
                onClick={handleRefuse}
                icon={<Ban size={13} />}
              >
                {confirmRefuse ? 'Confirmer refus' : 'Refuser'}
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            <div>
              <label className="label mb-1" htmlFor={`alt-date-${c.id}`}>
                Choisis ta nouvelle date d’activation
              </label>
              <input
                id={`alt-date-${c.id}`}
                type="date"
                min={today}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="input bg-surface py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setChangingDate(false)}>
                Annuler
              </Button>
              <Button
                variant="success"
                size="sm"
                block
                className="flex-1"
                disabled={!newDate}
                onClick={() => onAcceptNewDate(newDate)}
                icon={<CheckCircle2 size={14} />}
              >
                Accepter avec cette date
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

export function PartnersTab(_props: TabScreenProps) {
  const { state, me, partners, activeMembers, update } = useApp();
  const toast = useToast();
  const today = todayISO();

  const [category, setCategory] = useState<CouponCategory>('mignon');
  const [hotFilter, setHotFilter] = useState<CouponHotLevel | 'all'>('all');
  const [currentTemplate, setCurrentTemplate] = useState<CouponTemplate>(() =>
    pickRandomCoupon(getCouponsForCategory('mignon')),
  );
  const [proposedDate, setProposedDate] = useState(() => addDays(today, 3));
  const [note, setNote] = useState('');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [burst, setBurst] = useState(0);

  const partner = partners[0] ?? activeMembers.find((m) => m.id !== me.id) ?? me;
  const coupons = state.offeredCoupons ?? [];

  const selectCategory = (nextCat: CouponCategory) => {
    setCategory(nextCat);
    const pool = getCouponsForCategory(nextCat, nextCat === 'coquin' ? hotFilter : undefined);
    setCurrentTemplate(pickRandomCoupon(pool));
  };

  const selectHot = (nextHot: CouponHotLevel | 'all') => {
    setHotFilter(nextHot);
    const pool = getCouponsForCategory('coquin', nextHot);
    setCurrentTemplate(pickRandomCoupon(pool));
  };

  const drawAnother = () => {
    const pool = getCouponsForCategory(category, category === 'coquin' ? hotFilter : undefined);
    setCurrentTemplate(pickRandomCoupon(pool, currentTemplate.id));
  };

  const sendCoupon = () => {
    if (!proposedDate) return;
    const item: OfferedCoupon = {
      id: `ocp-${uid()}`,
      templateId: currentTemplate.id,
      category: currentTemplate.category,
      hotLevel: currentTemplate.hotLevel,
      title: currentTemplate.title,
      description: currentTemplate.description,
      points: currentTemplate.points,
      fromId: me.id,
      toId: partner.id,
      proposedDate,
      note: note.trim() || undefined,
      status: 'pending',
      createdAt: today,
    };
    update((s) => ({
      ...s,
      offeredCoupons: [item, ...(s.offeredCoupons ?? [])],
    }));
    setNote('');
    setBurst(Date.now());
    toast(`Coupon offert à ${partner.name} !`, 'success');
    drawAnother();
  };

  const acceptCoupon = (id: string, finalDate: string, dateChanged: boolean) => {
    update((s) => ({
      ...s,
      offeredCoupons: (s.offeredCoupons ?? []).map((c) =>
        c.id === id
          ? {
              ...c,
              status: 'accepted',
              acceptedDate: finalDate,
              dateChangedByPartner: dateChanged,
              respondedAt: today,
            }
          : c,
      ),
    }));
    setBurst(Date.now());
    toast(
      dateChanged ? 'Coupon accepté avec votre nouvelle date !' : 'Coupon et date acceptés !',
      'success',
    );
  };

  const refuseCoupon = (id: string) => {
    update((s) => ({
      ...s,
      offeredCoupons: (s.offeredCoupons ?? []).map((c) =>
        c.id === id ? { ...c, status: 'refused', respondedAt: today } : c,
      ),
    }));
    toast('Coupon refusé.');
  };

  const markUsed = (id: string) => {
    update((s) => ({
      ...s,
      offeredCoupons: (s.offeredCoupons ?? []).map((c) =>
        c.id === id ? { ...c, status: 'used', usedAt: today } : c,
      ),
    }));
    setBurst(Date.now());
    toast('Coupon marqué comme utilisé !', 'success');
  };

  const cancelCoupon = (id: string) => {
    update((s) => ({
      ...s,
      offeredCoupons: (s.offeredCoupons ?? []).filter((c) => c.id !== id),
    }));
    toast('Coupon retiré');
  };

  // Coupons reçus en attente de ma réponse
  const receivedPending = useMemo(
    () => coupons.filter((c) => c.toId === me.id && c.status === 'pending'),
    [coupons, me.id],
  );

  // Compteurs pour les filtres d'historique
  const counts = useMemo(
    () => ({
      all: coupons.length,
      pending: coupons.filter((c) => c.status === 'pending').length,
      accepted: coupons.filter((c) => c.status === 'accepted').length,
      used: coupons.filter((c) => c.status === 'used').length,
      refused: coupons.filter((c) => c.status === 'refused').length,
    }),
    [coupons],
  );

  const visibleHistory = useMemo(
    () => (historyFilter === 'all' ? coupons : coupons.filter((c) => c.status === historyFilter)),
    [coupons, historyFilter],
  );

  const activeCatMeta = COUPON_CATEGORY_MAP[category];
  const ActiveCatIcon = CATEGORY_ICONS[category];

  return (
    <div className="w-full min-w-0 space-y-6 animate-fade-up">
      <Confetti burstKey={burst} />

      <SectionHeader
        as="h1"
        eyebrow={`Offrir · ${ALL_COUPONS.length.toLocaleString('fr-FR')} coupons`}
        title="Offre un bon à ton partenaire"
        right={
          <span className="grid h-9 w-9 place-items-center rounded-control bg-primary/10 text-primary">
            <Gift size={18} />
          </span>
        }
      />

      {/* 1. COUPONS REÇUS EN ATTENTE DE RÉPONSE */}
      {receivedPending.length > 0 && (
        <div className="space-y-3">
          <p className="eyebrow text-primary">Reçus à valider ({receivedPending.length})</p>
          {receivedPending.map((c) => {
            const sender = state.members[c.fromId] ?? partner;
            return (
              <ReceivedCouponCard
                key={c.id}
                coupon={c}
                senderName={sender.name}
                senderColor={sender.color}
                senderEmoji={sender.emoji}
                today={today}
                onAcceptSameDate={() => acceptCoupon(c.id, c.proposedDate, false)}
                onAcceptNewDate={(d) => acceptCoupon(c.id, d, d !== c.proposedDate)}
                onRefuse={() => refuseCoupon(c.id)}
              />
            );
          })}
        </div>
      )}

      {/* 2. GÉNÉRATEUR DE COUPON */}
      <div className="space-y-3.5">
        {/* Sélecteur des 3 catégories (500 chacune) */}
        <div className="grid grid-cols-3 gap-2">
          {COUPON_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id];
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => selectCategory(cat.id)}
                className={cx(
                  'tap flex flex-col items-center gap-1.5 rounded-card border p-3 text-center transition-all',
                  active ? 'text-white shadow-lift' : 'border-line bg-surface text-ink hover:border-primary/40',
                )}
                style={active ? { backgroundColor: cat.hex, borderColor: cat.hex } : undefined}
              >
                <span
                  className="grid h-8 w-8 place-items-center rounded-control"
                  style={{
                    backgroundColor: active ? 'rgba(255,255,255,0.2)' : `${cat.hex}18`,
                    color: active ? '#fff' : cat.hex,
                  }}
                >
                  <Icon size={16} />
                </span>
                <span className="text-xs font-bold leading-none">{cat.shortLabel}</span>
                <span className={cx('font-mono text-[10px]', active ? 'text-white/80' : 'text-muted')}>500 bons</span>
              </button>
            );
          })}
        </div>

        {/* Sélecteur de niveau HOT (1 à 4) pour la catégorie Coquin */}
        {category === 'coquin' && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            <Chip active={hotFilter === 'all'} onClick={() => selectHot('all')} className="px-3 py-1.5 text-xs">
              Tous (500)
            </Chip>
            {HOT_LEVELS.map((h) => (
              <Chip
                key={h.level}
                active={hotFilter === h.level}
                onClick={() => selectHot(h.level)}
                className="px-3 py-1.5 text-xs"
              >
                <Flame size={11} /> {h.label}
              </Chip>
            ))}
          </div>
        )}

        {/* Carte Ticket Coupon perforée */}
        <div className="relative overflow-hidden rounded-card border border-line bg-surface shadow-lift">
          {/* Bandeau supérieur coloré */}
          <div
            className="flex items-center justify-between gap-2 px-4 py-3"
            style={{ backgroundColor: `${activeCatMeta.hex}14` }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-pill bg-surface px-2.5 py-1 text-[11px] font-bold shadow-sm"
                style={{ color: activeCatMeta.hex }}
              >
                <ActiveCatIcon size={12} /> {activeCatMeta.shortLabel}
              </span>
              {currentTemplate.hotLevel && <HotFlamesBadge level={currentTemplate.hotLevel} />}
              <span className="inline-flex items-center gap-1 rounded-pill bg-surface px-2.5 py-1 font-mono text-[11px] font-bold text-ink shadow-sm">
                <Trophy size={11} className="text-primary" /> {currentTemplate.points} pts
              </span>
            </div>

            <button
              type="button"
              onClick={drawAnother}
              className="tap inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm hover:border-primary/40"
            >
              <Shuffle size={12} className="text-primary" /> Autre bon
            </button>
          </div>

          {/* Contenu du coupon */}
          <div className="space-y-2 px-4 py-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
              {currentTemplate.id.toUpperCase()}
            </p>
            <h2 className="font-serif text-[21px] font-semibold leading-snug text-ink">{currentTemplate.title}</h2>
            <p className="text-sm leading-relaxed text-ink/85">{currentTemplate.description}</p>
          </div>

          {/* Séparateur perforé façon ticket */}
          <div className="relative flex items-center px-4">
            <span className="-ml-[26px] h-5 w-5 rounded-full border border-line bg-paper" aria-hidden />
            <span className="mx-2 flex-1 border-t-2 border-dashed border-line" aria-hidden />
            <span className="-mr-[26px] h-5 w-5 rounded-full border border-line bg-paper" aria-hidden />
          </div>

          {/* Talon d'activation : date proposée + mot + envoi */}
          <div className="space-y-3 p-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="label mb-1" htmlFor="coupon-date">
                  Date d’activation proposée
                </label>
                <input
                  id="coupon-date"
                  type="date"
                  min={today}
                  value={proposedDate}
                  onChange={(e) => setProposedDate(e.target.value)}
                  className="input py-2 text-xs"
                />
              </div>
              <div>
                <label className="label mb-1" htmlFor="coupon-note">
                  Petit mot (optionnel)
                </label>
                <input
                  id="coupon-note"
                  maxLength={100}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex : Rien que pour toi cette semaine…"
                  className="input py-2 text-xs"
                />
              </div>
            </div>

            <Button block disabled={!proposedDate} onClick={sendCoupon} icon={<Send size={16} />}>
              Offrir ce coupon à {partner.name} ({currentTemplate.points} pts)
            </Button>
          </div>
        </div>
      </div>

      {/* 3. TOUS LES COUPONS CRÉÉS, ACTIFS & PASSÉS */}
      <div className="space-y-3 border-t border-line/80 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="eyebrow text-primary">Carnet de coupons</p>
            <h2 className="section-title text-lg">Tous vos coupons</h2>
          </div>
          <span className="rounded-pill border border-line bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-muted tabular-nums">
            {coupons.length} au total
          </span>
        </div>

        <HorizontalRail ariaLabel="Filtrer les coupons" showControls={false} trackClassName="gap-2 pb-0.5">
          <Chip active={historyFilter === 'all'} onClick={() => setHistoryFilter('all')}>
            Tous ({counts.all})
          </Chip>
          <Chip active={historyFilter === 'pending'} onClick={() => setHistoryFilter('pending')}>
            En attente ({counts.pending})
          </Chip>
          <Chip active={historyFilter === 'accepted'} onClick={() => setHistoryFilter('accepted')}>
            Acceptés ({counts.accepted})
          </Chip>
          <Chip active={historyFilter === 'used'} onClick={() => setHistoryFilter('used')}>
            Utilisés ({counts.used})
          </Chip>
          <Chip active={historyFilter === 'refused'} onClick={() => setHistoryFilter('refused')}>
            Refusés ({counts.refused})
          </Chip>
        </HorizontalRail>

        {visibleHistory.length === 0 ? (
          <EmptyState icon={<Ticket size={22} />} title="Aucun coupon dans cette liste">
            Tire un coupon mignon, sortie ou coquin ci-dessus et offre-le à {partner.name} !
          </EmptyState>
        ) : (
          <div className="space-y-2.5">
            {visibleHistory.map((c) => {
              const meta = COUPON_CATEGORY_MAP[c.category];
              const CatIcon = CATEGORY_ICONS[c.category];
              const from = state.members[c.fromId] ?? me;
              const to = state.members[c.toId] ?? partner;
              const displayDate = c.acceptedDate ?? c.proposedDate;

              const statusBadge =
                c.status === 'accepted'
                  ? { label: 'Accepté', cls: 'bg-success/15 text-success' }
                  : c.status === 'used'
                    ? { label: 'Utilisé', cls: 'bg-ink/10 text-ink' }
                    : c.status === 'refused'
                      ? { label: 'Refusé', cls: 'bg-track text-muted' }
                      : { label: 'En attente', cls: 'bg-accent/25 text-on-accent' };

              return (
                <Card
                  key={c.id}
                  padding="sm"
                  className={cx('space-y-2.5', c.status === 'refused' && 'opacity-70')}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: `${meta.hex}18`, color: meta.hex }}
                        >
                          <CatIcon size={10} /> {meta.shortLabel}
                        </span>
                        {c.hotLevel && <HotFlamesBadge level={c.hotLevel} />}
                        <span className={cx('rounded-pill px-2 py-0.5 text-[10px] font-bold', statusBadge.cls)}>
                          {statusBadge.label}
                        </span>
                        <span className="rounded-pill bg-paper px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                          {c.points} pts
                        </span>
                      </div>

                      <h3 className="font-serif text-[16px] font-semibold leading-snug text-ink">{c.title}</h3>
                      <p className="text-xs leading-relaxed text-muted">{c.description}</p>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11px] text-muted">
                        <span>
                          <b className="text-ink">{from.name}</b> → <b className="text-ink">{to.name}</b>
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={10} className="text-primary" />
                          {c.status === 'used' && c.usedAt
                            ? `Utilisé le ${formatDate(c.usedAt, { day: 'numeric', month: 'short' })}`
                            : `Activation : ${formatDate(displayDate, { day: 'numeric', month: 'short' })}`}
                        </span>
                        {c.dateChangedByPartner && (
                          <span className="rounded-pill bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold text-primary">
                            Date ajustée
                          </span>
                        )}
                      </div>
                    </div>

                    {c.status === 'pending' && c.fromId === me.id && (
                      <IconButton label="Annuler ce coupon" size="sm" onClick={() => cancelCoupon(c.id)}>
                        <Trash2 size={13} />
                      </IconButton>
                    )}
                  </div>

                  {c.status === 'accepted' && (
                    <div className="border-t border-line/70 pt-2">
                      <Button
                        variant="success"
                        size="sm"
                        block
                        onClick={() => markUsed(c.id)}
                        icon={<CheckCircle2 size={14} />}
                      >
                        Marquer le coupon comme utilisé
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
