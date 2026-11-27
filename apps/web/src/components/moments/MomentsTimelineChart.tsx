import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Calendar, MapPin } from 'lucide-react';
import { Card } from '../ui';
import { formatEventLocation, getStoryCategoryStyle } from '../../data/storyCategories';
import { addDays, cx, formatDate, parseISO, toISO, todayISO } from '../../lib/utils';
import type { CustomEventCategory, StoryEvent } from '../../types';

export type TimelineRangeId = '1m' | '6m' | '12m' | '2y' | '5y' | '10y';

const RANGES: { id: TimelineRangeId; label: string; longLabel: string }[] = [
  { id: '1m', label: '1M', longLabel: '1 mois' },
  { id: '6m', label: '6M', longLabel: '6 mois' },
  { id: '12m', label: '12M', longLabel: '12 mois' },
  { id: '2y', label: '2A', longLabel: '2 ans' },
  { id: '5y', label: '5A', longLabel: '5 ans' },
  { id: '10y', label: '10A', longLabel: '10 ans' },
];

const MONTHS_SHORT = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
const MONTHS_INITIAL = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

interface TimeBucket {
  id: string;
  shortLabel: string;
  subLabel?: string;
  fullLabel: string;
  startISO: string;
  endISO: string;
  events: StoryEvent[];
  segments: { category: string; hex: string; count: number }[];
}

function buildBuckets(
  range: TimelineRangeId,
  events: StoryEvent[],
  customCategories: CustomEventCategory[],
  today: string,
): TimeBucket[] {
  const now = parseISO(today);
  const defs: { id: string; shortLabel: string; subLabel?: string; fullLabel: string; startISO: string; endISO: string }[] = [];

  if (range === '1m') {
    // 5 tranches de 6 jours sur les 30 derniers jours
    for (let i = 4; i >= 0; i--) {
      const endISO = addDays(today, -i * 6);
      const startISO = addDays(endISO, -5);
      defs.push({
        id: `1m-${i}`,
        shortLabel: i === 0 ? 'Auj.' : formatDate(endISO, { day: 'numeric', month: 'short' }).replace('.', ''),
        fullLabel: `${formatDate(startISO, { day: 'numeric', month: 'short' })} – ${formatDate(endISO, { day: 'numeric', month: 'short' })}`,
        startISO,
        endISO,
      });
    }
  } else if (range === '6m' || range === '12m') {
    const count = range === '6m' ? 6 : 12;
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const startISO = toISO(d);
      const endISO = toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
      const mIdx = d.getMonth();
      const showYear = i === count - 1 || mIdx === 0 || i === 0;
      defs.push({
        id: `${range}-${d.getFullYear()}-${mIdx}`,
        shortLabel: range === '6m' ? MONTHS_SHORT[mIdx] : MONTHS_INITIAL[mIdx],
        subLabel: showYear ? String(d.getFullYear()).slice(2) : undefined,
        fullLabel: `${MONTHS_SHORT[mIdx]} ${d.getFullYear()}`,
        startISO,
        endISO,
      });
    }
  } else if (range === '2y') {
    // 8 trimestres sur 2 ans
    const curQ = Math.floor(now.getMonth() / 3);
    for (let i = 7; i >= 0; i--) {
      const totalQ = now.getFullYear() * 4 + curQ - i;
      const y = Math.floor(totalQ / 4);
      const q = ((totalQ % 4) + 4) % 4;
      const startISO = toISO(new Date(y, q * 3, 1));
      const endISO = toISO(new Date(y, q * 3 + 3, 0));
      defs.push({
        id: `2y-${y}-Q${q + 1}`,
        shortLabel: `T${q + 1}`,
        subLabel: q === 0 || i === 7 ? String(y).slice(2) : undefined,
        fullLabel: `Trimestre ${q + 1} · ${y}`,
        startISO,
        endISO,
      });
    }
  } else if (range === '5y') {
    // 10 semestres sur 5 ans
    const curS = now.getMonth() < 6 ? 0 : 1;
    for (let i = 9; i >= 0; i--) {
      const totalS = now.getFullYear() * 2 + curS - i;
      const y = Math.floor(totalS / 2);
      const s = ((totalS % 2) + 2) % 2;
      const startISO = toISO(new Date(y, s * 6, 1));
      const endISO = toISO(new Date(y, s * 6 + 6, 0));
      defs.push({
        id: `5y-${y}-S${s + 1}`,
        shortLabel: `S${s + 1}`,
        subLabel: s === 0 || i === 9 ? String(y).slice(2) : undefined,
        fullLabel: `Semestre ${s + 1} · ${y}`,
        startISO,
        endISO,
      });
    }
  } else {
    // 10 ans : 10 colonnes annuelles
    for (let i = 9; i >= 0; i--) {
      const y = now.getFullYear() - i;
      defs.push({
        id: `10y-${y}`,
        shortLabel: `'${String(y).slice(2)}`,
        fullLabel: `Année ${y}`,
        startISO: `${y}-01-01`,
        endISO: `${y}-12-31`,
      });
    }
  }

  return defs.map((def) => {
    const inBucket = events
      .filter((ev) => ev.date >= def.startISO && ev.date <= def.endISO)
      .sort((a, b) => b.date.localeCompare(a.date));

    const byCat = new Map<string, { category: string; hex: string; count: number }>();
    for (const ev of inBucket) {
      const st = getStoryCategoryStyle(ev.category, customCategories);
      const existing = byCat.get(ev.category);
      if (existing) existing.count += 1;
      else byCat.set(ev.category, { category: ev.category, hex: st.hex, count: 1 });
    }

    return {
      ...def,
      events: inBucket,
      segments: Array.from(byCat.values()).sort((a, b) => b.count - a.count),
    };
  });
}

interface MomentsTimelineChartProps {
  events: StoryEvent[];
  customCategories?: CustomEventCategory[];
  activeCategoryFilter?: string | null;
}

export function MomentsTimelineChart({
  events,
  customCategories = [],
  activeCategoryFilter,
}: MomentsTimelineChartProps) {
  const today = todayISO();
  const [range, setRange] = useState<TimelineRangeId>('2y');
  const [selectedIdx, setSelectedIdx] = useState<number>(7);

  const buckets = useMemo(
    () => buildBuckets(range, events, customCategories, today),
    [range, events, customCategories, today],
  );

  // Pré-sélectionne la tranche la plus récente contenant au moins un souvenir (ou la dernière)
  useEffect(() => {
    let best = buckets.length - 1;
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (buckets[i].events.length > 0) {
        best = i;
        break;
      }
    }
    setSelectedIdx(best);
  }, [range, buckets.length, events.length, activeCategoryFilter]);

  const totalInRange = useMemo(() => buckets.reduce((acc, b) => acc + b.events.length, 0), [buckets]);
  const maxCount = useMemo(() => Math.max(2, ...buckets.map((b) => b.events.length)), [buckets]);

  // Synthèse des catégories sur la période sélectionnée
  const periodCategories = useMemo(() => {
    const map = new Map<string, { category: string; hex: string; count: number }>();
    for (const b of buckets) {
      for (const seg of b.segments) {
        const cur = map.get(seg.category);
        if (cur) cur.count += seg.count;
        else map.set(seg.category, { ...seg });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [buckets]);

  const safeIdx = Math.min(selectedIdx, Math.max(0, buckets.length - 1));
  const selectedBucket = buckets[safeIdx];

  // Géométrie SVG responsive
  const W = 360;
  const H = 148;
  const padL = 22;
  const padR = 10;
  const padT = 14;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const colW = plotW / Math.max(1, buckets.length);
  const barW = Math.min(26, Math.max(10, colW * 0.56));

  // Courbe de tendance lissée (Catmull-Rom / quadratique douce)
  const points = buckets.map((b, idx) => ({
    x: padL + colW * idx + colW / 2,
    y: padT + plotH - (b.events.length / maxCount) * plotH,
  }));

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cxMid = ((p0.x + p1.x) / 2).toFixed(1);
      d += ` C ${cxMid} ${p0.y.toFixed(1)}, ${cxMid} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  }, [points]);

  const areaPath = useMemo(() => {
    if (!linePath || points.length === 0) return '';
    const baseY = (padT + plotH).toFixed(1);
    return `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baseY} L ${points[0].x.toFixed(1)} ${baseY} Z`;
  }, [linePath, points, padT, plotH]);

  const activeRangeMeta = RANGES.find((r) => r.id === range) ?? RANGES[3];

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="space-y-3.5 p-4">
        {/* En-tête */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-primary/10 text-primary">
              <BarChart3 size={17} />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                Frise analytique · {activeRangeMeta.longLabel}
              </p>
              <h3 className="font-serif text-[17px] font-semibold leading-tight text-ink">
                Rythme de vos souvenirs
              </h3>
            </div>
          </div>

          <div className="text-right">
            <p className="font-serif text-xl font-semibold leading-none text-primary tabular-nums">{totalInRange}</p>
            <p className="mt-0.5 text-[10px] font-semibold text-muted">
              {activeCategoryFilter ? activeCategoryFilter : `souvenir${totalInRange > 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        {/* Sélecteur de période : 1M · 6M · 12M · 2A · 5A · 10A */}
        <div
          role="tablist"
          aria-label="Période du graphique"
          className="grid grid-cols-6 gap-1 rounded-control border border-line bg-paper p-1"
        >
          {RANGES.map((r) => {
            const active = range === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRange(r.id)}
                className={cx(
                  'tap rounded-[10px] py-1.5 text-[11px] font-bold transition-all tabular-nums',
                  active ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-ink',
                )}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        {/* Graphique SVG empilé par catégorie + courbe d'aire douce */}
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full overflow-visible select-none"
            role="img"
            aria-label={`Répartition des souvenirs sur ${activeRangeMeta.longLabel}`}
          >
            <defs>
              <linearGradient id="moments-area-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Lignes horizontales discrètes */}
            {[0, 0.5, 1].map((frac) => {
              const y = padT + plotH * (1 - frac);
              const val = Math.round(maxCount * frac);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke="var(--line)"
                    strokeWidth={frac === 0 ? 1 : 0.75}
                    strokeDasharray={frac === 0 ? undefined : '3 3'}
                  />
                  {frac > 0 && (
                    <text
                      x={padL - 5}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-muted font-mono text-[8.5px]"
                    >
                      {val}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Halo de tendance en arrière-plan */}
            {totalInRange > 0 && (
              <>
                <path d={areaPath} fill="url(#moments-area-grad)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--primary)"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </>
            )}

            {/* Colonnes interactives empilées par catégorie */}
            {buckets.map((b, idx) => {
              const cxCol = padL + colW * idx + colW / 2;
              const xBar = cxCol - barW / 2;
              const isSelected = idx === safeIdx;
              const total = b.events.length;
              const baseY = padT + plotH;

              let currentY = baseY;

              return (
                <g
                  key={b.id}
                  onClick={() => setSelectedIdx(idx)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${b.fullLabel} : ${total} souvenir${total > 1 ? 's' : ''}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedIdx(idx);
                    }
                  }}
                >
                  {/* Zone de clic + surbrillance de la tranche sélectionnée */}
                  <rect
                    x={padL + colW * idx + 1}
                    y={padT - 4}
                    width={Math.max(4, colW - 2)}
                    height={plotH + 8}
                    rx={8}
                    fill={isSelected ? 'var(--primary)' : 'transparent'}
                    fillOpacity={isSelected ? 0.08 : 0}
                  />

                  {/* Barres empilées par catégorie ou socle minimal si 0 */}
                  {total === 0 ? (
                    <rect
                      x={xBar}
                      y={baseY - 3}
                      width={barW}
                      height={3}
                      rx={1.5}
                      fill="var(--line)"
                      opacity={isSelected ? 0.9 : 0.45}
                    />
                  ) : (
                    b.segments.map((seg, sIdx) => {
                      const rawH = (seg.count / maxCount) * plotH;
                      const segH = Math.max(4, rawH - (b.segments.length > 1 ? 1.5 : 0));
                      currentY -= rawH;
                      const yTop = Math.max(padT, currentY);
                      return (
                        <rect
                          key={`${b.id}-${seg.category}-${sIdx}`}
                          x={xBar}
                          y={yTop}
                          width={barW}
                          height={Math.min(segH, baseY - yTop)}
                          rx={Math.min(4, barW / 2)}
                          fill={seg.hex}
                          opacity={isSelected ? 1 : 0.82}
                        />
                      );
                    })
                  )}

                  {/* Compteur discret au-dessus de la barre sélectionnée */}
                  {isSelected && total > 0 && (
                    <text
                      x={cxCol}
                      y={Math.max(9, padT + plotH - (total / maxCount) * plotH - 5)}
                      textAnchor="middle"
                      className="fill-primary font-mono text-[9px] font-bold"
                    >
                      {total}
                    </text>
                  )}

                  {/* Libellé axe temporel */}
                  <text
                    x={cxCol}
                    y={baseY + 14}
                    textAnchor="middle"
                    className={cx(
                      'text-[9px]',
                      isSelected ? 'fill-primary font-bold' : 'fill-muted font-medium',
                    )}
                  >
                    {b.shortLabel}
                  </text>
                  {b.subLabel && (
                    <text
                      x={cxCol}
                      y={baseY + 25}
                      textAnchor="middle"
                      className="fill-muted/75 font-mono text-[7.5px] font-semibold"
                    >
                      {b.subLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Légende compacte des catégories présentes sur la période */}
        {periodCategories.length > 0 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {periodCategories.map((cat) => (
              <span
                key={cat.category}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-line/80 bg-paper px-2.5 py-0.5 text-[10px] font-semibold text-ink"
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.hex }} aria-hidden />
                <span>{cat.category}</span>
                <span className="font-mono text-muted">{cat.count}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Panneau de détail fixe de la tranche sélectionnée (zéro saut de vue) */}
      {selectedBucket && (
        <div className="border-t border-line bg-paper/75 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
              <Calendar size={12} className="text-primary" />
              {selectedBucket.fullLabel}
            </p>
            <span className="rounded-pill bg-surface px-2 py-0.5 font-mono text-[10px] font-bold text-primary shadow-sm">
              {selectedBucket.events.length} souvenir{selectedBucket.events.length > 1 ? 's' : ''}
            </span>
          </div>

          {selectedBucket.events.length === 0 ? (
            <p className="mt-1.5 text-[11px] text-muted">Aucun souvenir enregistré sur cette tranche.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {selectedBucket.events.slice(0, 4).map((ev) => {
                const st = getStoryCategoryStyle(ev.category, customCategories);
                const loc = formatEventLocation(ev.location);
                return (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 rounded-control border border-line/70 bg-surface px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: st.hex }} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{ev.title}</p>
                        {loc && (
                          <p className="flex items-center gap-1 truncate text-[10px] text-muted">
                            <MapPin size={9} className="shrink-0 text-primary" /> {loc}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-muted">
                      {formatDate(ev.date, { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                );
              })}
              {selectedBucket.events.length > 4 && (
                <p className="text-center text-[10px] font-semibold text-muted">
                  + {selectedBucket.events.length - 4} autre{selectedBucket.events.length - 4 > 1 ? 's' : ''} souvenir
                  {selectedBucket.events.length - 4 > 1 ? 's' : ''} sur cette période
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
