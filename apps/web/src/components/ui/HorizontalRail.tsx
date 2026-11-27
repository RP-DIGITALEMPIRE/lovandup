import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clamp, cx } from '../../lib/utils';

interface HorizontalRailProps {
  children: ReactNode;
  ariaLabel: string;
  /** Pas de défilement des boutons ← / → en pixels (défaut : 296). */
  stepPx?: number;
  /** Classes supplémentaires appliquées au conteneur flex défilant. */
  trackClassName?: string;
  /** Affiche la barre de progression interactive et les flèches ← / → (défaut : true). */
  showControls?: boolean;
  /** Clé déclenchant le recalcul des dimensions (ex. nombre d'éléments ou filtre actif). */
  watchKey?: string | number;
}

interface ScrollMetrics {
  scrollable: boolean;
  canLeft: boolean;
  canRight: boolean;
  thumbPct: number;
  thumbLeftPct: number;
}

const INITIAL_METRICS: ScrollMetrics = {
  scrollable: false,
  canLeft: false,
  canRight: false,
  thumbPct: 100,
  thumbLeftPct: 0,
};

/**
 * Conteneur de défilement horizontal universel :
 *  - tactile natif (iOS / Android) et trackpad 2 doigts ;
 *  - glisser-déposer à la souris (desktop) sans perturber les clics sur boutons/liens ;
 *  - barre de progression cliquable + flèches ← / → dès que le contenu déborde.
 */
export function HorizontalRail({
  children,
  ariaLabel,
  stepPx = 296,
  trackClassName,
  showControls = true,
  watchKey,
}: HorizontalRailProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState<ScrollMetrics>(INITIAL_METRICS);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
  });
  const suppressClickRef = useRef(false);

  const measure = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const scrollable = maxScroll > 4;
    const ratio = el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1;
    const thumbPct = clamp(ratio * 100, 18, 100);
    const progress = maxScroll > 0 ? clamp(el.scrollLeft / maxScroll, 0, 1) : 0;
    const thumbLeftPct = progress * (100 - thumbPct);

    setMetrics((prev) => {
      const next: ScrollMetrics = {
        scrollable,
        canLeft: el.scrollLeft > 4,
        canRight: el.scrollLeft < maxScroll - 4,
        thumbPct,
        thumbLeftPct,
      };
      if (
        prev.scrollable === next.scrollable &&
        prev.canLeft === next.canLeft &&
        prev.canRight === next.canRight &&
        Math.abs(prev.thumbPct - next.thumbPct) < 0.25 &&
        Math.abs(prev.thumbLeftPct - next.thumbLeftPct) < 0.25
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    measure();
    const raf = window.requestAnimationFrame(measure);
    const onScroll = () => measure();
    el.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: false });
    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
      mo.disconnect();
    };
  }, [measure, watchKey]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * stepPx, behavior: 'smooth' });
  };

  const onTrackClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    const bar = barRef.current;
    if (!el || !bar) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const frac = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    el.scrollTo({ left: frac * maxScroll, behavior: 'smooth' });
  };

  // Glisser-déposer à la souris uniquement (le tactile reste 100 % natif)
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerType !== 'mouse') return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      el.style.scrollSnapType = 'none';
      setIsDragging(true);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (d.moved) {
      el.scrollLeft = d.startScrollLeft - dx;
    }
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const el = scrollerRef.current;
    if (el) el.style.scrollSnapType = '';
    if (d.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
      try {
        el?.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    d.active = false;
    d.moved = false;
    setIsDragging(false);
  };

  const onPointerLeave = () => {
    const d = dragRef.current;
    if (d.active && !d.moved) {
      d.active = false;
    }
  };

  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollByStep(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollByStep(-1);
    }
  };

  return (
    <div className="relative -mx-4 w-[calc(100%+2rem)] min-w-0">
      <div className="relative min-w-0">
        <div
          ref={scrollerRef}
          role="region"
          aria-label={ariaLabel}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={onPointerLeave}
          onClickCapture={onClickCapture}
          onDragStart={(e) => e.preventDefault()}
          onKeyDown={onKeyDown}
          className={cx(
            'no-scrollbar flex w-full items-stretch overflow-x-auto overscroll-x-contain scroll-px-4 px-4 outline-none',
            isDragging ? 'cursor-grabbing select-none' : 'cursor-grab snap-x snap-proximity',
            trackClassName,
          )}
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
        >
          {children}
        </div>

        {/* Estompe visuelle discrète sur le bord droit quand la suite déborde */}
        {metrics.canRight && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-paper/85 to-transparent"
          />
        )}
      </div>

      {/* Indicateur de position cliquable + flèches ← / → */}
      {showControls && metrics.scrollable && (
        <div className="mt-1.5 flex items-center gap-3 px-4">
          <div
            ref={barRef}
            role="presentation"
            onClick={onTrackClick}
            className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-line/70"
            title="Cliquer pour naviguer"
          >
            <span
              className="absolute bottom-0 top-0 rounded-full bg-primary/70 transition-[left,width] duration-100"
              style={{
                width: `${metrics.thumbPct}%`,
                left: `${metrics.thumbLeftPct}%`,
              }}
            />
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label="Défiler vers la gauche"
              disabled={!metrics.canLeft}
              onClick={() => scrollByStep(-1)}
              className="tap grid h-7 w-7 place-items-center rounded-full border border-line bg-surface text-ink shadow-sm transition-opacity hover:border-primary/40 disabled:opacity-30"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              aria-label="Défiler vers la droite"
              disabled={!metrics.canRight}
              onClick={() => scrollByStep(1)}
              className="tap grid h-7 w-7 place-items-center rounded-full border border-line bg-surface text-ink shadow-sm transition-opacity hover:border-primary/40 disabled:opacity-30"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
