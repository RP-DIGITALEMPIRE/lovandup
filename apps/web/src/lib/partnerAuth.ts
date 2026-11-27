import type { PartnerAccount, PartnerCategory } from '../types';
import { hashPassword } from './adminAuth';
import { ensurePartnersSeeded, loadPartners, savePartners } from '../store/partnersStore';
import { todayISO, uid } from './utils';

/**
 * Authentification dédiée au Portail Partenaires Pro (/partner).
 * Totalement indépendante de la session administrateur (/admin).
 */
const PARTNER_SESSION_KEY = 'lovandup_partner_session';
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 heure

export interface PartnerSession {
  partnerId: string;
  login: string;
  businessName: string;
  token: string;
  expiresAt: number;
}

function randomToken(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return uid() + uid();
}

export function getPartnerSession(): PartnerSession | null {
  try {
    const raw = sessionStorage.getItem(PARTNER_SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as PartnerSession;
    if (!s.partnerId || Date.now() > s.expiresAt) {
      sessionStorage.removeItem(PARTNER_SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function logoutPartner() {
  sessionStorage.removeItem(PARTNER_SESSION_KEY);
}

export async function loginPartner(
  login: string,
  password: string,
): Promise<{ ok: true; session: PartnerSession; partner: PartnerAccount } | { ok: false; error: string }> {
  await ensurePartnersSeeded();
  const cleanLogin = login.trim().toLowerCase();
  const partners = loadPartners();
  const partner = partners.find((p) => p.login.toLowerCase() === cleanLogin);
  if (!partner) {
    return { ok: false, error: 'Identifiant partenaire introuvable.' };
  }
  const candidateHash = await hashPassword(partner.salt, password);
  if (candidateHash !== partner.passwordHash) {
    return { ok: false, error: 'Mot de passe incorrect.' };
  }

  const session: PartnerSession = {
    partnerId: partner.id,
    login: partner.login,
    businessName: partner.businessName,
    token: randomToken(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessionStorage.setItem(PARTNER_SESSION_KEY, JSON.stringify(session));
  return { ok: true, session, partner };
}

export interface RegisterPartnerInput {
  login: string;
  password: string;
  businessName: string;
  category: PartnerCategory;
  emoji: string;
  city: string;
  tagline: string;
  description: string;
}

export async function registerPartner(
  input: RegisterPartnerInput,
): Promise<{ ok: true; session: PartnerSession; partner: PartnerAccount } | { ok: false; error: string }> {
  await ensurePartnersSeeded();
  const cleanLogin = input.login.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (cleanLogin.length < 3) {
    return { ok: false, error: 'L’identifiant doit contenir au moins 3 caractères alphanumériques.' };
  }
  if (input.password.length < 6) {
    return { ok: false, error: 'Le mot de passe doit contenir au moins 6 caractères.' };
  }
  const partners = loadPartners();
  if (partners.some((p) => p.login.toLowerCase() === cleanLogin)) {
    return { ok: false, error: 'Cet identifiant partenaire est déjà utilisé.' };
  }

  const salt = randomToken();
  const passwordHash = await hashPassword(salt, input.password);
  const partner: PartnerAccount = {
    id: `p-${uid()}`,
    login: cleanLogin,
    salt,
    passwordHash,
    businessName: input.businessName.trim(),
    category: input.category,
    emoji: input.category,
    city: input.city.trim() || 'France',
    tagline: input.tagline.trim() || 'Partenaire lov&Up',
    description: input.description.trim() || 'Service complice à offrir sur lov&Up.',
    accentColor: '#E06D53',
    status: 'active', // activé immédiatement pour pouvoir tester en direct (modérable par l'admin)
    verified: false,
    createdAt: todayISO(),
  };

  savePartners([partner, ...partners]);
  const session: PartnerSession = {
    partnerId: partner.id,
    login: partner.login,
    businessName: partner.businessName,
    token: randomToken(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessionStorage.setItem(PARTNER_SESSION_KEY, JSON.stringify(session));
  return { ok: true, session, partner };
}

export async function changePartnerPassword(
  partnerId: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const partners = loadPartners();
  const partner = partners.find((p) => p.id === partnerId);
  if (!partner) return { ok: false, error: 'Compte introuvable.' };

  const curHash = await hashPassword(partner.salt, currentPassword);
  if (curHash !== partner.passwordHash) return { ok: false, error: 'Mot de passe actuel incorrect.' };
  if (newPassword.length < 6) return { ok: false, error: 'Nouveau mot de passe trop court (6 car. min.).' };

  const salt = randomToken();
  const passwordHash = await hashPassword(salt, newPassword);
  savePartners(partners.map((p) => (p.id === partnerId ? { ...p, salt, passwordHash } : p)));
  return { ok: true };
}
