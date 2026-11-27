# lov&Up — App Native iOS Complète (SwiftUI · Apple Liquid Glass)

Application native dédiée à l'écosystème Apple iOS, construite de A à Z en **SwiftUI + Apple Liquid Glass**, couvrant **100 % des fonctionnalités lov&Up (8/8 modules)** avec une navigation et une mise en page adaptatives pour **toutes les tailles d'iPhone** (de l'iPhone SE / mini 375 pt jusqu'à l'iPhone Pro Max 440 pt, en portrait, paysage et Dynamic Type).

## Navigation iOS & adaptativité toutes tailles d'iPhone
- **`AdaptiveScreenMetrics` (`Theme/AdaptiveLayout.swift`)** : mesure dynamique de la largeur réelle (`compactSE < 385 pt`, `standard 385–419 pt`, `proMax >= 420 pt`), de l'orientation paysage et de `dynamicTypeSize.isAccessibilitySize` :
  - Adapte automatiquement marges, rayons squircle, hauteur du dock concave, taille du médaillon Cockpit (`48–56 pt`), police des titres et bascule automatiquement les grilles 2 colonnes en pile verticale (`AdaptiveTwoColumn`) sur très petit écran ou texte accessibilité XXL.
  - Plafonne la largeur lisible (`maxWidth: 540`) en paysage / iPad.
- **Piles de navigation iOS indépendantes par onglet (`Navigation/RootTabShell.swift`)** :
  - Un `NavigationStack` dédié par onglet (`douceurPath`, `momentsPath`, `cockpitPath`, `coachPath`, `offrirPath`) préservant la navigation drill-down (`MomentDetailView`, `DisputeDetailView`) et le **geste natif iOS swipe-back depuis le bord gauche**.
  - **Re-tap sur l'onglet actif** : ramène automatiquement à la racine de cet onglet (standard Apple HIG).
  - **Dock concave Apple Liquid Glass (`ConcaveDockShape`)** ancré via `.safeAreaInset(edge: .bottom)` pour respecter automatiquement la barre Home sur iPhone Face ID, l'absence de barre Home sur iPhone SE et le clavier virtuel (`.scrollDismissesKeyboard(.interactively)`).
  - Actions de création placées dans la barre de navigation supérieure (standard iOS HIG), notifications flottantes style **Dynamic Island**, retour haptique **Taptic Engine**.
- **Intégrations système Apple** : Keychain (`KeychainSessionStore`), **`PhotosPicker`** (`PhotosUI`, zéro permission bibliothèque), **`DatePicker`** graphique, **`.fileImporter`** (`UTType.plainText`) pour les exports `.txt` WhatsApp, **`ShareLink`**, `UIPasteboard`, `.confirmationDialog` (Action Sheets iOS) et `.refreshable`.

## Parité fonctionnelle complète (8/8 modules)
1. **Auth** (`Features/Auth/AuthFlowView.swift`) : Connexion, Inscription, Vérification & adhésion code invitation, Reset OTP 3 étapes, sélecteur serveur Simulateur / Wi-Fi LAN.
2. **Cockpit** (`Features/Cockpit/CockpitView.swift`) : Météo 5 axes, courbe relationnelle 14 jours Canvas, météo partenaire, statut couple à validation mutuelle.
3. **Douceur** (`Features/Douceur/DouceurView.swift`) : Action ou Mot doux, scoreboard, points max `2–100`, preuve photo `PhotosPicker`, validation discrétionnaire `ceil(max/2)..max`, complément & refus `0 pt`.
4. **Offrir** (`Features/Offrir/OffrirView.swift`) : 1 500 coupons (`Mignons`, `Sortie`, `Coquins 1–4 HOT`), tirage, recherche, `DatePicker`, accepter / changer date / refuser / marquer utilisé, historique filtré.
5. **Moments** (`Features/Moments/MomentsView.swift`) : 50 souvenirs Storyline, frise temporelle multi-échelles (`1M · 6M · 12M · 2A · 5A · 10A`), catégories natives + personnalisées, détail push `MomentDetailView`, création/édition + photo + lieu.
6. **Coach** (`Features/Coach/CoachView.swift`) : Tensions 5 statuts avec détail push `DisputeDetailView`, double vision partenaire lecture seule, réparations mutuelles & Analyseur WhatsApp (`.fileImporter` `.txt` + moteur serveur `@lovandup/core`).
7. **Profil & 4 Thèmes Liquid Glass** (`Features/Profile/ProfileSheetView.swift`) : Édition profil (prénom, bio, 12 emblèmes, langage d'amour, kiffs), copie & `ShareLink` code invitation, 4 thèmes Liquid Glass synchronisés.

## Lancer dans Xcode (Simulateur & iPhone physique)
1. Installer **Xcode** depuis le Mac App Store.
2. Démarrer le backend unifié à la racine du monorepo : `npm run dev:api` (port `4000`).
3. Générer le projet Xcode (`cd apps/ios/LovAndUpApp && xcodegen generate`) ou ouvrir dans Xcode en liant le package local `apps/ios/LovAndUpCore` et `apps/ios/LovAndUpApp/Sources`.
4. Comptes de test prêts : `raphael@lovandup.app` / `hortense@lovandup.app` (`Lov&Up#2026`). Sur iPhone physique (Wi-Fi local), basculer le serveur sur `http://<IP-MAC>:4000` directement via l'icône serveur de l'écran de connexion.
