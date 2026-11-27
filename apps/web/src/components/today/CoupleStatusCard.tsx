import { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BadgeCheck,
  Check,
  ChevronDown,
  Clock,
  Compass,
  FileSignature,
  Gem,
  Heart,
  HeartHandshake,
  Home,
  Minus,
  Pencil,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { BottomSheet, Button, Card, useToast } from '../ui';
import {
  COUPLE_STATUS_OPTIONS,
  computeAppCoupleStatus,
  getCoupleStatusLabel,
  type AppCoupleStatusId,
} from '../../data/coupleStatus';
import { cx, todayISO } from '../../lib/utils';
import type { CoupleStatusKey, CoupleStatusState } from '../../types';

const USER_STATUS_ICONS: Record<CoupleStatusKey, LucideIcon> = {
  rencontre: Sparkles,
  en_couple: Heart,
  sous_le_meme_toit: Home,
  fiances: Gem,
  pacses: FileSignature,
  maries: HeartHandshake,
  parents: Users,
  distance: Compass,
  libre: Pencil,
};

const APP_STATUS_ICONS: Record<AppCoupleStatusId, LucideIcon> = {
  nouvel_elan: Sparkles,
  turbulence: ShieldAlert,
  reequilibrage: Activity,
  lien_solide: HeartHandshake,
  complicite_rayonnante: Award,
  alchimie_durable: Gem,
};

export function CoupleStatusCard() {
  const { state, me, partners, capacity, update } = useApp();
  const toast = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selected, setSelected] = useState<CoupleStatusKey>(
    state.coupleStatus?.pending?.status ?? state.coupleStatus?.confirmed?.status ?? 'en_couple',
  );
  const [customLabel, setCustomLabel] = useState(
    state.coupleStatus?.pending?.customLabel ?? state.coupleStatus?.confirmed?.customLabel ?? '',
  );

  const computed = useMemo(() => computeAppCoupleStatus(state), [state]);
  const AppIcon = APP_STATUS_ICONS[computed.id];

  const statusState = state.coupleStatus;
  const confirmed = statusState?.confirmed;
  const pending = statusState?.pending;

  const ConfirmedIcon = confirmed ? USER_STATUS_ICONS[confirmed.status] : HeartHandshake;
  const PendingIcon = pending ? USER_STATUS_ICONS[pending.status] : Clock;

  const iApprovedPending = pending ? pending.approvedBy.includes(me.id) : false;
  const needsMyValidation = Boolean(pending && !iApprovedPending);
  const proposerName = pending ? state.members[pending.proposedBy]?.name ?? 'Partenaire' : '';
  const waitingPartnerNames = pending
    ? partners.filter((p) => !pending.approvedBy.includes(p.id)).map((p) => p.name)
    : [];

  const openEditor = () => {
    setSelected(pending?.status ?? confirmed?.status ?? 'en_couple');
    setCustomLabel(pending?.customLabel ?? confirmed?.customLabel ?? '');
    setSheetOpen(true);
  };

  const submitProposal = () => {
    const trimmedCustom = selected === 'libre' ? customLabel.trim() : undefined;
    if (selected === 'libre' && !trimmedCustom) {
      toast('Renseigne un intitulé personnalisé.', 'warning');
      return;
    }

    const nextCoupleStatus: CoupleStatusState = {
      confirmed: statusState?.confirmed,
      pending: {
        status: selected,
        customLabel: trimmedCustom,
        proposedBy: me.id,
        proposedAt: todayISO(),
        approvedBy: [me.id],
      },
    };

    update((s) => ({ ...s, coupleStatus: nextCoupleStatus }));
    setSheetOpen(false);
    toast(
      partners.length > 0
        ? `Statut « ${getCoupleStatusLabel(selected, trimmedCustom)} » proposé — en attente de validation.`
        : `Statut « ${getCoupleStatusLabel(selected, trimmedCustom)} » initialisé — il sera validé dès que ton/ta partenaire rejoindra.`,
      'success',
    );
  };

  const approvePending = () => {
    if (!pending) return;
    const approvedBy = Array.from(new Set([...pending.approvedBy, me.id]));
    const fullyApproved = approvedBy.length >= capacity;

    const nextCoupleStatus: CoupleStatusState = fullyApproved
      ? {
          confirmed: {
            status: pending.status,
            customLabel: pending.customLabel,
            confirmedAt: todayISO(),
            proposedBy: pending.proposedBy,
            approvedBy,
          },
          pending: undefined,
        }
      : {
          confirmed: statusState?.confirmed,
          pending: { ...pending, approvedBy },
        };

    update((s) => ({ ...s, coupleStatus: nextCoupleStatus }));
    toast(
      fullyApproved
        ? `Statut « ${getCoupleStatusLabel(pending.status, pending.customLabel)} » validé ensemble !`
        : 'Validation enregistrée — en attente du dernier partenaire.',
      'success',
    );
  };

  const dismissPending = (isRefusal: boolean) => {
    update((s) => ({
      ...s,
      coupleStatus: { confirmed: s.coupleStatus?.confirmed, pending: undefined },
    }));
    toast(isRefusal ? 'Proposition refusée — tu peux en proposer une autre.' : 'Proposition annulée.');
  };

  const toneStyle = {
    success: { badge: 'bg-success/15 text-success', bar: 'bg-success' },
    primary: { badge: 'bg-primary/12 text-primary', bar: 'bg-primary' },
    accent: { badge: 'bg-accent/25 text-on-accent', bar: 'bg-accent' },
    muted: { badge: 'bg-track text-muted', bar: 'bg-muted' },
  }[computed.tone];

  return (
    <section aria-label="Statut du couple" className="space-y-3">
      {/* Bannière d'action si le partenaire a proposé un statut à valider */}
      {needsMyValidation && pending && (
        <Card className="animate-pop space-y-3 border-primary/45 bg-primary/8">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-primary text-white">
              <PendingIcon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-primary">Validation requise</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {proposerName} propose le statut :{' '}
                <span className="text-primary">{getCoupleStatusLabel(pending.status, pending.customLabel)}</span>
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Le statut officiel du {state.mode === 'trouple' ? 'trouple' : 'couple'} s’active dès qu’il est validé par chacun.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="success" size="sm" className="flex-1" onClick={approvePending} icon={<Check size={15} />}>
              Valider ce statut
            </Button>
            <Button variant="ghost" size="sm" onClick={() => dismissPending(true)} icon={<X size={15} />}>
              Refuser
            </Button>
          </div>
        </Card>
      )}

      {/* Carte compacte : Statut déclaré (co-validé) + Statut lov&Up (calculé) */}
      <Card padding="sm" className="space-y-2.5">
        {/* Ligne 1 : Statut déclaré par le couple */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-primary/10 text-primary">
              <ConfirmedIcon size={16} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-serif text-[15px] font-semibold leading-tight text-ink">
                  {confirmed ? getCoupleStatusLabel(confirmed.status, confirmed.customLabel) : 'Statut à définir'}
                </span>
                {confirmed && (
                  <span
                    className="inline-flex shrink-0 items-center gap-0.5 rounded-pill bg-success/15 px-1.5 py-0.5 text-[10px] font-bold text-success"
                    title={`Validé à ${capacity === 3 ? 'trois' : 'deux'}`}
                  >
                    <BadgeCheck size={10} /> Validé
                  </span>
                )}
              </div>
              {pending && iApprovedPending ? (
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-on-accent">
                    <Clock size={10} /> En attente ({getCoupleStatusLabel(pending.status, pending.customLabel)}) ·{' '}
                    {waitingPartnerNames.length > 0 ? waitingPartnerNames.join(' & ') : 'partenaire'}
                  </span>
                  <button
                    type="button"
                    onClick={() => dismissPending(false)}
                    className="font-semibold text-muted underline underline-offset-2 hover:text-primary"
                  >
                    Annuler
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-muted">
                  Statut du {state.mode === 'trouple' ? 'trouple' : 'couple'} · {computed.durationLabel}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={openEditor}
            className="tap inline-flex shrink-0 items-center gap-1 rounded-pill border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-primary/40"
          >
            <Pencil size={11} />
            {confirmed || pending ? 'Modifier' : 'Définir'}
          </button>
        </div>

        {/* Ligne 2 : Statut lov&Up (compact + dépliable) */}
        <div className="border-t border-line pt-2.5">
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            className="tap flex w-full items-center justify-between gap-2 text-left"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-control', toneStyle.badge)}>
                <AppIcon size={14} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-ink">{computed.label}</span>
                  {computed.trend === 'up' ? (
                    <TrendingUp size={12} className="shrink-0 text-success" />
                  ) : computed.trend === 'down' ? (
                    <TrendingDown size={12} className="shrink-0 text-primary" />
                  ) : (
                    <Minus size={12} className="shrink-0 text-muted" />
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1 w-20 overflow-hidden rounded-full bg-track">
                    <div className={cx('h-full rounded-full', toneStyle.bar)} style={{ width: `${computed.vitalityScore}%` }} />
                  </div>
                  <span className="text-[10px] font-semibold text-muted tabular-nums">
                    Indice lov&amp;Up {computed.vitalityScore}/100
                  </span>
                </div>
              </div>
            </div>
            <ChevronDown
              size={15}
              className={cx('shrink-0 text-muted transition-transform duration-200', detailsOpen && 'rotate-180')}
            />
          </button>

          {detailsOpen && (
            <div className="animate-fade-up mt-2.5 space-y-2 rounded-control bg-paper/80 p-2.5">
              <p className="text-xs leading-relaxed text-muted">{computed.subtitle}</p>
              <div className="flex flex-wrap gap-1">
                {computed.metrics.map((m) => (
                  <span
                    key={m}
                    className="rounded-pill border border-line bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted tabular-nums"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* BottomSheet de proposition de statut */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={`Statut du ${state.mode === 'trouple' ? 'trouple' : 'couple'}`}
        subtitle="Propose un statut : il deviendra officiel dès que ton/ta partenaire l’aura validé."
        footer={
          <Button block onClick={submitProposal} icon={<Check size={17} />}>
            Envoyer pour validation
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {COUPLE_STATUS_OPTIONS.map((opt) => {
              const Icon = USER_STATUS_ICONS[opt.id];
              const active = selected === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelected(opt.id)}
                  className={cx(
                    'tap flex items-start gap-2.5 rounded-control border p-3 text-left transition-colors',
                    active ? 'border-primary bg-primary/10' : 'border-line bg-surface hover:border-primary/35',
                  )}
                >
                  <span
                    className={cx(
                      'grid h-8 w-8 shrink-0 place-items-center rounded-control',
                      active ? 'bg-primary text-white' : 'bg-paper text-muted',
                    )}
                  >
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{opt.label}</p>
                    <p className="text-[11px] leading-snug text-muted">{opt.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {selected === 'libre' && (
            <div>
              <label className="label" htmlFor="custom-couple-status">
                Intitulé de votre statut
              </label>
              <input
                id="custom-couple-status"
                className="input"
                maxLength={40}
                placeholder="Ex : Complices de voyage, En projet maison…"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
              />
            </div>
          )}

          <p className="rounded-control bg-paper px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            Une fois soumis, ton/ta partenaire verra une demande de validation sur son <b>Cockpit</b>. Le statut
            précédent reste affiché jusqu’à validation mutuelle.
          </p>
        </div>
      </BottomSheet>
    </section>
  );
}
