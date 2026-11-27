import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, KeyRound, Store, UserPlus } from 'lucide-react';
import { Button, Card, FlatPartnerCatIcon, Segmented } from '../ui';
import { Logo } from '../layout/Logo';
import { PARTNER_CATEGORIES, PARTNER_DEMO_PASSWORD } from '../../store/partnersStore';
import { loginPartner, registerPartner, type PartnerSession } from '../../lib/partnerAuth';
import type { PartnerCategory } from '../../types';

interface PartnerLoginProps {
  onSuccess: (session: PartnerSession) => void;
  onExit: () => void;
}

const DEMO_LOGINS: { login: string; label: string; category: PartnerCategory }[] = [
  { login: 'petale', label: 'Atelier Pétale', category: 'fleurs' },
  { login: 'solaire', label: 'Table Solaire', category: 'restaurant' },
  { login: 'brume', label: 'Maison Brume', category: 'bienetre' },
  { login: 'croissant', label: 'Kiff & Croissant', category: 'gourmandise' },
];

export function PartnerLogin({ onSuccess, onExit }: PartnerLoginProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  // Inscription partenaire
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<PartnerCategory>('fleurs');
  const [city, setCity] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    if (mode === 'login') {
      const res = await loginPartner(login, password);
      setSubmitting(false);
      if (res.ok) onSuccess(res.session);
      else setError(res.error);
      return;
    }

    const res = await registerPartner({
      login,
      password,
      businessName,
      category,
      emoji: category,
      city,
      tagline,
      description,
    });
    setSubmitting(false);
    if (res.ok) onSuccess(res.session);
    else setError(res.error);
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-backdrop px-4 py-10">
      <div className="w-full max-w-md space-y-5 animate-fade-up">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="tap inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft size={14} /> Retour à lov&amp;Up
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
            <Store size={12} /> Portail Partenaires Pro
          </span>
        </div>

        <Card padding="lg" className="space-y-5">
          <div className="space-y-2 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-success/15 text-success">
              <Store size={26} />
            </div>
            <div className="flex items-center justify-center gap-2">
              <Logo className="text-[28px]" />
              <span className="rounded-md bg-success/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-success">
                Pro
              </span>
            </div>
            <p className="text-sm text-muted">
              Espace dédié aux commerçants, fleuristes, restaurants &amp; artisans partenaires.
            </p>
          </div>

          <Segmented
            value={mode}
            onChange={(v) => {
              setMode(v);
              setError(null);
            }}
            options={[
              { value: 'login', label: 'Connexion Pro' },
              { value: 'register', label: 'Devenir partenaire' },
            ]}
          />

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="label" htmlFor="p-biz">
                    Nom de l’enseigne *
                  </label>
                  <input
                    id="p-biz"
                    className="input"
                    placeholder="Ex : Maison Fleurie"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="label" htmlFor="p-cat">
                      Catégorie
                    </label>
                    <select
                      id="p-cat"
                      className="input py-3 text-sm"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as PartnerCategory)}
                    >
                      {PARTNER_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="p-city">
                      Ville / Zone
                    </label>
                    <input
                      id="p-city"
                      className="input"
                      placeholder="Ex : Paris / France"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="p-tag">
                    Accroche courte
                  </label>
                  <input
                    id="p-tag"
                    className="input"
                    placeholder="Ex : Bouquets locaux livrés en 2h"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="p-desc">
                    Présentation
                  </label>
                  <textarea
                    id="p-desc"
                    rows={2}
                    className="input resize-none text-sm"
                    placeholder="Ce qui rend votre service unique pour les couples…"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </>
            )}

            <div>
              <label className="label" htmlFor="p-login">
                Identifiant partenaire
              </label>
              <input
                id="p-login"
                autoComplete="username"
                className="input"
                placeholder="ex : petale"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="p-pwd">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="p-pwd"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="input pr-12"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label="Afficher ou masquer"
                  className="tap absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-muted"
                >
                  {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="flex items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <Button
              type="submit"
              variant="success"
              block
              disabled={submitting || !login.trim() || !password || (mode === 'register' && !businessName.trim())}
              icon={mode === 'login' ? <KeyRound size={17} /> : <UserPlus size={17} />}
            >
              {submitting
                ? 'Traitement…'
                : mode === 'login'
                  ? 'Accéder à mon espace Pro'
                  : 'Créer mon compte partenaire'}
            </Button>
          </form>

          {mode === 'login' && (
            <div className="space-y-2 rounded-2xl border border-dashed border-line bg-paper p-3.5 text-xs">
              <p className="font-semibold text-ink">Comptes partenaires démo (mdp : <code className="text-success">{PARTNER_DEMO_PASSWORD}</code>) :</p>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_LOGINS.map((d) => (
                  <button
                    key={d.login}
                    type="button"
                    onClick={() => {
                      setLogin(d.login);
                      setPassword(PARTNER_DEMO_PASSWORD);
                      setError(null);
                    }}
                    className="tap inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-success"
                  >
                    <FlatPartnerCatIcon id={d.category} size={13} className="text-success" />
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        <p className="text-center text-[11px] text-muted">
          Plateforme dédiée aux partenaires · Isolée de l’administration lov&amp;Up
        </p>
      </div>
    </div>
  );
}
