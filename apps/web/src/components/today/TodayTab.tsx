/** @lovandup-feature:cockpit */
import { useApp } from '../../store/AppContext';
import { Avatar, FlatAvatarGlyph } from '../ui';
import { formatDate, todayISO } from '../../lib/utils';
import { CoupleStatusCard } from './CoupleStatusCard';
import { DailyMood } from './DailyMood';
import type { TabScreenProps } from '../../App';

export function TodayTab(_props: TabScreenProps) {
  const { me, partners } = useApp();

  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <h1 className="mt-0.5 truncate whitespace-nowrap text-2xl font-semibold leading-tight text-ink sm:text-[26px]">
              Bonjour <span className="italic text-primary">{me.name}</span>
            </h1>
          </div>
          <Avatar emoji={me.emoji} color={me.color} size="md" />
        </div>

        {/* Partenaire en lecture seule (non cliquable) */}
        {partners.length > 0 && (
          <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-pill border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted shadow-sm">
            <span>{partners.length > 1 ? 'Partenaires :' : 'Partenaire :'}</span>
            {partners.map((p, idx) => (
              <span key={p.id} className="inline-flex items-center gap-1 text-ink">
                {idx > 0 && <span className="text-muted">&amp;</span>}
                <span
                  className="grid h-4 w-4 place-items-center rounded-pill text-white"
                  style={{ background: p.color }}
                >
                  <FlatAvatarGlyph id={p.emoji} size={10} />
                </span>
                <span>{p.name}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 1. Statut du couple (vignette compacte) */}
      <CoupleStatusCard />

      {/* 2. Météo du jour en 5 axes */}
      <DailyMood key={`mood-${me.id}`} />
    </div>
  );
}
