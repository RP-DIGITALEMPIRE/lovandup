/**
 * Point d'assemblage du serveur HTTP unifié lov&Up (REST v1 + SSE temps réel).
 *
 * Architecture modulaire :
 *  - `http/io.ts`        : Gzip, ETag/304, CORS, en-têtes sécurité, JWT, rate limiter
 *  - `http/validation.ts`: validation stricte des photos compressées (`IMAGE_UPLOAD_POLICY`)
 *  - `routes/authRoutes` : login, register, OTP password-reset, /auth/me
 *  - `routes/spaceRoutes`: santé, contrat, invitations, SSE, snapshot, thème, statut, météo
 *  - `routes/domainRoutes`: catalogue 1 500 coupons, Moments, Douceur, Offrir, Coach
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { ApiRepository } from './db/repository.js';
import { CORS_HEADERS, MemoryRateLimiter, authenticate, sendJson } from './http/io.js';
import { SseBroker } from './realtime/sseBroker.js';
import { handleAdminRoutes } from './routes/adminRoutes.js';
import { handleAuthMeRoute, handlePublicAuthRoutes } from './routes/authRoutes.js';
import { handleCatalogRoutes, handleCoachAnalyzeRoute, handleSpaceDomainRoutes } from './routes/domainRoutes.js';
import { handlePublicMetaRoutes, handleSpaceCoreRoutes } from './routes/spaceRoutes.js';

export interface ApiAppHandle {
  server: Server;
  broker: SseBroker;
  /** Dispatche directement une requête HTTP (utile pour tests in-process sans socket). */
  handle: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
}

/**
 * Construit le serveur HTTP unifié lov&Up consommé de manière identique
 * par la Web App, iOS (SwiftUI) et Android (Jetpack Compose).
 */
export function createApiApp(repo: ApiRepository): ApiAppHandle {
  const broker = new SseBroker();
  const rateLimiter = new MemoryRateLimiter();

  const server = createServer((req, res) => {
    void dispatch(req, res);
  });

  async function dispatch(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      await handleRequest(req, res);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur interne serveur.';
      sendJson(req, res, 400, { error: message });
    }
  }

  async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const method = (req.method || 'GET').toUpperCase();
    if (method === 'OPTIONS') {
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;

    // 1. Routes publiques & télémétrie Back-Office (santé, contrat, invitations, catalogue, admin overview, auth)
    if (handlePublicMetaRoutes(req, res, method, pathname, repo)) return;
    if (handleCatalogRoutes(req, res, method, url)) return;
    if (handleAdminRoutes(req, res, method, pathname, repo, broker)) return;
    if (pathname.startsWith('/api/v1/auth/') && pathname !== '/api/v1/auth/me') {
      if (await handlePublicAuthRoutes(req, res, method, pathname, { repo, broker, rateLimiter })) return;
    }

    // 2. Authentification JWT requise pour toutes les routes privées
    const auth = authenticate(req, url);
    if (!auth) return sendJson(req, res, 401, { error: 'Authentification requise.' });

    if (method === 'GET' && pathname === '/api/v1/auth/me') {
      return handleAuthMeRoute(req, res, auth, repo);
    }

    if (method === 'POST' && pathname === '/api/v1/coach/analyze-chat') {
      return handleCoachAnalyzeRoute(req, res);
    }

    // 3. Routes scopées par espace couple (/api/v1/spaces/:spaceId/...)
    const spaceMatch = pathname.match(/^\/api\/v1\/spaces\/([^/]+)(\/.*)?$/);
    if (!spaceMatch) {
      return sendJson(req, res, 404, { error: `Route inconnue : ${method} ${pathname}` });
    }

    const spaceId = decodeURIComponent(spaceMatch[1]);
    const subPath = spaceMatch[2] || '';
    if (auth.spaceId !== spaceId) {
      return sendJson(req, res, 403, { error: 'Accès refusé à cet espace couple.' });
    }

    // Abonnement SSE immédiat (sans attente asynchrone préalable)
    if (method === 'GET' && subPath === '/stream') {
      broker.subscribe(spaceId, res);
      return;
    }

    // Dispatch synchrone vers le routeur ciblé afin d'attacher les écouteurs de flux `req`
    // sans aucun `await` intermédiaire (évite toute perte d'événements `data`/`end` HTTP).
    const isSpaceCoreRoute =
      subPath === '/snapshot' ||
      subPath === '/theme' ||
      subPath === '/couple-status' ||
      subPath === '/moods' ||
      subPath.startsWith('/members/');

    if (isSpaceCoreRoute) {
      if (await handleSpaceCoreRoutes(req, res, method, spaceId, subPath, auth, repo, broker)) return;
    } else {
      if (await handleSpaceDomainRoutes(req, res, method, spaceId, subPath, auth, repo, broker)) return;
    }

    return sendJson(req, res, 404, { error: `Route inconnue : ${method} ${pathname}` });
  }

  return { server, broker, handle: dispatch };
}
