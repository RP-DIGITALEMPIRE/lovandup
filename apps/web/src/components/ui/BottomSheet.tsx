import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cx } from '../../lib/utils';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Tiroir modal coulissant depuis le bas — style Apple iOS Liquid Glass.
 *
 * - Voile d'arrière-plan adouci avec flou optique
 * - Surface en verre dépoli haute densité (`blur(32px) saturate(190%)`) et filet spéculaire
 * - Fermeture fluide au tap, touche Échap ou glissement vertical avec détection de vélocité
 */
export function BottomSheet({ open, onClose, title, subtitle, children, footer }: BottomSheetProps) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStart = useRef<{ y: number; time: number } | null>(null);
  const dragYRef = useRef(0);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setDragY(0);
      dragYRef.current = 0;
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), 320);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStart.current = { y: e.clientY, time: performance.now() };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    const dy = Math.max(0, e.clientY - dragStart.current.y);
    dragYRef.current = dy;
    setDragY(dy);
  };

  const onPointerUp = () => {
    if (!dragStart.current) return;
    const elapsed = Math.max(1, performance.now() - dragStart.current.time);
    const velocity = dragYRef.current / elapsed; // px/ms
    const shouldClose = dragYRef.current > 105 || (dragYRef.current > 40 && velocity > 0.45);
    dragStart.current = null;
    setIsDragging(false);
    if (shouldClose) {
      onClose();
    } else {
      dragYRef.current = 0;
      setDragY(0);
    }
  };

  const backdropOpacity = visible ? Math.max(0.15, 1 - dragY / 360) : 0;

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-center">
      <div className="relative h-full w-full max-w-md overflow-hidden">
        <button
          type="button"
          aria-label="Fermer"
          onClick={onClose}
          className={cx(
            'absolute inset-0 bg-black/30 backdrop-blur-[6px]',
            !isDragging && 'transition-opacity duration-300',
          )}
          style={{ opacity: backdropOpacity }}
        />
        <div
          role="dialog"
          aria-modal="true"
          className={cx(
            'absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[2rem] shadow-2xl will-change-transform',
            !isDragging && 'transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]',
          )}
          style={{
            transform: visible ? `translate3d(0, ${dragY}px, 0)` : 'translate3d(0, 100%, 0)',
            background: 'var(--glass-bg-strong)',
            borderTop: '1px solid var(--glass-border)',
            boxShadow: 'var(--glass-specular), 0 -18px 48px -14px rgba(15, 23, 42, 0.24)',
            backdropFilter: 'blur(32px) saturate(190%)',
            WebkitBackdropFilter: 'blur(32px) saturate(190%)',
          }}
        >
          <div
            className="cursor-grab touch-none select-none px-5 pb-3 pt-3 active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/20" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h2>
                {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label="Fermer"
                className="tap -mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink"
                style={{
                  background: 'var(--glass-bg-subtle)',
                  border: '1px solid var(--glass-stroke)',
                }}
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
          {footer && (
            <div
              className="border-t border-[var(--glass-stroke)] px-5 pb-safe pt-3"
              style={{ background: 'var(--glass-bg)' }}
            >
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
