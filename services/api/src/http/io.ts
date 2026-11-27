/**
 * Primitives HTTP optimisées de @lovandup/api :
 * - Sérialisation JSON + compression Gzip transparente (> 1 Ko si supporté par le client)
 * - Validation conditionnelle ETag / 304 Not Modified pour limiter la bande passante
 * - En-têtes de sécurité (nosniff, referrer-policy, CORS cohérent)
 * - Lecture bornée du corps JSON + authentification JWT + rate limiter mémoire léger
 */
import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { gzipSync } from 'node:zlib';
import { verifyJwt, type AuthTokenPayload } from '../auth/jwt.js';
import type { StoredUserRecord } from '../db/repository.js';

const GZIP_THRESHOLD_BYTES = 1024;
const MAX_JSON_BODY_BYTES = 4 * 1024 * 1024; // 4 Mo (ample pour un snapshot complet avec photos compressées)

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, If-None-Match',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Expose-Headers': 'ETag',
};

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function acceptsGzip(req: IncomingMessage): boolean {
  const raw = req.headers['accept-encoding'];
  const value = Array.isArray(raw) ? raw.join(',') : String(raw || '');
  return /\bgzip\b/i.test(value);
}

/** Envoie une réponse JSON avec compression Gzip automatique dès que la charge dépasse 1 Ko. */
export function sendJson(
  req: IncomingMessage,
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>,
): void {
  const jsonText = JSON.stringify(body);
  const rawBuffer = Buffer.from(jsonText, 'utf8');
  const headers: Record<string, string | number> = {
    'Content-Type': 'application/json; charset=utf-8',
    Vary: 'Accept-Encoding',
    ...CORS_HEADERS,
    ...SECURITY_HEADERS,
    ...extraHeaders,
  };

  if (rawBuffer.length >= GZIP_THRESHOLD_BYTES && acceptsGzip(req)) {
    const compressed = gzipSync(rawBuffer, { level: 6 });
    headers['Content-Encoding'] = 'gzip';
    headers['Content-Length'] = compressed.length;
    res.writeHead(status, headers);
    res.end(compressed);
    return;
  }

  headers['Content-Length'] = rawBuffer.length;
  res.writeHead(status, headers);
  res.end(rawBuffer);
}

/**
 * Envoie une réponse JSON protégée par ETag faible (`W/"..."`).
 * Si le client renvoie un `If-None-Match` identique, répond `304 Not Modified` sans corps.
 */
export function sendJsonWithEtag(
  req: IncomingMessage,
  res: ServerResponse,
  status: number,
  body: unknown,
  cacheControl = 'private, no-cache',
): void {
  const jsonText = JSON.stringify(body);
  const hash = String(createHash('sha256').update(jsonText).digest('hex')).slice(0, 16);
  const etag = `W/"${hash}"`;

  const rawIfNoneMatch = req.headers['if-none-match'];
  const clientTag = Array.isArray(rawIfNoneMatch) ? rawIfNoneMatch[0] : rawIfNoneMatch;
  if (clientTag && clientTag.trim() === etag) {
    res.writeHead(304, {
      ETag: etag,
      'Cache-Control': cacheControl,
      Vary: 'Accept-Encoding',
      ...CORS_HEADERS,
      ...SECURITY_HEADERS,
    });
    res.end();
    return;
  }

  const rawBuffer = Buffer.from(jsonText, 'utf8');
  const headers: Record<string, string | number> = {
    'Content-Type': 'application/json; charset=utf-8',
    ETag: etag,
    'Cache-Control': cacheControl,
    Vary: 'Accept-Encoding',
    ...CORS_HEADERS,
    ...SECURITY_HEADERS,
  };

  if (rawBuffer.length >= GZIP_THRESHOLD_BYTES && acceptsGzip(req)) {
    const compressed = gzipSync(rawBuffer, { level: 6 });
    headers['Content-Encoding'] = 'gzip';
    headers['Content-Length'] = compressed.length;
    res.writeHead(status, headers);
    res.end(compressed);
    return;
  }

  headers['Content-Length'] = rawBuffer.length;
  res.writeHead(status, headers);
  res.end(rawBuffer);
}

/** Lit et parse un corps JSON entrant avec garde-fou sur la taille maximale. */
export async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    req.on('data', (chunk: unknown) => {
      const buf = chunk instanceof Uint8Array ? chunk : Buffer.from(String(chunk), 'utf8');
      total += buf.length;
      if (total > MAX_JSON_BODY_BYTES) {
        reject(new Error('Charge utile trop volumineuse (max 4 Mo). Compresse tes photos avant envoi.'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>);
      } catch {
        reject(new Error('Corps JSON invalide.'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

export function toPublicUser(u: StoredUserRecord) {
  return {
    id: u.id,
    email: u.email,
    spaceId: u.spaceId,
    memberId: u.memberId,
    name: u.name,
    emoji: u.emoji,
  };
}

export function authenticate(req: IncomingMessage, url: URL): AuthTokenPayload | null {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return verifyJwt(auth.slice(7).trim());
  }
  const queryToken = url.searchParams.get('token');
  if (queryToken) return verifyJwt(queryToken);
  return null;
}

/**
 * Limiteur de débit mémoire léger à fenêtre glissante pour protéger
 * les routes sensibles d'authentification contre le brute-force.
 */
export class MemoryRateLimiter {
  private buckets = new Map<string, number[]>();

  allow(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const cutoff = now - windowMs;
    const history = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (history.length >= maxRequests) {
      this.buckets.set(key, history);
      return false;
    }
    history.push(now);
    this.buckets.set(key, history);
    // Nettoyage opportuniste pour garder une empreinte RAM bornée
    if (this.buckets.size > 500) {
      for (const [k, list] of this.buckets) {
        if (list.every((ts) => ts <= cutoff)) this.buckets.delete(k);
      }
    }
    return true;
  }
}
