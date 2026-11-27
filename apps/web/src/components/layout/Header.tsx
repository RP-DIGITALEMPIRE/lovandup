import { Settings2, UserPlus } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { FlatAvatarGlyph, FlatModeMark } from '../ui';
import { cx } from '../../lib/utils';
import { Logo } from './Logo';

/**
 * Barre supérieure persistante — style Apple iOS Liquid Glass.
 *
 * Affiche l'identité lov&Up, le badge de capacité de l'espace actif
 * ainsi que la capsule de profil utilisateur en verre dépoli.
 */
export function Header({ onOpenProfile }: { onOpenProfile: () => void }) {
  const { state, me, activeMembers, capacity, isSpaceFull } = useApp();

  return (
    <header className="glass-bar pt-safe sticky top-0 z-30 border-b border-[var(--glass-stroke)]">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Logo className="shrink-0 text-[21px] leading-none sm:text-[23px]" />
          <button
            type="button"
            onClick={onOpenProfile}
            title="Voir l'espace et le lien d'invitation"
            className={cx(
              'tap inline-flex shrink-0 items-center gap-1 rounded-pill px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] tabular-nums transition-colors',
              state.mode === 'trouple'
                ? 'bg-accent text-on-accent shadow-sm'
                : 'border border-primary/20 bg-primary/10 text-primary hover:bg-primary/15',
            )}
          >
            <FlatModeMark mode={state.mode} size={11} />
            {state.mode === 'trouple' ? 'Trouple' : 'Couple'} {activeMembers.length}/{capacity}
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isSpaceFull && (
            <button
              type="button"
              onClick={onOpenProfile}
              title="Inviter ton/ta partenaire"
              aria-label="Inviter ton partenaire"
              className="tap grid h-9 w-9 shrink-0 place-items-center rounded-pill border border-primary/25 bg-primary/10 text-primary backdrop-blur-md transition-colors hover:bg-primary/15"
            >
              <UserPlus size={15} strokeWidth={2.1} />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={`Mon profil (${me.name}) et paramètres`}
            title={`Mon profil : ${me.name}`}
            className="tap flex h-9 items-center gap-1.5 rounded-pill pl-1.5 pr-2.5 text-ink transition-all hover:border-primary/35"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--glass-specular), 0 4px 12px -4px rgba(15, 23, 42, 0.08)',
              backdropFilter: 'blur(16px) saturate(180%)',
              WebkitBackdropFilter: 'blur(16px) saturate(180%)',
            }}
          >
            <span
              className="grid h-6 w-6 shrink-0 place-items-center rounded-pill text-white shadow-sm"
              style={{ background: me.color }}
            >
              <FlatAvatarGlyph id={me.emoji} size={13} />
            </span>
            <span className="max-w-[74px] truncate text-xs font-semibold tracking-[-0.01em] sm:max-w-[96px]">
              {me.name}
            </span>
            <Settings2 size={13} strokeWidth={2} className="shrink-0 text-muted" />
          </button>
        </div>
      </div>
    </header>
  );
}
