# lov&Up — App Native Android Complète (Kotlin · Jetpack Compose Material 3)

Application native dédiée à l'écosystème Android, construite de A à Z en **Jetpack Compose + Material 3**, couvrant **100 % des fonctionnalités lov&Up** en synchronisation temps réel (REST + SSE) avec l'application Web et l'application iOS.

## Navigation & pratiques natives Android implémentées
- **Edge-to-Edge dynamique** (`enableEdgeToEdge()`) avec icônes de barres système adaptées automatiquement aux thèmes clair / sombre.
- **NavigationBar Material 3** (5 onglets + badges numériques temps réel + retour haptique Android) & **TopAppBar** avec pastille SSE, bouton Synchroniser et capsule Profil.
- **ExtendedFloatingActionButton (FAB)** contextuel en bas à droite selon l'écran (`Demander`, `Souvenir`, `Poser un sujet`, `Tirer un coupon`).
- **Predictive Back & pile d'historique multi-onglets (`BackHandler`)** : ferme d'abord les tiroirs/modales ouverts, remonte ensuite dans l'historique exact des onglets visités, puis demande un double appui Retour sous 2 s sur `Cockpit` pour quitter proprement.
- **Composants système Android natifs** : `DatePickerDialog` Material 3, **Photo Picker Android** (`PickVisualMedia`, zéro permission stockage), **Document Picker** (`OpenDocument`) pour les exports `.txt` WhatsApp, **Android Share Sheet** (`Intent.ACTION_SEND`), `PullToRefreshBox`, `ModalBottomSheet`, `AlertDialog` et `SnackbarHost`.
- **Persistance de session & réseau flexible** : reconnexion JWT automatique (`SessionPreferences`) et réglage 1-tap de l'URL serveur sur l'écran de connexion (Émulateur `http://10.0.2.2:4000` ou Wi-Fi LAN `http://<IP-MAC>:4000`).

## Parité fonctionnelle complète (8/8 modules)
1. **Auth** (`ui/auth/AuthFlowScreen.kt`) : Connexion, Inscription, Vérification & adhésion par code invitation, Reset mot de passe OTP 3 étapes.
2. **Cockpit** (`ui/cockpit/CockpitScreen.kt`) : Météo 5 axes, courbe relationnelle 14 jours Canvas, météo partenaire, statut du couple avec validation mutuelle à deux.
3. **Douceur** (`ui/douceur/DouceurScreen.kt`) : Action ou Mot doux, points max `2–100`, scoreboard couple, preuve photo Photo Picker, validation discrétionnaire `ceil(max/2)..max`, demande de complément, refus `0 pt`.
4. **Offrir** (`ui/offrir/OffrirScreen.kt`) : Catalogue 1 500 coupons (`Mignons`, `Sortie`, `Coquins 1–4 HOT`), tirage au sort, recherche, date d'activation `DatePickerDialog`, acceptation / changement de date / refus / utilisé, historique filtré.
5. **Moments** (`ui/moments/MomentsScreen.kt`) : 50 souvenirs Storyline, graphique temporel multi-échelles (`1M · 6M · 12M · 2A · 5A · 10A`), catégories natives + personnalisées, ajout/édition/suppression avec photo et lieu.
6. **Coach** (`ui/coach/CoachScreen.kt`) : Tensions cycle 5 statuts (`draft_1` -> `draft_2` -> `open` -> `resolved` / `abandoned`), double vision partenaire lecture seule, validation mutuelle des réparations, et Analyseur WhatsApp (import `.txt` + moteur serveur `@lovandup/core`).
7. **Profil & 4 Thèmes Material 3** (`ui/profile/ProfileBottomSheet.kt`) : Édition profil (prénom, bio, 12 emblèmes flat, langage d'amour, kiffs), copie/partage code invitation, 4 thèmes Material 3 synchronisés.

## Lancer dans Android Studio
1. Démarrer le backend unifié à la racine du monorepo : `npm run dev:api` (port `4000`).
2. Ouvrir le dossier `apps/android` dans **Android Studio** -> laisser Gradle synchroniser -> lancer la configuration `app` sur un émulateur Android (API 26–35) ou téléphone branché en USB.
3. Comptes de test pré-remplis : `hortense@lovandup.app` / `raphael@lovandup.app` (mot de passe `Lov&Up#2026`).
