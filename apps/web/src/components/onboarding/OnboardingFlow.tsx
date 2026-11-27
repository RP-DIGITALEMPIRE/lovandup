/** @lovandup-feature:auth */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ENABLE_TROUPLE } from '../../config/features';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  HeartHandshake,
  KeyRound,
  Link2,
  Lock,
  LogIn,
  Mail,
  Palette,
  PartyPopper,
  RefreshCw,
  Share2,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AVATAR_LABELS,
  Avatar,
  Button,
  Card,
  Chip,
  Confetti,
  DesignProfilePicker,
  FlatAvatarGlyph,
  FlatLoveLanguageIcon,
  FlatModeMark,
  Segmented,
  normalizeAvatarId,
  useToast,
  type AvatarId,
} from '../ui';
import { BrandMark, Logo } from '../layout/Logo';
import { useApp } from '../../store/AppContext';
import { CURVE_COLORS, LOVE_LANGUAGES } from '../../data/mockData';
import { getDesignProfile, type ThemeId } from '../../theme/themes';
import {
  buildInviteUrl,
  capacityForMode,
  checkInviteCode,
  clearInviteParamFromUrl,
  createSpaceWithCreator,
  joinSpaceByCode,
  type InviteCheckResult,
} from '../../store/spacesStore';
import {
  USER_DEMO_PASSWORD,
  completePasswordReset,
  ensureUsersSeeded,
  isEmailRegistered,
  loadUserAccounts,
  loginUserAccount,
  registerUserAccount,
  requestPasswordReset,
  type UserAuthAccount,
} from '../../lib/userAuth';
import { copyToClipboard, cx, todayISO } from '../../lib/utils';
import type { LoveLanguage, MemberId, RelationMode, SpaceRecord } from '../../types';

type FlowMode = 'welcome' | 'login' | 'reset' | 'create' | 'join';
type ResetStep = 'email' | 'verify' | 'done';
type Step = 'code' | 'account' | 'design' | 'profile' | 'space' | 'done';

interface OnboardingFlowProps {
  initialInviteCode?: string | null;
  onDone?: () => void;
}

function passwordStrength(pwd: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d|[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 1) return { score, label: 'Faible', color: 'bg-primary' };
  if (score === 2) return { score, label: 'Moyen', color: 'bg-accent' };
  return { score, label: 'Solide', color: 'bg-success' };
}

export function OnboardingFlow({ initialInviteCode, onDone }: OnboardingFlowProps) {
  const { state, design, update, enterSpace, enterDemo } = useApp();
  const toast = useToast();

  const [flow, setFlow] = useState<FlowMode>(initialInviteCode ? 'join' : 'welcome');
  const [step, setStep] = useState<Step>(initialInviteCode ? 'code' : 'account');

  // Rejoindre via code/lien
  const [inviteInput, setInviteInput] = useState(initialInviteCode ?? '');

  // Compte
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  // Profil complet
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [emoji, setEmoji] = useState<AvatarId>(design.avatars[0] ?? 'leaf');
  const [color, setColor] = useState(CURVE_COLORS[0]);
  const [loveLanguage, setLoveLanguage] = useState<LoveLanguage>('temps');
  const [kiffs, setKiffs] = useState<[string, string, string]>(['', '', '']);
  const [bio, setBio] = useState('');

  // Création d'espace
  const [mode, setMode] = useState<RelationMode>('couple');
  const [startDate, setStartDate] = useState(todayISO());

  // Résultat final & Connexion
  const [resultSpace, setResultSpace] = useState<SpaceRecord | null>(null);
  const [assignedMemberId, setAssignedMemberId] = useState<MemberId>('alex');
  const [copied, setCopied] = useState(false);
  const [burst, setBurst] = useState(0);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [knownAccounts, setKnownAccounts] = useState<UserAuthAccount[]>([]);

  // Parcours réinitialisation mot de passe oublié
  const [resetStep, setResetStep] = useState<ResetStep>('email');
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [resetSimulatedCode, setResetSimulatedCode] = useState<string | null>(null);
  const [resetAccountName, setResetAccountName] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [resetConfirmPwd, setResetConfirmPwd] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  useEffect(() => {
    void ensureUsersSeeded().then(() => setKnownAccounts(loadUserAccounts()));
  }, [flow]);

  // Synchronise si un lien ?invite=... est détecté
  useEffect(() => {
    if (initialInviteCode) {
      setFlow('join');
      setStep('code');
      setInviteInput(initialInviteCode.toUpperCase());
    }
  }, [initialInviteCode]);

  // Remonte en haut à chaque changement d'étape
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [flow, step]);

  const inviteCheck: InviteCheckResult | null = useMemo(() => {
    const clean = inviteInput.trim().toUpperCase();
    if (clean.length < 4) return null;
    return checkInviteCode(clean);
  }, [inviteInput]);

  // Empêche le 2e partenaire d'avoir le même emblème/couleur par défaut que le créateur
  const preparePartnerDefaults = (space: SpaceRecord) => {
    const usedAvatars = new Set(space.joinedMemberIds.map((id) => normalizeAvatarId(space.members[id].emoji)));
    const usedColors = new Set(space.joinedMemberIds.map((id) => space.members[id].color));
    const freeAvatar = design.avatars.find((a) => !usedAvatars.has(a)) ?? design.avatars[1] ?? 'bloom';
    const freeColor = CURVE_COLORS.find((c) => !usedColors.has(c)) ?? CURVE_COLORS[1];
    setEmoji(freeAvatar);
    setColor(freeColor);
  };

  const selectDesignProfile = (id: ThemeId) => {
    const prof = getDesignProfile(id);
    update((s) => ({ ...s, theme: id }));
    // Propose par défaut le 1er emblème du profil sélectionné s'il n'a pas encore été changé
    setEmoji((cur) => (prof.avatars.includes(cur) ? cur : prof.avatars[0]));
  };

  const resetFormForNewFlow = (nextFlow: FlowMode, prefillCode = '', prefillEmail = '') => {
    setFlow(nextFlow);
    setStep(nextFlow === 'join' ? 'code' : 'account');
    setInviteInput(prefillCode);
    setEmail(prefillEmail);
    setPassword('');
    setConfirmPassword('');
    setName('');
    setBirthDate('');
    setBio('');
    setKiffs(['', '', '']);
    setResultSpace(null);
    setCopied(false);
    setLoginError(null);
  };

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const emailAlreadyExists = flow !== 'login' && emailValid && isEmailRegistered(email);
  const pwdStrength = passwordStrength(password);
  const accountValid = emailValid && !emailAlreadyExists && password.length >= 6 && password === confirmPassword;
  const filledKiffs = kiffs.map((k) => k.trim()).filter(Boolean);
  const profileValid = name.trim().length >= 2 && filledKiffs.length >= 1;

  const progressSteps: Step[] =
    flow === 'create'
      ? ['account', 'design', 'profile', 'space', 'done']
      : ['code', 'account', 'design', 'profile', 'done'];
  const currentStepIndex = Math.max(0, progressSteps.indexOf(step));

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loggingIn) return;
    setLoginError(null);
    setLoggingIn(true);
    const res = await loginUserAccount(email, password);
    setLoggingIn(false);

    if (!res.ok) {
      setLoginError(res.error);
      return;
    }

    clearInviteParamFromUrl();
    if (res.account.spaceId === 'space-demo-main' && !res.space) {
      enterDemo(res.account.memberId);
    } else if (res.space) {
      enterSpace(res.space, res.account.memberId);
    } else {
      enterDemo(res.account.memberId);
    }
    toast(`Bon retour ${res.account.name} !`, 'success');
    onDone?.();
  };

  const finalizeCreate = async () => {
    const space = createSpaceWithCreator(mode, startDate, {
      name,
      email,
      birthDate,
      bio,
      emoji,
      color,
      loveLanguage,
      kiffs,
    });
    await registerUserAccount({
      email,
      password,
      spaceId: space.id,
      memberId: 'alex',
      name,
      emoji,
    });
    setResultSpace(space);
    setAssignedMemberId('alex');
    setStep('done');
    setBurst(Date.now());
    toast('Espace créé ! Ton lien d’invitation est prêt.', 'success');
  };

  const finalizeJoin = async () => {
    const res = joinSpaceByCode(inviteInput, {
      name,
      email,
      birthDate,
      bio,
      emoji,
      color,
      loveLanguage,
      kiffs,
    });
    if (!res.ok) {
      if (res.reason === 'full') {
        toast('Ce couple vient d’atteindre sa capacité maximale.', 'warning');
        setStep('code');
      } else {
        toast('Code d’invitation invalide', 'warning');
        setStep('code');
      }
      return;
    }
    await registerUserAccount({
      email,
      password,
      spaceId: res.space.id,
      memberId: res.assignedId,
      name,
      emoji,
    });
    clearInviteParamFromUrl();
    setResultSpace(res.space);
    setAssignedMemberId(res.assignedId);
    setStep('done');
    setBurst(Date.now());
    toast(
      res.isNowFull ? 'Inscription réussie — votre couple est maintenant au complet.' : 'Bienvenue dans l’espace !',
      'success',
    );
  };

  const copyInviteLink = async (code: string) => {
    const ok = await copyToClipboard(buildInviteUrl(code));
    setCopied(ok);
    toast(ok ? 'Lien d’invitation copié' : 'Copie impossible', ok ? 'success' : 'warning');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const shareInviteLink = async (code: string) => {
    const url = buildInviteUrl(code);
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Rejoins mon espace lov&Up',
          text: `Je viens de créer notre espace sur lov&Up ! Utilise ce lien (code ${code}) pour me rejoindre :`,
          url,
        });
        return;
      } catch {
        /* annulé par l'utilisateur */
      }
    }
    await copyInviteLink(code);
  };

  const enterCreatedOrJoinedApp = () => {
    if (!resultSpace) return;
    clearInviteParamFromUrl();
    enterSpace(resultSpace, assignedMemberId);
    onDone?.();
  };

  const openPasswordReset = () => {
    setResetStep('email');
    setResetCodeInput('');
    setResetSimulatedCode(null);
    setResetNewPwd('');
    setResetConfirmPwd('');
    setResetError(null);
    setLoginError(null);
    setFlow('reset');
  };

  const handleRequestReset = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!emailValid || resetBusy) return;
    setResetBusy(true);
    setResetError(null);
    const res = await requestPasswordReset(email);
    setResetBusy(false);
    if (!res.ok) {
      setResetError(res.error);
      return;
    }
    setResetSimulatedCode(res.code);
    setResetAccountName(res.accountName);
    setResetCodeInput('');
    setResetStep('verify');
    toast('Code de vérification généré (valable 10 min)', 'success');
  };

  const handleCompleteReset = async (e: FormEvent) => {
    e.preventDefault();
    if (resetBusy) return;
    if (resetNewPwd.length < 6) {
      setResetError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (resetNewPwd !== resetConfirmPwd) {
      setResetError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setResetBusy(true);
    setResetError(null);
    const res = await completePasswordReset(email, resetCodeInput, resetNewPwd);
    setResetBusy(false);
    if (!res.ok) {
      setResetError(res.error);
      return;
    }
    setResetSimulatedCode(null);
    setPassword('');
    setResetStep('done');
    setBurst(Date.now());
    toast('Mot de passe réinitialisé avec succès !', 'success');
  };

  const goBack = () => {
    if (flow === 'reset') {
      if (resetStep === 'verify') {
        setResetStep('email');
        setResetError(null);
      } else {
        setFlow('login');
        setResetError(null);
      }
      return;
    }
    if (flow === 'login') {
      setFlow('welcome');
      setLoginError(null);
      return;
    }
    if (step === 'done') return;
    const idx = progressSteps.indexOf(step);
    if (idx <= 0) {
      clearInviteParamFromUrl();
      setFlow('welcome');
    } else {
      setStep(progressSteps[idx - 1]);
    }
  };

  const setKiffAt = (i: number, val: string) => {
    const next: [string, string, string] = [...kiffs];
    next[i] = val;
    setKiffs(next);
  };

  return (
    <div className="min-h-dvh overflow-x-hidden bg-backdrop">
      <Confetti burstKey={burst} />
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col border-x border-line bg-paper px-5 pb-safe pt-[calc(env(safe-area-inset-top)+1.25rem)] shadow-2xl">
        {/* En-tête minimaliste */}
        <header className="mb-5 flex items-center justify-between">
          {flow !== 'welcome' && step !== 'done' ? (
            <button
              type="button"
              onClick={goBack}
              aria-label="Étape précédente"
              className="tap grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink"
            >
              <ArrowLeft size={17} />
            </button>
          ) : (
            <span className="w-9" />
          )}

          <Logo className="text-[28px] leading-none" />
          <span className="w-9" />
        </header>

        {/* Barre de progression */}
        {flow !== 'welcome' && flow !== 'login' && (
          <div className="mb-6 flex items-center gap-1.5">
            {progressSteps.map((s, idx) => (
              <span
                key={s}
                className={cx(
                  'h-1.5 flex-1 rounded-full transition-colors duration-300',
                  idx <= currentStepIndex ? 'bg-primary' : 'bg-line',
                )}
              />
            ))}
          </div>
        )}

        {/* ═══════════════════ ÉCRAN D'ACCUEIL ═══════════════════ */}
        {flow === 'welcome' && (
          <div className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-4 pt-4 text-center">
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-card border border-line bg-surface shadow-soft">
                <BrandMark variant={state.theme} size={44} />
              </div>
              <h1 className="font-serif text-[32px] font-semibold leading-[1.12]">
                Prenez le pouls de <span className="italic text-primary">votre relation.</span>
              </h1>
              <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted">
                {ENABLE_TROUPLE
                  ? 'Météo du jour, petites attentions secrètes, souvenirs et discussions apaisées — en couple ou en trouple.'
                  : 'Météo du jour, petites attentions secrètes, souvenirs et discussions apaisées pour votre couple.'}
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => resetFormForNewFlow('login')}
                className="card tap flex w-full items-center gap-4 border-ink/25 bg-ink p-4 text-left text-on-ink shadow-soft"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-on-ink">
                  <LogIn size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-lg font-semibold">Se connecter</p>
                  <p className="text-xs opacity-80">J’ai déjà un compte — accéder directement à mon espace.</p>
                </div>
                <ArrowRight size={18} className="shrink-0 opacity-85" />
              </button>

              <button
                type="button"
                onClick={() => resetFormForNewFlow('create')}
                className="card tap flex w-full items-center gap-4 border-primary/35 p-4 text-left hover:border-primary"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-white shadow-lift">
                  <HeartHandshake size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-lg font-semibold text-ink">Créer mon couple</p>
                  <p className="text-xs text-muted">Nouvelle inscription + lien d’invitation unique.</p>
                </div>
                <ArrowRight size={18} className="shrink-0 text-primary" />
              </button>

              <button
                type="button"
                onClick={() => resetFormForNewFlow('join')}
                className="card tap flex w-full items-center gap-4 p-4 text-left hover:border-success"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-success/15 text-success">
                  <Link2 size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-lg font-semibold text-ink">Rejoindre mon/ma partenaire</p>
                  <p className="text-xs text-muted">J’ai reçu un lien ou un code d’invitation.</p>
                </div>
                <ArrowRight size={18} className="shrink-0 text-muted" />
              </button>
            </div>

            <div className="space-y-2 border-t border-line pt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  clearInviteParamFromUrl();
                  enterDemo();
                  onDone?.();
                }}
                className="tap inline-flex items-center gap-1.5 text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink"
              >
                <Sparkles size={13} className="text-primary" /> Découvrir immédiatement avec l’espace démo (Alex &amp; Sam)
              </button>
            </div>
          </div>
        )}

        {/* ═══════════════════ CONNEXION UTILISATEUR EXISTANT ═══════════════════ */}
        {flow === 'login' && (
          <form onSubmit={handleLoginSubmit} className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-primary">Bon retour</p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">Connexion à ton compte</h1>
                <p className="mt-1 text-sm text-muted">
                  Connecte-toi avec ton e-mail et ton mot de passe pour retrouver directement ton espace.
                </p>
              </div>

              <Card className="space-y-4">
                <div>
                  <label className="label" htmlFor="login-email">
                    Adresse e-mail
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    className="input"
                    placeholder="toi@exemple.fr"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setLoginError(null);
                    }}
                    required
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className="label mb-0" htmlFor="login-pwd">
                      Mot de passe
                    </label>
                    <button
                      type="button"
                      onClick={openPasswordReset}
                      className="tap text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80"
                    >
                      Mot de passe oublié ?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-pwd"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="current-password"
                      className="input pr-12"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setLoginError(null);
                      }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Masquer' : 'Afficher'}
                      className="tap absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-muted"
                    >
                      {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <p className="flex items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{loginError}</span>
                  </p>
                )}
              </Card>

              {knownAccounts.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-dashed border-line bg-surface/70 p-3.5 text-xs">
                  <p className="font-semibold text-ink">
                    Comptes enregistrés sur cet appareil{' '}
                    <span className="font-normal text-muted">(démo : mdp <code className="text-primary">{USER_DEMO_PASSWORD}</code>)</span> :
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {knownAccounts.slice(0, 6).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setLoginError(null);
                        }}
                        className="tap inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-primary"
                      >
                        <FlatAvatarGlyph id={acc.emoji} size={13} className="text-primary" />
                        {acc.name} · <span className="text-muted">{acc.email}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <Button type="submit" block disabled={!emailValid || !password || loggingIn} icon={<KeyRound size={18} />}>
                {loggingIn ? 'Connexion…' : 'Se connecter'}
              </Button>
              <p className="text-center text-xs text-muted">
                Pas encore de compte ?{' '}
                <button
                  type="button"
                  onClick={() => resetFormForNewFlow('create')}
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  Créer mon couple
                </button>
              </p>
            </div>
          </form>
        )}

        {/* ═══════════════════ RÉINITIALISATION MOT DE PASSE OUBLIÉ ═══════════════════ */}
        {flow === 'reset' && resetStep === 'email' && (
          <form onSubmit={handleRequestReset} className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-primary">Récupération de compte · 1/2</p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">Mot de passe oublié ?</h1>
                <p className="mt-1 text-sm text-muted">
                  Saisis ton adresse e-mail pour recevoir un code de vérification à 6 chiffres et choisir un nouveau mot de passe.
                </p>
              </div>

              <Card className="space-y-4">
                <div>
                  <label className="label" htmlFor="reset-email">
                    Adresse e-mail du compte
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    className="input"
                    placeholder="toi@exemple.fr"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setResetError(null);
                    }}
                    required
                  />
                </div>

                {resetError && (
                  <p className="flex items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{resetError}</span>
                  </p>
                )}
              </Card>

              {knownAccounts.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-dashed border-line bg-surface/70 p-3.5 text-xs">
                  <p className="font-semibold text-ink">Comptes enregistrés sur cet appareil :</p>
                  <div className="flex flex-wrap gap-1.5">
                    {knownAccounts.slice(0, 6).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setResetError(null);
                        }}
                        className="tap inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-primary"
                      >
                        <FlatAvatarGlyph id={acc.emoji} size={13} className="text-primary" />
                        {acc.name} · <span className="text-muted">{acc.email}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <Button type="submit" block disabled={!emailValid || resetBusy} icon={<Mail size={17} />}>
                {resetBusy ? 'Génération du code…' : 'Envoyer le code de réinitialisation'}
              </Button>
              <button
                type="button"
                onClick={() => setFlow('login')}
                className="tap w-full py-2 text-center text-xs font-semibold text-muted hover:text-ink"
              >
                Retour à la connexion
              </button>
            </div>
          </form>
        )}

        {flow === 'reset' && resetStep === 'verify' && (
          <form onSubmit={handleCompleteReset} className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-4">
              <div>
                <p className="eyebrow text-primary">Récupération de compte · 2/2</p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">Nouveau mot de passe</h1>
                <p className="mt-1 text-sm text-muted">
                  Bonjour <b className="text-ink">{resetAccountName}</b>, saisis le code à 6 chiffres puis définis ton nouveau mot de passe.
                </p>
              </div>

              {/* Aperçu local du code envoyé par e-mail (mode PWA sans serveur SMTP) */}
              {resetSimulatedCode && (
                <div className="flex items-center justify-between gap-3 rounded-card border border-success/35 bg-success/10 p-3.5 text-xs">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <Mail size={16} className="mt-0.5 shrink-0 text-success" />
                    <div className="min-w-0">
                      <p className="font-bold text-success">E-mail de vérification (aperçu local)</p>
                      <p className="mt-0.5 text-ink/85">
                        Code valable 10 min :{' '}
                        <span className="font-mono text-sm font-bold tracking-widest text-ink">{resetSimulatedCode}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetCodeInput(resetSimulatedCode)}
                    className="tap shrink-0 rounded-pill border border-success/40 bg-surface px-2.5 py-1 text-[11px] font-bold text-success"
                  >
                    Remplir
                  </button>
                </div>
              )}

              <Card className="space-y-4">
                <div>
                  <label className="label" htmlFor="reset-code">
                    Code de vérification (6 chiffres)
                  </label>
                  <input
                    id="reset-code"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    className="input text-center font-mono text-2xl font-bold tracking-[0.35em]"
                    placeholder="000000"
                    value={resetCodeInput}
                    onChange={(e) => {
                      setResetCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setResetError(null);
                    }}
                    required
                  />
                </div>

                <div>
                  <label className="label" htmlFor="reset-new-pwd">
                    Nouveau mot de passe (min. 6 caractères)
                  </label>
                  <div className="relative">
                    <input
                      id="reset-new-pwd"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="input pr-12"
                      placeholder="••••••••"
                      value={resetNewPwd}
                      onChange={(e) => {
                        setResetNewPwd(e.target.value);
                        setResetError(null);
                      }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Masquer' : 'Afficher'}
                      className="tap absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-muted"
                    >
                      {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {resetNewPwd.length > 0 && (() => {
                    const st = passwordStrength(resetNewPwd);
                    return (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex flex-1 gap-1">
                          {[1, 2, 3, 4].map((lvl) => (
                            <span
                              key={lvl}
                              className={cx('h-1.5 flex-1 rounded-full', st.score >= lvl ? st.color : 'bg-line')}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-semibold text-muted">{st.label}</span>
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <label className="label" htmlFor="reset-confirm-pwd">
                    Confirmer le nouveau mot de passe
                  </label>
                  <input
                    id="reset-confirm-pwd"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="input"
                    placeholder="••••••••"
                    value={resetConfirmPwd}
                    onChange={(e) => {
                      setResetConfirmPwd(e.target.value);
                      setResetError(null);
                    }}
                    required
                  />
                </div>

                {resetError && (
                  <p className="flex items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{resetError}</span>
                  </p>
                )}
              </Card>
            </div>

            <div className="space-y-2.5">
              <Button
                type="submit"
                block
                disabled={resetCodeInput.length !== 6 || resetNewPwd.length < 6 || !resetConfirmPwd || resetBusy}
                icon={<KeyRound size={17} />}
              >
                {resetBusy ? 'Mise à jour…' : 'Réinitialiser mon mot de passe'}
              </Button>
              <button
                type="button"
                onClick={() => void handleRequestReset()}
                disabled={resetBusy}
                className="tap inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-muted hover:text-ink"
              >
                <RefreshCw size={12} /> Renvoyer un nouveau code
              </button>
            </div>
          </form>
        )}

        {flow === 'reset' && resetStep === 'done' && (
          <div className="animate-pop flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="my-auto space-y-5 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success">
                <CheckCircle2 size={32} />
              </span>
              <div className="space-y-1.5">
                <p className="eyebrow text-success">Sécurité mise à jour</p>
                <h1 className="font-serif text-[28px] font-semibold leading-tight text-ink">
                  Mot de passe réinitialisé
                </h1>
                <p className="text-sm text-muted">
                  Ton nouveau mot de passe a été chiffré et enregistré pour <b className="text-ink">{email}</b>. Tu peux maintenant te connecter.
                </p>
              </div>
            </div>

            <Button
              block
              onClick={() => {
                setPassword('');
                setLoginError(null);
                setFlow('login');
              }}
              icon={<LogIn size={18} />}
            >
              Se connecter maintenant
            </Button>
          </div>
        )}

        {/* ═══════════════════ ÉTAPE CODE (REJOINDRE) ═══════════════════ */}
        {flow === 'join' && step === 'code' && (
          <div className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-success">Rejoindre un espace</p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">
                  Entre ton code d’invitation
                </h1>
                <p className="mt-1 text-sm text-muted">
                  Saisis le code à 6 caractères partagé par ton/ta partenaire (ou ouvre directement le lien reçu).
                </p>
              </div>

              <Card className="space-y-3">
                <label className="label" htmlFor="join-code">
                  Code d’invitation
                </label>
                <input
                  id="join-code"
                  autoFocus
                  maxLength={8}
                  placeholder="EX : LOVE26"
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  className="input text-center font-mono text-2xl font-bold uppercase tracking-[0.28em]"
                />
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[11px] text-muted">
                  <span>Codes démo :</span>
                  <button
                    type="button"
                    onClick={() => setInviteInput('LOVE26')}
                    className="tap rounded-full border border-success/40 bg-success/10 px-2.5 py-0.5 font-mono font-bold text-success"
                  >
                    LOVE26 (libre)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteInput('FULL26')}
                    className="tap rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-mono font-bold text-primary"
                  >
                    FULL26 (complet)
                  </button>
                </div>
              </Card>

              {/* Résultat de vérification temps réel */}
              {inviteCheck?.status === 'not_found' && (
                <Card className="animate-fade-up border-primary/35 bg-primary/5 text-sm">
                  <p className="font-semibold text-primary">Code introuvable</p>
                  <p className="mt-1 text-xs text-muted">
                    Vérifie les 6 caractères auprès de ton/ta partenaire ou crée un nouvel espace.
                  </p>
                </Card>
              )}

              {inviteCheck?.status === 'full' && (
                <Card className="animate-pop space-y-3 border-primary/45 bg-primary/8">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary text-white">
                      <Lock size={18} />
                    </span>
                    <div>
                      <p className="font-serif text-lg font-semibold text-primary">
                        Ce {inviteCheck.space.mode === 'trouple' ? 'trouple' : 'couple'} est déjà au complet !
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink/80">
                        Ce lien d’invitation a déjà été utilisé ({inviteCheck.space.joinedMemberIds.length}/{inviteCheck.capacity}{' '}
                        membres :{' '}
                        <b>
                          {inviteCheck.space.joinedMemberIds
                            .map((id) => inviteCheck.space.members[id].name)
                            .join(' & ')}
                        </b>
                        ). Il est désormais verrouillé et ne peut plus accepter de nouveau membre.
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" block onClick={() => resetFormForNewFlow('create')}>
                    Créer mon propre espace à la place
                  </Button>
                </Card>
              )}

              {inviteCheck?.status === 'valid' && (
                <Card className="animate-pop space-y-2 border-success/50 bg-success/10">
                  <div className="flex items-center justify-between">
                    <span className="eyebrow text-success">Lien valide ✓</span>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold text-success">
                      {inviteCheck.space.joinedMemberIds.length}/{inviteCheck.capacity} · {inviteCheck.remaining} place libre
                    </span>
                  </div>
                  <p className="font-serif text-lg font-semibold text-ink">
                    Tu rejoins l’espace de{' '}
                    {inviteCheck.space.joinedMemberIds
                      .map((id) => inviteCheck.space.members[id].name)
                      .join(' & ')}
                  </p>
                  <p className="text-xs text-muted">
                    Mode {inviteCheck.space.mode === 'trouple' ? 'Trouple (3 personnes)' : 'Couple (2 personnes)'} · Une fois inscrit·e,{' '}
                    {inviteCheck.remaining === 1
                      ? 'le couple sera au complet et le lien sera automatiquement verrouillé.'
                      : 'il restera 1 place disponible.'}
                  </p>
                </Card>
              )}
            </div>

            <Button
              block
              variant="success"
              disabled={inviteCheck?.status !== 'valid'}
              onClick={() => {
                if (inviteCheck?.status === 'valid') {
                  preparePartnerDefaults(inviteCheck.space);
                  setStep('account');
                }
              }}
              icon={<ArrowRight size={18} />}
            >
              Continuer mon inscription
            </Button>
          </div>
        )}

        {/* ═══════════════════ ÉTAPE COMPTE ═══════════════════ */}
        {(flow === 'create' || flow === 'join') && step === 'account' && (
          <div className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-primary">Étape {flow === 'join' ? '2/3' : '1/3'} · Compte</p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">Crée tes identifiants</h1>
                <p className="mt-1 text-sm text-muted">Pour sécuriser ton profil et retrouver votre espace à tout moment.</p>
              </div>

              <Card className="space-y-4">
                <div>
                  <label className="label" htmlFor="reg-email">
                    Adresse e-mail
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    className="input"
                    placeholder="toi@exemple.fr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  {emailAlreadyExists && (
                    <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-primary/10 px-3 py-2 text-xs">
                      <span className="font-semibold text-primary">Cet e-mail a déjà un compte.</span>
                      <button
                        type="button"
                        onClick={() => resetFormForNewFlow('login', '', email)}
                        className="font-bold text-primary underline"
                      >
                        Se connecter →
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="label" htmlFor="reg-pwd">
                    Mot de passe (min. 6 caractères)
                  </label>
                  <div className="relative">
                    <input
                      id="reg-pwd"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="input pr-12"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Masquer' : 'Afficher'}
                      className="tap absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-muted"
                    >
                      {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((lvl) => (
                          <span
                            key={lvl}
                            className={cx('h-1.5 flex-1 rounded-full', lvl <= pwdStrength.score ? pwdStrength.color : 'bg-line')}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-muted">{pwdStrength.label}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="label" htmlFor="reg-pwd2">
                    Confirmer le mot de passe
                  </label>
                  <input
                    id="reg-pwd2"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="input"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  {confirmPassword.length > 0 && confirmPassword !== password && (
                    <p className="mt-1 text-xs font-semibold text-primary">Les mots de passe ne correspondent pas.</p>
                  )}
                </div>
              </Card>
            </div>

            <Button block disabled={!accountValid} onClick={() => setStep('design')} icon={<ArrowRight size={18} />}>
              Choisir mon style de design
            </Button>
          </div>
        )}

        {/* ═══════════════════ ÉTAPE CHOIX DU DESIGN (4 TYPOLOGIES) ═══════════════════ */}
        {(flow === 'create' || flow === 'join') && step === 'design' && (
          <div className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-primary">
                  <Palette size={12} className="mr-1 inline" />
                  Étape {flow === 'join' ? '3/4' : '2/4'} · Univers visuel
                </p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">
                  Choisis ton style d’application
                </h1>
                <p className="mt-1 text-sm text-muted">
                  Couleurs, formes, polices, logo et icônes flat-design s’adaptent en direct. Tu pourras changer de style à tout moment dans les paramètres.
                </p>
              </div>

              <DesignProfilePicker value={state.theme} onChange={selectDesignProfile} />
            </div>

            <Button block onClick={() => setStep('profile')} icon={<ArrowRight size={18} />}>
              Continuer en mode « {design.label} »
            </Button>
          </div>
        )}

        {/* ═══════════════════ ÉTAPE PROFIL COMPLET ═══════════════════ */}
        {(flow === 'create' || flow === 'join') && step === 'profile' && (
          <div className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-primary">Étape {flow === 'join' ? '4/4' : '3/4'} · Ton profil</p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">Faisons connaissance</h1>
                <p className="mt-1 text-sm text-muted">
                  Ces infos personnalisent tes courbes et inspirent les missions secrètes de ton/ta partenaire.
                </p>
              </div>

              <Card className="space-y-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="reg-name">
                      Ton prénom *
                    </label>
                    <input
                      id="reg-name"
                      className="input"
                      placeholder="Ex : Maya"
                      maxLength={16}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="reg-birth">
                      Date de naissance
                    </label>
                    <input
                      id="reg-birth"
                      type="date"
                      className="input"
                      max={todayISO()}
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <span className="label">Ton emblème ({design.label})</span>
                  <div className="grid grid-cols-6 gap-2">
                    {design.avatars.map((a) => (
                      <button
                        key={a}
                        type="button"
                        aria-label={AVATAR_LABELS[a]}
                        title={AVATAR_LABELS[a]}
                        aria-pressed={emoji === a}
                        onClick={() => setEmoji(a)}
                        className={cx(
                          'tap grid aspect-square place-items-center rounded-control border transition-colors',
                          emoji === a ? 'border-primary bg-primary/10 text-primary' : 'border-line bg-surface text-muted hover:text-ink',
                        )}
                      >
                        <FlatAvatarGlyph id={a} size={22} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="label">Ta couleur de courbe</span>
                  <div className="flex flex-wrap gap-2.5">
                    {CURVE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Couleur ${c}`}
                        onClick={() => setColor(c)}
                        className={cx('tap h-9 w-9 rounded-full ring-offset-2 ring-offset-surface', color === c && 'ring-2 ring-ink')}
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="label">Ton langage d’amour principal</span>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(LOVE_LANGUAGES) as LoveLanguage[]).map((l) => (
                      <Chip key={l} active={loveLanguage === l} onClick={() => setLoveLanguage(l)}>
                        <FlatLoveLanguageIcon id={l} size={14} />
                        {LOVE_LANGUAGES[l].label}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="label">Tes 3 petits kiffs * (au moins 1)</span>
                  <div className="space-y-2">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-success/15 text-xs font-bold text-success">
                          {i + 1}
                        </span>
                        <input
                          className="input py-2.5 text-sm"
                          placeholder={
                            ['Ex : Le café filtre bien serré', 'Ex : Les balades au coucher du soleil', 'Ex : Les mots doux cachés'][i]
                          }
                          maxLength={60}
                          value={kiffs[i]}
                          onChange={(e) => setKiffAt(i, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="reg-bio">
                    Une phrase sur toi (optionnel)
                  </label>
                  <textarea
                    id="reg-bio"
                    rows={2}
                    maxLength={140}
                    className="input resize-none text-sm"
                    placeholder="Ex : Toujours partant·e pour une soirée jeux ou un road-trip improvisé."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>
              </Card>
            </div>

            {flow === 'create' ? (
              <Button block disabled={!profileValid} onClick={() => setStep('space')} icon={<ArrowRight size={18} />}>
                Configurer notre espace
              </Button>
            ) : (
              <Button block variant="success" disabled={!profileValid} onClick={() => void finalizeJoin()} icon={<UserPlus size={18} />}>
                Rejoindre l’espace
              </Button>
            )}
          </div>
        )}

        {/* ═══════════════════ ÉTAPE ESPACE (CRÉATION) ═══════════════════ */}
        {flow === 'create' && step === 'space' && (
          <div className="animate-fade-up flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-primary">Étape 4/4 · Votre espace</p>
                <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight">Configure votre nid</h1>
                <p className="mt-1 text-sm text-muted">
                  Un lien d’invitation unique sera généré. Une fois utilisé, l’espace sera automatiquement au complet.
                </p>
              </div>

              <Card className="space-y-5">
                {ENABLE_TROUPLE && (
                  <div>
                    <span className="label">Configuration de la relation</span>
                    <Segmented
                      value={mode}
                      onChange={setMode}
                      options={[
                        {
                          value: 'couple',
                          label: (
                            <>
                              <FlatModeMark mode="couple" size={16} /> Couple (2 places)
                            </>
                          ),
                        },
                        {
                          value: 'trouple',
                          label: (
                            <>
                              <FlatModeMark mode="trouple" size={16} /> Trouple (3 places)
                            </>
                          ),
                        },
                      ]}
                    />
                    <p className="mt-2 text-xs text-muted">
                      {mode === 'couple'
                        ? 'Capacité maximale : 2 personnes (toi + 1 partenaire). Le lien se verrouille dès que ton/ta partenaire rejoint.'
                        : 'Capacité maximale : 3 personnes (toi + 2 partenaires). Le lien se verrouille au 3e membre.'}
                    </p>
                  </div>
                )}

                <div>
                  <label className="label" htmlFor="reg-start">
                    Ensemble depuis le
                  </label>
                  <input
                    id="reg-start"
                    type="date"
                    className="input"
                    max={todayISO()}
                    value={startDate}
                    onChange={(e) => e.target.value && setStartDate(e.target.value)}
                  />
                </div>

                <div className="rounded-2xl bg-paper p-3.5 text-xs text-muted">
                  <p className="font-semibold text-ink">Récapitulatif de ton profil :</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 font-semibold text-ink">
                      <FlatAvatarGlyph id={emoji} size={14} style={{ color }} /> {name}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <FlatLoveLanguageIcon id={loveLanguage} size={13} className="text-primary" />
                      {LOVE_LANGUAGES[loveLanguage].label}
                    </span>
                    <span>·</span>
                    <span>
                      {filledKiffs.length} kiff{filledKiffs.length > 1 ? 's' : ''}
                    </span>
                  </p>
                </div>
              </Card>
            </div>

            <Button block onClick={() => void finalizeCreate()} icon={<Sparkles size={18} />}>
              Créer l’espace &amp; générer le lien
            </Button>
          </div>
        )}

        {/* ═══════════════════ ÉTAPE FINALE ═══════════════════ */}
        {step === 'done' && resultSpace && (
          <div className="animate-pop flex flex-1 flex-col justify-between gap-6 pb-6">
            <div className="space-y-5 pt-2">
              {flow === 'create' ? (
                <>
                  <div className="space-y-2 text-center">
                    <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-success/15 text-3xl text-success">
                      <PartyPopper size={30} />
                    </span>
                    <h1 className="font-serif text-[28px] font-semibold leading-tight">Votre espace est prêt !</h1>
                    <p className="text-sm text-muted">
                      Envoie ce lien à {resultSpace.mode === 'trouple' ? 'tes partenaires' : 'ton/ta partenaire'} pour compléter votre{' '}
                      {resultSpace.mode === 'trouple' ? 'trouple' : 'couple'}.
                    </p>
                  </div>

                  <Card className="space-y-4 border-primary/35">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1.5 text-primary">
                        <Users size={14} /> {resultSpace.joinedMemberIds.length}/{capacityForMode(resultSpace.mode)} membre
                      </span>
                      <span className="rounded-full bg-accent/25 px-2.5 py-0.5 text-on-accent">
                        En attente du partenaire
                      </span>
                    </div>

                    <div className="rounded-2xl border border-dashed border-primary/50 bg-primary/5 p-3.5 text-center">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Code d’invitation</p>
                      <p className="mt-1 font-mono text-3xl font-bold tracking-[0.28em] text-primary">
                        {resultSpace.inviteCode}
                      </p>
                      <p className="mt-2 truncate rounded-xl bg-surface px-3 py-1.5 font-mono text-[11px] text-muted">
                        {buildInviteUrl(resultSpace.inviteCode)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        block
                        className="flex-1"
                        onClick={() => copyInviteLink(resultSpace.inviteCode)}
                        icon={copied ? <Check size={17} /> : <Copy size={17} />}
                      >
                        {copied ? 'Lien copié !' : 'Copier le lien'}
                      </Button>
                      <Button
                        variant="ghost"
                        className="px-4"
                        onClick={() => shareInviteLink(resultSpace.inviteCode)}
                        aria-label="Partager le lien"
                        icon={<Share2 size={17} />}
                      />
                    </div>

                    <p className="flex items-start justify-center gap-1.5 text-center text-[11px] text-muted">
                      <Lock size={12} className="mt-0.5 shrink-0 text-primary" />
                      <span>
                        Dès que {resultSpace.mode === 'trouple' ? 'les 2 partenaires auront utilisé' : 'ton/ta partenaire aura utilisé'} ce lien, l’espace sera automatiquement au complet et verrouillé.
                      </span>
                    </p>
                  </Card>

                  {/* Raccourci de test immédiat du lien côté partenaire */}
                  <button
                    type="button"
                    onClick={() => resetFormForNewFlow('join', resultSpace.inviteCode)}
                    className="tap flex w-full items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface px-4 py-3 text-xs font-semibold text-muted hover:text-ink"
                  >
                    <Link2 size={14} className="text-success" /> Tester ce lien en simulant l’inscription du partenaire
                  </button>
                </>
              ) : (
                <>
                  <div className="space-y-2 text-center">
                    <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-success/15 text-success">
                      <PartyPopper size={30} />
                    </span>
                    <h1 className="font-serif text-[28px] font-semibold leading-tight">
                      Bienvenue {name} !
                    </h1>
                    <p className="text-sm text-muted">
                      Tu as rejoint l’espace avec succès.
                    </p>
                  </div>

                  <Card className="space-y-4 border-success/40 bg-success/5">
                    <div className="flex items-center justify-center gap-3 py-2">
                      {resultSpace.joinedMemberIds.map((id) => {
                        const m = resultSpace.members[id];
                        return (
                          <div key={id} className="flex flex-col items-center gap-1.5">
                            <Avatar emoji={m.emoji} color={m.color} size="lg" />
                            <span className="text-xs font-bold text-ink">{m.name}</span>
                          </div>
                        );
                      })}
                    </div>

                    {resultSpace.joinedMemberIds.length >= capacityForMode(resultSpace.mode) ? (
                      <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-3.5 text-xs">
                        <Lock size={16} className="mt-0.5 shrink-0 text-success" />
                        <p className="leading-relaxed text-ink">
                          <b>
                            Votre {resultSpace.mode === 'trouple' ? 'trouple' : 'couple'} est au complet (
                            {resultSpace.joinedMemberIds.length}/{capacityForMode(resultSpace.mode)}) !
                          </b>{' '}
                          Le lien d’invitation <code>{resultSpace.inviteCode}</code> est désormais verrouillé et ne peut plus être réutilisé.
                        </p>
                      </div>
                    ) : (
                      <p className="text-center text-xs text-muted">
                        Espace en mode Trouple ({resultSpace.joinedMemberIds.length}/3) · il reste 1 place pour le 3e partenaire.
                      </p>
                    )}
                  </Card>
                </>
              )}
            </div>

            <Button block variant={flow === 'join' ? 'success' : 'primary'} onClick={enterCreatedOrJoinedApp} icon={<ArrowRight size={18} />}>
              Entrer dans lov&amp;Up
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
