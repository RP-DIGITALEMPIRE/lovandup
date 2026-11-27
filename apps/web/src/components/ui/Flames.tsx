import { Flame } from 'lucide-react';
import { cx } from '../../lib/utils';

interface FlamesProps {
  value: number;
  max?: number;
  size?: number;
  onChange?: (v: number) => void;
}

/** Jauge de tension en flammes (lecture seule ou interactive). */
export function Flames({ value, max = 5, size = 16, onChange }: FlamesProps) {
  return (
    <div className="flex items-center gap-0.5" role={onChange ? 'radiogroup' : 'img'} aria-label={`Tension ${value} sur ${max}`}>
      {Array.from({ length: max }, (_, i) => {
        const n = i + 1;
        const on = n <= value;
        const icon = (
          <Flame
            size={size}
            className={cx('transition-all duration-200', on ? 'fill-primary text-primary' : 'text-line')}
            strokeWidth={2}
          />
        );
        return onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} flamme${n > 1 ? 's' : ''}`}
            onClick={() => onChange(n)}
            className={cx('tap grid place-items-center rounded-control p-1.5', on && 'scale-105')}
          >
            {icon}
          </button>
        ) : (
          <span key={n}>{icon}</span>
        );
      })}
    </div>
  );
}
