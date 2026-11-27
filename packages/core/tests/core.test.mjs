import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_COUPONS,
  ENABLE_TROUPLE,
  IMAGE_UPLOAD_POLICY,
  SAMPLE_CHAT,
  THEMES,
  addPartnerDisputeVision,
  analyzeChat,
  buildRaphHortenseEvents,
  capacityForMode,
  computeScoresFromCheckin,
  createDisputeDraft,
  createOfferedCoupon,
  createTruthDareChallenge,
  drawRandomCoupon,
  estimateDataUrlBytes,
  formatMediaBytes,
  hashPassword,
  markCouponUsed,
  minChallengeAwardPoints,
  parseWhatsAppExport,
  refuseChallengeReward,
  requestChallengeComplement,
  respondToOfferedCoupon,
  submitChallengeAnswer,
  todayISO,
  validateChallengeReward,
  validateCompressedImageDataUrl,
  validateDisputeRepair,
} from '../dist/index.js';

describe('@lovandup/core — règles métier unifiées', () => {
  it('expose les 1 500 coupons (500 mignons, 500 sortie, 500 coquins 1-4 HOT)', () => {
    assert.equal(ALL_COUPONS.length, 1500);
    assert.equal(ALL_COUPONS.filter((c) => c.category === 'mignon').length, 500);
    assert.equal(ALL_COUPONS.filter((c) => c.category === 'sortie').length, 500);
    const coquins = ALL_COUPONS.filter((c) => c.category === 'coquin');
    assert.equal(coquins.length, 500);
    assert.ok(coquins.every((c) => c.hotLevel && c.hotLevel >= 1 && c.hotLevel <= 4));
    assert.ok(ALL_COUPONS.every((c) => c.description.startsWith('Bon pour ')));
  });

  it('applique strictement le cycle Douceur (points ceil(max/2)..max, complément, refus)', () => {
    const ch = createTruthDareChallenge({
      type: 'action',
      prompt: 'Prépare un café surprise demain matin',
      fromId: 'alex',
      toId: 'sam',
      points: 15,
    });
    assert.equal(ch.status, 'pending_answer');
    assert.equal(minChallengeAwardPoints(15), 8);

    const answered = submitChallengeAnswer(ch, 'sam', { responseText: 'Fait avec un croissant en bonus !' });
    assert.equal(answered.status, 'pending_validation');

    assert.throws(() => validateChallengeReward(answered, 'alex', 7));
    assert.throws(() => validateChallengeReward(answered, 'alex', 16));

    const backToAnswer = requestChallengeComplement(answered, 'alex');
    assert.equal(backToAnswer.status, 'pending_answer');

    const reAnswered = submitChallengeAnswer(backToAnswer, 'sam', { responseText: 'Photo ajoutée' });
    const validated = validateChallengeReward(reAnswered, 'alex', 12);
    assert.equal(validated.status, 'validated');
    assert.equal(validated.awardedPoints, 12);

    const refused = refuseChallengeReward(reAnswered, 'alex');
    assert.equal(refused.status, 'refused');
    assert.equal(refused.awardedPoints, 0);
  });

  it('applique le cycle complet Offrir (création, changement de date, utilisation)', () => {
    const tpl = drawRandomCoupon('coquin', 3);
    assert.equal(tpl.category, 'coquin');
    assert.equal(tpl.hotLevel, 3);

    const offered = createOfferedCoupon({
      templateId: tpl.id,
      fromId: 'alex',
      toId: 'sam',
      proposedDate: '2026-12-05',
    });
    assert.equal(offered.status, 'pending');

    const accepted = respondToOfferedCoupon(offered, 'sam', {
      action: 'accept_new_date',
      newDate: '2026-12-12',
    });
    assert.equal(accepted.status, 'accepted');
    assert.equal(accepted.acceptedDate, '2026-12-12');
    assert.equal(accepted.dateChangedByPartner, true);

    const used = markCouponUsed(accepted);
    assert.equal(used.status, 'used');
    assert.ok(used.usedAt);
  });

  it('applique la machine à états Coach à 5 statuts et la clôture mutuelle', () => {
    const d1 = createDisputeDraft({
      createdBy: 'alex',
      reason: 'Décision',
      tension: 3,
      description: 'On ne s’est pas compris sur les vacances d’été.',
      location: 'À la maison',
    });
    assert.equal(d1.status, 'draft_1');

    const d2 = addPartnerDisputeVision(d1, 'sam', 'J’avais besoin qu’on regarde le budget avant.');
    assert.equal(d2.status, 'draft_2');

    const halfClosed = validateDisputeRepair(d2, 'alex', ['alex', 'sam'], {
      gestures: ['Une écoute attentive'],
      note: 'Merci d’avoir pris le temps d’en reparler calmement.',
    });
    assert.equal(halfClosed.status, 'open');

    const resolved = validateDisputeRepair(halfClosed, 'sam', ['alex', 'sam'], {
      gestures: ['Un câlin', 'Un compromis concret'],
      note: 'On valide ensemble la destination ce week-end.',
    });
    assert.equal(resolved.status, 'resolved');
    assert.ok(resolved.resolvedAt);
  });

  it('calcule correctement la météo 5 axes, les 50 souvenirs, le hachage et l’analyseur WhatsApp', async () => {
    const scores = computeScoresFromCheckin({
      somatic: 5,
      cognitive: 5,
      emotional: 'joyeux',
      relational: 6,
      need: 'savoure',
    });
    assert.ok(scores.personal >= 15 && scores.personal <= 20);
    assert.equal(scores.relation, 20);

    const events = buildRaphHortenseEvents(todayISO());
    assert.equal(events.length, 50);

    assert.equal(ENABLE_TROUPLE, false);
    assert.equal(capacityForMode('trouple'), 2);
    assert.equal(THEMES.length, 4);

    const parsed = parseWhatsAppExport(SAMPLE_CHAT);
    const analysis = analyzeChat(parsed);
    assert.ok(parsed.totalMessages > 0);
    assert.ok(analysis.shares.length >= 2);

    const h1 = await hashPassword('salt_x', 'Lov&Up#2026');
    const h2 = await hashPassword('salt_x', 'Lov&Up#2026');
    assert.equal(h1, h2);
    assert.equal(h1.length, 64);
  });

  it('applique la politique de compression photo (taille cible 180 Ko, plafond strict 350 Ko)', () => {
    assert.equal(IMAGE_UPLOAD_POLICY.maxDimensionPx, 960);
    assert.equal(IMAGE_UPLOAD_POLICY.targetMaxBytes, 180_000);
    assert.equal(IMAGE_UPLOAD_POLICY.hardMaxBytes, 350_000);

    const smallPayload = Buffer.alloc(12_000, 0xab).toString('base64');
    const validWebp = `data:image/webp;base64,${smallPayload}`;
    assert.equal(estimateDataUrlBytes(validWebp), 12_000);
    const okRes = validateCompressedImageDataUrl(validWebp, 'Photo souvenir');
    assert.equal(okRes?.mime, 'image/webp');
    assert.equal(okRes?.bytes, 12_000);
    assert.equal(formatMediaBytes(68_000), '66 Ko');

    // Rejette une image non compressée (> 350 Ko)
    const rawOversized = `data:image/jpeg;base64,${Buffer.alloc(420_000, 0xcd).toString('base64')}`;
    assert.throws(() => validateCompressedImageDataUrl(rawOversized), /trop volumineuse/);

    // Rejette un type MIME non image (sécurité XSS SVG)
    const svgAttempt = `data:image/svg+xml;base64,${Buffer.from('<svg/>').toString('base64')}`;
    assert.throws(() => validateCompressedImageDataUrl(svgAttempt), /non supporté/);
  });
});
