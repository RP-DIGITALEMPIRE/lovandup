#!/usr/bin/env node
/**
 * Contrôleur de parité multi-plateformes lov&Up (`npm run check:parity`).
 *
 * Vérifie deux invariants bloquants :
 *  1. Fraîcheur du codegen : tous les artefacts TS / Swift / Kotlin portent le hash courant de @lovandup/core.
 *  2. Parité fonctionnelle : chaque feature déclarée dans `docs/feature-parity.json` est bien reliée
 *     à son marqueur `@lovandup-feature:<id>` dans `apps/web`, `apps/ios` et `apps/android`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTRACT_VERSION, computeContractHash } from './codegen.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../..');

const GENERATED_FILES = [
  'packages/api-contract/generated/openapi.json',
  'packages/api-contract/generated/ts/client.ts',
  'apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/FeatureFlags.swift',
  'apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/DesignTokens.swift',
  'apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/Models.swift',
  'apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/APIClient.swift',
  'apps/android/core-contract/src/main/java/com/lovandup/core/generated/FeatureFlags.kt',
  'apps/android/core-contract/src/main/java/com/lovandup/core/generated/DesignTokens.kt',
  'apps/android/core-contract/src/main/java/com/lovandup/core/generated/Models.kt',
  'apps/android/core-contract/src/main/java/com/lovandup/core/generated/ApiClient.kt',
];

function collectFiles(dir, exts) {
  const full = path.join(rootDir, dir);
  if (!fs.existsSync(full)) return [];
  const results = [];
  const walk = (cur) => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'build') continue;
      const p = path.join(cur, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (exts.some((ext) => entry.name.endsWith(ext))) results.push(p);
    }
  };
  walk(full);
  return results;
}

function findFeatureMarkers(dir, exts) {
  const found = new Set();
  const rx = /@lovandup-feature:([a-z0-9_-]+)/g;
  for (const file of collectFiles(dir, exts)) {
    const content = fs.readFileSync(file, 'utf8');
    let match;
    while ((match = rx.exec(content)) !== null) {
      found.add(match[1]);
    }
  }
  return found;
}

const expectedHash = computeContractHash();
let hasErrors = false;

console.log(`[check:parity] Vérification du contrat v${CONTRACT_VERSION} (hash attendu: ${expectedHash})`);

for (const rel of GENERATED_FILES) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) {
    console.error(`  [ERREUR] Fichier généré manquant : ${rel}`);
    hasErrors = true;
    continue;
  }
  const content = fs.readFileSync(full, 'utf8');
  if (!content.includes(expectedHash)) {
    console.error(`  [ERREUR] Désynchronisation détectée dans ${rel} — exécuter \`npm run sync:contracts\`.`);
    hasErrors = true;
  }
}

const manifestPath = path.join(rootDir, 'docs/feature-parity.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const webMarkers = findFeatureMarkers('apps/web/src', ['.ts', '.tsx']);
const iosMarkers = findFeatureMarkers('apps/ios', ['.swift']);
const androidMarkers = findFeatureMarkers('apps/android', ['.kt']);

console.log('\nMatrice de parité Web / iOS / Android :');
console.log('--------------------------------------------------------------------------------');
console.log('Feature'.padEnd(14) + 'Phase'.padEnd(8) + 'Web'.padEnd(20) + 'iOS'.padEnd(20) + 'Android');
console.log('--------------------------------------------------------------------------------');

for (const feat of manifest.features) {
  const hasWeb = webMarkers.has(feat.id);
  const hasIos = iosMarkers.has(feat.id);
  const hasAndroid = androidMarkers.has(feat.id);

  const fmt = (ok, status) => `${ok ? 'OK' : 'MANQUANT'} (${status})`;
  console.log(
    feat.id.padEnd(14) +
      `P${feat.phase}`.padEnd(8) +
      fmt(hasWeb, feat.status.web).padEnd(20) +
      fmt(hasIos, feat.status.ios).padEnd(20) +
      fmt(hasAndroid, feat.status.android),
  );

  if (feat.requiredOnAllPlatforms && (!hasWeb || !hasIos || !hasAndroid)) {
    hasErrors = true;
  }
}
console.log('--------------------------------------------------------------------------------');

if (hasErrors) {
  console.error('\n[check:parity] ÉCHEC : la parité ou la synchronisation des contrats est incomplète.');
  process.exit(1);
}

console.log('\n[check:parity] SUCCÈS : contrat synchronisé et parité vérifiée sur Web, iOS et Android.');
