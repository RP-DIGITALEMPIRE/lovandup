/** @lovandup-feature:profile */
import { useEffect, useState } from 'react';
import { ENABLE_TROUPLE } from '../../config/features';
import { Check, Copy, Link2, Lock, LogOut, Palette, RefreshCw, RotateCcw, Shield, Store, UserPlus, Users } from 'lucide-react';
import {
  AVATAR_LABELS,
  Avatar,
  BottomSheet,
  Button,
  Card,
  Chip,
  DesignProfilePicker,
  FlatAvatarGlyph,
  FlatDesignMark,
  FlatLoveLanguageIcon,
  FlatModeMark,
  IconButton,
  Segmented,
  normalizeAvatarId,
  useToast,
} from '../ui';
import { useApp } from '../../store/AppContext';
import { CURVE_COLORS, DEMO_MEMBERS, LOVE_LANGUAGES } from '../../data/mockData';
import { copyToClipboard, cx, genInviteCode, todayISO } from '../../lib/utils';
import { THEMES, type ThemeId } from '../../theme/themes';
import type { LoveLanguage, Member, RelationMode } from '../../types';

interface ProfileSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenAdmin?: () => void;
  onOpenPartnerPortal?: () => void;
  onSimulatePartnerInvite?: (code: string) => void;
}

export function ProfileSheet({
  open,
  onClose,
  onOpenAdmin,
  onOpenPartnerPortal,
  onSimulatePartnerInvite,
}: ProfileSheetProps) {
  const {
    state,
    design,
    me,
    activeMembers,
    capacity,
    isSpaceFull,
    pendingSlots,
    inviteUrl,
    update,
    logoutUser,
    reopenOnboarding,
    resetDemo,
  } = useApp();
  const toast = useToast();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) setConfirmReset(false);
  }, [open]);

  const setMode = (mode: RelationMode) => {
    if (mode === state.mode) return;
    if (mode === 'couple' && (state.joinedMemberIds.length > 2 || me.id === 'charlie')) {
      toast('Impossible de passer en mode Couple : 3 membres sont déjà inscrits dans cet espace.', 'warning');
      return;
    }
    update((s) => ({
      ...s,
      mode,
      inviteCode: genInviteCode(),
    }));
    toast(
      mode === 'trouple'
        ? 'Mode Trouple activé (3 places) — un nouveau lien est prêt'
        : 'Mode Couple activé (2 places)',
      'success',
    );
  };

  const setTheme = (theme: ThemeId) => {
    if (theme === state.theme) return;
    update((s) => ({ ...s, theme }));
    const meta = THEMES.find((t) => t.id === theme);
    if (meta) toast(`Design « ${meta.label} » activé`);
  };

  const patchMe = (patch: Partial<Member>) =>
    update((s) => ({ ...s, members: { ...s.members, [me.id]: { ...s.members[me.id], ...patch } } }));

  const ensureName = () => {
    if (!me.name.trim()) patchMe({ name: DEMO_MEMBERS[me.id].name });
  };

  const setKiff = (i: number, value: string) => {
    const kiffs = [...me.kiffs];
    while (kiffs.length < 3) kiffs.push('');
    kiffs[i] = value;
    patchMe({ kiffs });
  };

  const copyCode = async () => {
    const ok = await copyToClipboard(state.inviteCode);
    setCopiedCode(ok);
    toast(ok ? 'Code d’invitation copié' : 'Copie impossible', ok ? 'success' : 'warning');
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const copyLink = async () => {
    const ok = await copyToClipboard(inviteUrl);
    setCopiedLink(ok);
    toast(ok ? 'Lien d’invitation copié' : 'Copie impossible', ok ? 'success' : 'warning');
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const doReset = () => {
    resetDemo();
    setConfirmReset(false);
    toast('Données de démo réinitialisées', 'success');
    onClose();
  };

  const currentAvatarId = normalizeAvatarId(me.emoji);

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        ensureName();
        onClose();
      }}
      title="Profil & Espace"
      subtitle="Configure votre espace relationnel, ton design et ton profil."
      footer={
        <Button
          block
          onClick={() => {
            ensureName();
            onClose();
          }}
        >
          Terminé
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Espace & Invitation */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={18} className="text-primary" />
              <h3 className="text-lg font-semibold">Notre espace</h3>
            </div>
            <span
              className={cx(
                'inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-[11px] font-bold tabular-nums',
                isSpaceFull ? 'bg-success/15 text-success' : 'bg-accent/25 text-on-accent',
              )}
            >
              {isSpaceFull ? <Lock size={11} /> : null}
              {activeMembers.length}/{capacity} {isSpaceFull ? 'Complet' : `· ${pendingSlots} libre`}
            </span>
          </div>

          {ENABLE_TROUPLE && (
            <Segmented
              value={state.mode}
              onChange={setMode}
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

          {isSpaceFull ? (
            <div className="space-y-2 rounded-control border border-success/35 bg-success/10 p-3.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-success">
                <Lock size={15} />
                <span>
                  {state.mode === 'trouple' ? 'Trouple' : 'Couple'} au complet ({activeMembers.length}/{capacity})
                </span>
              </div>
              <p className="leading-relaxed text-ink/80">
                Le lien d’invitation (<code>{state.inviteCode}</code>) a été utilisé et est désormais <b>verrouillé</b> : personne d’autre ne peut rejoindre cet espace.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeMembers.map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1.5 rounded-pill bg-surface px-2.5 py-1 text-[11px] font-semibold">
                    <span style={{ color: m.color }}>
                      <FlatAvatarGlyph id={m.emoji} size={13} />
                    </span>
                    {m.name}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <span className="label">Lien &amp; code d’invitation ({pendingSlots} place restante)</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyCode}
                  className="tap flex flex-1 items-center justify-between rounded-control border border-dashed border-primary/50 bg-primary/5 px-4 py-3"
                >
                  <span className="font-mono text-2xl font-bold tracking-[0.28em] text-primary">{state.inviteCode}</span>
                  {copiedCode ? <Check size={20} className="text-success" /> : <Copy size={20} className="text-primary" />}
                </button>
                <IconButton
                  label="Générer un nouveau code"
                  size="lg"
                  onClick={() => {
                    update((s) => ({ ...s, inviteCode: genInviteCode() }));
                    toast('Nouveau code généré');
                  }}
                >
                  <RefreshCw size={18} />
                </IconButton>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  block
                  className="flex-1"
                  onClick={copyLink}
                  icon={copiedLink ? <Check size={15} /> : <Link2 size={15} />}
                >
                  {copiedLink ? 'Lien copié' : 'Copier le lien d’invitation'}
                </Button>
              </div>

              {onSimulatePartnerInvite && (
                <button
                  type="button"
                  onClick={() => onSimulatePartnerInvite(state.inviteCode)}
                  className="tap flex w-full items-center justify-center gap-1.5 rounded-control border border-line bg-paper px-3 py-2 text-xs font-semibold text-muted hover:text-ink"
                >
                  <UserPlus size={14} className="text-success" /> Simuler l’inscription du partenaire via ce lien
                </button>
              )}
            </div>
          )}

          <div>
            <label className="label" htmlFor="start-date">
              Ensemble depuis le
            </label>
            <input
              id="start-date"
              type="date"
              className="input"
              value={state.startDate}
              max={todayISO()}
              onChange={(e) => e.target.value && update((s) => ({ ...s, startDate: e.target.value }))}
            />
          </div>
        </Card>

        {/* Apparence & Profil de Design */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette size={18} className="text-primary" />
              <h3 className="text-lg font-semibold">Style &amp; Design</h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-muted">
              <FlatDesignMark themeId={design.id} size={13} className="text-primary" /> {design.label}
            </span>
          </div>
          <p className="text-xs text-muted">
            Change l’identité complète (couleurs, formes, polices, logo et icônes). Tu peux revenir à ton design précédent en 1 tap.
          </p>
          <DesignProfilePicker value={state.theme} onChange={setTheme} compact />
        </Card>

        {/* Profil */}
        <Card className="space-y-5">
          <div className="flex items-center gap-3">
            <Avatar emoji={me.emoji} color={me.color} size="md" />
            <div className="min-w-0">
              <h3 className="text-lg font-semibold">Mon profil</h3>
              <p className="truncate text-xs text-muted">
                {me.name || DEMO_MEMBERS[me.id].name}
                {me.email ? ` · ${me.email}` : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">
                Prénom
              </label>
              <input
                id="name"
                className="input"
                value={me.name}
                maxLength={16}
                placeholder={DEMO_MEMBERS[me.id].name}
                onChange={(e) => patchMe({ name: e.target.value })}
                onBlur={ensureName}
              />
            </div>
            <div>
              <label className="label" htmlFor="prof-email">
                E-mail
              </label>
              <input
                id="prof-email"
                type="email"
                className="input"
                value={me.email ?? ''}
                placeholder="toi@exemple.fr"
                onChange={(e) => patchMe({ email: e.target.value })}
              />
            </div>
          </div>

          <div>
            <span className="label">Emblème de profil</span>
            <div className="grid grid-cols-6 gap-2">
              {design.avatars.map((av) => (
                <button
                  key={av}
                  type="button"
                  aria-label={AVATAR_LABELS[av]}
                  aria-pressed={currentAvatarId === av}
                  onClick={() => patchMe({ emoji: av })}
                  className={cx(
                    'tap grid aspect-square place-items-center rounded-control border transition-colors',
                    currentAvatarId === av ? 'border-primary bg-primary/12 text-primary' : 'border-line bg-surface text-muted hover:text-ink',
                  )}
                >
                  <FlatAvatarGlyph id={av} size={20} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label">Couleur de courbe</span>
            <div className="flex flex-wrap gap-2.5">
              {CURVE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Couleur ${c}`}
                  aria-pressed={me.color === c}
                  onClick={() => patchMe({ color: c })}
                  className={cx('tap h-9 w-9 rounded-full ring-offset-2 ring-offset-surface', me.color === c && 'ring-2 ring-ink')}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="label">Langage d’amour principal</span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(LOVE_LANGUAGES) as LoveLanguage[]).map((l) => (
                <Chip key={l} active={me.loveLanguage === l} onClick={() => patchMe({ loveLanguage: l })}>
                  <FlatLoveLanguageIcon id={l} size={14} /> {LOVE_LANGUAGES[l].label}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <span className="label">Mes 3 petits kiffs</span>
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-pill bg-success/15 text-sm font-bold text-success tabular-nums">
                    {i + 1}
                  </span>
                  <input
                    className="input"
                    placeholder={['Ex : le pain encore chaud', 'Ex : les podcasts de science', 'Ex : les siestes sous le plaid'][i]}
                    value={me.kiffs[i] ?? ''}
                    maxLength={60}
                    onChange={(e) => setKiff(i, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Utilisés par le moteur Givings pour inspirer des attentions sur-mesure.</p>
          </div>

          <div>
            <label className="label" htmlFor="prof-bio">
              Bio
            </label>
            <textarea
              id="prof-bio"
              rows={2}
              maxLength={140}
              className="input resize-none text-sm"
              placeholder="Une petite phrase qui te ressemble…"
              value={me.bio ?? ''}
              onChange={(e) => patchMe({ bio: e.target.value })}
            />
          </div>
        </Card>

        {/* Actions compte, Reset & Administration */}
        <section className="space-y-2.5 pb-2">
          <Button
            variant="ghost"
            block
            icon={<LogOut size={16} />}
            onClick={() => {
              onClose();
              logoutUser();
              toast('Déconnecté — reconnecte-toi quand tu veux.');
            }}
          >
            Se déconnecter
          </Button>

          <Button
            variant="ghost"
            block
            icon={<UserPlus size={16} />}
            onClick={() => {
              onClose();
              reopenOnboarding();
            }}
          >
            Créer ou rejoindre un autre couple
          </Button>

          {confirmReset ? (
            <Card className="animate-pop space-y-3 border-primary/40">
              <p className="text-sm font-semibold">Effacer toutes les modifications et restaurer la démo ?</p>
              <div className="flex gap-2">
                <Button variant="ghost" className="flex-1" onClick={() => setConfirmReset(false)}>
                  Annuler
                </Button>
                <Button className="flex-1" onClick={doReset}>
                  Réinitialiser
                </Button>
              </div>
            </Card>
          ) : (
            <Button variant="danger" block icon={<RotateCcw size={16} />} onClick={() => setConfirmReset(true)}>
              Réinitialiser les données de démo
            </Button>
          )}

          {onOpenPartnerPortal && (
            <Button variant="ghost" block icon={<Store size={16} />} onClick={onOpenPartnerPortal}>
              Espace Partenaires Pro
            </Button>
          )}

          {onOpenAdmin && (
            <Button variant="ghost" block icon={<Shield size={16} />} onClick={onOpenAdmin}>
              Back-Office Administrateur
            </Button>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}
