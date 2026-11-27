import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Logo } from '../layout/Logo';
import {
  INITIAL_DEMO_HINT,
  getLockoutRemainingMs,
  isUsingDefaultCredentials,
  loginAdmin,
  type AdminSession,
} from '../../lib/adminAuth';

interface AdminLoginProps {
  onSuccess: (session: AdminSession) => void;
  onExit: () => void;
}

export function AdminLogin({ onSuccess, onExit }: AdminLoginProps) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(() => Math.ceil(getLockoutRemainingMs() / 1000));
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    void isUsingDefaultCredentials().then(setIsDefault);
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const id = window.setInterval(() => {
      const rem = Math.ceil(getLockoutRemainingMs() / 1000);
      setLockSeconds(rem);
      if (rem <= 0) setError(null);
    }, 500);
    return () => window.clearInterval(id);
  }, [lockSeconds]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || lockSeconds > 0) return;
    setError(null);
    setSubmitting(true);
    const res = await loginAdmin(login, password);
    setSubmitting(false);
    if (res.ok) {
      onSuccess(res.session);
    } else {
      setError(res.error);
      if (res.lockedMs) setLockSeconds(Math.ceil(res.lockedMs / 1000));
    }
  };

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-slate-50 px-4 py-8">
      {/* Barre supérieure minimaliste */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo className="text-xl leading-none" />
          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            Console Administration
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowLeft size={13} /> Retour à l’application
        </button>
      </header>

      {/* Carte d'authentification sobre */}
      <main className="mx-auto my-8 w-full max-w-sm">
        <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <div className="mb-6 space-y-1.5">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-800">
              <ShieldCheck size={20} />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">Connexion administrateur</h1>
            <p className="text-xs leading-relaxed text-slate-500">
              Accès réservé au pilotage de la plateforme lov&amp;Up (Web, iOS, Android &amp; API).
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="admin-login">
                Identifiant
              </label>
              <input
                id="admin-login"
                autoComplete="username"
                autoFocus
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-50"
                placeholder="admin"
                value={login}
                disabled={lockSeconds > 0 || submitting}
                onChange={(e) => setLogin(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="admin-password">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-50"
                  placeholder="••••••••••••"
                  value={password}
                  disabled={lockSeconds > 0 || submitting}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                <ShieldAlert size={14} className="mt-0.5 shrink-0" />
                <span>
                  {error}
                  {lockSeconds > 0 && ` (${lockSeconds} s)`}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={!login.trim() || !password || submitting || lockSeconds > 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:pointer-events-none disabled:opacity-45"
            >
              <KeyRound size={14} />
              {lockSeconds > 0
                ? `Accès verrouillé (${lockSeconds} s)`
                : submitting
                  ? 'Vérification…'
                  : 'Ouvrir la console'}
            </button>
          </form>

          {isDefault && (
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
              <p className="font-semibold text-slate-800">Identifiants initiaux (environnement local)</p>
              <p className="mt-1 font-mono text-slate-700">
                Login : <strong className="text-slate-950">{INITIAL_DEMO_HINT.login}</strong> · Mot de passe :{' '}
                <strong className="text-slate-950">{INITIAL_DEMO_HINT.password}</strong>
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Modifiable immédiatement dans l’onglet <b>Système &amp; Sécurité</b>.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Pied de page sécurité */}
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Lock size={11} /> SHA-256 salé
        </span>
        <span>·</span>
        <span>Protection anti force-brute</span>
        <span>·</span>
        <span>Expiration automatique 30 min</span>
      </footer>
    </div>
  );
}
