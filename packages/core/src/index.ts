/**
 * @lovandup/core — Point d'entrée unique du noyau métier multi-plateforme.
 *
 * Réutilisé directement par :
 *  - services/api (Backend BFF Node 22)
 *  - apps/web (Application Web React + Liquid Glass)
 *  - packages/api-contract (Générateur de contrats Swift / Kotlin / TypeScript)
 */

// Types métier
export * from './types/index.js';

// Configuration & identité canonique
export * from './config/brand.js';
export * from './config/features.js';
export * from './config/avatars.js';
export * from './config/navigationMeta.js';

// Design tokens canoniques (source unique des 4 thèmes Web / iOS / Android)
export * from './theme/designTokens.js';

// Catalogues & données métier existantes
export * from './data/couponsCatalog.js';
export * from './data/moodAxes.js';
export * from './data/fightclub.js';
export * from './data/coupleGames.js';
export * from './data/coupleStatus.js';
export * from './data/dateIdeas.js';
export * from './data/givingsCatalog.js';
export * from './data/mockData.js';
export * from './data/raphHortenseSeed.js';
export * from './data/sampleChat.js';
export * from './data/storyCategories.js';

// Règles métier centralisées
export * from './domain/challengeRules.js';
export * from './domain/couponRules.js';
export * from './domain/disputeRules.js';
export * from './domain/mediaPolicy.js';
export * from './domain/spaceRules.js';

// Utilitaires purs & moteurs d'analyse
export * from './lib/utils.js';
export * from './lib/crypto.js';
export * from './lib/whatsappParser.js';
export * from './lib/analyzer.js';
