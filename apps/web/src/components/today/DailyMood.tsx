import { useEffect, useState } from 'react';
import { Check, Pencil, Sparkles } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button, Card, SectionHeader, useToast } from '../ui';
import { MoodChart } from './MoodChart';
import {
  CognitiveMindMark,
  EmotionLogo,
  MoodSectionMark,
  NeedLogo,
  NeedSectionMark,
  RelationalRingsMark,
  SomaticBatteryMark,
  StylishAxisSlider,
} from './AxisVisuals';
import {
  COGNITIVE_LEVELS,
  EMOTIONAL_OPTIONS,
  INTENTIONAL_NEEDS,
  RELATIONAL_LEVELS,
  SOMATIC_LEVELS,
  computeScoresFromCheckin,
  getCognitiveOption,
  getEmotionalOption,
  getNeedOption,
  getRelationalLabel,
  getSomaticLabel,
  normalizeCognitiveLevel,
} from '../../data/moodAxes';
import { cx, todayISO } from '../../lib/utils';
import type {
  CognitiveLevel,
  EmotionalColor,
  IntentionalNeed,
  MoodCheckin,
  RelationalLevel,
  SomaticLevel,
} from '../../types';

const sixScaleColor = (v: number) => (v <= 2 ? '#C85A4B' : v <= 4 ? '#D98C4A' : '#5B8A72');

export function DailyMood() {
  const { state, me, update } = useApp();
  const toast = useToast();
  const today = todayISO();
  const myEntry = state.moods.find((m) => m.date === today && m.memberId === me.id);

  const [editing, setEditing] = useState(!myEntry?.checkin);
  const [somatic, setSomatic] = useState<SomaticLevel>(myEntry?.checkin?.somatic ?? 4);
  const [cognitive, setCognitive] = useState<CognitiveLevel>(
    myEntry?.checkin ? normalizeCognitiveLevel(myEntry.checkin.cognitive) : 4,
  );
  const [emotional, setEmotional] = useState<EmotionalColor | null>(myEntry?.checkin?.emotional ?? null);
  const [relational, setRelational] = useState<RelationalLevel>(myEntry?.checkin?.relational ?? 5);
  const [need, setNeed] = useState<IntentionalNeed | null>(myEntry?.checkin?.need ?? null);

  const hasVoted = !!myEntry?.checkin;

  useEffect(() => {
    if (!myEntry?.checkin) {
      setEditing(true);
      setSomatic(4);
      setCognitive(4);
      setEmotional(null);
      setRelational(5);
      setNeed(null);
    }
  }, [myEntry]);

  const startEditing = () => {
    if (myEntry?.checkin) {
      setSomatic(myEntry.checkin.somatic);
      setCognitive(normalizeCognitiveLevel(myEntry.checkin.cognitive));
      setEmotional(myEntry.checkin.emotional);
      setRelational(myEntry.checkin.relational);
      setNeed(myEntry.checkin.need);
    }
    setEditing(true);
  };

  const completedCount = 3 + (emotional ? 1 : 0) + (need ? 1 : 0);
  const allComplete = emotional !== null && need !== null;

  const submit = () => {
    if (!emotional || !need) {
      toast('Choisis ton humeur intérieure et ton besoin prioritaire.', 'warning');
      return;
    }

    const checkin: MoodCheckin = { somatic, cognitive, emotional, relational, need };
    const { personal, relation, tag } = computeScoresFromCheckin(checkin);

    update((s) => ({
      ...s,
      moods: [
        ...s.moods.filter((m) => !(m.date === today && m.memberId === me.id)),
        { date: today, memberId: me.id, personal, relation, tag, checkin },
      ],
    }));
    setEditing(false);
    toast(hasVoted ? 'Pouls du jour mis à jour' : 'Pouls du jour enregistré', 'success');
  };

  return (
    <section className="space-y-4">
      <SectionHeader
        eyebrow="Pouls du jour · 5 axes"
        title="Ton état du moment"
        right={
          editing ? (
            <span
              className={cx(
                'inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-[11px] font-bold tabular-nums transition-colors',
                allComplete ? 'bg-success/15 text-success' : 'bg-primary/10 text-primary',
              )}
            >
              {allComplete && <Check size={12} />}
              {completedCount}/5
            </span>
          ) : (
            <button
              type="button"
              onClick={startEditing}
              className="tap inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink hover:border-primary/40"
            >
              <Pencil size={12} /> Modifier
            </button>
          )
        }
      />

      {editing ? (
        <Card padding="none" className="divide-y divide-line overflow-hidden">
          {/* ── 1. AXE SOMATIQUE : Slider stylisé 6 plots (sans neutre central) ── */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <SomaticBatteryMark level={somatic} size={28} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">1 · Corps &amp; Énergie</p>
                  <p className="text-sm font-semibold leading-snug text-ink">Comment est ta batterie physique ?</p>
                </div>
              </div>
              <span
                className="shrink-0 rounded-pill px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums"
                style={{ background: sixScaleColor(somatic) }}
              >
                {somatic}/6 · {getSomaticLabel(somatic)}
              </span>
            </div>

            <StylishAxisSlider
              min={1}
              max={6}
              value={somatic}
              onChange={(v) => setSomatic(v as SomaticLevel)}
              accentColor={sixScaleColor(somatic)}
              ariaLabel="Batterie physique de 1 à 6"
              stops={SOMATIC_LEVELS.map((l) => ({ value: l.value, label: l.short }))}
              minLabel="Épuisé"
              maxLabel="Plein d’énergie"
            />
          </div>

          {/* ── 2. AXE COGNITIF : Slider stylisé 6 plots (sans neutre central) ── */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CognitiveMindMark load={cognitive} size={28} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">2 · Bande passante mentale</p>
                  <p className="text-sm font-semibold leading-snug text-ink">Combien d’espace libre dans ta tête ?</p>
                  <p className="text-[11px] text-muted">{getCognitiveOption(cognitive).hint}</p>
                </div>
              </div>
              <span
                className="shrink-0 rounded-pill px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums"
                style={{ background: sixScaleColor(cognitive) }}
              >
                {cognitive}/6 · {getCognitiveOption(cognitive).label}
              </span>
            </div>

            <StylishAxisSlider
              min={1}
              max={6}
              value={cognitive}
              onChange={(v) => setCognitive(v as CognitiveLevel)}
              accentColor={sixScaleColor(cognitive)}
              ariaLabel="Bande passante mentale de 1 à 6"
              stops={COGNITIVE_LEVELS.map((c) => ({ value: c.value, label: c.short }))}
              minLabel="Saturé"
              maxLabel="Léger"
            />
          </div>

          {/* ── 3. AXE ÉMOTIONNEL : Spectre Gauche (4 en baisse) · Milieu (neutre) · Droite (4 positives) ── */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <MoodSectionMark size={28} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">3 · Humeur intérieure</p>
                  <p className="text-sm font-semibold leading-snug text-ink">Quelle humeur traverse ta journée ?</p>
                </div>
              </div>
              {emotional && (
                <span
                  className="shrink-0 rounded-pill px-2.5 py-0.5 text-[11px] font-bold text-white"
                  style={{ background: getEmotionalOption(emotional).swatch }}
                >
                  {getEmotionalOption(emotional).short}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {/* Colonne gauche : humeurs en baisse / en tension (4) */}
              <div className="space-y-1.5">
                <p className="text-center text-[9px] font-bold uppercase tracking-wider text-muted">En baisse</p>
                {EMOTIONAL_OPTIONS.filter((o) => o.polarity === 'negative').map((opt) => {
                  const active = emotional === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setEmotional(opt.id)}
                      className={cx(
                        'tap flex w-full flex-col items-center gap-1 rounded-control border px-1.5 py-2 text-center transition-all',
                        active
                          ? 'border-transparent text-white shadow-lift'
                          : 'border-line bg-paper/60 text-ink hover:border-primary/40',
                      )}
                      style={active ? { background: opt.swatch } : undefined}
                    >
                      <span
                        className="grid h-7 w-7 place-items-center rounded-control"
                        style={{
                          background: active ? 'rgba(255,255,255,0.2)' : `color-mix(in srgb, ${opt.swatch} 15%, transparent)`,
                          color: active ? '#FFFFFF' : opt.swatch,
                        }}
                      >
                        <EmotionLogo id={opt.id} size={17} active={active} />
                      </span>
                      <span className="text-[11px] font-bold leading-tight">{opt.short}</span>
                    </button>
                  );
                })}
              </div>

              {/* Colonne centrale : Neutre / Calme plat */}
              <div className="flex flex-col space-y-1.5">
                <p className="text-center text-[9px] font-bold uppercase tracking-wider text-muted">Neutre</p>
                <div className="flex flex-1 items-center">
                  {EMOTIONAL_OPTIONS.filter((o) => o.polarity === 'neutral').map((opt) => {
                    const active = emotional === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setEmotional(opt.id)}
                        className={cx(
                          'tap flex w-full flex-col items-center justify-center gap-1.5 rounded-control border px-2 py-5 text-center transition-all',
                          active
                            ? 'border-transparent text-white shadow-lift'
                            : 'border-line bg-paper/60 text-ink hover:border-primary/40',
                        )}
                        style={active ? { background: opt.swatch } : undefined}
                      >
                        <span
                          className="grid h-8 w-8 place-items-center rounded-control"
                          style={{
                            background: active ? 'rgba(255,255,255,0.2)' : `color-mix(in srgb, ${opt.swatch} 15%, transparent)`,
                            color: active ? '#FFFFFF' : opt.swatch,
                          }}
                        >
                          <EmotionLogo id={opt.id} size={20} active={active} />
                        </span>
                        <span className="text-[11px] font-bold leading-tight">{opt.short}</span>
                        <span className={cx('text-[9px] leading-tight', active ? 'text-white/80' : 'text-muted')}>
                          Calme plat
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Colonne droite : humeurs positives (4) */}
              <div className="space-y-1.5">
                <p className="text-center text-[9px] font-bold uppercase tracking-wider text-muted">Positives</p>
                {EMOTIONAL_OPTIONS.filter((o) => o.polarity === 'positive').map((opt) => {
                  const active = emotional === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setEmotional(opt.id)}
                      className={cx(
                        'tap flex w-full flex-col items-center gap-1 rounded-control border px-1.5 py-2 text-center transition-all',
                        active
                          ? 'border-transparent text-white shadow-lift'
                          : 'border-line bg-paper/60 text-ink hover:border-primary/40',
                      )}
                      style={active ? { background: opt.swatch } : undefined}
                    >
                      <span
                        className="grid h-7 w-7 place-items-center rounded-control"
                        style={{
                          background: active ? 'rgba(255,255,255,0.2)' : `color-mix(in srgb, ${opt.swatch} 15%, transparent)`,
                          color: active ? '#FFFFFF' : opt.swatch,
                        }}
                      >
                        <EmotionLogo id={opt.id} size={17} active={active} />
                      </span>
                      <span className="text-[11px] font-bold leading-tight">{opt.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Définition contextuelle de l'humeur sélectionnée */}
            {emotional && (
              <div
                className="animate-fade-up rounded-control border px-3 py-2 text-xs leading-relaxed"
                style={{
                  borderColor: `color-mix(in srgb, ${getEmotionalOption(emotional).swatch} 30%, transparent)`,
                  background: `color-mix(in srgb, ${getEmotionalOption(emotional).swatch} 9%, transparent)`,
                }}
              >
                <span className="font-bold text-ink">{getEmotionalOption(emotional).label}</span>
                <span className="text-muted"> — {getEmotionalOption(emotional).description}</span>
              </div>
            )}
          </div>

          {/* ── 4. AXE RELATIONNEL : Slider stylisé 6 plots (sans neutre central) ── */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <RelationalRingsMark level={relational} size={28} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">4 · Notre lien</p>
                  <p className="text-sm font-semibold leading-snug text-ink">Comment ressens-tu notre connexion ?</p>
                </div>
              </div>
              <span
                className="shrink-0 rounded-pill px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums"
                style={{ background: sixScaleColor(relational) }}
              >
                {relational}/6 · {getRelationalLabel(relational).split(' / ')[0]}
              </span>
            </div>

            <StylishAxisSlider
              min={1}
              max={6}
              value={relational}
              onChange={(v) => setRelational(v as RelationalLevel)}
              accentColor={sixScaleColor(relational)}
              ariaLabel="Connexion relationnelle de 1 à 6"
              stops={RELATIONAL_LEVELS.map((l) => ({ value: l.value, label: l.short }))}
              minLabel="Distant / Tendu"
              maxLabel="Fusionnel / Aligné"
            />
          </div>

          {/* ── 5. AXE INTENTIONNEL : Cartes design avec logos d'envies ── */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <NeedSectionMark size={28} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">5 · Besoin prioritaire</p>
                  <p className="text-sm font-semibold leading-snug text-ink">De quoi as-tu le plus besoin là, maintenant ?</p>
                </div>
              </div>
              {need && (
                <span
                  className="shrink-0 rounded-pill px-2.5 py-0.5 text-[11px] font-bold text-white"
                  style={{ background: getNeedOption(need).swatch }}
                >
                  {getNeedOption(need).short}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {INTENTIONAL_NEEDS.map((opt, idx) => {
                const active = need === opt.id;
                const spanFull = idx === INTENTIONAL_NEEDS.length - 1;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setNeed(opt.id)}
                    className={cx(
                      'tap flex items-center gap-2.5 rounded-control border p-2.5 text-left transition-all',
                      spanFull && 'col-span-2',
                      active
                        ? 'border-success bg-success text-white shadow-lift'
                        : 'border-line bg-paper/60 text-ink hover:border-success/50',
                    )}
                  >
                    <span
                      className={cx(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-control',
                        active ? 'bg-white/20 text-white' : 'bg-success/12 text-success',
                      )}
                    >
                      <NeedLogo id={opt.id} size={20} active={active} />
                    </span>
                    <span className="min-w-0 flex-1 text-xs font-bold leading-snug">{opt.label}</span>
                    {active && <Check size={14} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Validation finale ── */}
          <div className="flex items-center gap-2 bg-paper/60 p-4">
            {hasVoted && (
              <Button variant="ghost" className="shrink-0 whitespace-nowrap" onClick={() => setEditing(false)}>
                Annuler
              </Button>
            )}
            <Button
              variant={allComplete ? 'success' : 'primary'}
              className="flex-1 whitespace-nowrap"
              disabled={!allComplete}
              onClick={submit}
              icon={<Sparkles size={16} />}
            >
              {allComplete
                ? hasVoted
                  ? 'Mettre à jour'
                  : 'Valider mon pouls'
                : 'Choisir humeur & besoin'}
            </Button>
          </div>
        </Card>
      ) : myEntry?.checkin ? (
        /* Vignette validée : récapitulatif ordonné 1 → 5 avec les mêmes intitulés */
        (() => {
          const c = myEntry.checkin;
          const cogLvl = normalizeCognitiveLevel(c.cognitive);
          const emo = getEmotionalOption(c.emotional);
          const cog = getCognitiveOption(cogLvl);
          const needMeta = getNeedOption(c.need);
          const somColor = sixScaleColor(c.somatic);
          const cogColor = sixScaleColor(cogLvl);
          const relColor = sixScaleColor(c.relational);
          const relShort = getRelationalLabel(c.relational).split(' / ')[0];

          return (
            <Card padding="none" className="animate-fade-up divide-y divide-line overflow-hidden">
              {/* En-tête compacte */}
              <div className="flex items-center justify-between gap-2 bg-paper/70 px-4 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Pouls du jour · Enregistré</p>
                <span className="inline-flex items-center gap-1 rounded-pill bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success tabular-nums">
                  <Check size={11} /> 5/5
                </span>
              </div>

              {/* 1 · Corps & Énergie */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-paper">
                    <SomaticBatteryMark level={c.somatic} size={22} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">1 · Corps &amp; Énergie</p>
                    <p className="truncate text-sm font-semibold text-ink">{getSomaticLabel(c.somatic)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-serif text-sm font-bold leading-none tabular-nums" style={{ color: somColor }}>
                    {c.somatic}/6
                  </span>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-track">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(c.somatic / 6) * 100}%`, background: somColor }}
                    />
                  </div>
                </div>
              </div>

              {/* 2 · Bande passante mentale */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-paper">
                    <CognitiveMindMark load={cogLvl} size={22} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">2 · Bande passante mentale</p>
                    <p className="truncate text-sm font-semibold text-ink">{cog.label}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-serif text-sm font-bold leading-none tabular-nums" style={{ color: cogColor }}>
                    {cogLvl}/6
                  </span>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-track">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(cogLvl / 6) * 100}%`, background: cogColor }}
                    />
                  </div>
                </div>
              </div>

              {/* 3 · Humeur intérieure (icône & titre identiques à la rubrique + choix à droite) */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-paper">
                    <MoodSectionMark size={22} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">3 · Humeur intérieure</p>
                    <p className="truncate text-sm font-semibold text-ink">{emo.label}</p>
                  </div>
                </div>
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-pill px-2.5 py-1 text-[11px] font-bold text-white"
                  style={{ background: emo.swatch }}
                >
                  <EmotionLogo id={c.emotional} size={13} active />
                  {emo.short}
                </span>
              </div>

              {/* 4 · Notre lien */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-paper">
                    <RelationalRingsMark level={c.relational} size={22} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">4 · Notre lien</p>
                    <p className="truncate text-sm font-semibold text-ink">{relShort}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-serif text-sm font-bold leading-none tabular-nums" style={{ color: relColor }}>
                    {c.relational}/6
                  </span>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-track">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(c.relational / 6) * 100}%`, background: relColor }}
                    />
                  </div>
                </div>
              </div>

              {/* 5 · Besoin prioritaire (icône & titre identiques à la rubrique + choix à droite) */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-paper">
                    <NeedSectionMark size={22} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">5 · Besoin prioritaire</p>
                    <p className="truncate text-sm font-semibold text-ink">{needMeta.label}</p>
                  </div>
                </div>
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-pill px-2.5 py-1 text-[11px] font-bold text-white"
                  style={{ background: needMeta.swatch }}
                >
                  <NeedLogo id={c.need} size={13} active />
                  {needMeta.short}
                </span>
              </div>
            </Card>
          );
        })()
      ) : null}

      <MoodChart
        moods={state.moods.filter((m) => m.memberId === me.id)}
        members={[me]}
        meId={me.id}
        hidePartnersToday={false}
      />
    </section>
  );
}
