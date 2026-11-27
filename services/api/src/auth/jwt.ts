import { createHmac, timingSafeEqual } from 'node:crypto';
import type { MemberId } from '@lovandup/core';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  spaceId: string;
  memberId: MemberId;
  iat: number;
  exp: number;
}

const DEFAULT_SECRET = 'lovandup-local-dev-jwt-secret-change-in-prod-2026';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 jours

function getSecret(): string {
  return process.env.LOVANDUP_JWT_SECRET || DEFAULT_SECRET;
}

function base64UrlEncode(input: string | Buffer): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function signJwt(claims: Omit<AuthTokenPayload, 'iat' | 'exp'>, ttlSeconds = TOKEN_TTL_SECONDS): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({ ...claims, iat: now, exp: now + ttlSeconds }));
  const signature = createHmac('sha256', getSecret())
    .update(`${header}.${payload}`)
    .digest() as Buffer;
  return `${header}.${payload}.${base64UrlEncode(signature)}`;
}

export function verifyJwt(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const expectedSig = base64UrlEncode(
      createHmac('sha256', getSecret()).update(`${header}.${payload}`).digest() as Buffer,
    );
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    const decoded = JSON.parse(base64UrlDecode(payload)) as AuthTokenPayload;
    if (!decoded.sub || !decoded.spaceId || !decoded.memberId) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}
