import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { CognitiveLevel, EmotionalColor, IntentionalNeed, Member, MemberId, MoodCheckin, MoodEntry } from '../../types';
import { Card, Segmented } from '../ui';
import { EmotionLogo, NeedLogo } from './AxisVisuals';
import {
  getCognitiveOption,
  getEmotionalOption,
  getNeedOption,
  getRelationalLabel,
  getSomaticLabel,
  normalizeCognitiveLevel,
} from '../../data/moodAxes';
import { addDays, clamp, cx, daysBetween, formatDate, todayISO } from '../../lib/utils';

type Range = '7' | '30' | '365';
type AxisFilter = 'all' | 'somatic' | 'cognitive' | 'relational';

const SVG_W = 320;
const SVG_H = 140;
const PAD_T = 12;
const PAD_B = 12;
const innerH = SVG_H - PAD_T - PAD_B;

const AXIS_META: {
  id: Exclude<AxisFilter, 'all'>;
  label: string;
  color: string;
}[] = [
  { id: 'somatic', label: 'Corps', color: '#C8765A' },
  { id: 'cognitive', label: 'Tête', color: '#4E6E8E' },
  { id: 'relational', label: 'Lien', color: '#2C4A3E' },
];

interface NormalizedEntry {
  date: string;
  somatic: number; // 1..6
  cognitiveLevel: number; // 1..6
  cognitive: CognitiveLevel;
  emotional: EmotionalColor;
  relational: number; // 1..6
  need: IntentionalNeed;
  rawCheckin?: MoodCheckin;
}

interface AxisPoint {
  slot: number;
  x: number;
  y: number;
  v: number;
}

interface SlotDetail {
  slot: number;
  xPct: number;
  xSvg: number;
  dateLabel: string;
  somatic: number;
  cognitiveLevel: number;
  relational: number;
  cognitive?: CognitiveLevel;
  emotional?: EmotionalColor;
  need?: IntentionalNeed;
  isAverage?: boolean;
}

/** Normalise une entrée (format 5 axes ou historique legacy /20) sur l'échelle uniforme 1..6. */
function normalizeEntry(e: MoodEntry): NormalizedEntry {
  if (e.checkin) {
    const cogLvl = normalizeCognitiveLevel(e.checkin.cognitive);
    return {
      date: e.date,
      somatic: clamp(e.checkin.somatic, 1, 6),
      cognitiveLevel: cogLvl,
      cognitive: cogLvl,
      emotional: e.checkin.emotional,
      relational: clamp(e.checkin.relational, 1, 6),
      need: e.checkin.need,
      rawCheckin: e.checkin,
    };
  }
  const somatic = clamp(Math.round((e.personal / 20) * 6), 1, 6);
  const relational = clamp(Math.round((e.relation / 20) * 6), 1, 6);
  const cognitive = clamp(Math.round((e.personal / 20) * 6), 1, 6) as CognitiveLevel;
  const emotional: EmotionalColor =
    e.tag === 'Tendu' ? 'stresse' : e.tag === 'Fatigué' ? 'neutre' : 'serein';
  const need: IntentionalNeed =
    e.tag === 'Tendu' ? 'calme' : e.tag === 'Fatigué' ? 'reconfort' : 'savoure';

  return {
    date: e.date,
    somatic,
    cognitiveLevel: cognitive,
    cognitive,
    emotional,
    relational,
    need,
  };
}

function smoothPath(pts: AxisPoint[]) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  const clampY = (y: number) => Math.min(PAD_T + innerH, Math.max(PAD_T, y));
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = clampY(p2.y - (p3.y - p1.y) / 6);
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

interface MoodChartProps {
  moods: MoodEntry[];
  members: Member[];
  meId: MemberId;
  hidePartnersToday: boolean;
}

export function MoodChart({ moods, meId }: MoodChartProps) {
  const [range, setRange] = useState<Range>('7');
  const [axisFilter, setAxisFilter] = useState<AxisFilter>('all');
  const [selectedSlot, setSelectedSlot] = useState<number>(6); // Aujourd'hui par défaut (index 6 en 7j)
  const trackRef = useRef<HTMLDivElement>(null);
  const today = todayISO();

  const { totalSlots, curves, axisTicks, slots, slotLabelMap, summary } = useMemo(() => {
    const mine = moods.filter((m) => m.memberId === meId).map(normalizeEntry);
    const yOf = (v: number) => PAD_T + innerH - ((clamp(v, 1, 6) - 1) / 5) * innerH;

    const slotsList: SlotDetail[] = [];
    const labelMap = new Map<number, string>();

    if (range === '365') {
      const total = 52;
      const start = addDays(today, -(total * 7 - 1));
      const xPctOf = (w: number) => ((w + 0.5) / total) * 100;
      const xSvgOf = (w: number) => ((w + 0.5) / total) * SVG_W;
      const buckets: NormalizedEntry[][] = Array.from({ length: total }, () => []);

      mine.forEach((e) => {
        const idx = Math.floor(daysBetween(start, e.date) / 7);
        if (idx >= 0 && idx < total) buckets[idx].push(e);
      });

      for (let w = 0; w < total; w++) {
        const weekStart = addDays(start, w * 7);
        const dateLabel =
          w === total - 1
            ? 'Cette semaine'
            : `Sem. du ${formatDate(weekStart, { day: 'numeric', month: 'short' })}`;
        labelMap.set(w, dateLabel);

        const b = buckets[w];
        if (!b.length) continue;
        const avgSomatic = b.reduce((a, c) => a + c.somatic, 0) / b.length;
        const avgCog = b.reduce((a, c) => a + c.cognitiveLevel, 0) / b.length;
        const avgRel = b.reduce((a, c) => a + c.relational, 0) / b.length;
        const domEmo = modeOf(b.map((x) => x.emotional)) ?? b[b.length - 1].emotional;
        const domNeed = modeOf(b.map((x) => x.need)) ?? b[b.length - 1].need;
        slotsList.push({
          slot: w,
          xPct: xPctOf(w),
          xSvg: xSvgOf(w),
          dateLabel,
          somatic: avgSomatic,
          cognitiveLevel: avgCog,
          relational: avgRel,
          cognitive: clamp(Math.round(avgCog), 1, 6) as CognitiveLevel,
          emotional: domEmo,
          need: domNeed,
          isAverage: true,
        });
      }

      const ticks = [0, 13, 26, 39, 51].map((w) => ({
        slot: w,
        xPct: xPctOf(w),
        label: w === 51 ? 'Auj.' : formatDate(addDays(start, w * 7), { month: 'short' }).replace('.', ''),
      }));

      return buildResult(total, slotsList, ticks, labelMap, yOf);
    }

    const total = Number(range); // 7 ou 30
    const start = addDays(today, -(total - 1));
    const xPctOf = (i: number) => ((i + 0.5) / total) * 100;
    const xSvgOf = (i: number) => ((i + 0.5) / total) * SVG_W;

    for (let i = 0; i < total; i++) {
      const d = addDays(start, i);
      labelMap.set(i, d === today ? 'Aujourd’hui' : formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' }));
    }

    mine
      .map((e) => ({ i: daysBetween(start, e.date), e }))
      .filter((p) => p.i >= 0 && p.i < total)
      .sort((a, b) => a.i - b.i)
      .forEach(({ i, e }) => {
        const dateLabel = labelMap.get(i) ?? e.date;
        slotsList.push({
          slot: i,
          xPct: xPctOf(i),
          xSvg: xSvgOf(i),
          dateLabel,
          somatic: e.somatic,
          cognitiveLevel: e.cognitiveLevel,
          relational: e.relational,
          cognitive: e.cognitive,
          emotional: e.emotional,
          need: e.need,
        });
      });

    const ticks: { slot: number; xPct: number; label: string; sub?: string }[] = [];
    if (total === 7) {
      for (let i = 0; i < 7; i++) {
        const d = addDays(start, i);
        ticks.push({
          slot: i,
          xPct: xPctOf(i),
          label: d === today ? 'Auj.' : formatDate(d, { weekday: 'narrow' }).toUpperCase(),
          sub: formatDate(d, { day: 'numeric' }),
        });
      }
    } else {
      for (const i of [0, 6, 12, 18, 24, 29]) {
        const d = addDays(start, i);
        ticks.push({
          slot: i,
          xPct: xPctOf(i),
          label: d === today ? 'Auj.' : formatDate(d, { day: 'numeric', month: 'numeric' }),
        });
      }
    }

    return buildResult(total, slotsList, ticks, labelMap, yOf);
  }, [moods, meId, range, today]);

  // Pré-sélectionne toujours « Aujourd'hui » (dernier créneau : totalSlots - 1) quand on change de période
  useEffect(() => {
    setSelectedSlot(totalSlots - 1);
  }, [totalSlots]);

  const visibleAxes = axisFilter === 'all' ? AXIS_META : AXIS_META.filter((a) => a.id === axisFilter);
  const hasData = slots.length > 0;
  const slotByIndex = useMemo(() => new Map(slots.map((s) => [s.slot, s])), [slots]);

  const pickAt = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 0.9999);
    const idx = Math.floor(ratio * totalSlots);
    setSelectedSlot(clamp(idx, 0, totalSlots - 1));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pickAt(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.buttons > 0) pickAt(e.clientX);
  };

  const clampedSlot = clamp(selectedSlot, 0, totalSlots - 1);
  const activeSlot = slotByIndex.get(clampedSlot) ?? null;
  const activeXPct = ((clampedSlot + 0.5) / totalSlots) * 100;
  const activeDateTitle = activeSlot?.dateLabel ?? slotLabelMap.get(clampedSlot) ?? 'Aujourd’hui';

  return (
    <Card className="space-y-4">
      {/* En-tête + Période */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Mon historique · 5 axes</h3>
          <span className="text-[11px] font-semibold text-muted tabular-nums">
            {slots.length} {range === '365' ? 'sem.' : 'jours'}
          </span>
        </div>

        <Segmented
          size="sm"
          value={range}
          onChange={setRange}
          options={[
            { value: '7', label: '7 jours' },
            { value: '30', label: '30 jours' },
            { value: '365', label: '1 an' },
          ]}
        />
      </div>

      {/* ── 1. MOYENNES DE LA PÉRIODE (remontées au-dessus du graphique) ── */}
      {hasData && summary && (
        <div className="space-y-2 rounded-control border border-line bg-paper/65 p-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Moyennes ({range === '7' ? '7 derniers jours' : range === '30' ? '30 derniers jours' : '12 mois'})
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
            <div className="rounded-control bg-surface px-2 py-1.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">1. Corps</p>
              <p className="font-serif text-base font-bold leading-tight" style={{ color: '#C8765A' }}>
                {summary.avgSomatic.toFixed(1)}
                <span className="text-[10px] font-normal text-muted">/6</span>
              </p>
            </div>
            <div className="rounded-control bg-surface px-2 py-1.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">2. Tête</p>
              <p className="font-serif text-base font-bold leading-tight" style={{ color: '#4E6E8E' }}>
                {summary.avgCognitive.toFixed(1)}
                <span className="text-[10px] font-normal text-muted">/6</span>
              </p>
            </div>
            <div className="rounded-control bg-surface px-2 py-1.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">4. Lien</p>
              <p className="font-serif text-base font-bold leading-tight" style={{ color: '#2C4A3E' }}>
                {summary.avgRelational.toFixed(1)}
                <span className="text-[10px] font-normal text-muted">/6</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {summary.topEmotion && (
              <span
                className="inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 font-bold text-white"
                style={{ background: getEmotionalOption(summary.topEmotion).swatch }}
              >
                <EmotionLogo id={summary.topEmotion} size={12} active />
                3. {getEmotionalOption(summary.topEmotion).short}
              </span>
            )}
            {summary.topNeed && (
              <span
                className="inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 font-bold text-white"
                style={{ background: getNeedOption(summary.topNeed).swatch }}
              >
                <NeedLogo id={summary.topNeed} size={12} active />
                5. {getNeedOption(summary.topNeed).short}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Filtre rapide des courbes */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Courbes (1 à 6)</span>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setAxisFilter('all')}
            className={cx(
              'tap rounded-pill px-2 py-0.5 text-[10px] font-bold transition-colors',
              axisFilter === 'all' ? 'bg-ink text-on-ink' : 'bg-paper text-muted hover:text-ink',
            )}
          >
            Tous
          </button>
          {AXIS_META.map((ax) => {
            const active = axisFilter === ax.id;
            return (
              <button
                key={ax.id}
                type="button"
                onClick={() => setAxisFilter(active ? 'all' : ax.id)}
                className={cx(
                  'tap inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[10px] font-bold transition-colors',
                  active ? 'text-white' : 'bg-paper text-muted hover:text-ink',
                )}
                style={active ? { background: ax.color } : undefined}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: active ? '#FFFFFF' : ax.color }} />
                {ax.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════ GRAPHIQUE PLEINE LARGEUR (AXE DES JOURS EN HAUT) ═══════════════════ */}
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        className="relative w-full cursor-pointer touch-none select-none overflow-hidden rounded-control border border-line bg-paper/35"
      >
        {/* Faisceau vertical continu sur le jour sélectionné (ne change jamais la hauteur) */}
        <div
          className="pointer-events-none absolute bottom-0 top-0 z-10 -translate-x-1/2 transition-all duration-150"
          style={{
            left: `${activeXPct}%`,
            width: range === '7' ? `${100 / 7}%` : '10px',
            background: 'color-mix(in srgb, var(--color-primary, #2C4A3E) 9%, transparent)',
          }}
        >
          <div className="mx-auto h-full w-[1.5px] bg-primary/45" />
        </div>

        {/* ── BANDE 0 (EN HAUT) : Axe des jours ── */}
        <div className="relative z-20 h-9 border-b border-line bg-surface/85">
          {range === '7' ? (
            <div className="grid h-full grid-cols-7 items-center text-center">
              {axisTicks.map((t) => {
                const isSel = clampedSlot === t.slot;
                return (
                  <button
                    key={t.slot}
                    type="button"
                    onClick={() => setSelectedSlot(t.slot)}
                    className={cx(
                      'mx-auto flex flex-col items-center justify-center rounded-pill px-2 py-1 leading-none transition-colors',
                      isSel ? 'bg-primary text-white shadow-sm' : 'text-ink hover:bg-paper',
                    )}
                  >
                    <span className="text-[9px] font-bold">{t.label}</span>
                    {t.sub && (
                      <span className={cx('mt-0.5 text-[8px] font-semibold tabular-nums', isSel ? 'text-white/85' : 'text-muted')}>
                        {t.sub}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="relative flex h-full items-center">
              {axisTicks.map((t, idx) => (
                <span
                  key={t.slot}
                  className={cx(
                    'absolute text-[9px] font-bold text-muted tabular-nums',
                    idx === 0 ? 'left-2' : idx === axisTicks.length - 1 ? 'right-2' : '-translate-x-1/2',
                  )}
                  style={idx > 0 && idx < axisTicks.length - 1 ? { left: `${t.xPct}%` } : undefined}
                >
                  {t.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ── BANDE 1 : Courbes Corps / Tête / Lien (pleine largeur) ── */}
        <div className="relative" style={{ height: `${SVG_H}px` }}>
          {/* Repères d'échelle discrets en filigrane (sans gaspiller une colonne) */}
          <span className="pointer-events-none absolute left-1.5 top-1.5 z-10 text-[9px] font-bold text-muted/65 tabular-nums">
            6
          </span>
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 text-[9px] font-bold text-muted/65 tabular-nums">
            1
          </span>

          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            preserveAspectRatio="none"
            className="block h-full w-full"
            role="img"
            aria-label="Évolution des courbes Corps, Tête et Lien"
          >
            {[1, 2, 3, 4, 5, 6].map((v) => {
              const y = PAD_T + innerH - ((v - 1) / 5) * innerH;
              return (
                <line
                  key={v}
                  x1={0}
                  x2={SVG_W}
                  y1={y}
                  y2={y}
                  className="stroke-line"
                  strokeWidth={0.75}
                  strokeDasharray={v === 1 || v === 6 ? undefined : '3 4'}
                />
              );
            })}

            {range === '7' &&
              Array.from({ length: 7 }, (_, i) => {
                const x = ((i + 0.5) / 7) * SVG_W;
                return (
                  <line
                    key={i}
                    x1={x}
                    x2={x}
                    y1={0}
                    y2={SVG_H}
                    className="stroke-line/45"
                    strokeWidth={0.6}
                  />
                );
              })}

            {visibleAxes.map((ax) => {
              const pts = curves[ax.id];
              return (
                <path
                  key={`${ax.id}-${range}`}
                  d={smoothPath(pts)}
                  pathLength={1}
                  className="chart-line"
                  fill="none"
                  stroke={ax.color}
                  strokeWidth={axisFilter === ax.id ? 2.6 : 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  strokeOpacity={axisFilter === 'all' ? 0.92 : 1}
                />
              );
            })}
          </svg>

          {/* Points circulaires alignés au pixel près */}
          {visibleAxes.map((ax) =>
            curves[ax.id]
              .filter((p) => range === '7' || p.slot === clampedSlot || p === curves[ax.id][curves[ax.id].length - 1])
              .map((p) => {
                const isSel = p.slot === clampedSlot;
                const topPct = (p.y / SVG_H) * 100;
                const leftPct = ((p.slot + 0.5) / totalSlots) * 100;
                return (
                  <span
                    key={`${ax.id}-${p.slot}`}
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface transition-transform duration-100"
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: isSel ? 10 : 7,
                      height: isSel ? 10 : 7,
                      border: `${isSel ? 2.5 : 2}px solid ${ax.color}`,
                    }}
                  />
                );
              }),
          )}

          {!hasData && (
            <p className="absolute inset-0 grid place-items-center text-xs text-muted">
              Pas encore de données sur cette période
            </p>
          )}
        </div>

        {/* ── BANDE 2 : 3 · Humeur intérieure (pleine largeur, alignée) ── */}
        <div className="border-t border-line bg-surface/60">
          <div className="px-2 pt-1 text-[9px] font-bold uppercase tracking-wider text-muted">3 · Humeur intérieure</div>
          <div className="relative h-8">
            {range === '7' ? (
              <div className="grid h-full grid-cols-7 items-center">
                {Array.from({ length: 7 }, (_, i) => {
                  const s = slotByIndex.get(i);
                  if (!s?.emotional) {
                    return (
                      <div key={i} className="grid place-items-center">
                        <span className="h-1.5 w-1.5 rounded-full bg-line" />
                      </div>
                    );
                  }
                  const emo = getEmotionalOption(s.emotional);
                  const isSel = clampedSlot === i;
                  return (
                    <div key={i} className="grid place-items-center">
                      <span
                        className={cx(
                          'relative z-20 grid h-6 w-6 place-items-center rounded-full text-white transition-transform',
                          isSel && 'scale-110 ring-2 ring-ink ring-offset-1 ring-offset-surface',
                        )}
                        style={{ background: emo.swatch }}
                        title={`${s.dateLabel} · ${emo.label}`}
                      >
                        <EmotionLogo id={s.emotional} size={14} active />
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              slots.map((s) => {
                if (!s.emotional) return null;
                const emo = getEmotionalOption(s.emotional);
                const isSel = clampedSlot === s.slot;
                return (
                  <span
                    key={s.slot}
                    className={cx(
                      'pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform',
                      isSel && 'z-20 scale-125 ring-2 ring-ink',
                    )}
                    style={{
                      left: `${s.xPct}%`,
                      width: range === '30' ? 6 : 4,
                      height: isSel ? 18 : 13,
                      background: emo.swatch,
                    }}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* ── BANDE 3 : 5 · Besoin prioritaire (pleine largeur, alignée) ── */}
        <div className="border-t border-line bg-surface/60">
          <div className="px-2 pt-1 text-[9px] font-bold uppercase tracking-wider text-muted">5 · Besoin prioritaire</div>
          <div className="relative h-8">
            {range === '7' ? (
              <div className="grid h-full grid-cols-7 items-center">
                {Array.from({ length: 7 }, (_, i) => {
                  const s = slotByIndex.get(i);
                  if (!s?.need) {
                    return (
                      <div key={i} className="grid place-items-center">
                        <span className="h-1.5 w-1.5 rounded-full bg-line" />
                      </div>
                    );
                  }
                  const needMeta = getNeedOption(s.need);
                  const isSel = clampedSlot === i;
                  return (
                    <div key={i} className="grid place-items-center">
                      <span
                        className={cx(
                          'relative z-20 grid h-6 w-6 place-items-center rounded-control text-white transition-transform',
                          isSel && 'scale-110 ring-2 ring-ink ring-offset-1 ring-offset-surface',
                        )}
                        style={{ background: needMeta.swatch }}
                        title={`${s.dateLabel} · Besoin : ${needMeta.label}`}
                      >
                        <NeedLogo id={s.need} size={14} active />
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              slots.map((s) => {
                if (!s.need) return null;
                const needMeta = getNeedOption(s.need);
                const isSel = clampedSlot === s.slot;
                return (
                  <span
                    key={s.slot}
                    className={cx(
                      'pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-sm transition-transform',
                      isSel && 'z-20 scale-125 ring-2 ring-ink',
                    )}
                    style={{
                      left: `${s.xPct}%`,
                      width: range === '30' ? 6 : 4,
                      height: isSel ? 18 : 13,
                      background: needMeta.swatch,
                    }}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ── FICHE FIXE DU JOUR SÉLECTIONNÉ (TOUJOURS VISIBLE SOUS LE GRAPHE → ZÉRO SAUT DE VUE) ── */}
      <div className="min-h-[82px] rounded-control border border-line bg-paper p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="font-serif text-sm font-semibold text-ink">{activeDateTitle}</p>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            {activeSlot ? (activeSlot.isAverage ? 'Moyenne hebdo' : 'Détail 5 axes') : 'Non renseigné'}
          </span>
        </div>

        {activeSlot ? (
          <div className="mt-2 space-y-2">
            <div className="grid grid-cols-3 gap-1.5 tabular-nums">
              <div className="rounded-control bg-surface px-2 py-1 text-center">
                <span className="block text-[9px] font-bold uppercase text-muted">1. Corps</span>
                <span className="font-serif text-sm font-bold" style={{ color: '#C8765A' }}>
                  {activeSlot.isAverage ? activeSlot.somatic.toFixed(1) : activeSlot.somatic}/6
                </span>
                {!activeSlot.isAverage && (
                  <span className="block truncate text-[9px] text-muted">
                    {getSomaticLabel(clamp(Math.round(activeSlot.somatic), 1, 6) as 1 | 2 | 3 | 4 | 5 | 6)}
                  </span>
                )}
              </div>
              <div className="rounded-control bg-surface px-2 py-1 text-center">
                <span className="block text-[9px] font-bold uppercase text-muted">2. Tête</span>
                <span className="font-serif text-sm font-bold" style={{ color: '#4E6E8E' }}>
                  {activeSlot.isAverage ? activeSlot.cognitiveLevel.toFixed(1) : activeSlot.cognitiveLevel}/6
                </span>
                {!activeSlot.isAverage && activeSlot.cognitive && (
                  <span className="block truncate text-[9px] text-muted">{getCognitiveOption(activeSlot.cognitive).label}</span>
                )}
              </div>
              <div className="rounded-control bg-surface px-2 py-1 text-center">
                <span className="block text-[9px] font-bold uppercase text-muted">4. Lien</span>
                <span className="font-serif text-sm font-bold" style={{ color: '#2C4A3E' }}>
                  {activeSlot.isAverage ? activeSlot.relational.toFixed(1) : activeSlot.relational}/6
                </span>
                {!activeSlot.isAverage && (
                  <span className="block truncate text-[9px] text-muted">
                    {getRelationalLabel(clamp(Math.round(activeSlot.relational), 1, 6) as 1 | 2 | 3 | 4 | 5 | 6).split(' / ')[0]}
                  </span>
                )}
              </div>
            </div>

            {(activeSlot.emotional || activeSlot.need) && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {activeSlot.emotional && (
                  <span
                    className="inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 font-bold text-white"
                    style={{ background: getEmotionalOption(activeSlot.emotional).swatch }}
                  >
                    <EmotionLogo id={activeSlot.emotional} size={12} active />
                    3. {getEmotionalOption(activeSlot.emotional).label}
                  </span>
                )}
                {activeSlot.need && (
                  <span
                    className="inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 font-bold text-white"
                    style={{ background: getNeedOption(activeSlot.need).swatch }}
                  >
                    <NeedLogo id={activeSlot.need} size={12} active />
                    5. {getNeedOption(activeSlot.need).label}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">
            Aucun pouls enregistré pour cette journée. Touche un autre jour ci-dessus ou complète ton pouls du jour.
          </p>
        )}
      </div>
    </Card>
  );
}

function modeOf<T extends string>(arr: T[]): T | null {
  if (!arr.length) return null;
  const counts = new Map<T, number>();
  for (const v of arr) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: T = arr[0];
  let bestN = 0;
  counts.forEach((n, k) => {
    if (n > bestN) {
      best = k;
      bestN = n;
    }
  });
  return best;
}

function buildResult(
  totalSlots: number,
  slots: SlotDetail[],
  axisTicks: { slot: number; xPct: number; label: string; sub?: string }[],
  slotLabelMap: Map<number, string>,
  yOf: (v: number) => number,
) {
  const curves: Record<Exclude<AxisFilter, 'all'>, AxisPoint[]> = {
    somatic: slots.map((s) => ({ slot: s.slot, x: s.xSvg, y: yOf(s.somatic), v: s.somatic })),
    cognitive: slots.map((s) => ({ slot: s.slot, x: s.xSvg, y: yOf(s.cognitiveLevel), v: s.cognitiveLevel })),
    relational: slots.map((s) => ({ slot: s.slot, x: s.xSvg, y: yOf(s.relational), v: s.relational })),
  };

  const summary =
    slots.length > 0
      ? {
          avgSomatic: slots.reduce((a, s) => a + s.somatic, 0) / slots.length,
          avgCognitive: slots.reduce((a, s) => a + s.cognitiveLevel, 0) / slots.length,
          avgRelational: slots.reduce((a, s) => a + s.relational, 0) / slots.length,
          topEmotion: modeOf(slots.map((s) => s.emotional).filter((x): x is EmotionalColor => Boolean(x))),
          topNeed: modeOf(slots.map((s) => s.need).filter((x): x is IntentionalNeed => Boolean(x))),
        }
      : null;

  return { totalSlots, curves, axisTicks, slots, slotLabelMap, summary };
}
