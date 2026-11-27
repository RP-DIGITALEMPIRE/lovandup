import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { gunzipSync } from 'node:zlib';
import { SqliteRepository } from '../dist/db/sqliteStore.js';
import { createApiApp } from '../dist/app.js';

let repo;
let handle;

/** Exécute une requête HTTP complète contre le routeur réel (in-process, zéro socket requis). */
async function api(method, path, body, token, extraHeaders = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = path;
  req.headers = { accept: 'application/json', ...extraHeaders };
  if (token) req.headers.authorization = `Bearer ${token}`;
  if (body !== undefined) req.headers['content-type'] = 'application/json';

  let statusCode = 200;
  const responseHeaders = {};
  const chunks = [];
  const res = new EventEmitter();
  res.statusCode = 200;
  res.writableEnded = false;
  res.setHeader = (k, v) => {
    responseHeaders[String(k).toLowerCase()] = String(v);
  };
  res.writeHead = (code, headers = {}) => {
    statusCode = code;
    res.statusCode = code;
    for (const [k, v] of Object.entries(headers)) {
      responseHeaders[k.toLowerCase()] = String(v);
    }
    return res;
  };
  res.write = (chunk) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'));
    return true;
  };

  let resolveDone;
  const done = new Promise((r) => {
    resolveDone = r;
  });
  res.end = (chunk) => {
    if (chunk !== undefined) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'));
    }
    res.writableEnded = true;
    resolveDone();
    return res;
  };

  const p = handle.handle(req, res);
  if (body !== undefined) req.emit('data', Buffer.from(JSON.stringify(body), 'utf8'));
  req.emit('end');
  await Promise.all([p, done]);

  const rawBuffer = Buffer.concat(chunks);
  const decodedBuffer =
    responseHeaders['content-encoding'] === 'gzip' && rawBuffer.length > 0 ? gunzipSync(rawBuffer) : rawBuffer;
  const rawText = decodedBuffer.toString('utf8');
  return {
    status: statusCode,
    headers: responseHeaders,
    rawBytes: rawBuffer.length,
    decodedBytes: decodedBuffer.length,
    data: rawText ? JSON.parse(rawText) : null,
  };
}

/** Ouvre un abonnement SSE complet sur le broker temps réel pour vérifier la diffusion multi-appareils. */
function openSseClient(spaceId, token) {
  const req = new EventEmitter();
  req.method = 'GET';
  req.url = `/api/v1/spaces/${encodeURIComponent(spaceId)}/stream?token=${encodeURIComponent(token)}`;
  req.headers = {};

  const frames = [];
  const res = new EventEmitter();
  res.writableEnded = false;
  res.writeHead = () => res;
  res.write = (chunk) => {
    frames.push(String(chunk));
    return true;
  };
  res.end = () => {
    res.writableEnded = true;
    res.emit('close');
    return res;
  };

  void handle.handle(req, res);
  return {
    frames,
    close: () => res.end(),
  };
}

describe('@lovandup/api — intégration REST, SQLite & SSE temps réel', () => {
  before(async () => {
    repo = new SqliteRepository(':memory:');
    await repo.init();
    handle = createApiApp(repo);
  });

  after(() => {
    handle.broker.closeAll();
    repo.close();
  });

  it('expose /health, le catalogue des 1 500 coupons et connecte Raphaël & Hortense avec 50 souvenirs', async () => {
    const h = await api('GET', '/api/v1/health');
    assert.equal(h.status, 200);
    assert.equal(h.data.ok, true);

    const cat = await api('GET', '/api/v1/catalogs/coupons?category=coquin&hotLevel=4');
    assert.equal(cat.status, 200);
    assert.equal(cat.data.total, 125);

    const login = await api('POST', '/api/v1/auth/login', {
      email: 'raphael@lovandup.app',
      password: 'Lov&Up#2026',
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    assert.equal(login.data.snapshot.events.length, 50);
    assert.ok(login.data.snapshot.moods.length >= 20);
  });

  it('gère bout en bout la réinitialisation mot de passe OTP (demande + confirmation + nouvelle connexion)', async () => {
    const req = await api('POST', '/api/v1/auth/password-reset/request', {
      email: 'camille@lovandup.app',
    });
    assert.equal(req.status, 200);
    assert.ok(req.data.devCode);

    const confirm = await api('POST', '/api/v1/auth/password-reset/confirm', {
      email: 'camille@lovandup.app',
      code: req.data.devCode,
      newPassword: 'NewPassword#2026',
    });
    assert.equal(confirm.status, 200);

    const login = await api('POST', '/api/v1/auth/login', {
      email: 'camille@lovandup.app',
      password: 'NewPassword#2026',
    });
    assert.equal(login.status, 200);
  });

  it('diffuse en temps réel via SSE une météo 5 axes, une demande Douceur, un coupon Offrir et une tension Coach', async () => {
    const raph = await api('POST', '/api/v1/auth/login', {
      email: 'raphael@lovandup.app',
      password: 'Lov&Up#2026',
    });
    const hortense = await api('POST', '/api/v1/auth/login', {
      email: 'hortense@lovandup.app',
      password: 'Lov&Up#2026',
    });
    const spaceId = raph.data.user.spaceId;

    // Hortense s'abonne au flux SSE (comme son app Android / iOS)
    const sse = openSseClient(spaceId, hortense.data.token);
    try {
      assert.ok(sse.frames.some((f) => f.includes('event: connected')));

      // Raphaël enregistre sa météo 5 axes depuis son appareil
      const moodRes = await api(
        'PUT',
        `/api/v1/spaces/${spaceId}/moods`,
        {
          date: '2026-11-26',
          memberId: 'alex',
          checkin: { somatic: 5, cognitive: 5, emotional: 'joyeux', relational: 6, need: 'savoure' },
        },
        raph.data.token,
      );
      assert.equal(moodRes.status, 200);
      assert.equal(moodRes.data.relation, 20);
      assert.ok(sse.frames.some((f) => f.includes('event: space.updated') && f.includes('mood.upserted')));

      // Cycle Douceur complet (règle ceil(max/2)..max appliquée par @lovandup/core côté serveur)
      const ch = await api(
        'POST',
        `/api/v1/spaces/${spaceId}/challenges`,
        { type: 'verite', prompt: 'Écris-moi un souvenir qui te fait sourire', toId: 'sam', points: 20 },
        raph.data.token,
      );
      assert.equal(ch.status, 201);

      const ans = await api(
        'POST',
        `/api/v1/spaces/${spaceId}/challenges/${ch.data.id}/answer`,
        { responseText: 'Notre balade sous la pluie à Lisbonne !' },
        hortense.data.token,
      );
      assert.equal(ans.status, 200);
      assert.equal(ans.data.status, 'pending_validation');

      const badVal = await api(
        'POST',
        `/api/v1/spaces/${spaceId}/challenges/${ch.data.id}/validate`,
        { awardedPoints: 5 },
        raph.data.token,
      );
      assert.equal(badVal.status, 400);

      const goodVal = await api(
        'POST',
        `/api/v1/spaces/${spaceId}/challenges/${ch.data.id}/validate`,
        { awardedPoints: 18 },
        raph.data.token,
      );
      assert.equal(goodVal.status, 200);
      assert.equal(goodVal.data.awardedPoints, 18);

      // Cycle Offrir : tirage + offre + acceptation avec nouvelle date
      const draw = await api('GET', '/api/v1/catalogs/coupons?category=sortie&random=1');
      const offer = await api(
        'POST',
        `/api/v1/spaces/${spaceId}/coupons`,
        { templateId: draw.data.items[0].id, toId: 'sam', proposedDate: '2026-12-10' },
        raph.data.token,
      );
      assert.equal(offer.status, 201);

      const accept = await api(
        'POST',
        `/api/v1/spaces/${spaceId}/coupons/${offer.data.id}/respond`,
        { action: 'accept_new_date', newDate: '2026-12-14' },
        hortense.data.token,
      );
      assert.equal(accept.status, 200);
      assert.equal(accept.data.acceptedDate, '2026-12-14');
      assert.equal(accept.data.dateChangedByPartner, true);

      // Cycle Coach 5 statuts
      const disp = await api(
        'POST',
        `/api/v1/spaces/${spaceId}/disputes`,
        { reason: 'Décision', tension: 3, description: 'Choix des prochaines vacances', location: 'À la maison' },
        raph.data.token,
      );
      assert.equal(disp.status, 201);
      assert.equal(disp.data.status, 'draft_1');

      const d2 = await api(
        'PATCH',
        `/api/v1/spaces/${spaceId}/disputes/${disp.data.id}`,
        { op: 'partner_vision', vision: 'Je préfère qu’on regarde le budget ensemble.' },
        hortense.data.token,
      );
      assert.equal(d2.status, 200);
      assert.equal(d2.data.status, 'draft_2');
    } finally {
      sse.close();
    }
  });

  it('compresse les réponses en Gzip, supporte ETag/304 et refuse les photos non compressées', async () => {
    const login = await api('POST', '/api/v1/auth/login', {
      email: 'raphael@lovandup.app',
      password: 'Lov&Up#2026',
    });
    const token = login.data.token;
    const spaceId = login.data.user.spaceId;

    // 1. Gzip transparent + gain de bande passante significatif sur le snapshot complet
    const gzSnap = await api('GET', `/api/v1/spaces/${spaceId}/snapshot`, undefined, token, {
      'accept-encoding': 'gzip',
    });
    assert.equal(gzSnap.status, 200);
    assert.equal(gzSnap.headers['content-encoding'], 'gzip');
    assert.ok(gzSnap.rawBytes < gzSnap.decodedBytes * 0.5, 'Gzip doit réduire la taille de plus de 50 %');
    assert.ok(gzSnap.headers.etag, 'Le snapshot doit exposer un ETag');

    // 2. ETag -> 304 Not Modified sans transfert de corps
    const notMod = await api('GET', `/api/v1/spaces/${spaceId}/snapshot`, undefined, token, {
      'if-none-match': gzSnap.headers.etag,
    });
    assert.equal(notMod.status, 304);
    assert.equal(notMod.rawBytes, 0);

    // 3. Catalogue coupons avec ETag -> 304 Not Modified
    const cat1 = await api('GET', '/api/v1/catalogs/coupons?category=mignon&limit=20');
    assert.equal(cat1.status, 200);
    assert.ok(cat1.headers.etag);
    const cat304 = await api('GET', '/api/v1/catalogs/coupons?category=mignon&limit=20', undefined, undefined, {
      'if-none-match': cat1.headers.etag,
    });
    assert.equal(cat304.status, 304);

    // 4. Refus strict d'une photo brute non compressée (> 350 Ko) sur POST /events
    const rawOversized = `data:image/jpeg;base64,${Buffer.alloc(410_000, 0xaa).toString('base64')}`;
    const rejectedEvent = await api(
      'POST',
      `/api/v1/spaces/${spaceId}/events`,
      { title: 'Photo brute trop lourde', date: '2026-11-26', category: 'Voyage', image: rawOversized },
      token,
    );
    assert.equal(rejectedEvent.status, 400);
    assert.match(rejectedEvent.data.error, /trop volumineuse/);

    // 5. Acceptation d'une photo correctement compressée en local (WebP 24 Ko)
    const compressedWebp = `data:image/webp;base64,${Buffer.alloc(24_000, 0xbb).toString('base64')}`;
    const acceptedEvent = await api(
      'POST',
      `/api/v1/spaces/${spaceId}/events`,
      { title: 'Photo compressée WebP', date: '2026-11-26', category: 'Voyage', image: compressedWebp },
      token,
    );
    assert.equal(acceptedEvent.status, 201);
    assert.equal(acceptedEvent.data.image, compressedWebp);

    // 6. Télémétrie complète Back-Office (/api/v1/admin/overview) sans fuite de mot de passe
    const overview = await api('GET', '/api/v1/admin/overview');
    assert.equal(overview.status, 200);
    assert.equal(overview.data.catalog.total, 1500);
    assert.ok(overview.data.kpis.spacesCount >= 3);
    assert.ok(overview.data.kpis.usersCount >= 5);
    assert.ok(overview.data.mediaAudit.totalPhotos >= 1);
    assert.equal(overview.data.mediaAudit.complianceRatePct, 100);
    assert.ok(overview.data.users.every((u) => !('passwordHash' in u) && !('salt' in u)));

    // 7. Export SQLite complet Back-Office (/api/v1/admin/export) sans fuite de hash
    const exp = await api('GET', '/api/v1/admin/export');
    assert.equal(exp.status, 200);
    assert.ok(Array.isArray(exp.data.snapshots) && exp.data.snapshots.length >= 3);
    assert.ok(exp.data.users.every((u) => !('passwordHash' in u) && !('salt' in u)));
  });
});
