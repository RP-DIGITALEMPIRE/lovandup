import { useEffect, useState } from 'react';
import { Lightbulb, MapPin, MessageSquareQuote, ShieldCheck } from 'lucide-react';
import { BottomSheet, Button, Flames, FlatAvatarGlyph, FlatDisputeReasonIcon, useToast } from '../ui';
import { useApp } from '../../store/AppContext';
import {
  ABSOLUTE_WORDS,
  DISPUTE_LOCATION_PRESETS,
  DISPUTE_REASONS,
  TENSION_LABELS,
} from '../../data/fightclub';
import { cx, todayISO, uid } from '../../lib/utils';
import type { DisputeReason } from '../../types';

interface NewDisputeSheetProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const VERSION_STARTERS = [
  'Ce qui s’est passé : ',
  'Ce que j’ai ressenti : ',
  'Ce dont j’aurais eu besoin : ',
];

export function NewDisputeSheet({ open, onClose, onCreated }: NewDisputeSheetProps) {
  const { me, partners, update } = useApp();
  const toast = useToast();
  const [date, setDate] = useState(todayISO());
  const [location, setLocation] = useState('');
  const [reason, setReason] = useState<DisputeReason | null>(null);
  const [tension, setTension] = useState(2);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate(todayISO());
    setLocation('');
    setReason(null);
    setTension(2);
    setDescription('');
  }, [open]);

  const hasAbsolute = ABSOLUTE_WORDS.test(description);
  const valid = !!reason && description.trim().length >= 5;
  const partnerNames = partners.map((p) => p.name).join(' & ');

  const appendStarter = (starter: string) => {
    setDescription((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return starter;
      return `${prev}${prev.endsWith('\n') ? '' : '\n'}${starter}`;
    });
  };

  const save = () => {
    if (!reason) return;
    const initialStatus = partners.length > 0 ? 'draft_1' : 'open';
    update((s) => ({
      ...s,
      disputes: [
        ...s.disputes,
        {
          id: uid(),
          date,
          location: location.trim() || undefined,
          reason,
          tension,
          description: description.trim(),
          createdBy: me.id,
          status: initialStatus,
          understanding: '',
          actions: [],
        },
      ],
    }));
    toast(
      partners.length > 0
        ? `Tension créée — en attente de la vision de ${partnerNames}.`
        : 'Tension ouverte — prenez le temps d’en parler calmement.',
      'success',
    );
    onCreated();
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Déclarer une tension"
      subtitle="Pose ta version calmement : ton partenaire pourra ensuite ajouter la sienne."
      footer={
        <Button block disabled={!valid} onClick={save}>
          {partners.length > 0 ? `Valider et inviter ${partnerNames}` : 'Ouvrir la tension'}
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Attribution automatique de l'utilisateur créateur */}
        <div className="flex items-center justify-between gap-3 rounded-control border border-line bg-paper px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white shadow-sm"
              style={{ backgroundColor: me.color }}
            >
              <FlatAvatarGlyph id={me.emoji} size={15} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Ouverte par</p>
              <p className="truncate text-sm font-semibold text-ink">{me.name}</p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
            <ShieldCheck size={11} /> Automatique
          </span>
        </div>

        {/* Motifs éditoriaux design en grille 2 colonnes */}
        <div>
          <span className="label">Motif de la tension</span>
          <div className="grid grid-cols-2 gap-2">
            {DISPUTE_REASONS.map((r) => {
              const active = reason === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setReason(r.id)}
                  className={cx(
                    'tap flex items-start gap-2.5 rounded-card border p-2.5 text-left transition-all',
                    active ? 'text-white shadow-lift' : 'border-line bg-surface text-ink hover:border-primary/40',
                  )}
                  style={active ? { backgroundColor: r.hex, borderColor: r.hex } : undefined}
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-control"
                    style={{
                      backgroundColor: active ? 'rgba(255,255,255,0.2)' : `${r.hex}18`,
                      color: active ? '#ffffff' : r.hex,
                    }}
                  >
                    <FlatDisputeReasonIcon id={r.id} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold leading-snug">{r.label}</p>
                    <p className={cx('truncate text-[10px] leading-snug', active ? 'text-white/80' : 'text-muted')}>
                      {r.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date & Lieu de la dispute */}
        <div className="space-y-3 rounded-card border border-line bg-paper/70 p-3.5">
          <div>
            <label className="label mb-1" htmlFor="d-date">
              Date
            </label>
            <input
              id="d-date"
              type="date"
              className="input bg-surface py-2 text-sm"
              value={date}
              max={todayISO()}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="label mb-0 flex items-center gap-1.5" htmlFor="d-location">
              <MapPin size={12} className="text-primary" />
              Lieu de la dispute (optionnel)
            </label>
            <input
              id="d-location"
              className="input bg-surface py-2 text-xs"
              placeholder="Ex : À la maison, au restaurant, en voiture…"
              maxLength={60}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5">
              {DISPUTE_LOCATION_PRESETS.map((preset) => {
                const active = location.trim().toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLocation(active ? '' : preset)}
                    className={cx(
                      'tap rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary text-white'
                        : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink',
                    )}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <span className="label">Niveau de tension</span>
          <div className="flex items-center justify-between rounded-card border border-line bg-surface px-2 py-1">
            <Flames value={tension} onChange={setTension} size={28} />
            <span className="pr-2 text-sm font-semibold text-primary">{TENSION_LABELS[tension - 1]}</span>
          </div>
        </div>

        {/* Description : ma version de la tension */}
        <div className="space-y-2">
          <label className="label mb-0 flex items-center gap-1.5" htmlFor="d-desc">
            <MessageSquareQuote size={13} className="text-primary" />
            Ta version de la tension ({me.name})
          </label>
          <p className="text-xs leading-relaxed text-muted">
            Décris librement ce que tu as vécu et ressenti. Une fois validée, la tension passera en attente de la vision de{' '}
            {partnerNames || 'ton partenaire'}.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {VERSION_STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => appendStarter(starter)}
                className="tap rounded-pill border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold text-muted hover:border-primary/40 hover:text-ink"
              >
                + {starter.replace(' : ', '')}
              </button>
            ))}
          </div>

          <textarea
            id="d-desc"
            rows={4}
            className="input resize-none text-sm leading-relaxed"
            placeholder="Ex : Ce soir j’ai eu l’impression qu’on ne s’était pas compris sur… J’ai ressenti de la frustration et j’aurais aimé qu’on prenne 5 minutes pour en parler."
            value={description}
            maxLength={600}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Tu pourras toujours modifier ta version, jamais celle de ton partenaire.</span>
            <span className="shrink-0 font-mono tabular-nums">{description.length}/600</span>
          </div>

          {hasAbsolute && (
            <p className="flex items-start gap-2 rounded-control bg-accent/20 px-3 py-2 text-xs font-medium text-on-accent">
              <Lightbulb size={14} className="mt-0.5 shrink-0" />
              <span>« Toujours » et « jamais » enveniment souvent les échanges. Essaie un fait précis et daté.</span>
            </p>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
