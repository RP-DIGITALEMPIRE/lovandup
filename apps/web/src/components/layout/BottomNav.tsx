import type { TabId } from '../../types';
import { ENABLED_TABS } from '../../config/navigation';
import { isDisputeActive } from '../../data/fightclub';
import { cx } from '../../lib/utils';
import { useApp } from '../../store/AppContext';

/**
 * @lovandup-feature:shell
 * Dock de navigation flottant Apple iOS Liquid Glass à berceau concave central.
 *
 * - Silhouette SVG continue en verre dépoli avec filet spéculaire supérieur
 * - Médaillon circulaire « Cockpit » en verre flottant au centre du berceau
 * - 4 vues latérales équilibrées (Douceur, Moments | Coach, Offrir) avec badges temps réel
 */
export function BottomNav({ tab, onChange }: { tab: TabId; onChange: (t: TabId) => void }) {
  const { state, me } = useApp();
  const challenges = state.truthDareChallenges ?? [];
  const coupons = state.offeredCoupons ?? [];
  const badges: Partial<Record<TabId, number>> = {
    coach: state.disputes.filter((d) => isDisputeActive(d.status)).length,
    games: challenges.filter(
      (c) =>
        (c.toId === me.id && c.status === 'pending_answer') ||
        (c.fromId === me.id && c.status === 'pending_validation'),
    ).length,
    partners: coupons.filter((c) => c.toId === me.id && c.status === 'pending').length,
  };

  const centerTab = ENABLED_TABS.find((t) => t.id === 'today') ?? ENABLED_TABS[2];
  const sideTabs = ENABLED_TABS.filter((t) => t.id !== centerTab.id);
  const leftTabs = sideTabs.slice(0, 2);
  const rightTabs = sideTabs.slice(2, 4);

  const CenterIcon = centerTab.icon;
  const centerActive = tab === centerTab.id;

  const renderSideTab = (item: (typeof ENABLED_TABS)[number]) => {
    const { id, label, icon: Icon } = item;
    const active = tab === id;
    const badge = badges[id] ?? 0;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onChange(id)}
        aria-current={active ? 'page' : undefined}
        className="tap relative flex h-full flex-1 flex-col items-center justify-end gap-1 pb-[9px]"
      >
        <span
          className={cx(
            'grid h-8 w-11 place-items-center rounded-pill transition-all duration-200',
            active
              ? 'bg-primary/15 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]'
              : 'text-muted hover:text-ink',
          )}
        >
          <Icon size={18} strokeWidth={active ? 2.25 : 1.8} />
        </span>
        <span
          className={cx(
            'text-[10px] leading-none tracking-[-0.01em] transition-colors',
            active ? 'font-semibold text-primary' : 'font-medium text-muted',
          )}
        >
          {label}
        </span>
        {badge > 0 && (
          <span className="absolute right-[16%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-semibold text-white shadow-[0_2px_6px_rgba(0,0,0,0.18)] ring-2 ring-surface/80">
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-7"
      aria-label="Navigation principale"
    >
      {/* Voile dégradé doux pour fondre le flux sous le dock en verre */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-paper via-paper/80 to-transparent"
      />

      <div className="pointer-events-auto relative mx-auto h-[64px] w-full">
        {/* Silhouette Liquid Glass : pilule flottante + encoche concave continue + reflet spéculaire */}
        <svg
          viewBox="0 0 390 64"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_14px_30px_rgba(15,23,42,0.14)]"
        >
          <defs>
            <linearGradient id="dockGlassSheen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="0.45" />
              <stop offset="45%" stopColor="white" stopOpacity="0.08" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 24,1 L 140,1 C 154,1 158,6 163,16 C 170,30 181,37 195,37 C 209,37 220,30 227,16 C 232,6 236,1 250,1 L 366,1 A 23,23 0 0 1 389,24 L 389,40 A 23,23 0 0 1 366,63 L 24,63 A 23,23 0 0 1 1,40 L 1,24 A 23,23 0 0 1 24,1 Z"
            style={{
              fill: 'var(--glass-bg-strong)',
              stroke: 'var(--glass-border)',
            }}
            strokeWidth="1.25"
          />
          <path
            d="M 24,1.6 L 140,1.6 C 154,1.6 158,6.6 163,16.6 C 170,30.6 181,37.6 195,37.6 C 209,37.6 220,30.6 227,16.6 C 232,6.6 236,1.6 250,1.6 L 366,1.6 A 22.4,22.4 0 0 1 388.4,24 L 388.4,40 A 22.4,22.4 0 0 1 366,62.4 L 24,62.4 A 22.4,22.4 0 0 1 1.6,40 L 1.6,24 A 22.4,22.4 0 0 1 24,1.6 Z"
            fill="url(#dockGlassSheen)"
            stroke="none"
          />
        </svg>

        {/* Médaillon circulaire Cockpit niché dans le berceau central */}
        <button
          type="button"
          onClick={() => onChange(centerTab.id)}
          aria-current={centerActive ? 'page' : undefined}
          aria-label={centerTab.label}
          className="tap group absolute -top-[24px] left-1/2 z-20 -translate-x-1/2"
        >
          <span
            className={cx(
              'grid h-[54px] w-[54px] place-items-center rounded-full border transition-all duration-300',
              centerActive
                ? 'scale-[1.04] border-white/40 bg-primary text-white shadow-lift'
                : 'text-ink group-hover:border-primary/40 group-hover:text-primary',
            )}
            style={
              centerActive
                ? {
                    boxShadow:
                      'inset 0 1.5px 0 rgba(255,255,255,0.45), 0 14px 28px -8px rgb(var(--color-primary) / 0.5)',
                  }
                : {
                    background: 'var(--glass-bg-strong)',
                    borderColor: 'var(--glass-border)',
                    boxShadow: 'var(--glass-specular), 0 10px 22px -6px rgba(15, 23, 42, 0.16)',
                    backdropFilter: 'blur(20px) saturate(180%)',
                    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                  }
            }
          >
            <CenterIcon size={23} strokeWidth={centerActive ? 2.25 : 1.9} />
          </span>
        </button>

        {/* Contenu des 5 emplacements (2 à gauche · libellé Cockpit au centre · 2 à droite) */}
        <div className="relative z-10 flex h-full items-center px-1.5">
          <div className="flex h-full flex-1 items-center">{leftTabs.map(renderSideTab)}</div>

          {/* Zone centrale sous le berceau : libellé aligné sur la même ligne de base */}
          <button
            type="button"
            onClick={() => onChange(centerTab.id)}
            aria-label={`Aller au ${centerTab.label}`}
            className="tap flex h-full w-[82px] shrink-0 flex-col items-center justify-end pb-[9px]"
          >
            <span
              className={cx(
                'text-[10px] leading-none tracking-[-0.01em] transition-colors',
                centerActive ? 'font-semibold text-primary' : 'font-medium text-muted',
              )}
            >
              {centerTab.label}
            </span>
          </button>

          <div className="flex h-full flex-1 items-center">{rightTabs.map(renderSideTab)}</div>
        </div>
      </div>
    </nav>
  );
}
