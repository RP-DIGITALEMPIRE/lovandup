import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Clock, HeartHandshake, Plus, Trash2 } from 'lucide-react';
import { BottomSheet, Button, Chip, FlatAvatarGlyph, useToast } from '../ui';
import { useApp } from '../../store/AppContext';
import { DISPUTE_REASON_META_MAP, REPAIR_GESTURES } from '../../data/fightclub';
import { cx, todayISO, uid } from '../../lib/utils';
import type { Dispute, DisputeAction, MemberId } from '../../types';

interface ResolveSheetProps {
  dispute: Dispute | null;
  onClose: () => void;
  onResolved: (fullyClosed: boolean) => void;
}

export function ResolveSheet({ dispute, onClose, onResolved }: ResolveSheetProps) {
  const { me, partners, activeMembers, state, update } = useApp();
  const toast = useToast();

  const [gestures, setGestures] = useState<string[]>([]);
  const [repairNote, setRepairNote] = useState('');
  const [understanding, setUnderstanding] = useState('');
  const [actions, setActions] = useState<DisputeAction[]>([]);
  const [newText, setNewText] = useState('');
  const [assignee, setAssignee] = useState<MemberId>(me.id);

  const open = !!dispute;

  useEffect(() => {
    if (!dispute) return;
    const myExisting = dispute.repairsReceived?.[me.id];
    setGestures(myExisting?.gestures ?? []);
    setRepairNote(myExisting?.note ?? '');
    setUnderstanding(dispute.understanding);
    setActions(dispute.actions);
    setNewText('');
    setAssignee(me.id);
  }, [dispute, me.id]);

  const toggleGesture = (g: string) => {
    setGestures((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const addAction = () => {
    if (!newText.trim()) return;
    setActions((a) => [...a, { id: uid(), text: newText.trim(), assigneeId: assignee, done: true }]);
    setNewText('');
  };

  const partnerLabel = partners.map((p) => p.name).join(' & ') || 'ton partenaire';
  const hasRepairProof = gestures.length > 0 || repairNote.trim().length >= 5;

  const othersValidated = dispute
    ? activeMembers
        .filter((m) => m.id !== me.id)
        .every((m) => Boolean(dispute.repairsReceived?.[m.id]))
    : false;

  const willFullyClose = activeMembers.length <= 1 || othersValidated;

  const submitMyClosure = () => {
    if (!dispute || !hasRepairProof) return;
    const today = todayISO();
    const nextRepairs = {
      ...(dispute.repairsReceived ?? {}),
      [me.id]: {
        gestures,
        note: repairNote.trim(),
        validatedAt: today,
      },
    };

    const allValidated = activeMembers.every((m) => Boolean(nextRepairs[m.id]));

    update((s) => ({
      ...s,
      disputes: s.disputes.map((d) =>
        d.id === dispute.id
          ? {
              ...d,
              repairsReceived: nextRepairs,
              understanding: understanding.trim(),
              actions,
              status: allValidated ? 'resolved' : 'open',
              resolvedAt: allValidated ? today : d.resolvedAt,
            }
          : d,
      ),
    }));

    if (allValidated) {
      toast('Réparations validées par vous deux — tension clôturée !', 'success');
    } else {
      toast(`Ton côté est validé — en attente de la validation de ${partnerLabel}.`, 'success');
    }
    onResolved(allValidated);
    onClose();
  };

  const reasonLabel = dispute ? DISPUTE_REASON_META_MAP[dispute.reason]?.label ?? dispute.reason : '';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Réparation & clôture"
      subtitle={dispute ? `${reasonLabel}${dispute.location ? ` · ${dispute.location}` : ''}` : ''}
      footer={
        <Button
          variant="success"
          block
          disabled={!hasRepairProof}
          onClick={submitMyClosure}
          icon={<CheckCircle2 size={17} />}
        >
          {willFullyClose
            ? 'Valider & Clôturer la tension'
            : `Valider mon côté (en attente de ${partnerLabel})`}
        </Button>
      }
    >
      <div className="space-y-5">
        {/* État des validations mutuelles */}
        <div className="space-y-2 rounded-card border border-line bg-paper p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Validation mutuelle pour clôturer
          </p>
          <div className="grid grid-cols-2 gap-2">
            {activeMembers.map((m) => {
              const validated = Boolean(dispute?.repairsReceived?.[m.id]);
              return (
                <div
                  key={m.id}
                  className={cx(
                    'flex items-center gap-2 rounded-control border px-2.5 py-2 text-xs',
                    validated ? 'border-success/30 bg-success/10 text-success' : 'border-line bg-surface text-muted',
                  )}
                >
                  <span
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-white"
                    style={{ backgroundColor: m.color }}
                  >
                    <FlatAvatarGlyph id={m.emoji} size={11} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{m.name}</p>
                    <p className="flex items-center gap-1 text-[10px] font-bold">
                      {validated ? (
                        <>
                          <Check size={10} strokeWidth={3} /> Validé
                        </>
                      ) : (
                        <>
                          <Clock size={10} /> {m.id === me.id ? 'À renseigner' : 'En attente'}
                        </>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gestes de réparation reçus */}
        <div className="space-y-2">
          <span className="label mb-0 flex items-center gap-1.5">
            <HeartHandshake size={13} className="text-success" />
            Geste(s) de réparation reçu(s) de {partnerLabel}
          </span>
          <p className="text-xs text-muted">
            Une tension ne peut se clôturer que lorsqu’une vraie action de réparation a eu lieu.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {REPAIR_GESTURES.map((g) => (
              <Chip key={g} active={gestures.includes(g)} onClick={() => toggleGesture(g)} className="px-3 py-1.5 text-xs">
                {gestures.includes(g) && <Check size={12} strokeWidth={3} />} {g}
              </Chip>
            ))}
          </div>
        </div>

        {/* Ce que le partenaire a fait pour arranger la situation */}
        <div>
          <label className="label" htmlFor="repair-note">
            Ce que {partnerLabel} a fait pour arranger la situation
          </label>
          <textarea
            id="repair-note"
            rows={3}
            className="input resize-none text-sm leading-relaxed"
            placeholder={`Ex : ${partnerLabel} m’a pris dans ses bras, s’est excusé(e) sincèrement et a proposé une solution pour la prochaine fois…`}
            value={repairNote}
            maxLength={400}
            onChange={(e) => setRepairNote(e.target.value)}
          />
          {!hasRepairProof && (
            <p className="mt-1 text-[11px] text-muted">
              Sélectionne au moins un geste de réparation ou décris en quelques mots ce qui a arrangé la situation.
            </p>
          )}
        </div>

        {/* Compromis partagé (optionnel) */}
        <div>
          <label className="label" htmlFor="understanding">
            Ce qu’on a compris ensemble (optionnel)
          </label>
          <textarea
            id="understanding"
            rows={2}
            className="input resize-none text-sm"
            placeholder="Ex : On se prévient dès que la journée déborde pour éviter le malentendu…"
            value={understanding}
            maxLength={400}
            onChange={(e) => setUnderstanding(e.target.value)}
          />
        </div>

        {/* Actions concrètes (optionnel) */}
        <div>
          <span className="label">Actions concrètes pour la suite (optionnel)</span>
          {actions.length > 0 && (
            <ul className="mb-2.5 space-y-1.5">
              {actions.map((a) => {
                const m = state.members[a.assigneeId];
                return (
                  <li
                    key={a.id}
                    className="flex items-center gap-2 rounded-control border border-line bg-surface px-3 py-2"
                  >
                    <button
                      type="button"
                      aria-label={a.done ? 'Décocher' : 'Cocher'}
                      onClick={() =>
                        setActions((list) => list.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)))
                      }
                      className={cx(
                        'tap grid h-5 w-5 shrink-0 place-items-center rounded border-2',
                        a.done ? 'border-success bg-success text-white' : 'border-line',
                      )}
                    >
                      {a.done && <Check size={12} strokeWidth={3} />}
                    </button>
                    <span className="flex-1 text-xs">{a.text}</span>
                    <span style={{ color: m.color }}>
                      <FlatAvatarGlyph id={m.emoji} size={13} />
                    </span>
                    <button
                      type="button"
                      aria-label="Supprimer l'action"
                      onClick={() => setActions((list) => list.filter((x) => x.id !== a.id))}
                      className="tap p-1 text-muted"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-2 rounded-control border border-dashed border-line p-2.5">
            <input
              className="input py-2 text-xs"
              placeholder="Ex : Point organisation chaque dimanche soir"
              value={newText}
              maxLength={120}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addAction();
                }
              }}
            />
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-muted">Pour</span>
              <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
                {activeMembers.map((m) => (
                  <Chip
                    key={m.id}
                    active={assignee === m.id}
                    activeColor={m.color}
                    onClick={() => setAssignee(m.id)}
                    className="px-2.5 py-1 text-[11px]"
                  >
                    <FlatAvatarGlyph id={m.emoji} size={11} /> {m.name}
                  </Chip>
                ))}
              </div>
              <Button
                size="sm"
                className="h-8 w-8 shrink-0 px-0"
                disabled={!newText.trim()}
                onClick={addAction}
                icon={<Plus size={15} />}
                aria-label="Ajouter l'action"
              />
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
