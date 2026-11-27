import type { AppState, Dispute, Member, MemberId, MoodEntry, MoodTag, StoryEvent } from '../types/index.js';
import { addDays, genInviteCode, mulberry32, todayISO } from '../lib/utils.js';
import { DEFAULT_THEME } from '../theme/designTokens.js';
import { AVATAR_IDS } from '../config/avatars.js';

export const STATE_VERSION = 1;

export const MEMBER_ORDER: MemberId[] = ['alex', 'sam', 'charlie'];

export const LOVE_LANGUAGES = {
  mots: { label: 'Mots valorisants' },
  temps: { label: 'Moments de qualité' },
  cadeaux: { label: 'Petits présents' },
  services: { label: 'Services rendus' },
  toucher: { label: 'Contact physique' },
} as const;

export const MOOD_TAGS: { tag: MoodTag }[] = [
  { tag: 'Complice' },
  { tag: 'Énergique' },
  { tag: 'Fatigué' },
  { tag: 'Tendu' },
  { tag: 'Paisible' },
  { tag: 'Amoureux' },
];

export const AVATAR_EMOJIS: string[] = [...AVATAR_IDS];
export const CURVE_COLORS = ['#2C4A3E', '#D97A54', '#527565', '#7C6FD6', '#3E8FB0', '#D45D8C', '#8A9A3B', '#64748B'];

export const DEMO_MEMBERS: Record<MemberId, Member> = {
  alex: {
    id: 'alex',
    name: 'Alex',
    emoji: 'leaf',
    color: '#2C4A3E',
    loveLanguage: 'temps',
    kiffs: ['Le café filtre bien serré du matin', 'Les playlists rock des années 90', 'Les balades sans but le dimanche'],
  },
  sam: {
    id: 'sam',
    name: 'Sam',
    emoji: 'bloom',
    color: '#D97A54',
    loveLanguage: 'mots',
    kiffs: ['Les croissants aux amandes', 'Les petits mots manuscrits', 'Les séries policières nordiques'],
  },
  charlie: {
    id: 'charlie',
    name: 'Charlie',
    emoji: 'wave',
    color: '#3E8FB0',
    loveLanguage: 'services',
    kiffs: ['Le thé matcha', 'Les plantes grasses', 'Les jeux de société coopératifs'],
  },
};

function demoMoods(today: string): MoodEntry[] {
  const rand = mulberry32(42);
  const tags: MoodTag[] = MOOD_TAGS.map((t) => t.tag);
  const profiles: Record<MemberId, { p: number; r: number }> = {
    alex: { p: 12, r: 15 },
    sam: { p: 14, r: 14 },
    charlie: { p: 13, r: 16 },
  };
  const entries: MoodEntry[] = [];
  for (let i = 14; i >= 1; i--) {
    const date = addDays(today, -i);
    const dip = i === 2 || i === 3 ? -4 : 0;
    for (const id of MEMBER_ORDER) {
      const { p, r } = profiles[id];
      const wave = Math.sin((14 - i) / 2.2 + id.length) * 2;
      const personal = Math.round(Math.min(20, Math.max(3, p + wave + (rand() * 5 - 2.5))));
      const relation = Math.round(Math.min(20, Math.max(3, r + wave / 2 + dip + (rand() * 4 - 2))));
      const tag = dip < 0 && rand() > 0.4 ? 'Tendu' : tags[Math.floor(rand() * tags.length)];
      entries.push({ date, memberId: id, personal, relation, tag });
    }
  }
  entries.push({ date: today, memberId: 'sam', personal: 15, relation: 16, tag: 'Complice' });
  entries.push({ date: today, memberId: 'charlie', personal: 13, relation: 17, tag: 'Paisible' });
  return entries;
}

function demoEvents(start: string, today: string): StoryEvent[] {
  return [
    {
      id: 'ev1',
      title: 'Premier café (un peu raté) rue Oberkampf',
      date: start,
      category: 'Première fois',
      description: 'Le cappuccino renversé sur la table, puis trois heures de discussion sans voir le temps passer.',
      location: { place: 'Café Oberkampf', city: 'Paris', country: 'France', lat: 48.8655, lng: 2.3746 },
    },
    {
      id: 'ev2',
      title: 'Premier week-end à Étretat',
      date: addDays(start, 47),
      category: 'Voyage',
      description: 'Vent glacial, falaises, et la meilleure soupe de poisson de notre vie.',
      location: { place: 'Falaises d’Aval', city: 'Étretat', country: 'France', lat: 49.7072, lng: 0.2016 },
    },
    {
      id: 'ev3',
      title: 'On adopte Pistache',
      date: addDays(start, 212),
      category: 'Étape clé',
      description: 'Un chaton roux trouvé au refuge de Montreuil. Il dort entre nous depuis.',
      location: { city: 'Montreuil', country: 'France' },
    },
    {
      id: 'ev4',
      title: '1 an ensemble',
      date: addDays(start, 365),
      category: 'Anniversaire',
      description: 'Pique-nique surprise aux Buttes-Chaumont avec la playlist de nos débuts.',
      location: { place: 'Parc des Buttes-Chaumont', city: 'Paris', country: 'France', lat: 48.8809, lng: 2.3828 },
    },
    {
      id: 'ev5',
      title: 'Emménagement à deux',
      date: addDays(start, 431),
      category: 'Étape clé',
      description: '42 cartons, une étagère montée à l’envers et un fou rire mémorable.',
      location: { city: 'Paris', country: 'France' },
    },
    {
      id: 'ev6',
      title: 'Road-trip en Andalousie',
      date: addDays(start, 566),
      category: 'Voyage',
      description: 'Séville, Grenade, Cadix. Le coucher de soleil depuis l’Alhambra.',
      location: { place: 'Mirador San Nicolás', city: 'Grenade', country: 'Espagne', lat: 37.181, lng: -3.5926 },
    },
    {
      id: 'ev7',
      title: 'Fou rire au karaoké',
      date: addDays(today, -38),
      category: 'Petit bonheur',
      description: 'Duo improvisé sur « Bohemian Rhapsody ». Le bar entier a chanté avec nous.',
      location: { city: 'Paris', country: 'France' },
    },
    {
      id: 'ev8',
      title: 'Brunch du dimanche improvisé',
      date: addDays(today, -6),
      category: 'Petit bonheur',
      description: 'Pancakes ratés, café parfait, pyjama jusqu’à 15h.',
      location: { place: 'À la maison', city: 'Paris', country: 'France' },
    },
  ];
}

function demoDisputes(today: string): Dispute[] {
  return [
    {
      id: 'd1',
      date: addDays(today, -2),
      reason: 'Quotidien',
      tension: 3,
      description: 'La vaisselle s’est accumulée pendant trois jours. Le ton est monté mardi soir en rentrant.',
      createdBy: 'sam',
      status: 'open',
      understanding: '',
      actions: [],
    },
    {
      id: 'd2',
      date: addDays(today, -5),
      reason: 'Fatigue',
      tension: 2,
      description: 'Soirée annulée à la dernière minute à cause d’un rush au boulot, sans prévenir avant 20h.',
      createdBy: 'alex',
      status: 'open',
      understanding: '',
      actions: [{ id: 'a1', text: 'Prévenir avant 18h30 si je finis tard', assigneeId: 'alex', done: false }],
    },
    {
      id: 'd3',
      date: addDays(today, -21),
      reason: 'Communication',
      tension: 4,
      description: 'Malentendu sur les vacances de Noël : chacun avait promis quelque chose de différent à sa famille.',
      createdBy: 'alex',
      status: 'resolved',
      understanding:
        'Personne n’a voulu blesser l’autre, c’était un problème de timing. On décide désormais ensemble avant d’en parler aux familles.',
      actions: [
        { id: 'a2', text: 'Point « agenda familial » le 1er dimanche du mois', assigneeId: 'alex', done: true },
        { id: 'a3', text: 'Rappeler ma mère pour clarifier les dates', assigneeId: 'sam', done: true },
      ],
      resolvedAt: addDays(today, -19),
    },
    {
      id: 'd4',
      date: addDays(today, -44),
      reason: 'Argent',
      tension: 2,
      description: 'Achat d’un vélo à 600 € sans en avoir parlé avant.',
      createdBy: 'sam',
      status: 'resolved',
      understanding: 'Au-delà de 150 €, on en parle avant. On a créé une cagnotte commune pour les gros achats.',
      actions: [{ id: 'a4', text: 'Ouvrir la cagnotte commune', assigneeId: 'sam', done: true }],
      resolvedAt: addDays(today, -42),
    },
  ];
}

export function makeDemoState(onboardingDone = true): AppState {
  const today = todayISO();
  const startDate = addDays(today, -812);
  return {
    version: STATE_VERSION,
    theme: DEFAULT_THEME,
    onboardingDone,
    spaceId: 'space-demo-main',
    mode: 'couple',
    activeMemberId: 'alex',
    joinedMemberIds: ['alex', 'sam'],
    members: JSON.parse(JSON.stringify(DEMO_MEMBERS)),
    inviteCode: genInviteCode(),
    startDate,
    coupleStatus: {
      confirmed: {
        status: 'sous_le_meme_toit',
        confirmedAt: addDays(today, -120),
        proposedBy: 'alex',
        approvedBy: ['alex', 'sam'],
      },
    },
    moods: demoMoods(today),
    missions: [
      {
        id: 'm1',
        giverId: 'sam',
        targetId: 'alex',
        category: 'express',
        text: 'Programmer le réveil d’Alex sur un morceau rock des années 90.',
        status: 'done',
        acceptedAt: addDays(today, -4),
        doneAt: addDays(today, -3),
      },
      {
        id: 'm2',
        giverId: 'alex',
        targetId: 'sam',
        category: 'mots',
        text: 'Post-it caché dans la poche de veste de Sam.',
        status: 'done',
        acceptedAt: addDays(today, -8),
        doneAt: addDays(today, -8),
      },
    ],
    events: demoEvents(startDate, today),
    disputes: demoDisputes(today),
    plannedEvents: [
      {
        id: 'p1',
        title: 'Dîner bistrot & balade nocturne',
        rhythm: '7d',
        date: addDays(today, 3),
        location: 'Quartier Canal',
        notes: 'Sans téléphones sur la table.',
        organizerId: 'alex',
        status: 'planned',
        createdAt: addDays(today, -2),
      },
      {
        id: 'p2',
        title: 'Nuit en cabane dans les bois',
        rhythm: '7w',
        date: addDays(today, 22),
        location: 'Forêt de Fontainebleau',
        notes: 'Petit-déjeuner livré au matin.',
        organizerId: 'sam',
        status: 'planned',
        createdAt: addDays(today, -6),
      },
    ],
    quizQuestions: [
      {
        id: 'q-demo-1',
        date: addDays(today, -2),
        authorId: 'alex',
        question: 'Quel est mon petit plaisir préféré le dimanche matin ?',
        options: ['Un café filtre bien serré', 'Un footing de 10 km', 'Faire les magasins'],
        correctIndex: 0,
        points: 10,
        answers: {
          sam: { chosenIndex: 0, isCorrect: true, answeredAt: addDays(today, -2) },
        },
        createdAt: addDays(today, -2),
      },
      {
        id: 'q-demo-2',
        date: today,
        authorId: 'sam',
        question: 'Quelle destination me ferait le plus rêver pour notre prochain voyage 7 mois ?',
        options: ['Road-trip en Écosse', 'Semaine à Lisbonne', 'Cabane en Norvège'],
        correctIndex: 1,
        points: 10,
        answers: {},
        createdAt: today,
      },
    ],
  };
}
