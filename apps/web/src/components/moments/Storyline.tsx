import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  ExternalLink,
  GalleryHorizontalEnd,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button, Chip, EmptyState, FlatStoryCatIcon, HorizontalRail, SectionHeader, Segmented, useToast } from '../ui';
import {
  EVENT_CATEGORY_LIST,
  formatEventLocation,
  getStoryCategoryStyle,
} from '../../data/storyCategories';
import { cx, daysBetween, formatDate, parseISO, toISO, todayISO } from '../../lib/utils';
import { CalendarView } from './CalendarView';
import { AddEventSheet } from './AddEventSheet';
import { MomentsTimelineChart } from './MomentsTimelineChart';
import type { EventCategory, StoryEvent } from '../../types';

type Mode = 'timeline' | 'calendar';

function useAnniversary(startDate: string) {
  return useMemo(() => {
    const today = todayISO();
    const start = parseISO(startDate);
    const now = parseISO(today);
    let next = new Date(now.getFullYear(), start.getMonth(), start.getDate());
    if (toISO(next) < today) next = new Date(now.getFullYear() + 1, start.getMonth(), start.getDate());
    const together = Math.max(0, daysBetween(startDate, today));
    const years = Math.floor(together / 365.25);
    const months = Math.floor((together - years * 365.25) / 30.44);
    return {
      together,
      years,
      months,
      nextYears: Math.max(1, next.getFullYear() - start.getFullYear()),
      daysToNext: daysBetween(today, toISO(next)),
      nextDate: toISO(next),
    };
  }, [startDate]);
}

export function Storyline() {
  const { state, update } = useApp();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('timeline');
  const [filterCat, setFilterCat] = useState<EventCategory | null>(null);
  const [sheet, setSheet] = useState<{ open: boolean; date?: string }>({ open: false });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const a = useAnniversary(state.startDate);

  const customCategories = state.customEventCategories ?? [];

  // Liste complète des catégories (natives + personnalisées + éventuelles catégories présentes sur les événements)
  const allCategories = useMemo(() => {
    const seen = new Set<string>(EVENT_CATEGORY_LIST.map((c) => c.toLowerCase()));
    const extras: { name: string; color: string }[] = [];
    for (const c of customCategories) {
      const k = c.name.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        extras.push(c);
      }
    }
    for (const ev of state.events) {
      const k = ev.category.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        extras.push({ name: ev.category, color: getStoryCategoryStyle(ev.category, customCategories).hex });
      }
    }
    return extras;
  }, [customCategories, state.events]);

  const sorted = useMemo(() => {
    const base = filterCat
      ? state.events.filter((e) => e.category.toLowerCase() === filterCat.toLowerCase())
      : state.events;
    return [...base].sort((x, y) => y.date.localeCompare(x.date));
  }, [state.events, filterCat]);

  const remove = (ev: StoryEvent) => {
    if (confirmId !== ev.id) {
      setConfirmId(ev.id);
      toast('Appuie encore pour supprimer ce souvenir', 'warning');
      window.setTimeout(() => setConfirmId((c) => (c === ev.id ? null : c)), 2500);
      return;
    }
    update((s) => ({ ...s, events: s.events.filter((e) => e.id !== ev.id) }));
    setConfirmId(null);
    toast('Souvenir supprimé');
  };

  return (
    <div className="space-y-4">
      {/* Compteur anniversaire compact */}
      <div className="relative overflow-hidden rounded-card bg-primary p-4 text-white shadow-lift">
        <div className="pointer-events-none absolute -right-6 -top-8 select-none font-serif text-[138px] italic leading-none opacity-15">
          &amp;
        </div>
        <p className="eyebrow text-white/85">Ensemble depuis</p>
        <p className="mt-1 font-serif text-4xl font-semibold leading-none tabular-nums">
          {a.together.toLocaleString('fr-FR')} <span className="text-xl font-medium">jours</span>
        </p>
        <p className="mt-1 text-xs text-white/85">
          soit {a.years} an{a.years > 1 ? 's' : ''} et {a.months} mois · depuis le {formatDate(state.startDate)}
        </p>
        <div className="mt-3 flex items-center gap-2.5 rounded-control bg-white/15 px-3.5 py-2.5 backdrop-blur-sm">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-white/20 text-white">
            <Award size={17} />
          </span>
          <p className="text-xs font-semibold leading-snug">
            {a.daysToNext === 0
              ? `C'est votre anniversaire aujourd'hui : ${a.nextYears} an${a.nextYears > 1 ? 's' : ''}`
              : `${a.nextYears} an${a.nextYears > 1 ? 's' : ''} ensemble dans ${a.daysToNext} jour${a.daysToNext > 1 ? 's' : ''}`}
            <span className="block text-[11px] font-medium text-white/80">
              {formatDate(a.nextDate, { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
          </p>
        </div>
      </div>

      {/* En-tête Storyline */}
      <SectionHeader
        eyebrow="Storyline"
        title="Notre histoire"
        tone="primary"
        right={
          <Button size="sm" onClick={() => setSheet({ open: true })} icon={<Plus size={14} />}>
            Souvenir
          </Button>
        }
      />

      {/* Barre de bascule Frise horizontale / Calendrier */}
      <div className="flex items-center justify-between gap-2">
        <Segmented
          size="sm"
          className="w-[186px]"
          value={mode}
          onChange={setMode}
          options={[
            {
              value: 'timeline',
              label: (
                <>
                  <GalleryHorizontalEnd size={13} /> Frise
                </>
              ),
            },
            {
              value: 'calendar',
              label: (
                <>
                  <CalendarDays size={13} /> Calendrier
                </>
              ),
            },
          ]}
        />

        {mode === 'timeline' && sorted.length > 0 && (
          <span className="text-[11px] font-semibold text-muted">
            {sorted.length} moment{sorted.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Filtres catégories (natives + personnalisées) en défilement horizontal */}
      {mode === 'timeline' && state.events.length > 0 && (
        <HorizontalRail
          ariaLabel="Filtrer par catégorie"
          showControls={false}
          trackClassName="gap-2 pb-0.5"
          watchKey={allCategories.length}
        >
          <Chip active={filterCat === null} onClick={() => setFilterCat(null)}>
            <Sparkles size={12} /> Tous ({state.events.length})
          </Chip>
          {EVENT_CATEGORY_LIST.map((cat) => (
            <Chip key={cat} active={filterCat === cat} onClick={() => setFilterCat(cat)}>
              <FlatStoryCatIcon id={cat} size={12} /> {cat}
            </Chip>
          ))}
          {allCategories.map((cat) => {
            const active = filterCat?.toLowerCase() === cat.name.toLowerCase();
            return (
              <Chip key={cat.name} active={active} onClick={() => setFilterCat(cat.name)}>
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: active ? 'currentColor' : cat.color }}
                  aria-hidden
                />
                {cat.name}
              </Chip>
            );
          })}
        </HorizontalRail>
      )}

      {/* Contenu : Calendrier ou Frise horizontale */}
      {mode === 'calendar' ? (
        <CalendarView
          events={state.events}
          startDate={state.startDate}
          customCategories={customCategories}
          onAddAt={(date) => setSheet({ open: true, date })}
        />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={22} />}
          title={filterCat ? `Aucun souvenir « ${filterCat} »` : 'Votre histoire commence ici'}
        >
          <p>
            {filterCat
              ? 'Essaie une autre catégorie ou grave un nouveau moment dans cette catégorie.'
              : 'Ajoutez votre premier souvenir avec lieu, catégorie et photo.'}
          </p>
          <div className="mt-3 flex justify-center">
            <Button size="sm" onClick={() => setSheet({ open: true })} icon={<Plus size={14} />}>
              Ajouter un souvenir
            </Button>
          </div>
        </EmptyState>
      ) : (
        <HorizontalRail
          ariaLabel="Frise chronologique horizontale"
          stepPx={300}
          trackClassName="gap-3.5 pb-2 pt-1"
          watchKey={`${sorted.length}-${filterCat ?? 'all'}`}
        >
          {sorted.map((ev) => {
            const st = getStoryCategoryStyle(ev.category, customCategories);
            const locText = formatEventLocation(ev.location);
            const hasCoords = ev.location?.lat != null && ev.location?.lng != null;
            const displayLoc =
              locText || (hasCoords ? `${ev.location!.lat!.toFixed(3)}, ${ev.location!.lng!.toFixed(3)}` : '');
            const isExpanded = expandedId === ev.id;

            return (
              <div key={ev.id} className="flex w-[286px] shrink-0 snap-start flex-col">
                {/* Rail temporel horizontal au-dessus de chaque carte */}
                <div className="mb-2.5 flex items-center gap-2 pr-0">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full ring-4 ring-paper"
                    style={{ backgroundColor: st.hex }}
                    aria-hidden
                  />
                  <span className="shrink-0 text-[11px] font-bold text-ink">
                    {formatDate(ev.date, { day: 'numeric', month: 'short' })}
                  </span>
                  <span className="shrink-0 rounded-pill bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted shadow-sm">
                    {ev.date.slice(0, 4)}
                  </span>
                  <span className="-mr-3.5 h-[2px] flex-1 rounded-full bg-line" aria-hidden />
                </div>

                {/* Carte éditoriale haute lisibilité */}
                <article className="card flex flex-1 flex-col overflow-hidden transition-shadow hover:shadow-lift">
                  {/* Visuel uniforme (photo ou bandeau flat-design teinté) */}
                  <div className="relative h-32 w-full shrink-0 overflow-hidden">
                    {ev.image ? (
                      <>
                        <img
                          src={ev.image}
                          alt=""
                          draggable={false}
                          className="h-full w-full object-cover select-none"
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/15" />
                      </>
                    ) : (
                      <div
                        className="relative flex h-full w-full items-center justify-center"
                        style={{
                          background: `linear-gradient(135deg, ${st.hex}24 0%, ${st.hex}0A 100%)`,
                        }}
                      >
                        <span
                          className="pointer-events-none absolute -right-7 -bottom-7 h-28 w-28 rounded-full border-2 opacity-15"
                          style={{ borderColor: st.hex }}
                          aria-hidden
                        />
                        <span
                          className="pointer-events-none absolute -left-5 -top-5 h-20 w-20 rounded-full opacity-10"
                          style={{ backgroundColor: st.hex }}
                          aria-hidden
                        />
                        <span
                          className="grid h-12 w-12 place-items-center rounded-2xl bg-surface/90 shadow-sm"
                          style={{ color: st.hex }}
                        >
                          <FlatStoryCatIcon id={ev.category} size={24} />
                        </span>
                      </div>
                    )}

                    {/* Badge catégorie flottant */}
                    <span className="absolute left-3 top-3 inline-flex max-w-[190px] items-center gap-1.5 rounded-pill bg-surface/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm backdrop-blur-sm">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: st.hex }}
                        aria-hidden
                      />
                      <span className="truncate">{ev.category}</span>
                    </span>

                    {/* Bouton suppression (double appui) */}
                    <button
                      type="button"
                      onClick={() => remove(ev)}
                      aria-label={confirmId === ev.id ? 'Confirmer la suppression' : 'Supprimer ce souvenir'}
                      className={cx(
                        'tap absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full shadow-sm backdrop-blur-sm transition-colors',
                        confirmId === ev.id
                          ? 'bg-primary text-white'
                          : 'bg-surface/90 text-muted hover:bg-surface hover:text-ink',
                      )}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {/* Corps éditorial */}
                  <div className="flex flex-1 flex-col gap-2.5 p-4">
                    <h3 className="font-serif text-[18px] font-semibold leading-snug text-ink">{ev.title}</h3>

                    {displayLoc &&
                      (hasCoords ? (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${ev.location!.lat}&mlon=${ev.location!.lng}#map=15/${ev.location!.lat}/${ev.location!.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="tap inline-flex w-fit max-w-full items-center gap-1.5 rounded-control border border-line/80 bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-primary/40"
                        >
                          <MapPin size={12} className="shrink-0 text-primary" />
                          <span className="truncate">{displayLoc}</span>
                          <ExternalLink size={10} className="shrink-0 text-muted" />
                        </a>
                      ) : (
                        <span className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-control border border-line/80 bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink">
                          <MapPin size={12} className="shrink-0 text-primary" />
                          <span className="truncate">{displayLoc}</span>
                        </span>
                      ))}

                    {ev.description && (
                      <button
                        type="button"
                        onClick={() => setExpandedId((cur) => (cur === ev.id ? null : ev.id))}
                        className="text-left"
                      >
                        <p
                          className={cx(
                            'text-[13px] leading-relaxed text-muted',
                            !isExpanded && 'line-clamp-3',
                          )}
                        >
                          {ev.description}
                        </p>
                      </button>
                    )}
                  </div>
                </article>
              </div>
            );
          })}

          {/* Carte fin de frise pour ajouter rapidement un nouveau souvenir */}
          <div className="flex w-[168px] shrink-0 snap-start flex-col">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-full border-2 border-dashed border-primary/50 bg-paper" aria-hidden />
              <span className="text-[11px] font-semibold text-muted">Et la suite</span>
            </div>
            <button
              type="button"
              onClick={() => setSheet({ open: true })}
              className="tap flex flex-1 flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-surface/70 p-4 text-center transition-colors hover:border-primary/50 hover:bg-surface"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-primary/12 text-primary">
                <Plus size={20} />
              </span>
              <span className="font-serif text-sm font-semibold text-ink">Nouveau souvenir</span>
              <span className="text-[11px] leading-snug text-muted">Graver un moment à deux</span>
            </button>
          </div>
        </HorizontalRail>
      )}

      {/* Graphique temporel multi-échelles (1M · 6M · 12M · 2A · 5A · 10A) */}
      {state.events.length > 0 && (
        <MomentsTimelineChart
          events={sorted}
          customCategories={customCategories}
          activeCategoryFilter={filterCat}
        />
      )}

      <AddEventSheet open={sheet.open} initialDate={sheet.date} onClose={() => setSheet({ open: false })} />
    </div>
  );
}
