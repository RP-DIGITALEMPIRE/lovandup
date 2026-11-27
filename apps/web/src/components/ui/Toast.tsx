import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../lib/utils';

type Tone = 'default' | 'success' | 'warning';
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

/**
 * Fournisseur de notifications flottantes — style pilule Liquid Glass (Dynamic Island).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);
  const timers = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    const t = timers.current.get(id);
    if (t) {
      window.clearTimeout(t);
      timers.current.delete(id);
    }
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const show = useCallback(
    (message: string, tone: Tone = 'default') => {
      const id = ++counter.current;
      setToasts((t) => [...t.slice(-1), { id, message, tone }]);
      const timer = window.setTimeout(() => dismiss(id), 2700);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((t) => window.clearTimeout(t));
      map.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[70] mx-auto flex max-w-md flex-col items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            role="status"
            onClick={() => dismiss(t.id)}
            className={cx(
              'animate-toast tap pointer-events-auto flex max-w-full items-center gap-2 rounded-full border px-4 py-2.5 text-center text-[13px] font-semibold tracking-[-0.01em] shadow-[0_14px_32px_-10px_rgba(15,23,42,0.28)] backdrop-blur-2xl backdrop-saturate-[180%]',
              t.tone === 'success' && 'border-white/25 bg-success/95 text-white',
              t.tone === 'warning' && 'border-white/25 bg-accent/95 text-on-accent',
              t.tone === 'default' && 'border-white/20 bg-ink/90 text-on-ink',
            )}
            style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 14px 32px -10px rgba(15,23,42,0.28)' }}
          >
            {t.message}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
