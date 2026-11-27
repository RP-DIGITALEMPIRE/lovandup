import type { MemberId, SpaceRecord } from '../types';
import { hashPassword } from './adminAuth';
import { loadSpaces, reconcileSpaceWithAccounts, saveSpaceContent } from '../store/spacesStore';
import { RH_SPACE_ID } from '../data/raphHortenseSeed';
import { persistApiToken, webApiClient } from '../services/syncClient';
import { todayISO, uid } from './utils';

/**
 * Authentification des utilisateurs lov&Up (email + mot de passe haché SHA-256 salé).
 * Stockage local sous `lovandup_users` — aucun mot de passe en clair.
 */
export const USERS_STORAGE_KEY = 'lovandup_users';
export const USER_DEMO_PASSWORD = 'Lov&Up#2026';
const RESET_TOKEN_KEY = 'lovandup_pwd_reset_token';
const RESET_TTL_MS = 10 * 60 * 1000; // 10 minutes
const RESET_MAX_ATTEMPTS = 5;

interface PasswordResetToken {
  email: string;
  code: string;
  expiresAt: number;
  attempts: number;
}

export interface UserAuthAccount {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  spaceId: string;
  memberId: MemberId;
  name: string;
  emoji: string;
  createdAt: string;
}

function randomSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return uid() + uid();
}

export function loadUserAccounts(): UserAuthAccount[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserAuthAccount[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* ignore */
  }
  return [];
}

export function saveUserAccounts(accounts: UserAuthAccount[]) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(accounts));
  window.dispatchEvent(new Event('lovandup:users-updated'));
}

export function deleteUserAccount(userId: string) {
  saveUserAccounts(loadUserAccounts().filter((u) => u.id !== userId));
}

export async function adminResetUserPassword(userId: string, newPassword: string): Promise<boolean> {
  if (newPassword.length < 6) return false;
  const accounts = loadUserAccounts();
  const idx = accounts.findIndex((u) => u.id === userId);
  if (idx === -1) return false;
  const salt = randomSalt();
  const passwordHash = await hashPassword(salt, newPassword);
  const next = [...accounts];
  next[idx] = { ...next[idx], salt, passwordHash };
  saveUserAccounts(next);
  return true;
}

export async function resetUsersRegistry() {
  localStorage.removeItem(USERS_STORAGE_KEY);
  seedUsersPromise = null;
  await ensureUsersSeeded();
  window.dispatchEvent(new Event('lovandup:users-updated'));
}

let seedUsersPromise: Promise<void> | null = null;

/** Pré-crée les comptes des utilisateurs démo si la table est vide. */
export async function ensureUsersSeeded(): Promise<void> {
  if (loadUserAccounts().length > 0) return;
  if (!seedUsersPromise) {
    seedUsersPromise = (async () => {
      if (loadUserAccounts().length > 0) return;
      const salt = 'lovup_user_demo_salt_v1';
      const passwordHash = await hashPassword(salt, USER_DEMO_PASSWORD);
      const now = todayISO();
      const seeded: UserAuthAccount[] = [
        {
          id: 'u-demo-alex',
          email: 'alex@lovandup.app',
          salt,
          passwordHash,
          spaceId: 'space-demo-main',
          memberId: 'alex',
          name: 'Alex',
          emoji: 'leaf',
          createdAt: now,
        },
        {
          id: 'u-demo-sam',
          email: 'sam@lovandup.app',
          salt,
          passwordHash,
          spaceId: 'space-demo-main',
          memberId: 'sam',
          name: 'Sam',
          emoji: 'bloom',
          createdAt: now,
        },
        {
          id: 'u-demo-camille',
          email: 'camille@lovandup.app',
          salt,
          passwordHash,
          spaceId: 'space-open-demo',
          memberId: 'alex',
          name: 'Camille',
          emoji: 'bird',
          createdAt: now,
        },
        {
          id: 'u-rh-raphael',
          email: 'raphael@lovandup.app',
          salt,
          passwordHash,
          spaceId: RH_SPACE_ID,
          memberId: 'alex',
          name: 'Raphaël',
          emoji: 'compass',
          createdAt: now,
        },
        {
          id: 'u-rh-hortense',
          email: 'hortense@lovandup.app',
          salt,
          passwordHash,
          spaceId: RH_SPACE_ID,
          memberId: 'sam',
          name: 'Hortense',
          emoji: 'bloom',
          createdAt: now,
        },
      ];
      saveUserAccounts(seeded);
    })();
  }
  await seedUsersPromise;
}

export function isEmailRegistered(email: string): boolean {
  const clean = email.trim().toLowerCase();
  if (!clean) return false;
  return loadUserAccounts().some((u) => u.email.toLowerCase() === clean);
}

/** Enregistre un nouvel utilisateur (lors de la création ou de l'adhésion à un couple). */
export async function registerUserAccount(input: {
  email: string;
  password: string;
  spaceId: string;
  memberId: MemberId;
  name: string;
  emoji: string;
}): Promise<{ ok: true; account: UserAuthAccount } | { ok: false; error: string }> {
  await ensureUsersSeeded();
  const cleanEmail = input.email.trim().toLowerCase();
  const accounts = loadUserAccounts();

  if (accounts.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Cette adresse e-mail est déjà inscrite. Connecte-toi directement !' };
  }

  const salt = randomSalt();
  const passwordHash = await hashPassword(salt, input.password);
  const account: UserAuthAccount = {
    id: `u-${uid()}`,
    email: cleanEmail,
    salt,
    passwordHash,
    spaceId: input.spaceId,
    memberId: input.memberId,
    name: input.name.trim(),
    emoji: input.emoji,
    createdAt: todayISO(),
  };

  saveUserAccounts([account, ...accounts]);
  return { ok: true, account };
}

/** Authentifie un utilisateur existant (synchronise d'abord le JWT backend si @lovandup/api est actif). */
export async function loginUserAccount(
  email: string,
  password: string,
): Promise<
  | { ok: true; account: UserAuthAccount; space: SpaceRecord | null }
  | { ok: false; error: string }
> {
  const cleanEmail = email.trim().toLowerCase();

  // 1. Tentative prioritaire sur le backend unifié (@lovandup/api) pour synchroniser Web / iOS / Android
  try {
    const remote = await webApiClient.login(cleanEmail, password);
    persistApiToken(remote.token);
    saveSpaceContent(remote.snapshot.space.id, {
      moods: remote.snapshot.moods,
      missions: [],
      events: remote.snapshot.events,
      customEventCategories: remote.snapshot.customEventCategories,
      disputes: remote.snapshot.disputes,
      plannedEvents: remote.snapshot.plannedEvents,
      quizQuestions: remote.snapshot.quizQuestions,
      truthDareChallenges: remote.snapshot.truthDareChallenges,
      offeredCoupons: remote.snapshot.offeredCoupons,
    });
    const remoteAccount: UserAuthAccount = {
      id: remote.user.id,
      email: remote.user.email,
      salt: '',
      passwordHash: '',
      spaceId: remote.user.spaceId,
      memberId: remote.user.memberId,
      name: remote.user.name,
      emoji: remote.user.emoji,
      createdAt: remote.snapshot.space.createdAt,
    };
    return { ok: true, account: remoteAccount, space: remote.snapshot.space };
  } catch (err) {
    // Si le serveur a explicitement refusé les identifiants (401), ne pas contourner en local
    if (err instanceof Error && (err.message.includes('Mot de passe') || err.message.includes('Aucun compte'))) {
      return { ok: false, error: err.message };
    }
    // Sinon (serveur hors-ligne), bascule transparente sur le mode localStorage
  }

  await ensureUsersSeeded();
  const accounts = loadUserAccounts();
  const account = accounts.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!account) {
    return { ok: false, error: 'Aucun compte trouvé avec cette adresse e-mail.' };
  }

  const candidateHash = await hashPassword(account.salt, password);
  if (candidateHash !== account.passwordHash) {
    return { ok: false, error: 'Mot de passe incorrect.' };
  }

  const space =
    reconcileSpaceWithAccounts(account.spaceId, accounts) ??
    loadSpaces().find((s) => s.id === account.spaceId) ??
    null;
  return { ok: true, account, space };
}

/** Met à jour le nom / emoji / email d'un compte existant lors d'une modification dans ProfileSheet. */
export function syncUserAccountProfile(spaceId: string, memberId: MemberId, patch: { name?: string; emoji?: string; email?: string }) {
  const accounts = loadUserAccounts();
  const idx = accounts.findIndex((u) => u.spaceId === spaceId && u.memberId === memberId);
  if (idx === -1) return;
  const next = [...accounts];
  next[idx] = {
    ...next[idx],
    ...(patch.name ? { name: patch.name } : {}),
    ...(patch.emoji ? { emoji: patch.emoji } : {}),
    ...(patch.email && patch.email.trim() ? { email: patch.email.trim().toLowerCase() } : {}),
  };
  saveUserAccounts(next);
}

function generateSixDigitCode(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Étape 1 de réinitialisation : vérifie l'adresse e-mail et génère un code OTP
 * temporaire (6 chiffres, valable 10 minutes) stocké uniquement en sessionStorage.
 */
export async function requestPasswordReset(
  email: string,
): Promise<{ ok: true; code: string; accountName: string } | { ok: false; error: string }> {
  await ensureUsersSeeded();
  const cleanEmail = email.trim().toLowerCase();
  const account = loadUserAccounts().find((u) => u.email.toLowerCase() === cleanEmail);
  if (!account) {
    return { ok: false, error: 'Aucun compte trouvé avec cette adresse e-mail.' };
  }

  const token: PasswordResetToken = {
    email: cleanEmail,
    code: generateSixDigitCode(),
    expiresAt: Date.now() + RESET_TTL_MS,
    attempts: 0,
  };
  sessionStorage.setItem(RESET_TOKEN_KEY, JSON.stringify(token));
  return { ok: true, code: token.code, accountName: account.name };
}

/**
 * Étape 2 de réinitialisation : valide le code OTP temporaire (anti-brute-force + TTL)
 * puis met à jour le mot de passe avec un nouveau sel cryptographique SHA-256.
 */
export async function completePasswordReset(
  email: string,
  code: string,
  newPassword: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  if (newPassword.length < 6) {
    return { ok: false, error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' };
  }

  let token: PasswordResetToken | null = null;
  try {
    const raw = sessionStorage.getItem(RESET_TOKEN_KEY);
    if (raw) token = JSON.parse(raw) as PasswordResetToken;
  } catch {
    token = null;
  }

  if (!token || token.email !== cleanEmail) {
    return { ok: false, error: 'Aucune demande de réinitialisation active. Demande un nouveau code.' };
  }

  if (Date.now() > token.expiresAt) {
    sessionStorage.removeItem(RESET_TOKEN_KEY);
    return { ok: false, error: 'Ce code a expiré (10 minutes). Demande un nouveau code.' };
  }

  if (token.attempts >= RESET_MAX_ATTEMPTS) {
    sessionStorage.removeItem(RESET_TOKEN_KEY);
    return { ok: false, error: 'Trop de tentatives erronées. Demande un nouveau code.' };
  }

  if (token.code !== cleanCode) {
    token.attempts += 1;
    sessionStorage.setItem(RESET_TOKEN_KEY, JSON.stringify(token));
    const remaining = Math.max(0, RESET_MAX_ATTEMPTS - token.attempts);
    return {
      ok: false,
      error:
        remaining > 0
          ? `Code incorrect (${remaining} essai${remaining > 1 ? 's' : ''} restant${remaining > 1 ? 's' : ''}).`
          : 'Code incorrect. Demande un nouveau code.',
    };
  }

  const accounts = loadUserAccounts();
  const idx = accounts.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (idx === -1) {
    sessionStorage.removeItem(RESET_TOKEN_KEY);
    return { ok: false, error: 'Compte introuvable.' };
  }

  const salt = randomSalt();
  const passwordHash = await hashPassword(salt, newPassword);
  const next = [...accounts];
  next[idx] = { ...next[idx], salt, passwordHash };
  saveUserAccounts(next);
  sessionStorage.removeItem(RESET_TOKEN_KEY);
  return { ok: true };
}
