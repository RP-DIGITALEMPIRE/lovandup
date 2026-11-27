/**
 * Authentification & Audit du Back-Office Administrateur lov&Up.
 *
 * Sécurité implémentée côté client :
 * - Hachage SHA-256 salé (Web Crypto API avec repli SHA-256 pur JS pour HTTP LAN)
 * - Aucun mot de passe en clair stocké en mémoire persistante
 * - Protection anti force-brute (verrouillage 30 s après 5 tentatives échouées)
 * - Session à expiration automatique (30 min d'inactivité) dans sessionStorage
 * - Journal d'audit persistant des connexions et modifications DB
 *
 * Prêt pour migration serveur : remplacer `verifyCredentials` / `updateCredentials`
 * par des appels API (JWT / HttpOnly cookies) sans toucher aux composants React.
 */

const AUTH_KEY = 'lovandup_admin_auth';
const SESSION_KEY = 'lovandup_admin_session';
const LOCKOUT_KEY = 'lovandup_admin_lockout';
const AUDIT_KEY = 'lovandup_admin_audit';

const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000; // 30 secondes

// Identifiants initiaux par défaut : login "admin" / mdp "Lov&Up#2026"
const DEFAULT_LOGIN = 'admin';
const DEFAULT_SALT = 'lovandup_v1_9f4c2a8e';
// SHA-256 de "lovandup_v1_9f4c2a8e:Lov&Up#2026" (calculé dynamiquement si absent)
export const INITIAL_DEMO_HINT = { login: DEFAULT_LOGIN, password: 'Lov&Up#2026' };

export interface AdminAuthRecord {
  login: string;
  salt: string;
  passwordHash: string;
  updatedAt: string;
  isDefault: boolean;
}

export interface AdminSession {
  login: string;
  token: string;
  createdAt: number;
  expiresAt: number;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  level: 'info' | 'warning' | 'security';
}

/** SHA-256 pur JS (RFC 6234) utilisé en repli si crypto.subtle est absent (ex : HTTP sur IP locale). */
function sha256Fallback(ascii: string): string {
  const rightRotate = (v: number, amount: number) => (v >>> amount) | (v << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const words: number[] = [];
  const bytes = new TextEncoder().encode(ascii);
  const bitLen = bytes.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  for (let i = 0; i < bytes.length; i++) {
    words[i >> 2] |= bytes[i] << ((3 - (i % 4)) * 8);
  }
  words[bytes.length >> 2] |= 0x80 << ((3 - (bytes.length % 4)) * 8);
  const totalWords = (((bytes.length + 8) >> 6) + 1) * 16;
  while (words.length < totalWords - 1) words.push(0);
  words.push(bitLen);

  for (let j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16);
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  return hash.map((h) => (h >>> 0).toString(16).padStart(8, '0')).join('');
}

export async function hashPassword(salt: string, password: string): Promise<string> {
  const payload = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      /* bascule sur le repli JS */
    }
  }
  return sha256Fallback(payload);
}

function randomHex(bytes = 12): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

async function getAuthRecord(): Promise<AdminAuthRecord> {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminAuthRecord;
      if (parsed.login && parsed.salt && parsed.passwordHash) return parsed;
    }
  } catch {
    /* ignore */
  }
  const passwordHash = await hashPassword(DEFAULT_SALT, INITIAL_DEMO_HINT.password);
  const record: AdminAuthRecord = {
    login: DEFAULT_LOGIN,
    salt: DEFAULT_SALT,
    passwordHash,
    updatedAt: new Date().toISOString(),
    isDefault: true,
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(record));
  return record;
}

export async function isUsingDefaultCredentials(): Promise<boolean> {
  const rec = await getAuthRecord();
  return rec.isDefault;
}

interface LockoutState {
  attempts: number;
  lockedUntil: number;
}

function readLockout(): LockoutState {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (raw) return JSON.parse(raw) as LockoutState;
  } catch {
    /* ignore */
  }
  return { attempts: 0, lockedUntil: 0 };
}

export function getLockoutRemainingMs(): number {
  const state = readLockout();
  return Math.max(0, state.lockedUntil - Date.now());
}

export function getAuditLogs(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_KEY);
    if (raw) return JSON.parse(raw) as AuditEntry[];
  } catch {
    /* ignore */
  }
  return [];
}

export function logAdminEvent(action: string, detail: string, level: AuditEntry['level'] = 'info', actor?: string) {
  const session = getActiveSession();
  const entry: AuditEntry = {
    id: randomHex(6),
    at: new Date().toISOString(),
    actor: actor ?? session?.login ?? 'anonyme',
    action,
    detail,
    level,
  };
  const next = [entry, ...getAuditLogs()].slice(0, 120);
  try {
    localStorage.setItem(AUDIT_KEY, JSON.stringify(next));
  } catch {
    /* quota */
  }
}

export function clearAuditLogs() {
  localStorage.removeItem(AUDIT_KEY);
}

export function getActiveSession(): AdminSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AdminSession;
    if (!session.token || Date.now() > session.expiresAt) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function touchSession() {
  const current = getActiveSession();
  if (!current) return;
  const refreshed: AdminSession = { ...current, expiresAt: Date.now() + SESSION_TTL_MS };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(refreshed));
}

export function logoutAdmin() {
  const current = getActiveSession();
  if (current) logAdminEvent('Déconnexion', 'Session administrateur fermée', 'security', current.login);
  sessionStorage.removeItem(SESSION_KEY);
}

export type LoginResult =
  | { ok: true; session: AdminSession }
  | { ok: false; error: string; lockedMs?: number; attemptsLeft?: number };

export async function loginAdmin(login: string, password: string): Promise<LoginResult> {
  const lockedMs = getLockoutRemainingMs();
  if (lockedMs > 0) {
    return { ok: false, error: `Trop de tentatives. Réessaie dans ${Math.ceil(lockedMs / 1000)} s.`, lockedMs };
  }

  const record = await getAuthRecord();
  const normalizedLogin = login.trim().toLowerCase();
  const expectedLogin = record.login.trim().toLowerCase();
  const candidateHash = await hashPassword(record.salt, password);

  // Comparaison en temps constant simple
  let diff = candidateHash.length ^ record.passwordHash.length;
  for (let i = 0; i < Math.min(candidateHash.length, record.passwordHash.length); i++) {
    diff |= candidateHash.charCodeAt(i) ^ record.passwordHash.charCodeAt(i);
  }

  if (normalizedLogin !== expectedLogin || diff !== 0) {
    const lock = readLockout();
    const attempts = lock.attempts + 1;
    const shouldLock = attempts >= MAX_ATTEMPTS;
    const nextLock: LockoutState = {
      attempts: shouldLock ? 0 : attempts,
      lockedUntil: shouldLock ? Date.now() + LOCKOUT_MS : 0,
    };
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(nextLock));
    logAdminEvent(
      'Échec de connexion',
      `Tentative refusée pour l'identifiant « ${login.trim() || '(vide)'} »`,
      'warning',
      login.trim() || 'inconnu',
    );
    if (shouldLock) {
      return {
        ok: false,
        error: `Compte temporairement verrouillé (${LOCKOUT_MS / 1000} s) après ${MAX_ATTEMPTS} échecs.`,
        lockedMs: LOCKOUT_MS,
      };
    }
    const left = MAX_ATTEMPTS - attempts;
    return {
      ok: false,
      error: `Identifiant ou mot de passe incorrect (${left} essai${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''}).`,
      attemptsLeft: left,
    };
  }

  localStorage.removeItem(LOCKOUT_KEY);
  const now = Date.now();
  const session: AdminSession = {
    login: record.login,
    token: randomHex(16),
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  logAdminEvent('Connexion réussie', 'Accès au back-office administrateur accordé', 'security', record.login);
  return { ok: true, session };
}

export async function updateAdminCredentials(
  currentPassword: string,
  newLogin: string,
  newPassword: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const record = await getAuthRecord();
  const currentHash = await hashPassword(record.salt, currentPassword);
  if (currentHash !== record.passwordHash) {
    logAdminEvent('Modification refusée', 'Mot de passe actuel invalide lors du changement d’accès', 'warning');
    return { ok: false, error: 'Le mot de passe actuel est incorrect.' };
  }
  const cleanLogin = newLogin.trim();
  if (cleanLogin.length < 3) {
    return { ok: false, error: 'L’identifiant doit contenir au moins 3 caractères.' };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' };
  }
  const salt = randomHex(12);
  const passwordHash = await hashPassword(salt, newPassword);
  const next: AdminAuthRecord = {
    login: cleanLogin,
    salt,
    passwordHash,
    updatedAt: new Date().toISOString(),
    isDefault: false,
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(next));

  const session = getActiveSession();
  if (session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, login: cleanLogin }));
  }
  logAdminEvent('Identifiants mis à jour', `Nouvel identifiant administrateur : ${cleanLogin}`, 'security', cleanLogin);
  return { ok: true };
}
