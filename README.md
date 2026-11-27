# lov&Up — Plateforme Multi-Applications (Web + iOS + Android)

Monorepo unifié alimentant **3 applications dédiées** à partir d'un seul noyau métier (`@lovandup/core`), d'un seul contrat API généré (`@lovandup/api-contract`) et d'un seul backend temps réel (`@lovandup/api`).

## Architecture du Monorepo

- `packages/core` — Noyau métier TypeScript pur (types, 1 500 coupons, météo 5 axes, règles Douceur `ceil(max/2)..max`, cycle Coach 5 statuts, analyseur WhatsApp, 50 souvenirs Raphaël & Hortense, 4 palettes de thèmes, feature flags).
- `packages/api-contract` — Source de vérité OpenAPI 3.1 + générateur déterministe (`npm run sync:contracts`) pour TypeScript, Swift (`Codable`) et Kotlin (`@Serializable`) + contrôleur de parité (`npm run check:parity`).
- `services/api` — Backend BFF unifié (Node 22 + SQLite local / prêt PostgreSQL + JWT + REST v1 + SSE temps réel).
- `apps/web` — Application Web Liquid Glass + Back-Office Administrateur + Portail Partenaires Pro.
- `apps/ios` — Application native dédiée **iOS** (Swift / SwiftUI · Apple Liquid Glass).
- `apps/android` — Application native dédiée **Android** (Kotlin / Jetpack Compose · Material 3 · Predictive Back).

## Démarrage rapide (Node 22 via NVM)

```bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# Démarrer le backend (:4000) + le Web (:5173) ensemble
npm run dev:all

# Synchroniser les contrats TS / Swift / Kotlin et vérifier la parité + builds + tests
npm run verify:all
```

Voir aussi :
- `docs/architecture-multiplatform.md` — Procédure pour faire évoluer une fonctionnalité de façon identique sur Web, iOS et Android.
- `apps/ios/README.md` — Guide Xcode / Simulateur iPhone.
- `apps/android/README.md` — Guide Android Studio / Émulateur Android.
