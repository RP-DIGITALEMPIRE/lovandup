import { useMemo, useState } from 'react';
import { Award, ChevronLeft, ChevronRight, MapPin, Plus } from 'lucide-react';
import { Button, Card, FlatStoryCatIcon, IconButton } from '../ui';
import { formatEventLocation, getStoryCategoryStyle } from '../../data/storyCategories';
import { cx, formatDate, toISO, todayISO } from '../../lib/utils';
import type { CustomEventCategory, StoryEvent } from '../../types';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

interface CalendarViewProps {
  events: StoryEvent[];
  customCategories?: CustomEventCategory[];
  startDate: string;
  onAddAt: (date: string) => void;
}

export function CalendarView({ events, customCategories = [], startDate, onAddAt }: CalendarViewProps) {
  const today = todayISO();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState(today);

  const byDate = useMemo(() => {
    const map = new Map<string, StoryEvent[]>();
    events.forEach((e) => map.set(e.date, [...(map.get(e.date) ?? []), e]));
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const offset = (cursor.getDay() + 6) % 7;
    const count = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: count }, (_, i) => toISO(new Date(cursor.getFullYear(), cursor.getMonth(), i + 1))),
    ];
  }, [cursor]);

  const isAnniversary = (iso: string) => iso > startDate && iso.slice(5) === startDate.slice(5);
  const move = (delta: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  const selectedEvents = byDate.get(selected) ?? [];
  const monthLabel = cursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <IconButton label="Mois précédent" size="sm" onClick={() => move(-1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <p className="font-serif text-lg font-semibold capitalize">{monthLabel}</p>
          <IconButton label="Mois suivant" size="sm" onClick={() => move(1)}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center tabular-nums">
          {WEEKDAYS.map((d, i) => (
            <span key={i} className="pb-1 text-[11px] font-bold text-muted">
              {d}
            </span>
          ))}
          {cells.map((iso, i) =>
            iso ? (
              <button
                key={iso}
                type="button"
                onClick={() => setSelected(iso)}
                className={cx(
                  'tap relative flex aspect-square flex-col items-center justify-center rounded-control text-sm',
                  iso === selected ? 'bg-ink font-bold text-on-ink' : iso === today ? 'bg-primary/10 font-bold text-primary' : 'text-ink',
                )}
              >
                {Number(iso.slice(8))}
                <span className="absolute bottom-1 flex gap-0.5">
                  {(byDate.get(iso) ?? []).slice(0, 3).map((e) => {
                    const st = getStoryCategoryStyle(e.category, customCategories);
                    return <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: st.hex }} />;
                  })}
                </span>
                {isAnniversary(iso) && (
                  <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-accent" title="Anniversaire" />
                )}
              </button>
            ) : (
              <span key={`blank-${i}`} />
            ),
          )}
        </div>
      </Card>

      <div className="space-y-2">
        <p className="text-sm font-semibold capitalize text-muted">
          {formatDate(selected, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        {isAnniversary(selected) && (
          <p className="flex items-center gap-2 rounded-control bg-accent/20 px-4 py-2.5 text-sm font-semibold text-on-accent">
            <Award size={16} /> Anniversaire de votre rencontre
          </p>
        )}
        {selectedEvents.map((e) => {
          const st = getStoryCategoryStyle(e.category, customCategories);
          const locText = formatEventLocation(e.location);
          return (
            <Card key={e.id} padding="sm" className="flex items-center gap-3">
              {e.image ? (
                <img src={e.image} alt="" loading="lazy" decoding="async" className="h-12 w-12 rounded-control object-cover" />
              ) : (
                <span
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-control"
                  style={{ background: `color-mix(in srgb, ${st.hex} 14%, transparent)`, color: st.hex }}
                >
                  <FlatStoryCatIcon id={e.category} size={22} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{e.title}</p>
                <p className="text-xs text-muted">{e.category}</p>
                {locText && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted">
                    <MapPin size={11} className="shrink-0 text-primary" /> {locText}
                  </p>
                )}
              </div>
            </Card>
          );
        })}
        {selectedEvents.length === 0 && (
          <Button variant="ghost" block icon={<Plus size={16} />} onClick={() => onAddAt(selected)}>
            Ajouter un souvenir ce jour-là
          </Button>
        )}
      </div>
    </div>
  );
}
