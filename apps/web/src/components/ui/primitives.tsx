/**
 * Primitives UI harmonisées lov&Up — Apple iOS Liquid Glass.
 *
 * Centralise les briques réutilisables (Card, Chip, IconButton, SectionHeader,
 * EmptyState, Avatar) afin d'assurer une géométrie, une typographie et un
 * rendu verre dépoli strictement cohérents sur toute l'application.
 */
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/utils';
import { FlatAvatarGlyph } from './FlatIcons';

/* ─────────────── Card (surface Liquid Glass) ─────────────── */
export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}
const PADDING = { none: '', sm: 'p-3', md: 'p-4', lg: 'p-5' };

export function Card({ padding = 'md', className, ...rest }: CardProps) {
  return <div className={cx('card', PADDING[padding], className)} {...rest} />;
}

/* ─────────────── Chip (pastille sélectionnable) ─────────────── */
export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  /** Couleur personnalisée quand actif (ex : couleur d'un membre). */
  activeColor?: string;
}

export function Chip({ active, activeColor, className, style, type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cx('chip', active ? 'chip-on' : 'chip-off', className)}
      style={active && activeColor ? { background: activeColor, borderColor: activeColor, ...style } : style}
      {...rest}
    />
  );
}

/* ─────────────── IconButton ─────────────── */
export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md' | 'lg';
}
const ICON_SIZES = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-[52px] w-[52px] rounded-control' };

export function IconButton({ label, size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  return <button type={type} aria-label={label} title={label} className={cx('icon-btn', ICON_SIZES[size], className)} {...rest} />;
}

/* ─────────────── SectionHeader ─────────────── */
export type Tone = 'primary' | 'success' | 'accent' | 'muted';
const TONES: Record<Tone, string> = {
  primary: 'text-primary',
  success: 'text-success',
  accent: 'text-accent',
  muted: 'text-muted',
};

export interface SectionHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  tone?: Tone;
  right?: ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}

export function SectionHeader({ eyebrow, title, tone = 'primary', right, as: Tag = 'h2', className }: SectionHeaderProps) {
  return (
    <div className={cx('flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        {eyebrow && <p className={cx('eyebrow', TONES[tone])}>{eyebrow}</p>}
        <Tag className="section-title">{title}</Tag>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

/* ─────────────── EmptyState (icône flat-design en capsule verre) ─────────────── */
export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2.5 px-6 py-10 text-center">
      <span
        className="grid h-12 w-12 place-items-center rounded-control text-primary"
        style={{
          background: 'rgb(var(--color-primary) / 0.12)',
          border: '1px solid rgb(var(--color-primary) / 0.2)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.5)',
        }}
      >
        {icon}
      </span>
      <p className="font-serif text-[17px] font-semibold tracking-[-0.015em] text-ink">{title}</p>
      {children && <div className="max-w-xs text-sm text-muted">{children}</div>}
    </div>
  );
}

/* ─────────────── Avatar (membre — emblème flat-design) ─────────────── */
export function Avatar({
  emoji,
  color,
  size = 'md',
}: {
  emoji: string;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const box = {
    xs: 'h-6 w-6 rounded-pill',
    sm: 'h-8 w-8 rounded-pill',
    md: 'h-12 w-12 rounded-control',
    lg: 'h-14 w-14 rounded-card',
  }[size];
  const glyphSize = { xs: 14, sm: 16, md: 24, lg: 28 }[size];
  return (
    <span
      className={cx('grid shrink-0 place-items-center', box)}
      style={{
        background: `color-mix(in srgb, ${color} 15%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 22%, transparent)`,
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        color,
      }}
    >
      <FlatAvatarGlyph id={emoji} size={glyphSize} />
    </span>
  );
}
