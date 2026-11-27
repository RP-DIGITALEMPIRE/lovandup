/**
 * Routes d'authentification, d'inscription et de réinitialisation mot de passe OTP.
 */
import { randomInt } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  DEFAULT_THEME,
  ENABLE_TROUPLE,
  evaluateSpaceInvite,
  genInviteCode,
  hashPassword,
  randomHex,
  todayISO,
  uid,
  type Member,
  type MemberId,
  type RelationMode,
  type SpaceRecord,
} from '@lovandup/core';
import { signJwt, type AuthTokenPayload } from '../auth/jwt.js';
import type { ApiRepository, StoredUserRecord } from '../db/repository.js';
import { MemoryRateLimiter, readBody, sendJson, toPublicUser } from '../http/io.js';
import type { SseBroker } from '../realtime/sseBroker.js';

const RESET_TTL_MS = 10 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;
const AUTH_RATE_WINDOW_MS = 60 * 1000;
const AUTH_RATE_MAX_ATTEMPTS = 25;

export interface AuthRouteContext {
  repo: ApiRepository;
  broker: SseBroker;
  rateLimiter: MemoryRateLimiter;
}

/** Traite les routes publiques d'authentification. Retourne `true` si la requête a été gérée. */
export async function handlePublicAuthRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  ctx: AuthRouteContext,
): Promise<boolean> {
  const { repo, broker, rateLimiter } = ctx;

  if (method === 'POST' && pathname === '/api/v1/auth/login') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!rateLimiter.allow(`login:${email}`, AUTH_RATE_MAX_ATTEMPTS, AUTH_RATE_WINDOW_MS)) {
      sendJson(req, res, 429, { error: 'Trop de tentatives de connexion. Réessaie dans une minute.' });
      return true;
    }

    const user = repo.findUserByEmail(email);
    if (!user) {
      sendJson(req, res, 401, { error: 'Aucun compte trouvé avec cette adresse e-mail.' });
      return true;
    }

    const candidate = await hashPassword(user.salt, password);
    if (candidate !== user.passwordHash) {
      sendJson(req, res, 401, { error: 'Mot de passe incorrect.' });
      return true;
    }

    const snapshot = repo.getSnapshot(user.spaceId);
    if (!snapshot) {
      sendJson(req, res, 404, { error: 'Espace couple introuvable.' });
      return true;
    }

    const token = signJwt({
      sub: user.id,
      email: user.email,
      spaceId: user.spaceId,
      memberId: user.memberId,
    });
    sendJson(req, res, 200, { token, user: toPublicUser(user), snapshot });
    return true;
  }

  if (method === 'POST' && pathname === '/api/v1/auth/register') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const name = String(body.name || '').trim();
    const emoji = String(body.emoji || 'compass');
    const color = String(body.color || '#2A5648');
    const loveLanguage = (String(body.loveLanguage || 'temps') as Member['loveLanguage']) || 'temps';
    const kiffs = Array.isArray(body.kiffs) ? body.kiffs.map(String).filter(Boolean) : [];
    const inviteCode = typeof body.inviteCode === 'string' ? body.inviteCode.trim().toUpperCase() : '';

    if (!email || !email.includes('@')) {
      sendJson(req, res, 400, { error: 'Adresse e-mail invalide.' });
      return true;
    }
    if (password.length < 6) {
      sendJson(req, res, 400, { error: 'Mot de passe : 6 caractères minimum.' });
      return true;
    }
    if (!name) {
      sendJson(req, res, 400, { error: 'Le prénom est requis.' });
      return true;
    }
    if (repo.findUserByEmail(email)) {
      sendJson(req, res, 409, { error: 'Cette adresse e-mail est déjà inscrite.' });
      return true;
    }

    const now = todayISO();
    let spaceId: string;
    let memberId: MemberId;

    if (inviteCode) {
      const existing = repo.findSpaceByInviteCode(inviteCode) ?? undefined;
      const evalRes = evaluateSpaceInvite(existing);
      if (evalRes.status === 'not_found') {
        sendJson(req, res, 404, { error: 'Code d’invitation introuvable.' });
        return true;
      }
      if (evalRes.status === 'full') {
        sendJson(req, res, 409, { error: 'Cet espace est déjà au complet.' });
        return true;
      }

      memberId = evalRes.nextSlot;
      spaceId = evalRes.space.id;
      const updatedMember: Member = {
        id: memberId,
        name,
        emoji,
        color,
        loveLanguage,
        kiffs,
        email,
        joinedAt: now,
      };
      const updatedSpace: SpaceRecord = {
        ...evalRes.space,
        joinedMemberIds: [...evalRes.space.joinedMemberIds, memberId],
        members: { ...evalRes.space.members, [memberId]: updatedMember },
        inviteUsedBy: [...evalRes.space.inviteUsedBy, { memberId, name, joinedAt: now }],
      };
      repo.upsertSpace(updatedSpace);
    } else {
      memberId = 'alex';
      spaceId = `space-${uid()}`;
      const mode: RelationMode = ENABLE_TROUPLE && body.mode === 'trouple' ? 'trouple' : 'couple';
      const startDate =
        typeof body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate) ? body.startDate : now;
      let code = genInviteCode();
      while (repo.findSpaceByInviteCode(code)) code = genInviteCode();

      const emptyPartner = (id: MemberId): Member => ({
        id,
        name: 'Partenaire',
        emoji: 'heart',
        color: id === 'sam' ? '#527565' : '#D97A54',
        loveLanguage: 'temps',
        kiffs: [],
      });

      const newSpace: SpaceRecord = {
        id: spaceId,
        inviteCode: code,
        mode,
        startDate,
        createdAt: now,
        joinedMemberIds: ['alex'],
        members: {
          alex: { id: 'alex', name, emoji, color, loveLanguage, kiffs, email, joinedAt: now },
          sam: emptyPartner('sam'),
          charlie: emptyPartner('charlie'),
        },
        inviteUsedBy: [],
      };
      repo.upsertSpace(newSpace, DEFAULT_THEME);
      repo.saveSnapshotContent(spaceId, {
        events: [
          {
            id: `ev-${uid()}`,
            title: 'Le début de notre histoire',
            date: startDate,
            category: 'Première fois',
            description: 'Premier jalon enregistré lors de la création de votre espace lov&Up.',
          },
        ],
      });
    }

    const salt = randomHex(12);
    const passwordHash = await hashPassword(salt, password);
    const user: StoredUserRecord = {
      id: `u-${uid()}`,
      email,
      salt,
      passwordHash,
      spaceId,
      memberId,
      name,
      emoji,
      createdAt: now,
    };
    repo.createUser(user);
    broker.publishSpaceUpdate(spaceId, 'member.joined');

    const snapshot = repo.getSnapshot(spaceId)!;
    const token = signJwt({ sub: user.id, email: user.email, spaceId, memberId });
    sendJson(req, res, 201, { token, user: toPublicUser(user), snapshot });
    return true;
  }

  if (method === 'POST' && pathname === '/api/v1/auth/password-reset/request') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();

    if (!rateLimiter.allow(`reset:${email}`, 8, AUTH_RATE_WINDOW_MS)) {
      sendJson(req, res, 429, { error: 'Trop de demandes de réinitialisation. Patiente une minute.' });
      return true;
    }

    const user = repo.findUserByEmail(email);
    if (!user) {
      sendJson(req, res, 404, { error: 'Aucun compte trouvé avec cette adresse e-mail.' });
      return true;
    }

    const code = String(randomInt(100000, 1000000));
    repo.upsertResetToken({
      email,
      code,
      expiresAt: Date.now() + RESET_TTL_MS,
      attempts: 0,
    });
    sendJson(req, res, 200, {
      ok: true,
      accountName: user.name,
      devCode: process.env.NODE_ENV === 'production' ? undefined : code,
    });
    return true;
  }

  if (method === 'POST' && pathname === '/api/v1/auth/password-reset/confirm') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const code = String(body.code || '').trim();
    const newPassword = String(body.newPassword || '');

    if (newPassword.length < 6) {
      sendJson(req, res, 400, { error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
      return true;
    }
    const tokenRec = repo.getResetToken(email);
    if (!tokenRec) {
      sendJson(req, res, 400, { error: 'Aucune demande de réinitialisation active.' });
      return true;
    }
    if (Date.now() > tokenRec.expiresAt) {
      repo.deleteResetToken(email);
      sendJson(req, res, 400, { error: 'Ce code a expiré (10 minutes).' });
      return true;
    }
    if (tokenRec.attempts >= RESET_MAX_ATTEMPTS) {
      repo.deleteResetToken(email);
      sendJson(req, res, 429, { error: 'Trop de tentatives erronées. Demande un nouveau code.' });
      return true;
    }
    if (tokenRec.code !== code) {
      repo.upsertResetToken({ ...tokenRec, attempts: tokenRec.attempts + 1 });
      sendJson(req, res, 400, { error: 'Code de vérification incorrect.' });
      return true;
    }

    const salt = randomHex(12);
    const passwordHash = await hashPassword(salt, newPassword);
    repo.updateUserPassword(email, salt, passwordHash);
    repo.deleteResetToken(email);
    sendJson(req, res, 200, { ok: true });
    return true;
  }

  return false;
}

/** Route authentifiée `/api/v1/auth/me`. */
export function handleAuthMeRoute(
  req: IncomingMessage,
  res: ServerResponse,
  auth: AuthTokenPayload,
  repo: ApiRepository,
): void {
  const user = repo.findUserById(auth.sub);
  if (!user) return sendJson(req, res, 401, { error: 'Session expirée.' });
  const snapshot = repo.getSnapshot(user.spaceId);
  if (!snapshot) return sendJson(req, res, 404, { error: 'Espace introuvable.' });
  return sendJson(req, res, 200, { user: toPublicUser(user), snapshot });
}
