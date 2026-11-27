import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, Clock, Flame, Handshake, Leaf, Plus, Shield } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button, Chip, Confetti, EmptyState, HorizontalRail, SectionHeader, useToast } from '../ui';
import { isDisputeActive } from '../../data/fightclub';
import { cx, daysBetween, todayISO } from '../../lib/utils';
import { DisputeCard } from './DisputeCard';
import { NewDisputeSheet } from './NewDisputeSheet';
import { ResolveSheet } from './ResolveSheet';
import type { TabScreenProps } from '../../App';

type BacklogFilter = 'all' | 'active' | 'resolved' | 'abandoned';

interface FightClubProps extends Partial<TabScreenProps> {
  embedded?: boolean;
}

export function FightClubTab({ embedded = false }: FightClubProps) {
  const { state, me, activeMembers, update } = useApp();
  const toast = useToast();
  const [filter, setFilter] = useState<BacklogFilter>('all');
  const [newOpen, setNewOpen] = useState(false);
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmAbandonId, setConfirmAbandonId] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);

  const activeList = useMemo(
    () => state.disputes.filter((d) => isDisputeActive(d.status)).sort((a, b) => b.date.localeCompare(a.date)),
    [state.disputes],
  );
  const resolved = useMemo(
    () => state.disputes.filter((d) => d.status === 'resolved').sort((a, b) => b.date.localeCompare(a.date)),
    [state.disputes],
  );
  const abandoned = useMemo(
    () => state.disputes.filter((d) => d.status === 'abandoned').sort((a, b) => b.date.localeCompare(a.date)),
    [state.disputes],
  );

  // Backlog unifié : actives en tête, puis résolues et abandonnées par date décroissante
  const list = useMemo(() => {
    if (filter === 'active') return activeList;
    if (filter === 'resolved') return resolved;
    if (filter === 'abandoned') return abandoned;
    const past = [...resolved, ...abandoned].sort((a, b) => b.date.localeCompare(a.date));
    return [...activeList, ...past];
  }, [filter, activeList, resolved, abandoned]);

  const avgRepair = useMemo(() => {
    const times = resolved.filter((d) => d.resolvedAt).map((d) => Math.max(0, daysBetween(d.date, d.resolvedAt!)));
    return times.length ? times.reduce((a, b) => a + b, 0) / times.length : null;
  }, [resolved]);

  const toggleAction = (disputeId: string, actionId: string) => {
    const dispute = state.disputes.find((d) => d.id === disputeId);
    const action = dispute?.actions.find((a) => a.id === actionId);
    update((s) => ({
      ...s,
      disputes: s.disputes.map((d) =>
        d.id === disputeId ? { ...d, actions: d.actions.map((a) => (a.id === actionId ? { ...a, done: !a.done } : a)) } : d,
      ),
    }));
    if (action && !action.done) toast('Action concrète validée', 'success');
  };

  /** Met à jour UNIQUEMENT la vision de l'utilisateur connecté (et fait passer draft_1 -> draft_2 si complété). */
  const updateMyVersion = (disputeId: string, text: string) => {
    let advancedToDraft2 = false;
    update((s) => ({
      ...s,
      disputes: s.disputes.map((d) => {
        if (d.id !== disputeId) return d;
        if (d.createdBy === me.id) {
          return { ...d, description: text };
        }
        const nextPartnerVersions = {
          ...(d.partnerVersions ?? {}),
          [me.id]: text,
        };
        const allHaveVision = activeMembers.every((m) =>
          m.id === d.createdBy ? Boolean(d.description.trim()) : Boolean(nextPartnerVersions[m.id]?.trim()),
        );
        const nextStatus = d.status === 'draft_1' && allHaveVision ? 'draft_2' : d.status;
        if (nextStatus === 'draft_2' && d.status === 'draft_1') advancedToDraft2 = true;
        return {
          ...d,
          partnerVersions: nextPartnerVersions,
          status: nextStatus,
        };
      }),
    }));
    toast(
      advancedToDraft2
        ? 'Ta vision est enregistrée — les deux points de vue sont posés (Création 2).'
        : 'Ta vision a été mise à jour.',
      'success',
    );
  };

  const openDispute = (disputeId: string) => {
    update((s) => ({
      ...s,
      disputes: s.disputes.map((d) => (d.id === disputeId ? { ...d, status: 'open' } : d)),
    }));
    toast('Tension ouverte — vous pouvez maintenant avancer vers la réparation.', 'success');
  };

  const abandonDispute = (disputeId: string) => {
    if (confirmAbandonId !== disputeId) {
      setConfirmAbandonId(disputeId);
      toast('Appuie encore pour marquer « Ce n’était pas une tension »', 'warning');
      window.setTimeout(() => setConfirmAbandonId((c) => (c === disputeId ? null : c)), 2800);
      return;
    }
    update((s) => ({
      ...s,
      disputes: s.disputes.map((d) =>
        d.id === disputeId ? { ...d, status: 'abandoned', abandonedAt: todayISO(), abandonedBy: me.id } : d,
      ),
    }));
    setConfirmAbandonId(null);
    toast('Tension classée comme abandonnée (ce n’était pas une tension).');
  };

  const deleteDispute = (disputeId: string) => {
    if (confirmDeleteId !== disputeId) {
      setConfirmDeleteId(disputeId);
      toast('Appuie encore pour supprimer définitivement', 'warning');
      window.setTimeout(() => setConfirmDeleteId((c) => (c === disputeId ? null : c)), 2500);
      return;
    }
    update((s) => ({ ...s, disputes: s.disputes.filter((d) => d.id !== disputeId) }));
    setConfirmDeleteId(null);
    toast('Tension supprimée');
  };

  return (
    <div className="space-y-5">
      <Confetti burstKey={burst} />

      {!embedded && <SectionHeader as="h1" eyebrow="FightClub" title="On en parle, on avance." />}

      {/* Carte de synthèse éditoriale du climat & des réparations */}
      <div className="card space-y-3.5 p-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-control bg-paper px-2.5 py-2.5 text-center">
            <span className="mx-auto mb-1 grid h-7 w-7 place-items-center rounded-control bg-primary/12 text-primary">
              <Flame size={14} />
            </span>
            <p className="font-serif text-xl font-semibold leading-none text-primary tabular-nums">{activeList.length}</p>
            <p className="mt-1 text-[10px] font-semibold text-muted">Actives</p>
          </div>

          <div className="rounded-control bg-paper px-2.5 py-2.5 text-center">
            <span className="mx-auto mb-1 grid h-7 w-7 place-items-center rounded-control bg-success/15 text-success">
              <CheckCircle2 size={14} />
            </span>
            <p className="font-serif text-xl font-semibold leading-none text-success tabular-nums">{resolved.length}</p>
            <p className="mt-1 text-[10px] font-semibold text-muted">Résolues</p>
          </div>

          <div className="rounded-control bg-paper px-2.5 py-2.5 text-center">
            <span className="mx-auto mb-1 grid h-7 w-7 place-items-center rounded-control bg-accent/25 text-on-accent">
              <Clock size={14} />
            </span>
            <p className="font-serif text-xl font-semibold leading-none text-ink tabular-nums">
              {avgRepair === null ? '–' : `${avgRepair.toFixed(1)} j`}
            </p>
            <p className="mt-1 text-[10px] font-semibold text-muted">Pour réparer</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-control bg-paper/90 px-3 py-2.5 text-xs leading-relaxed text-muted">
          <Shield size={15} className="mt-0.5 shrink-0 text-primary" />
          <span>
            <b className="text-ink">Règle n°1 :</b> chacun pose sa version sans modifier celle de l’autre.{' '}
            <b className="text-ink">Règle n°2 :</b> clôture dès que vous avez tous deux validé une réparation reçue.
          </span>
        </div>

        <Button block icon={<Plus size={17} />} onClick={() => setNewOpen(true)}>
          Déclarer une tension
        </Button>
      </div>

      {/* Backlog complet des tensions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="eyebrow text-primary">Historique &amp; cycle de vie</p>
            <h2 className="section-title text-lg">Backlog des tensions</h2>
          </div>
          <span className="rounded-pill border border-line bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-muted tabular-nums">
            {state.disputes.length} au total
          </span>
        </div>

        <HorizontalRail ariaLabel="Filtrer le backlog des tensions" showControls={false} trackClassName="gap-2 pb-0.5">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            Toutes ({state.disputes.length})
          </Chip>
          <Chip active={filter === 'active'} onClick={() => setFilter('active')}>
            Actives ({activeList.length})
          </Chip>
          <Chip active={filter === 'resolved'} onClick={() => setFilter('resolved')}>
            Résolues ({resolved.length})
          </Chip>
          {abandoned.length > 0 && (
            <Chip active={filter === 'abandoned'} onClick={() => setFilter('abandoned')}>
              Abandonnées ({abandoned.length})
            </Chip>
          )}
        </HorizontalRail>

        {list.length === 0 ? (
          filter === 'resolved' ? (
            <EmptyState icon={<Handshake size={22} />} title="Pas encore de tension résolue">
              Chaque tension close constructivement enrichit votre historique commun.
            </EmptyState>
          ) : filter === 'abandoned' ? (
            <EmptyState icon={<Ban size={22} />} title="Aucune tension abandonnée">
              Les fausses alertes abandonnées apparaissent ici pour mémoire.
            </EmptyState>
          ) : (
            <EmptyState icon={<Leaf size={22} />} title="Aucune tension active">
              Ciel dégagé. Profitez-en, et gardez cet espace disponible si besoin.
            </EmptyState>
          )
        ) : (
          <ol className="relative space-y-3 pl-6">
            {/* Fil chronologique vertical du backlog */}
            <span className="absolute bottom-4 left-[9px] top-4 w-[2px] rounded-full bg-line" aria-hidden />
            {list.map((d) => {
              const active = isDisputeActive(d.status);
              const dotClass =
                d.status === 'resolved'
                  ? 'bg-success'
                  : d.status === 'abandoned'
                    ? 'bg-muted/50'
                    : d.status === 'draft_1' || d.status === 'draft_2'
                      ? 'bg-accent'
                      : 'bg-primary';

              return (
                <li key={d.id} className="relative">
                  <span
                    className={cx(
                      'absolute -left-[22px] top-5 grid h-4 w-4 place-items-center rounded-full ring-4 ring-paper',
                      dotClass,
                    )}
                    aria-hidden
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                  <DisputeCard
                    dispute={d}
                    defaultExpanded={active}
                    confirmDelete={confirmDeleteId === d.id}
                    confirmAbandon={confirmAbandonId === d.id}
                    onDelete={() => deleteDispute(d.id)}
                    onAbandon={() => abandonDispute(d.id)}
                    onOpenDispute={() => openDispute(d.id)}
                    onResolve={() => setResolveId(d.id)}
                    onToggleAction={(aid) => toggleAction(d.id, aid)}
                    onUpdateMyVersion={(text) => updateMyVersion(d.id, text)}
                  />
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <NewDisputeSheet open={newOpen} onClose={() => setNewOpen(false)} onCreated={() => setFilter('all')} />
      <ResolveSheet
        dispute={state.disputes.find((d) => d.id === resolveId) ?? null}
        onClose={() => setResolveId(null)}
        onResolved={(fullyClosed) => {
          if (fullyClosed) setBurst(Date.now());
          setFilter('all');
        }}
      />
    </div>
  );
}
