import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Contrôle segmenté natif style Apple iOS Liquid Glass.
 *
 * Piste en verre dépoli encastrée + curseur glissant lumineux avec filet spéculaire.
 */
export function Segmented<T extends string>({ value, onChange, options, size = 'md', className }: SegmentedProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div
      className={cx('relative flex rounded-control p-1', className)}
      style={{
        background: 'var(--glass-bg-subtle)',
        border: '1px solid var(--glass-stroke)',
        backdropFilter: 'blur(16px) saturate(160%)',
        WebkitBackdropFilter: 'blur(16px) saturate(160%)',
        boxShadow: 'inset 0 1px 2px rgba(15, 23, 42, 0.05)',
      }}
    >
      <div
        aria-hidden="true"
        className="absolute bottom-1 top-1 rounded-[calc(var(--radius-control)-4px)] transition-all duration-300 ease-out"
        style={{
          width: `calc((100% - 0.5rem) / ${options.length})`,
          left: `calc(0.25rem + ${index} * (100% - 0.5rem) / ${options.length})`,
          background: 'var(--glass-bg-strong)',
          border: '1px solid var(--glass-border)',
          boxShadow: 'var(--glass-specular), 0 4px 12px -4px rgba(15, 23, 42, 0.12)',
        }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'tap relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-4px)] font-semibold tracking-[-0.01em] transition-colors',
            size === 'sm' ? 'py-1.5 text-xs' : 'py-2 text-[13px]',
            o.value === value ? 'text-ink' : 'text-muted hover:text-ink/80',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
