import { useState } from 'react';
import { Palette, RotateCcw, Save, Sparkles } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button, Card, DesignProfilePicker, FlatModeMark, Segmented, useToast } from '../ui';
import { AdminActionButton, AdminPageHeader } from './AdminPrimitives';
import { getDesignProfile } from '../../theme/themes';
import { clearDesignOverrides, loadDesignOverrides, saveDesignOverrides, type DesignOverrides } from '../../theme/customTokens';
import { BRAND } from '../../config/brand';
import { logAdminEvent } from '../../lib/adminAuth';
import { ENABLE_TROUPLE } from '../../config/features';
import { genInviteCode, todayISO } from '../../lib/utils';

const COLOR_FIELDS = [
  { key: 'primary', label: 'Couleur signature (Primary)', fallback: '#E06D53' },
  { key: 'success', label: 'Apaisement / Givings (Success)', fallback: '#6B9080' },
  { key: 'accent', label: 'Moments forts / RDV (Accent)', fallback: '#F4A261' },
  { key: 'paper', label: 'Fond principal (Paper)', fallback: '#FAF8F5' },
] as const;

export function AdminDesignPanel() {
  const { state, update } = useApp();
  const toast = useToast();
  const [overrides, setOverrides] = useState<DesignOverrides>(loadDesignOverrides);

  const setColor = (key: (typeof COLOR_FIELDS)[number]['key'], hex: string) => {
    const next: DesignOverrides = {
      ...overrides,
      colors: { ...overrides.colors, [key]: hex },
    };
    setOverrides(next);
    saveDesignOverrides(next);
  };

  const setBrand = (patch: NonNullable<DesignOverrides['brand']>) => {
    const next: DesignOverrides = {
      ...overrides,
      brand: {
        start: overrides.brand?.start ?? BRAND.logo.parts.start,
        symbol: overrides.brand?.symbol ?? BRAND.logo.parts.symbol,
        end: overrides.brand?.end ?? BRAND.logo.parts.end,
        tagline: overrides.brand?.tagline ?? BRAND.tagline,
        ...patch,
      },
    };
    setOverrides(next);
  };

  const saveBrand = () => {
    saveDesignOverrides(overrides);
    logAdminEvent('Design & Marque', 'Surcharges visuelles enregistrées');
    toast('Identité visuelle appliquée en direct', 'success');
  };

  const resetDesign = () => {
    clearDesignOverrides();
    setOverrides({});
    logAdminEvent('Design réinitialisé', 'Palette et logo remis aux valeurs du code source');
    toast('Design d’origine restauré', 'success');
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Identité & Apparence"
        title="Design, Marque & Configuration"
        description="Pilotez le thème grand public (4 palettes), les surcharges tokens et l’identité lov&Up."
        actions={
          <AdminActionButton variant="secondary" onClick={resetDesign} icon={<RotateCcw size={13} />}>
            Restaurer d’origine
          </AdminActionButton>
        }
      />

      {/* Thème global + Espace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Palette size={18} className="text-primary" />
            <h2 className="text-lg font-semibold">Profil de design actif (4 typologies)</h2>
          </div>
          <DesignProfilePicker
            value={state.theme}
            onChange={(id) => {
              const p = getDesignProfile(id);
              update((s) => ({ ...s, theme: id }));
              logAdminEvent('Changement de design', `Profil passé sur ${p.label}`);
              toast(`Profil « ${p.label} » appliqué`, 'success');
            }}
          />

          <div className="space-y-3 border-t border-line pt-4">
            <span className="label">Surcharges de tokens en direct</span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COLOR_FIELDS.map((f) => {
                const val = overrides.colors?.[f.key] ?? f.fallback;
                return (
                  <label key={f.key} className="flex items-center justify-between gap-2 rounded-control border border-line bg-paper px-3 py-2 text-xs font-semibold">
                    <span className="truncate">{f.label}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted">{val}</span>
                      <input
                        type="color"
                        value={val}
                        onChange={(e) => setColor(f.key, e.target.value)}
                        className="h-7 w-7 cursor-pointer rounded-md border-0 bg-transparent p-0"
                      />
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Marque & Espace */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-primary" />
            <h2 className="text-lg font-semibold">Logo &amp; Espace relationnel</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="label">Préfixe</label>
              <input
                className="input py-2 text-sm"
                value={overrides.brand?.start ?? BRAND.logo.parts.start}
                onChange={(e) => setBrand({ start: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Symbole</label>
              <input
                className="input py-2 text-center text-sm"
                value={overrides.brand?.symbol ?? BRAND.logo.parts.symbol}
                onChange={(e) => setBrand({ symbol: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Suffixe</label>
              <input
                className="input py-2 text-sm"
                value={overrides.brand?.end ?? BRAND.logo.parts.end}
                onChange={(e) => setBrand({ end: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">Slogan (titre de page)</label>
            <input
              className="input py-2 text-sm"
              value={overrides.brand?.tagline ?? BRAND.tagline}
              onChange={(e) => setBrand({ tagline: e.target.value })}
            />
          </div>

          <Button size="sm" onClick={saveBrand} icon={<Save size={15} />}>
            Appliquer le nom &amp; slogan
          </Button>

          <div className="space-y-3 border-t border-line pt-4">
            <span className="label">{ENABLE_TROUPLE ? 'Mode d’espace & Date de départ' : 'Date de départ du couple'}</span>
            {ENABLE_TROUPLE && (
              <Segmented
                size="sm"
                value={state.mode}
                onChange={(mode) => {
                  update((s) => ({
                    ...s,
                    mode,
                    inviteCode: genInviteCode(),
                    activeMemberId: mode === 'couple' && s.activeMemberId === 'charlie' ? 'alex' : s.activeMemberId,
                  }));
                  logAdminEvent('Configuration espace', `Mode basculé en ${mode}`);
                }}
                options={[
                  {
                    value: 'couple',
                    label: (
                      <>
                        <FlatModeMark mode="couple" size={14} /> Couple (2)
                      </>
                    ),
                  },
                  {
                    value: 'trouple',
                    label: (
                      <>
                        <FlatModeMark mode="trouple" size={14} /> Trouple (3)
                      </>
                    ),
                  },
                ]}
              />
            )}
            <input
              type="date"
              className="input py-2 text-sm"
              value={state.startDate}
              max={todayISO()}
              onChange={(e) => e.target.value && update((s) => ({ ...s, startDate: e.target.value }))}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
