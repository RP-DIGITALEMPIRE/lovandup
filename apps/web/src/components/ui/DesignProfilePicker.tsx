import { Check } from 'lucide-react';
import { THEMES, type DesignProfile, type ThemeId } from '../../theme/themes';
import { cx } from '../../lib/utils';
import { FlatAvatarGlyph, FlatDesignMark } from './FlatIcons';

interface DesignProfilePickerProps {
  value: ThemeId;
  onChange: (id: ThemeId) => void;
  compact?: boolean;
}

const FONT_FAMILIES: Record<ThemeId, string> = {
  editorial: "'Newsreader', Georgia, serif",
  solaire: "'Fraunces', Georgia, serif",
  pop: "'Bricolage Grotesque', sans-serif",
  nuit: "'Lora', Georgia, serif",
};

function MiniBrandPreview({ profile }: { profile: DesignProfile }) {
  const [, primary, success, accent] = profile.preview;
  const ink = profile.id === 'nuit' ? '#F3EFE8' : profile.id === 'editorial' ? primary : '#1F2421';

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="grid h-6 w-6 place-items-center"
        style={{
          color: primary,
          background: `${primary}1A`,
          borderRadius: profile.id === 'editorial' ? '6px' : profile.id === 'pop' ? '8px' : '9999px',
        }}
      >
        <FlatDesignMark themeId={profile.id} size={14} />
      </span>
      <span
        className="inline-flex items-baseline text-[17px] font-semibold leading-none tracking-tight"
        style={{ fontFamily: FONT_FAMILIES[profile.id], color: ink }}
      >
        lov
        {profile.id === 'pop' ? (
          <span
            className="mx-0.5 inline-grid h-4 w-4 -rotate-6 place-items-center rounded-full text-[10px] font-black text-white"
            style={{ background: primary }}
          >
            &amp;
          </span>
        ) : (
          <span
            className="mx-[1px] italic"
            style={{ color: profile.id === 'editorial' || profile.id === 'nuit' ? accent : primary }}
          >
            &amp;
          </span>
        )}
        Up
      </span>
      <span className="sr-only">{success}</span>
    </span>
  );
}

/**
 * Sélecteur visuel flat-design des 4 profils de design lov&Up (zéro emoji).
 * Aperçu en miniature : couleurs, formes des cartes, polices, logo et icônes flat.
 */
export function DesignProfilePicker({ value, onChange, compact = false }: DesignProfilePickerProps) {
  return (
    <div className={cx('grid gap-3', compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2')}>
      {THEMES.map((t) => {
        const selected = t.id === value;
        const [paper, primary, success, accent] = t.preview;
        const isDark = t.id === 'nuit';
        const cardSurface = isDark ? '#1F2321' : '#FFFFFF';
        const borderCol = isDark ? '#333A36' : t.id === 'editorial' ? '#E6E2DA' : '#E8E2D9';

        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(t.id)}
            className={cx(
              'tap relative flex flex-col gap-2.5 overflow-hidden border p-3 text-left transition-all',
              selected ? 'border-primary ring-2 ring-primary/30 shadow-soft' : 'border-line hover:border-primary/40',
            )}
            style={{
              background: paper,
              borderRadius: t.previewRadius,
            }}
          >
            {/* Mini-carte interne illustrant le logo & la forme du profil */}
            <div
              className="flex items-center justify-between gap-2 border px-2.5 py-2"
              style={{
                background: cardSurface,
                borderColor: borderCol,
                borderRadius: `calc(${t.previewRadius} * 0.65)`,
              }}
            >
              <MiniBrandPreview profile={t} />
              {selected && (
                <span
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-white"
                  style={{ background: primary }}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </div>

            {/* Détails typographiques & aperçu d'emblèmes flat */}
            <div className="space-y-1 px-0.5">
              <p
                className="text-sm font-bold leading-tight"
                style={{ color: isDark ? '#F3EFE8' : '#1E2823', fontFamily: FONT_FAMILIES[t.id] }}
              >
                {t.label}
              </p>
              {!compact && (
                <p className="text-[11px] leading-snug" style={{ color: isDark ? '#A2A8A4' : '#68706B' }}>
                  {t.subtitle}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="flex -space-x-1">
                  {[primary, success, accent].map((c) => (
                    <span
                      key={c}
                      className="h-4 w-4 rounded-full border-2"
                      style={{ background: c, borderColor: paper }}
                    />
                  ))}
                </span>
                <span className="flex items-center gap-1" style={{ color: primary }}>
                  {t.avatars.slice(0, 3).map((av) => (
                    <FlatAvatarGlyph key={av} id={av} size={13} />
                  ))}
                </span>
              </div>
              <p className="text-[10px] font-semibold" style={{ color: isDark ? '#A2A8A4' : '#68706B' }}>
                {t.fontSummary} · {t.shapeSummary}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
