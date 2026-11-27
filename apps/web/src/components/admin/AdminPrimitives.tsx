/**
 * Composants d'interface sobres et réutilisables du Back-Office d'administration.
 * Design plat, bordures fines slate-200, chiffres tabulaires et contraste élevé.
 */
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '../../lib/utils';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral: 'border-slate-200 bg-slate-50 text-slate-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  danger: 'border-rose-200 bg-rose-50 text-rose-800',
  info: 'border-sky-200 bg-sky-50 text-sky-800',
};

const DOT_STYLES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-400',
  success: 'bg-emerald-600',
  warning: 'bg-amber-500',
  danger: 'bg-rose-600',
  info: 'bg-sky-600',
};

export function AdminStatusBadge({
  tone = 'neutral',
  dot = false,
  children,
  className,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight',
        BADGE_STYLES[tone],
        className,
      )}
    >
      {dot && <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', DOT_STYLES[tone])} aria-hidden />}
      {children}
    </span>
  );
}

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
      <div className="min-w-0 space-y-0.5">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{eyebrow}</p>
        )}
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminKpiCard({
  label,
  value,
  sub,
  icon: Icon,
  badge,
  badgeTone = 'neutral',
}: {
  label: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  badge?: string;
  badgeTone?: BadgeTone;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
          <Icon size={14} />
        </span>
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <p className="admin-num text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
        {badge && <AdminStatusBadge tone={badgeTone}>{badge}</AdminStatusBadge>}
      </div>
      <p className="mt-1.5 truncate text-[11px] text-slate-500">{sub}</p>
    </div>
  );
}

export function AdminPanel({
  title,
  subtitle,
  action,
  noPadding = false,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  noPadding?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/60 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </header>
      <div className={noPadding ? '' : 'p-4'}>{children}</div>
    </section>
  );
}

export function AdminBarRow({
  label,
  value,
  total,
  hint,
  barClass = 'bg-slate-800',
}: {
  label: string;
  value: number;
  total: number;
  hint?: string;
  barClass?: string;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-medium text-slate-700">{label}</span>
        <span className="admin-num shrink-0 font-mono text-[11px] text-slate-600">
          <strong className="font-semibold text-slate-900">{value}</strong>
          {hint ? ` · ${hint}` : ` (${pct} %)`}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={cx('h-full rounded-full transition-all', barClass)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function AdminActionButton({
  children,
  onClick,
  variant = 'secondary',
  disabled = false,
  icon,
  type = 'button',
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  icon?: ReactNode;
  type?: 'button' | 'submit';
  className?: string;
}) {
  const styles = {
    primary: 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800',
    secondary: 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900',
    danger: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
    ghost: 'border-transparent bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-45',
        styles,
        className,
      )}
    >
      {icon}
      {children}
    </button>
  );
}
