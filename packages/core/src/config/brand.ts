/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  Configuration de MARQUE
 * ─────────────────────────────────────────────────────────────────────────────
 *  Nom, logo, slogan : tout ce qui touche à l'identité se change ici.
 *  - Logo typographique : modifier `logo.parts`.
 *  - Logo image : déposer un fichier dans /public et renseigner `logo.imageSrc`
 *    (ex : '/logo.svg'). Il remplace alors automatiquement le logo texte.
 *  - Penser à mettre à jour index.html (<title>) et public/manifest.json.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const BRAND = {
  name: 'lov&Up',
  tagline: 'Le pouls de votre relation',
  logo: {
    /** Logo texte en 3 parties : début, symbole mis en valeur, fin. */
    parts: { start: 'lov', symbol: '&', end: 'Up' },
    /** Petite flèche montante après le logo (élévation, mouvement positif). */
    showArrow: true,
    /** Chemin d'un logo image (prioritaire sur le logo texte si défini). */
    imageSrc: undefined as string | undefined,
    imageAlt: 'lov&Up',
  },
} as const;

/** Clé de persistance localStorage (namespace imposé). */
export const STORAGE_KEY = 'lovandup_state';
