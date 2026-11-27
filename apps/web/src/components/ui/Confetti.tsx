import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { token } from '../../theme/themes';

const COLORS = [token('primary'), token('success'), token('accent'), token('ink'), token('primary', 0.45)];

/** Pluie de confettis géométriques flat-design (rubans, cercles, losanges — zéro emoji). */
export function Confetti({ burstKey }: { burstKey: number }) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!burstKey) return;
    setActive(true);
    const t = window.setTimeout(() => setActive(false), 2900);
    return () => window.clearTimeout(t);
  }, [burstKey]);

  const pieces = useMemo(
    () =>
      burstKey
        ? Array.from({ length: 36 }, (_, i) => ({
            id: `${burstKey}-${i}`,
            left: Math.random() * 100,
            dx: `${(Math.random() - 0.5) * 160}px`,
            rot: `${(Math.random() - 0.5) * 720}deg`,
            dur: `${1.35 + Math.random() * 1.05}s`,
            delay: `${Math.random() * 0.22}s`,
            color: COLORS[i % COLORS.length],
            shape: i % 3 === 0 ? 'circle' : i % 3 === 1 ? 'diamond' : 'ribbon',
            size: 6 + Math.random() * 5,
          }))
        : [],
    [burstKey],
  );

  if (!active || !burstKey) return null;

  return createPortal(
    <div key={burstKey} className="pointer-events-none fixed inset-0 z-[80] mx-auto max-w-md overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece absolute top-[16%]"
          style={
            {
              left: `${p.left}%`,
              '--dx': p.dx,
              '--rot': p.rot,
              '--dur': p.dur,
              animationDelay: p.delay,
            } as CSSProperties
          }
        >
          {p.shape === 'circle' ? (
            <span className="block rounded-full" style={{ width: p.size, height: p.size, background: p.color }} />
          ) : p.shape === 'diamond' ? (
            <span
              className="block rotate-45 rounded-[1px]"
              style={{ width: p.size, height: p.size, background: p.color }}
            />
          ) : (
            <span className="block rounded-[2px]" style={{ width: p.size * 0.8, height: p.size * 1.7, background: p.color }} />
          )}
        </span>
      ))}
    </div>,
    document.body,
  );
}
