# Architecture Multi-Applications lov&Up (Web + iOS + Android)

Ce document décrit le fonctionnement officiel du monorepo **lov&Up** et la procédure standard pour faire évoluer une fonctionnalité de façon identique sur les **3 applications** :
- **Web App (`apps/web`)** : React + TypeScript + Liquid Glass + Back-Office Admin + Portail Partenaires
- **App native iOS (`apps/ios`)** : Swift / SwiftUI + Apple Liquid Glass + Navigation iOS
- **App native Android (`apps/android`)** : Kotlin / Jetpack Compose + Material 3 + Predictive Back Android

---

## 1. Principe directeur : 1 cerveau métier, 1 contrat généré, 3 expériences natives

1. **`packages/core`** contient **100 % de la logique métier** (types, 1 500 coupons, météo 5 axes, règles de points Douceur `ceil(max/2)..max`, cycle Coach 5 statuts, analyseur WhatsApp, seed Raphaël & Hortense, palettes des 4 thèmes, configuration des 5 onglets, feature flags).
2. **`services/api`** (Backend BFF Node 22 + SQLite dev / PostgreSQL prod + temps réel **SSE**) importe directement `@lovandup/core`. Les 3 apps consomment donc **exactement les mêmes calculs et règles métier**.
3. **`packages/api-contract`** génère automatiquement à chaque `npm run sync:contracts` :
   - `packages/api-contract/generated/openapi.json` (OpenAPI 3.1)
   - `packages/api-contract/generated/ts/client.ts` (SDK TypeScript Web)
   - `apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/*.swift` (Swift `Codable` + `APIClient` + `DesignTokens` + `FeatureFlags`)
   - `apps/android/core-contract/src/main/java/com/lovandup/core/generated/*.kt` (Kotlin `@Serializable` + `ApiClient` + `DesignTokens` + `FeatureFlags`)
4. **`docs/feature-parity.json`** + `npm run check:parity` garantissent que les 3 plateformes restent strictement synchronisées (détection automatique d'un oubli de codegen ou d'une feature non portée).

---

## 2. Procédure standard : « Modifier ou ajouter une fonctionnalité sur les 3 apps »

### Cas A — Modification de règle métier, catalogue, calcul ou feature flag
*Exemples : modifier la formule des points Douceur, ajouter des coupons, ajuster le scoring météo 5 axes, activer `ENABLE_TROUPLE`.*

1. Modifier le fichier concerné dans **`packages/core/src/`**.
2. Mettre à jour ou ajouter un test dans `packages/core/tests/core.test.mjs`.
3. Si des constantes exposées aux mobiles ont changé (thèmes, onglets, flags), lancer :
   ```bash
   npm run sync:contracts
   ```
4. Lancer la vérification complète :
   ```bash
   npm run verify:all
   ```
Résultat : **Web, iOS et Android bénéficient immédiatement de la nouvelle règle via `services/api`**, sans réécrire la logique métier dans Swift ni Kotlin.

### Cas B — Nouveau champ de données, nouvel endpoint ou nouvel écran
*Exemples : ajouter un champ `isFavorite` sur un souvenir, porter Douceur en Phase 2 sur iOS & Android.*

1. Mettre à jour le modèle/règle dans **`packages/core/src/`** et l'endpoint dans **`services/api/src/app.ts`**.
2. Mettre à jour le générateur **`packages/api-contract/src/codegen.mjs`** et lancer :
   ```bash
   npm run sync:contracts
   ```
   Les structs Swift, data classes Kotlin et le SDK TS sont régénérés automatiquement ; les compilateurs pointent immédiatement les écrans impactés.
3. Appliquer l'évolution UI dans les 3 apps en respectant les codes natifs de chaque OS :
   - `apps/web/src/components/...` (Liquid Glass Web)
   - `apps/ios/LovAndUpApp/Sources/Features/...` (SwiftUI Liquid Glass)
   - `apps/android/app/src/main/java/com/lovandup/android/ui/...` (Jetpack Compose Material 3)
4. Mettre à jour `docs/feature-parity.json` (et poser le marqueur `@lovandup-feature:<id>` si nouvelle feature).
5. Valider :
   ```bash
   npm run verify:all
   ```

---

## 3. Commandes quotidiennes du monorepo

| Commande | Rôle |
| :--- | :--- |
| `npm run dev:all` | Démarre simultanément le backend (`:4000`) et le Web (`:5173`) avec synchro temps réel SSE |
| `npm run dev:api` | Démarre uniquement le backend unifié (pour tester depuis Simulateur iOS / Émulateur Android) |
| `npm run sync:contracts` | Régénère OpenAPI + TS + Swift + Kotlin depuis `@lovandup/core` |
| `npm run check:parity` | Vérifie la synchronisation du contrat et la matrice de parité Web / iOS / Android |
| `npm run build` | Compile `@lovandup/core`, `@lovandup/api` et `@lovandup/web` |
| `npm run test` | Exécute les tests unitaires `@lovandup/core` et d'intégration HTTP/SQLite/SSE `@lovandup/api` |
| `npm run verify:all` | Pipeline complet : `sync:contracts` -> `check:parity` -> `build` -> `test` |
