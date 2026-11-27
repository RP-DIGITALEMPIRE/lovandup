import { useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flame,
  Handshake,
  HeartHandshake,
  Lock,
  MapPin,
  MessageSquareQuote,
  PenLine,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button, Card, Flames, FlatAvatarGlyph, FlatDisputeReasonIcon, IconButton } from '../ui';
import {
  DISPUTE_REASON_META_MAP,
  DISPUTE_STATUS_META,
  TENSION_LABELS,
  isDisputeActive,
} from '../../data/fightclub';
import { cx, daysBetween, formatDate } from '../../lib/utils';
import type { Dispute, MemberId } from '../../types';

const LIFECYCLE_STEPS = ['Création 1', 'Création 2', 'Ouverte', 'Résolue'];

interface DisputeCardProps {
  dispute: Dispute;
  defaultExpanded?: boolean;
  confirmDelete?: boolean;
  confirmAbandon?: boolean;
  onDelete: () => void;
  onAbandon: () => void;
  onOpenDispute: () => void;
  onResolve: () => void;
  onToggleAction: (actionId: string) => void;
  onUpdateMyVersion: (text: string) => void;
}

export function DisputeCard({
  dispute: d,
  defaultExpanded,
  confirmDelete,
  confirmAbandon,
  onDelete,
  onAbandon,
  onOpenDispute,
  onResolve,
  onToggleAction,
  onUpdateMyVersion,
}: DisputeCardProps) {
  const { state, me, activeMembers } = useApp();
  const author = state.members[d.createdBy];
  const active = isDisputeActive(d.status);
  const reasonMeta = DISPUTE_REASON_META_MAP[d.reason] ?? {
    id: d.reason,
    label: d.reason,
    subtitle: '',
    hex: '#4E6E8E',
  };

  const [expanded, setExpanded] = useState(defaultExpanded ?? active);
  const [editingMine, setEditingMine] = useState(false);

  const isCreator = me.id === d.createdBy;
  const myVersion = isCreator ? d.description : (d.partnerVersions?.[me.id] ?? '');
  const [myDraft, setMyDraft] = useState(myVersion);

  const otherMembers = activeMembers.filter((m) => m.id !== me.id);
  const partnerNames = otherMembers.map((m) => m.name).join(' & ') || 'ton partenaire';

  const getVersionFor = (memberId: MemberId) =>
    memberId === d.createdBy ? d.description : (d.partnerVersions?.[memberId] ?? '');

  const myNeedsVision = active && !myVersion.trim();
  const myRepair = d.repairsReceived?.[me.id];
  const validatedCount = activeMembers.filter((m) => Boolean(d.repairsReceived?.[m.id])).length;

  const repairDays =
    d.status === 'resolved' && d.resolvedAt ? Math.max(0, daysBetween(d.date, d.resolvedAt)) : null;

  const doneActionsCount = d.actions.filter((a) => a.done).length;

  // Badge contextuel selon le statut et le rôle (créateur vs partenaire)
  const statusBadge = (() => {
    if (d.status === 'draft_1') {
      if (myNeedsVision) {
        return { label: 'À compléter · Ta vision', tone: 'primary' as const, icon: PenLine };
      }
      return { label: `En attente de ${partnerNames}`, tone: 'accent' as const, icon: Clock };
    }
    if (d.status === 'draft_2') {
      return { label: 'Création 2 · 2 visions', tone: 'accent' as const, icon: Users };
    }
    if (d.status === 'open') {
      return {
        label: validatedCount > 0 ? `Ouverte · ${validatedCount}/${activeMembers.length} validé` : 'Tension ouverte',
        tone: 'primary' as const,
        icon: Flame,
      };
    }
    if (d.status === 'resolved') {
      return { label: 'Résolue', tone: 'success' as const, icon: CheckCircle2 };
    }
    return { label: 'Abandonnée', tone: 'muted' as const, icon: Ban };
  })();

  const BadgeIcon = statusBadge.icon;
  const stepIndex = DISPUTE_STATUS_META[d.status]?.stepIndex ?? 0;

  const saveMine = () => {
    if (myDraft.trim().length < 5) return;
    onUpdateMyVersion(myDraft.trim());
    setEditingMine(false);
  };

  return (
    <Card
      padding="none"
      className={cx(
        'overflow-hidden transition-shadow',
        myNeedsVision
          ? 'border-primary/50 shadow-lift'
          : active
            ? 'border-primary/25 shadow-soft'
            : d.status === 'abandoned'
              ? 'border-line bg-surface/75 opacity-90'
              : 'border-line bg-surface/95',
      )}
    >
      {/* En-tête cliquable (résumé compact du backlog) */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="tap flex w-full items-start justify-between gap-2.5 p-3.5 text-left"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-control"
            style={{
              backgroundColor: d.status === 'abandoned' ? 'rgba(100,116,139,0.12)' : `${reasonMeta.hex}18`,
              color: d.status === 'abandoned' ? '#64748B' : reasonMeta.hex,
            }}
          >
            <FlatDisputeReasonIcon id={d.reason} size={18} />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-serif text-[16px] font-semibold leading-snug text-ink">{reasonMeta.label}</p>
              <span
                className={cx(
                  'inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[10px] font-bold',
                  statusBadge.tone === 'primary' && 'bg-primary/12 text-primary',
                  statusBadge.tone === 'accent' && 'bg-accent/25 text-on-accent',
                  statusBadge.tone === 'success' && 'bg-success/15 text-success',
                  statusBadge.tone === 'muted' && 'bg-track text-muted',
                )}
              >
                <BadgeIcon size={10} />
                {statusBadge.label}
              </span>
            </div>

            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted">
              <span>{formatDate(d.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              {d.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-ink">
                    <MapPin size={10} className="text-primary" /> {d.location}
                  </span>
                </>
              )}
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <span>par</span>
                <span
                  className="grid h-3.5 w-3.5 place-items-center rounded-full text-white"
                  style={{ backgroundColor: author.color }}
                >
                  <FlatAvatarGlyph id={author.emoji} size={8} />
                </span>
                <span className="font-semibold text-ink">{author.name}</span>
              </span>
            </p>

            {/* Aperçu discret lorsqu'une tension du backlog est repliée */}
            {!expanded && (
              <div className="mt-2 space-y-1">
                <p className="line-clamp-1 text-xs text-muted">{d.description}</p>
                {d.status === 'resolved' && (d.actions.length > 0 || repairDays !== null) && (
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-muted">
                    {repairDays !== null && (
                      <span className="inline-flex items-center gap-1 text-success">
                        <Clock size={10} /> Réparée en {repairDays === 0 ? 'le jour même' : `${repairDays} j`}
                      </span>
                    )}
                    {d.actions.length > 0 && (
                      <span>
                        {doneActionsCount}/{d.actions.length} action{d.actions.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex items-center gap-1">
            <Flames value={d.tension} size={12} />
            <ChevronDown
              size={15}
              className={cx('text-muted transition-transform duration-200', expanded && 'rotate-180')}
            />
          </div>
          <span className="text-[10px] font-semibold text-muted">{TENSION_LABELS[d.tension - 1]}</span>
        </div>
      </button>

      {/* Détail complet déplié */}
      {expanded && (
        <div className="animate-fade-up space-y-3.5 border-t border-line/80 px-3.5 pb-3.5 pt-3">
          {/* Barre de progression du cycle de vie (4 étapes) ou bandeau Abandonnée */}
          {d.status === 'abandoned' ? (
            <div className="flex items-center gap-2 rounded-control bg-track/70 px-3 py-2 text-xs font-medium text-muted">
              <Ban size={14} className="shrink-0" />
              <span>
                Tension abandonnée{d.abandonedAt ? ` le ${formatDate(d.abandonedAt, { day: 'numeric', month: 'short' })}` : ''} — ce n’était finalement pas une tension.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1">
              {LIFECYCLE_STEPS.map((label, idx) => {
                const done = idx < stepIndex;
                const current = idx === stepIndex;
                return (
                  <div key={label} className="space-y-1">
                    <div
                      className={cx(
                        'h-1.5 w-full rounded-full transition-colors',
                        done
                          ? 'bg-success'
                          : current
                            ? d.status === 'resolved'
                              ? 'bg-success'
                              : 'bg-primary'
                            : 'bg-line',
                      )}
                    />
                    <p
                      className={cx(
                        'truncate text-center text-[9px] font-bold',
                        current ? 'text-ink' : done ? 'text-success' : 'text-muted',
                      )}
                    >
                      {label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Visions croisées : Ma vision (modifiable) + Vision partenaire (lecture seule) */}
          <div className="space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Visions croisées</p>

            {/* 1. MA VISION (modifiable par moi uniquement si active) */}
            {myNeedsVision ? (
              <div className="space-y-2.5 rounded-control border border-primary/40 bg-primary/5 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                    <PenLine size={13} /> À toi de compléter ta vision ({me.name})
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-muted">
                  {author.name} a posé sa vision. Ajoute maintenant ton propre ressenti pour passer à l’étape suivante.
                </p>
                <textarea
                  rows={3}
                  maxLength={600}
                  className="input bg-surface py-2 text-xs leading-relaxed"
                  placeholder="Décris ta version de la situation, ce que tu as ressenti et ton point de vue…"
                  value={myDraft}
                  onChange={(e) => setMyDraft(e.target.value)}
                />
                <Button size="sm" block disabled={myDraft.trim().length < 5} onClick={saveMine}>
                  Valider ma vision
                </Button>
              </div>
            ) : (
              <div
                className="rounded-control border border-line/80 border-l-[3px] bg-paper p-3"
                style={{ borderLeftColor: me.color }}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink">
                    <MessageSquareQuote size={12} style={{ color: me.color }} />
                    Ma vision ({me.name})
                  </span>
                  {active && !editingMine && (
                    <button
                      type="button"
                      onClick={() => {
                        setMyDraft(myVersion);
                        setEditingMine(true);
                      }}
                      className="tap inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted hover:border-primary/40 hover:text-ink"
                    >
                      <PenLine size={10} /> Modifier
                    </button>
                  )}
                </div>

                {editingMine ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      maxLength={600}
                      className="input bg-surface py-2 text-xs leading-relaxed"
                      value={myDraft}
                      onChange={(e) => setMyDraft(e.target.value)}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMine(false);
                          setMyDraft(myVersion);
                        }}
                        className="tap rounded-control px-2.5 py-1 text-xs font-semibold text-muted hover:text-ink"
                      >
                        Annuler
                      </button>
                      <Button size="sm" disabled={myDraft.trim().length < 5} onClick={saveMine}>
                        Enregistrer
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-ink/85">{myVersion}</p>
                )}
              </div>
            )}

            {/* 2. VISION(S) DU / DES PARTENAIRE(S) — STRICTEMENT LECTURE SEULE */}
            {otherMembers.map((partner) => {
              const pVersion = getVersionFor(partner.id);
              return pVersion.trim() ? (
                <div
                  key={partner.id}
                  className="rounded-control border border-line/80 border-l-[3px] bg-paper/75 p-3"
                  style={{ borderLeftColor: partner.color }}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink">
                      <MessageSquareQuote size={12} style={{ color: partner.color }} />
                      Vision de {partner.name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted">
                      <Lock size={10} /> Lecture seule
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-ink/85">{pVersion}</p>
                </div>
              ) : (
                <div
                  key={partner.id}
                  className="flex items-center gap-2.5 rounded-control border border-dashed border-line bg-paper/50 px-3 py-2.5 text-xs text-muted"
                >
                  <Clock size={14} className="shrink-0 text-accent" />
                  <span>
                    En attente de la vision de <b className="text-ink">{partner.name}</b>…
                  </span>
                </div>
              );
            })}
          </div>

          {/* Réparations reçues & état de clôture mutuelle */}
          {(d.status === 'open' || d.status === 'resolved') && validatedCount > 0 && (
            <div className="space-y-2 rounded-control border border-success/25 bg-success/8 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-success">
                  <HeartHandshake size={12} /> Réparations validées ({validatedCount}/{activeMembers.length})
                </p>
              </div>
              <div className="space-y-2">
                {activeMembers.map((m) => {
                  const rep = d.repairsReceived?.[m.id];
                  if (!rep) return null;
                  return (
                    <div key={m.id} className="rounded-control bg-surface/90 p-2.5 text-xs">
                      <p className="flex items-center gap-1.5 font-semibold text-ink">
                        <CheckCircle2 size={12} className="text-success" />
                        {m.name} a validé sa clôture
                      </p>
                      {rep.gestures.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {rep.gestures.map((g) => (
                            <span
                              key={g}
                              className="rounded-pill bg-success/12 px-2 py-0.5 text-[10px] font-bold text-success"
                            >
                              {g}
                            </span>
                          ))}
                        </div>
                      )}
                      {rep.note && <p className="mt-1.5 italic leading-relaxed text-muted">« {rep.note} »</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compromis / Ce qu'on a compris */}
          {d.understanding && (
            <div className="rounded-control border border-success/20 bg-success/10 p-3">
              <p className="eyebrow mb-1 text-[10px] text-success">Ce qu’on a compris</p>
              <p className="font-serif text-sm italic leading-relaxed text-ink">« {d.understanding} »</p>
            </div>
          )}

          {/* Actions concrètes */}
          {d.actions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Actions concrètes ({doneActionsCount}/{d.actions.length})
              </p>
              <ul className="space-y-1">
                {d.actions.map((a) => {
                  const m = state.members[a.assigneeId];
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => onToggleAction(a.id)}
                        className="tap flex w-full items-center gap-2.5 rounded-control px-1.5 py-1 text-left hover:bg-paper"
                        aria-pressed={a.done}
                      >
                        <span
                          className={cx(
                            'grid h-4 w-4 shrink-0 place-items-center rounded border-2 transition-colors',
                            a.done ? 'border-success bg-success text-white' : 'border-line',
                          )}
                        >
                          {a.done && <Check size={10} strokeWidth={3} />}
                        </span>
                        <span className={cx('flex-1 text-xs', a.done && 'text-muted line-through')}>{a.text}</span>
                        <span
                          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold"
                          style={{ color: m.color }}
                        >
                          <FlatAvatarGlyph id={m.emoji} size={11} /> {m.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Pied de carte contextuel selon le statut */}
          {d.status === 'draft_1' && (
            <div className="flex flex-wrap items-center gap-2 border-t border-line/80 pt-3">
              {!myNeedsVision && (
                <Button variant="ghost" size="sm" className="flex-1" icon={<Flame size={14} />} onClick={onOpenDispute}>
                  Ouvrir directement
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className={cx(
                  myNeedsVision ? 'flex-1' : '',
                  confirmAbandon && 'border-primary bg-primary text-white hover:bg-primary',
                )}
                icon={<Ban size={13} />}
                onClick={onAbandon}
              >
                {confirmAbandon ? 'Confirmer l’abandon' : 'Pas une tension'}
              </Button>
              <IconButton
                label={confirmDelete ? 'Confirmer la suppression' : 'Supprimer'}
                size="sm"
                onClick={onDelete}
                className={confirmDelete ? 'border-primary bg-primary text-white' : ''}
              >
                <Trash2 size={13} />
              </IconButton>
            </div>
          )}

          {d.status === 'draft_2' && (
            <div className="space-y-2 border-t border-line/80 pt-3">
              <Button block size="sm" icon={<Flame size={15} />} onClick={onOpenDispute}>
                Ouvrir la tension (les 2 visions sont posées)
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  block
                  className={cx('flex-1', confirmAbandon && 'border-primary bg-primary text-white hover:bg-primary')}
                  icon={<Ban size={13} />}
                  onClick={onAbandon}
                >
                  {confirmAbandon ? 'Confirmer : ce n’était pas une tension' : 'Abandonner (pas une tension)'}
                </Button>
                <IconButton
                  label={confirmDelete ? 'Confirmer la suppression' : 'Supprimer'}
                  size="sm"
                  onClick={onDelete}
                  className={confirmDelete ? 'border-primary bg-primary text-white' : ''}
                >
                  <Trash2 size={13} />
                </IconButton>
              </div>
            </div>
          )}

          {d.status === 'open' && (
            <div className="space-y-2 border-t border-line/80 pt-3">
              <Button
                variant="success"
                size="sm"
                block
                icon={<Handshake size={15} />}
                onClick={onResolve}
              >
                {myRepair ? 'Modifier ma réparation validée' : 'Valider une réparation reçue & clôturer mon côté'}
              </Button>
              {myRepair && validatedCount < activeMembers.length && (
                <p className="text-center text-[11px] font-medium text-muted">
                  Ton côté est validé · la tension se clôturera dès que {partnerNames} aura validé le sien.
                </p>
              )}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  block
                  className={cx('flex-1', confirmAbandon && 'border-primary bg-primary text-white hover:bg-primary')}
                  icon={<Ban size={13} />}
                  onClick={onAbandon}
                >
                  {confirmAbandon ? 'Confirmer l’abandon' : 'Abandonner (pas une tension)'}
                </Button>
                <IconButton
                  label={confirmDelete ? 'Confirmer la suppression' : 'Supprimer'}
                  size="sm"
                  onClick={onDelete}
                  className={confirmDelete ? 'border-primary bg-primary text-white' : ''}
                >
                  <Trash2 size={13} />
                </IconButton>
              </div>
            </div>
          )}

          {d.status === 'resolved' && d.resolvedAt && (
            <div className="flex items-center justify-between gap-2 border-t border-line/80 pt-2.5 text-[11px] font-semibold text-success">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} />
                Résolue le {formatDate(d.resolvedAt, { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
              {repairDays !== null && (
                <span className="rounded-pill bg-success/12 px-2 py-0.5 font-mono text-[10px]">
                  {repairDays === 0 ? 'Jour même' : `${repairDays} j`}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
