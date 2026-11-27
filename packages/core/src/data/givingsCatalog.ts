import type { GivingCategory, GivingIdea } from '../types/index.js';

export const GIVING_CATEGORIES: { id: GivingCategory; label: string }[] = [
  { id: 'express', label: 'Express (5 min)' },
  { id: 'mots', label: 'Mots doux' },
  { id: 'coupdemain', label: 'Coup de main' },
  { id: 'surprise', label: 'Surprise' },
];

/**
 * Catalogue de micro-gestes concrets, originaux et réalisables sous 24h.
 * {name} = prénom de la personne ciblée, {kiff} = l'un de ses petits plaisirs.
 */
export const GIVING_IDEAS: GivingIdea[] = [
  { id: 'e1', category: 'express', languages: ['mots'], text: 'Envoie à {name} un vocal de 20 secondes qui commence par « Flash spécial : je pense à toi » et raconte un détail précis qui t’a plu chez lui/elle ce matin.' },
  { id: 'e2', category: 'express', languages: ['temps', 'cadeaux'], text: 'Programme le réveil de {name} pour demain sur une chanson liée à un souvenir commun, sans rien dire.' },
  { id: 'e3', category: 'express', languages: ['services', 'toucher'], text: 'Pose la serviette de {name} sur le radiateur pendant sa douche : sortie au chaud garantie.' },
  { id: 'e4', category: 'express', languages: ['mots', 'temps'], text: 'Photographie un truc banal qui t’a fait penser à {name} aujourd’hui et envoie-le sans aucun contexte.' },
  { id: 'e5', category: 'express', languages: ['toucher'], text: 'Propose à {name} un massage des mains de 3 minutes chrono pendant votre prochain épisode.' },
  { id: 'e6', category: 'express', languages: ['services'], text: 'Range le coin bureau de {name} en 5 minutes et laisse un post-it « Service express, pourboire en câlins ».' },
  { id: 'e7', category: 'express', languages: ['mots', 'temps', 'cadeaux', 'services', 'toucher'], usesKiff: true, text: 'Glisse un clin d’œil autour de « {kiff} » dans la journée de {name} — 5 minutes suffisent, l’effet dure toute la soirée.' },

  { id: 'w1', category: 'mots', languages: ['mots'], text: 'Cache un post-it dans la poche de veste de {name} : « 3 fois où tu m’as fait sourire cette semaine » — et liste-les vraiment.' },
  { id: 'w2', category: 'mots', languages: ['mots', 'temps'], text: 'Écris à {name} un message qui commence par « Je me souviens du jour où… » avec un souvenir que vous n’avez jamais évoqué.' },
  { id: 'w3', category: 'mots', languages: ['mots'], text: 'Complimente {name} devant quelqu’un d’autre aujourd’hui, sur une qualité précise (pas sur son look).' },
  { id: 'w4', category: 'mots', languages: ['mots', 'cadeaux'], text: 'Ajoute dans l’agenda de {name} un rendez-vous à 17h intitulé « Rappel officiel : tu gères ».' },
  { id: 'w5', category: 'mots', languages: ['mots', 'toucher'], text: 'Écris au feutre effaçable sur le miroir de la salle de bain un mot doux à {name}, version rébus.' },
  { id: 'w6', category: 'mots', languages: ['mots', 'temps', 'cadeaux', 'services', 'toucher'], usesKiff: true, text: 'Écris trois lignes à {name} sur ce que tu adores quand tu le/la vois profiter de « {kiff} ».' },

  { id: 'h1', category: 'coupdemain', languages: ['services'], text: 'Prends en charge la tâche que {name} repousse depuis une semaine, sans l’annoncer à l’avance.' },
  { id: 'h2', category: 'coupdemain', languages: ['services', 'temps'], text: 'Prépare le sac de {name} pour demain (clés, gourde remplie, chargeur) près de la porte.' },
  { id: 'h3', category: 'coupdemain', languages: ['services'], text: 'Recharge en douce le téléphone, la trottinette ou la carte de transport de {name} pendant la nuit.' },
  { id: 'h4', category: 'coupdemain', languages: ['services', 'cadeaux'], text: 'Gère le prochain repas de A à Z, courses comprises, avec un menu écrit à la main pour {name}.' },
  { id: 'h5', category: 'coupdemain', languages: ['services'], text: 'Débarrasse {name} d’un appel administratif pénible (mutuelle, banque, garage) en t’en chargeant.' },
  { id: 'h6', category: 'coupdemain', languages: ['mots', 'temps', 'cadeaux', 'services', 'toucher'], usesKiff: true, text: 'Libère 30 minutes à {name} ce soir pour « {kiff} » : tu prends tout le reste en main.' },

  { id: 's1', category: 'surprise', languages: ['cadeaux', 'temps'], text: 'Crée une playlist de 7 titres intitulée « Bande-son de nous » et partage-la à {name} à l’heure du déjeuner.' },
  { id: 's2', category: 'surprise', languages: ['cadeaux'], text: 'Cache 3 mini-indices dans l’appart qui mènent {name} jusqu’à son snack préféré.' },
  { id: 's3', category: 'surprise', languages: ['temps'], text: 'Bloque un créneau mystère de 45 min dans l’agenda de {name} pour demain soir, avec une couleur pour seul indice.' },
  { id: 's4', category: 'surprise', languages: ['cadeaux', 'mots'], text: 'Imprime une photo de vous et glisse-la comme marque-page dans le livre que {name} lit en ce moment.' },
  { id: 's5', category: 'surprise', languages: ['services', 'cadeaux'], text: 'Prépare à {name} un « kit de survie » pour sa prochaine journée chargée : 3 objets utiles + un mot.' },
  { id: 's6', category: 'surprise', languages: ['mots', 'temps', 'cadeaux', 'services', 'toucher'], usesKiff: true, text: 'Organise une micro-surprise autour de « {kiff} » d’ici demain soir, rien que pour {name}.' },
];

/** Règle anti-cliché : tout ce qui matche est exclu des suggestions. */
export const CLICHE_PATTERN =
  /fleur|bouquet|rose rouge|chandelle|bougie|d[iî]ner romantique|restaurant chic|bo[iî]te de chocolats|parfum|bijou|peluche|champagne/i;
