/** Contenu éditorial des jeux de couple lov&Up (100 % flat-design, zéro emoji). */

export type CardDepth = 'leger' | 'complice' | 'profond';

export interface QuestionCard {
  id: string;
  depth: CardDepth;
  prompt: string;
  followUp?: string;
}

export const CARD_DEPTHS: { id: CardDepth; label: string; subtitle: string }[] = [
  { id: 'leger', label: 'Léger', subtitle: 'Rires, souvenirs & petites manies' },
  { id: 'complice', label: 'Complice', subtitle: 'Désirs, projets & ce qui nous rapproche' },
  { id: 'profond', label: 'Profond', subtitle: 'Émotions, valeurs & vulnérabilité' },
];

export const QUESTION_CARDS: QuestionCard[] = [
  // Léger
  {
    id: 'q-l1',
    depth: 'leger',
    prompt: 'Quelle est ma petite habitude du quotidien qui te fait sourire en secret ?',
    followUp: 'Et celle qui t’amuse le plus quand je ne m’en rends pas compte ?',
  },
  {
    id: 'q-l2',
    depth: 'leger',
    prompt: 'Si on devait partir demain matin avec un seul sac à dos, où est-ce que tu nous emmènes ?',
  },
  {
    id: 'q-l3',
    depth: 'leger',
    prompt: 'Quel a été notre meilleur fou rire ensemble jusqu’ici ?',
  },
  {
    id: 'q-l4',
    depth: 'leger',
    prompt: 'Quelle musique résume le mieux notre duo aujourd’hui ?',
  },
  {
    id: 'q-l5',
    depth: 'leger',
    prompt: 'Quel plat ou restaurant te fait immédiatement penser à nous deux ?',
  },
  {
    id: 'q-l6',
    depth: 'leger',
    prompt: 'Si notre histoire était un film, quel serait son titre et qui jouerait nos rôles ?',
  },
  {
    id: 'q-l7',
    depth: 'leger',
    prompt: 'Quel est le premier détail que tu as remarqué chez moi lors de notre rencontre ?',
  },
  {
    id: 'q-l8',
    depth: 'leger',
    prompt: 'Quelle journée ordinaire de ces derniers mois aimerais-tu revivre à l’identique ?',
  },
  {
    id: 'q-l9',
    depth: 'leger',
    prompt: 'Quel super-pouvoir du quotidien aimerais-tu offrir à notre couple ?',
  },
  {
    id: 'q-l10',
    depth: 'leger',
    prompt: 'Quelle nouvelle activité un peu insolite devrions-nous tester cette année ?',
  },

  // Complice
  {
    id: 'q-c1',
    depth: 'complice',
    prompt: 'À quel moment récent t’es-tu senti(e) particulièrement aimé(e) ou soutenu(e) par moi ?',
  },
  {
    id: 'q-c2',
    depth: 'complice',
    prompt: 'Quel petit rituel à deux aimerais-tu qu’on installe cette semaine ?',
  },
  {
    id: 'q-c3',
    depth: 'complice',
    prompt: 'Quelle qualité chez moi t’a surpris(e) avec le temps ?',
  },
  {
    id: 'q-c4',
    depth: 'complice',
    prompt: 'Comment imagines-tu un dimanche parfait entre nous, de 9h à minuit ?',
  },
  {
    id: 'q-c5',
    depth: 'complice',
    prompt: 'Quelle attention simple te recharge instantanément quand ta semaine a été intense ?',
  },
  {
    id: 'q-c6',
    depth: 'complice',
    prompt: 'De quoi es-tu le plus fier ou fière dans ce qu’on a construit ensemble ?',
  },
  {
    id: 'q-c7',
    depth: 'complice',
    prompt: 'Quel projet à deux te donne des papillons rien qu’en y pensant ?',
  },
  {
    id: 'q-c8',
    depth: 'complice',
    prompt: 'Quand est-ce que tu me trouves le plus irrésistible ?',
  },
  {
    id: 'q-c9',
    depth: 'complice',
    prompt: 'Quel compliment que je t’ai fait t’a marqué(e) durablement ?',
  },
  {
    id: 'q-c10',
    depth: 'complice',
    prompt: 'Qu’est-ce qui rend notre duo unique par rapport à tout ce que tu as connu avant ?',
  },

  // Profond
  {
    id: 'q-p1',
    depth: 'profond',
    prompt: 'Y a-t-il quelque chose que tu n’oses pas toujours demander mais qui te ferait profondément du bien ?',
  },
  {
    id: 'q-p2',
    depth: 'profond',
    prompt: 'Comment puis-je mieux t’écouter quand tu traverses un moment de doute ou de fatigue ?',
  },
  {
    id: 'q-p3',
    depth: 'profond',
    prompt: 'Quelle peur ou fragilité aimerais-tu que je comprenne encore mieux chez toi ?',
  },
  {
    id: 'q-p4',
    depth: 'profond',
    prompt: 'En quoi notre relation t’a-t-elle fait grandir depuis nos débuts ?',
  },
  {
    id: 'q-p5',
    depth: 'profond',
    prompt: 'À quoi ressemblerait notre vie idéale dans 5 ans si rien ne nous freinait ?',
  },
  {
    id: 'q-p6',
    depth: 'profond',
    prompt: 'Quelle valeur est non négociable pour toi dans notre équilibre de couple ?',
  },
  {
    id: 'q-p7',
    depth: 'profond',
    prompt: 'Dans nos moments de tension, quel geste ou quel mot t’aide le plus vite à revenir vers moi ?',
  },
  {
    id: 'q-p8',
    depth: 'profond',
    prompt: 'De quoi as-tu le plus besoin en ce moment pour te sentir pleinement apaisé(e) ?',
  },
  {
    id: 'q-p9',
    depth: 'profond',
    prompt: 'Quel rêve personnel aimerais-tu que je soutienne activement cette année ?',
  },
  {
    id: 'q-p10',
    depth: 'profond',
    prompt: 'Quelle promesse douce aimerais-tu qu’on se fasse pour les prochains mois ?',
  },
];

export interface WouldYouRatherItem {
  id: string;
  theme: string;
  optionA: string;
  optionB: string;
}

export const WOULD_YOU_RATHER_ITEMS: WouldYouRatherItem[] = [
  {
    id: 'wyr-1',
    theme: 'Évasion',
    optionA: 'Un chalet isolé à la montagne sous la neige',
    optionB: 'Une crique secrète au bord de la mer',
  },
  {
    id: 'wyr-2',
    theme: 'Soirée',
    optionA: 'Dîner gastronomique surprise en ville',
    optionB: 'Soirée cuisine maison, vin et playlist à deux',
  },
  {
    id: 'wyr-3',
    theme: 'Voyage',
    optionA: 'Road-trip improvisé sans itinéraire fixe',
    optionB: 'Hôtel boutique tout confort avec programme sur mesure',
  },
  {
    id: 'wyr-4',
    theme: 'Week-end',
    optionA: 'Grasse matinée + brunch au lit jusqu’à midi',
    optionB: 'Lever tôt pour explorer un endroit nouveau dès 8h',
  },
  {
    id: 'wyr-5',
    theme: 'Souvenirs',
    optionA: 'Revivre notre tout premier rendez-vous',
    optionB: 'Voir un aperçu de notre vie dans 10 ans',
  },
  {
    id: 'wyr-6',
    theme: 'Quotidien',
    optionA: 'Avoir un chef qui prépare tous nos repas',
    optionB: 'Ne plus jamais avoir aucune tâche ménagère',
  },
  {
    id: 'wyr-7',
    theme: 'Attentions',
    optionA: 'Recevoir une lettre manuscrite inattendue',
    optionB: 'Recevoir un week-end surprise déjà réservé',
  },
  {
    id: 'wyr-8',
    theme: 'Culture',
    optionA: 'Concert intimiste acoustique',
    optionB: 'Festival en plein air tout un week-end',
  },
  {
    id: 'wyr-9',
    theme: 'Rythme',
    optionA: 'Trois escapades courtes réparties dans l’année',
    optionB: 'Un seul grand voyage lointain de trois semaines',
  },
  {
    id: 'wyr-10',
    theme: 'Maison',
    optionA: 'Un appartement lumineux en plein cœur de ville',
    optionB: 'Une maison avec grand jardin au calme',
  },
  {
    id: 'wyr-11',
    theme: 'Communication',
    optionA: 'Savoir instantanément ce qui ferait plaisir à l’autre',
    optionB: 'Avoir un bouton pause anti-fatigue pour les fins de journée',
  },
  {
    id: 'wyr-12',
    theme: 'Aventure',
    optionA: 'Apprendre à danser le tango ou la salsa ensemble',
    optionB: 'Partir faire un trek de 4 jours en autonomie',
  },
  {
    id: 'wyr-13',
    theme: 'Déconnexion',
    optionA: '48 heures sans téléphones ni écrans en amoureux',
    optionB: 'Une journée entière où chacun réalise 3 vœux de l’autre',
  },
  {
    id: 'wyr-14',
    theme: 'Gourmandise',
    optionA: 'Tour d’Italie pâtes, glaces et petits villages',
    optionB: 'Tour du Japon ramen, onsen et trains panoramiques',
  },
];

export type TruthDareType = 'verite' | 'action';
export type TruthDareTone = 'doux' | 'audacieux';

export interface TruthDareCard {
  id: string;
  type: TruthDareType;
  tone: TruthDareTone;
  text: string;
}

export const TRUTH_OR_DARE_CARDS: TruthDareCard[] = [
  // Vérités douces
  {
    id: 'td-vd1',
    type: 'verite',
    tone: 'doux',
    text: 'Cite trois choses précises que tu apprécies profondément chez moi cette semaine.',
  },
  {
    id: 'td-vd2',
    type: 'verite',
    tone: 'doux',
    text: 'Quel souvenir de nous deux te réchauffe immédiatement le cœur quand tu y repenses ?',
  },
  {
    id: 'td-vd3',
    type: 'verite',
    tone: 'doux',
    text: 'Quelle est l’attention que tu préfères recevoir mais que tu ne demandes presque jamais ?',
  },
  {
    id: 'td-vd4',
    type: 'verite',
    tone: 'doux',
    text: 'À quel moment as-tu su que notre histoire comptait vraiment pour toi ?',
  },
  {
    id: 'td-vd5',
    type: 'verite',
    tone: 'doux',
    text: 'Quel petit défaut chez moi trouves-tu finalement attachant ?',
  },
  {
    id: 'td-vd6',
    type: 'verite',
    tone: 'doux',
    text: 'Si tu devais décrire notre couple en trois mots, lesquels choisirais-tu ?',
  },

  // Vérités audacieuses
  {
    id: 'td-va1',
    type: 'verite',
    tone: 'audacieux',
    text: 'Quelle soirée ou escapade un peu folle aimerais-tu qu’on ose vivre ensemble cette année ?',
  },
  {
    id: 'td-va2',
    type: 'verite',
    tone: 'audacieux',
    text: 'Quelle est la chose la plus séduisante que je fasse sans même m’en rendre compte ?',
  },
  {
    id: 'td-va3',
    type: 'verite',
    tone: 'audacieux',
    text: 'Avoue une petite jalousie ou un coup de cœur discret que tu as déjà ressenti à mon sujet.',
  },
  {
    id: 'td-va4',
    type: 'verite',
    tone: 'audacieux',
    text: 'Quel est le lieu le plus inattendu où tu aimerais qu’on passe un moment rien que tous les deux ?',
  },
  {
    id: 'td-va5',
    type: 'verite',
    tone: 'audacieux',
    text: 'Qu’est-ce qui fait monter immédiatement la complicité entre nous selon toi ?',
  },
  {
    id: 'td-va6',
    type: 'verite',
    tone: 'audacieux',
    text: 'Si tu avais carte blanche pour organiser notre prochaine soirée idéale, à quoi ressemblerait-elle ?',
  },

  // Actions douces
  {
    id: 'td-ad1',
    type: 'action',
    tone: 'doux',
    text: 'Regarde ton ou ta partenaire dans les yeux pendant 30 secondes en silence, puis dis-lui merci pour une chose précise.',
  },
  {
    id: 'td-ad2',
    type: 'action',
    tone: 'doux',
    text: 'Offre un massage des épaules ou des mains de 2 minutes, sans téléphone à proximité.',
  },
  {
    id: 'td-ad3',
    type: 'action',
    tone: 'doux',
    text: 'Écris tout de suite un petit mot doux sur papier ou message programmé pour demain matin.',
  },
  {
    id: 'td-ad4',
    type: 'action',
    tone: 'doux',
    text: 'Lance une chanson qui vous plaît et invite ton ou ta partenaire pour un slow improvisé dans la pièce.',
  },
  {
    id: 'td-ad5',
    type: 'action',
    tone: 'doux',
    text: 'Prépare une boisson chaude ou fraîche surprise à ton ou ta partenaire.',
  },
  {
    id: 'td-ad6',
    type: 'action',
    tone: 'doux',
    text: 'Fais un vrai câlin de 20 secondes pleines (le temps nécessaire pour faire baisser le stress).',
  },

  // Actions audacieuses
  {
    id: 'td-aa1',
    type: 'action',
    tone: 'audacieux',
    text: 'Chuchote à l’oreille de ton ou ta partenaire ce que tu préfères chez lui ou elle.',
  },
  {
    id: 'td-aa2',
    type: 'action',
    tone: 'audacieux',
    text: 'Propose dès maintenant une date et une idée concrète pour votre prochain rendez-vous 7 jours.',
  },
  {
    id: 'td-aa3',
    type: 'action',
    tone: 'audacieux',
    text: 'Imite avec humour un tic ou une phrase culte de ton ou ta partenaire jusqu’à le ou la faire rire.',
  },
  {
    id: 'td-aa4',
    type: 'action',
    tone: 'audacieux',
    text: 'Décris pendant 45 secondes le scénario d’un week-end surprise parfait rien que pour vous.',
  },
  {
    id: 'td-aa5',
    type: 'action',
    tone: 'audacieux',
    text: 'Donne un baiser au ralenti façon scène finale de film romantique.',
  },
  {
    id: 'td-aa6',
    type: 'action',
    tone: 'audacieux',
    text: 'Laisse ton ou ta partenaire choisir ton prochain geste d’attention de la soirée (dans la bienveillance).',
  },
];
