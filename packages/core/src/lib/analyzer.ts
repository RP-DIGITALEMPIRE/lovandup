import type { ParsedChat } from './whatsappParser.js';
import { normalize } from './utils.js';

export interface ParticipantShare {
  name: string;
  count: number;
  wordCount: number;
  percentage: number;
}

export interface FrictionTopic {
  id: string;
  topic: string;
  iconKey: string;
  frequency: number;
  description: string;
}

export interface NuggetQuote {
  sender: string;
  quote: string;
  tag: string;
}

export interface ActionAdvice {
  id: string;
  title: string;
  detail: string;
  iconKey: string;
}

export interface AdvisorAnalysis {
  meta: {
    totalMessages: number;
    cleanedItems: number;
    startDate?: string;
    endDate?: string;
    engine: 'local' | 'llm';
  };
  shares: ParticipantShare[];
  tone: 'Chaleureux & Réconciliant' | 'Fluide & Complice' | 'Tendances aux Frictions' | 'Équilibré';
  toneScore: number;
  toneDescription: string;
  frictions: FrictionTopic[];
  nuggets: NuggetQuote[];
  actions: ActionAdvice[];
}

export interface AdvisorProvider {
  analyze: (parsed: ParsedChat) => Promise<AdvisorAnalysis>;
}

interface FrictionDef {
  id: string;
  name: string;
  iconKey: string;
  keywords: string[];
  desc: string;
  advice: Omit<ActionAdvice, 'id'>;
}

const FRICTION_CATALOG: FrictionDef[] = [
  {
    id: 'timing',
    name: 'Prévenance & Horaires',
    iconKey: 'timing',
    keywords: ['retard', 'prevenir', 'previens', 'heure', 'reunion', 'deborde', 'attendre', 'nouvelles', 'bourre', 'tard'],
    desc: 'Gestion des imprévus de fin de journée et délais de prévenance avant de rentrer.',
    advice: {
      iconKey: 'timing',
      title: 'Instaurer un signal express en cas de décalage',
      detail:
        'Un message de 5 secondes dès qu’un imprévu tombe (« je finis vers 19h30 ») évite l’attente dans le flou et désamorce la majorité des crispations du soir.',
    },
  },
  {
    id: 'chores',
    name: 'Répartition des tâches',
    iconKey: 'chores',
    keywords: ['vaisselle', 'taches', 'planning', 'frigo', 'courses', 'seule', 'seul', 'evier', 'ranger', 'menage', 'lessive'],
    desc: 'Charge mentale logistique et organisation du quotidien (ménage, cuisine, courses).',
    advice: {
      iconKey: 'chores',
      title: 'Rendre la charge mentale visible en 10 minutes',
      detail:
        'Listez ensemble les 5 tâches qui reviennent le plus et attribuez un responsable clair à chacune : moins de rappels, plus de sérénité.',
    },
  },
  {
    id: 'budget',
    name: 'Budget & Dépenses communes',
    iconKey: 'budget',
    keywords: ['budget', 'argent', 'prix', 'billets', 'cagnotte', 'cher', 'achat', 'payer', 'depense', 'facture', 'compte'],
    desc: 'Anticipation des projets partagés et gestion des dépenses importantes.',
    advice: {
      iconKey: 'budget',
      title: 'Fixer un seuil de décision commune',
      detail:
        'Convenez d’un montant au-delà duquel on se consulte avant d’acheter, et automatisez une cagnotte dédiée aux projets vacances/loisirs.',
    },
  },
  {
    id: 'fatigue',
    name: 'Fatigue & Rythmes',
    iconKey: 'fatigue',
    keywords: ['creve', 'fatigue', 'dormir', 'nuit', 'epuise', 'sieste', 'sommeil', 'rush', 'boulot', 'stresse'],
    desc: 'Rythmes de travail soutenus et besoin de sas de décompression.',
    advice: {
      iconKey: 'fatigue',
      title: 'Sanctuariser un sas de récupération sans écran',
      detail:
        'Quand la fatigue s’accumule, annoncez votre niveau d’énergie en rentrant (« batterie à 20 % ») pour ajuster vos attentes de la soirée.',
    },
  },
  {
    id: 'family',
    name: 'Famille & Agenda social',
    iconKey: 'family',
    keywords: ['famille', 'parents', 'mere', 'pere', 'noel', 'vacances', 'invites', 'potes', 'soiree', 'week-end'],
    desc: 'Arbitrages d’agenda entre vie de couple, famille et amis.',
    advice: {
      iconKey: 'family',
      title: 'Synchroniser l’agenda avant de confirmer à l’extérieur',
      detail:
        'Prenez le réflexe du « je vérifie avec nous et je te redis » avant d’engager une date familiale ou sociale.',
    },
  },
  {
    id: 'listening',
    name: 'Communication & Ressenti',
    iconKey: 'listening',
    keywords: ['toujours', 'jamais', 'marre', 'ecoutes', 'comprends', 'reproche', 'impression', 'malentendu', 'vex'],
    desc: 'Formulations absolues ou malentendus par écrit qui méritent un vrai échange de vive voix.',
    advice: {
      iconKey: 'listening',
      title: 'Passer en vocal ou de vive voix dès que le ton monte',
      detail:
        'L’écrit gomme le ton et amplifie les reproches : après 3 messages tendus, basculez sur un appel court ou un point calme le soir.',
    },
  },
];

const POSITIVE_REGEX =
  /(merci|bravo|fier|fiere|adore|t['’]aime|bisou|coeur|cœur|hate|hâte|top|incroyable|parfait|calin|câlin|gentil|amour|ch[eé]ri|super|genial|génial)/i;
const FRICTION_REGEX =
  /(d[eé]sol[eé]|pardon|marre|retard|fatigu[eé]|toujours|jamais|oubli|boulot|vaisselle|budget|argent|chiant|[eé]nerv|planning|probl[eè]me|t[aâ]ches|seule?s?|d[eé]bord[eé]|frustr)/i;
const REPAIR_REGEX = /(merci d['’]avoir|tu as raison|je comprends|pardon|d[eé]sol[eé]|faisons [çc]a|on en parle|du bien)/i;

export function analyzeChat(parsed: ParsedChat): AdvisorAnalysis {
  const { messages, participants } = parsed;

  const counts: Record<string, { msgs: number; words: number }> = {};
  participants.forEach((p) => {
    counts[p] = { msgs: 0, words: 0 };
  });

  let positiveMsgs = 0;
  let frictionMsgs = 0;
  let repairMsgs = 0;

  messages.forEach((m) => {
    if (!counts[m.sender]) counts[m.sender] = { msgs: 0, words: 0 };
    counts[m.sender].msgs += 1;
    counts[m.sender].words += m.content.split(/\s+/).filter(Boolean).length;

    const norm = normalize(m.content);
    if (POSITIVE_REGEX.test(m.content) || POSITIVE_REGEX.test(norm)) positiveMsgs++;
    if (FRICTION_REGEX.test(m.content) || FRICTION_REGEX.test(norm)) frictionMsgs++;
    if (REPAIR_REGEX.test(m.content) || REPAIR_REGEX.test(norm)) repairMsgs++;
  });

  const totalWords = Object.values(counts).reduce((acc, c) => acc + c.words, 0) || 1;
  const shares: ParticipantShare[] = participants
    .map((name) => {
      const data = counts[name] || { msgs: 0, words: 0 };
      return {
        name,
        count: data.msgs,
        wordCount: data.words,
        percentage: Math.round((data.words / totalWords) * 100),
      };
    })
    .sort((a, b) => b.percentage - a.percentage);

  if (shares.length > 0) {
    const sum = shares.reduce((a, s) => a + s.percentage, 0);
    if (sum !== 100) shares[0].percentage = Math.max(0, shares[0].percentage + (100 - sum));
  }

  const positivityRatio = ((positiveMsgs + repairMsgs * 0.5) / (positiveMsgs + frictionMsgs + 1)) * 100;
  let tone: AdvisorAnalysis['tone'] = 'Équilibré';
  let toneDescription = 'Une communication régulière et équilibrée au fil de la journée.';

  if (positivityRatio >= 68) {
    tone = 'Fluide & Complice';
    toneDescription = 'Beaucoup de gratitudes spontanées, d’humour et d’attentions bienveillantes dans vos échanges.';
  } else if (frictionMsgs > positiveMsgs && repairMsgs === 0) {
    tone = 'Tendances aux Frictions';
    toneDescription = 'Plusieurs sujets pratiques créent de l’agacement par écrit : un échange posé de vive voix aiderait à fluidifier.';
  } else if (repairMsgs > 0 && frictionMsgs > 0) {
    tone = 'Chaleureux & Réconciliant';
    toneDescription = 'Des frictions ponctuelles apparaissent, mais vous avez une vraie capacité à reconnaître les choses et désamorcer vite.';
  }

  const rawText = normalize(messages.map((m) => m.content).join(' '));
  const matchedDefs: Array<{ def: FrictionDef; freq: number }> = [];

  FRICTION_CATALOG.forEach((def) => {
    let freq = 0;
    def.keywords.forEach((kw) => {
      const matches = rawText.match(new RegExp(`\\b${kw}`, 'gi'));
      if (matches) freq += matches.length;
    });
    if (freq > 0) matchedDefs.push({ def, freq });
  });

  matchedDefs.sort((a, b) => b.freq - a.freq);
  const topFrictions = matchedDefs.slice(0, 3);
  const frictions: FrictionTopic[] = topFrictions.map(({ def, freq }) => ({
    id: def.id,
    topic: def.name,
    iconKey: def.iconKey,
    frequency: freq,
    description: def.desc,
  }));

  const candidateNuggets: NuggetQuote[] = [];
  messages.forEach((m) => {
    const clean = m.content.replace(/\s+/g, ' ').replace(/^["'«]|["'»]$/g, '').trim();
    if (clean.length < 10 || clean.length > 130) return;
    const lower = normalize(clean);
    if (!POSITIVE_REGEX.test(clean) && !POSITIVE_REGEX.test(lower)) return;
    if (/\b(marre|chiant|jamais|toujours pareil)\b/.test(lower)) return;

    const tag = /\b(fier|bravo|dechir|top|genial)\b/.test(lower)
      ? 'Encouragement'
      : /\b(merci)\b/.test(lower)
        ? 'Gratitude'
        : /\b(t'aime|amour|coeur|bisou|calin)\b/.test(lower)
          ? 'Tendresse'
          : 'Complicité';

    candidateNuggets.push({ sender: m.sender, quote: clean, tag });
  });

  const selectedNuggets: NuggetQuote[] = [];
  const usedQuotes = new Set<string>();
  const bySender = new Map<string, NuggetQuote[]>();
  candidateNuggets.forEach((n) => {
    if (usedQuotes.has(n.quote)) return;
    usedQuotes.add(n.quote);
    bySender.set(n.sender, [...(bySender.get(n.sender) ?? []), n]);
  });

  let round = 0;
  while (selectedNuggets.length < 4 && round < 4) {
    let addedInRound = false;
    for (const list of bySender.values()) {
      if (list[round] && selectedNuggets.length < 4) {
        selectedNuggets.push(list[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }

  const actions: ActionAdvice[] = [];

  topFrictions.slice(0, 2).forEach(({ def }, idx) => {
    actions.push({ id: `frict-${def.id}-${idx}`, ...def.advice });
  });

  const maxShare = shares[0]?.percentage ?? 50;
  if (shares.length >= 2 && maxShare >= 68 && actions.length < 3) {
    actions.push({
      id: 'balance-talk',
      iconKey: 'balance',
      title: 'Rééquilibrer l’initiative des messages',
      detail: `${shares[0].name} porte ${maxShare} % du volume écrit. Partager les relances logistiques et les petits mots de la journée rend l’échange plus léger pour tout le monde.`,
    });
  }

  const fallbackPool: ActionAdvice[] = [
    repairMsgs > 0
      ? {
          id: 'ritual-repair',
          iconKey: 'repair',
          title: 'Capitaliser sur votre réflexe de réparation',
          detail:
            'Vous savez reconnaître vos torts et remercier l’autre après un moment tendu : gardez ce rituel d’apaisement, c’est le meilleur prédicteur de durée.',
        }
      : {
          id: 'ritual-checkin',
          iconKey: 'checkin',
          title: 'Glisser un check-in émotionnel rapide',
          detail:
            'Au-delà de la logistique du jour, posez une question ouverte simple (« quel a été le meilleur moment de ta journée ? ») pour nourrir la complicité.',
        },
    {
      id: 'gratitude-loop',
      iconKey: 'gratitude',
      title: 'Amplifier les petites gratitudes précises',
      detail:
        'Remercier pour un détail concret (« merci pour le café », « merci d’avoir prévenu ») renforce durablement le sentiment d’être vu·e et soutenu·e.',
    },
    {
      id: 'voice-first',
      iconKey: 'voice',
      title: 'Privilégier un vocal de 20 secondes pour les sujets délicats',
      detail:
        'La voix transmet la douceur et évite les interprétations hâtives qu’un texto trop court peut déclencher.',
    },
  ];

  for (const fb of fallbackPool) {
    if (actions.length >= 3) break;
    actions.push(fb);
  }

  return {
    meta: {
      totalMessages: parsed.totalMessages,
      cleanedItems: parsed.mediaCount + parsed.deletedCount + parsed.systemCount,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      engine: 'local',
    },
    shares,
    tone,
    toneScore: Math.min(96, Math.max(30, Math.round(positivityRatio))),
    toneDescription,
    frictions,
    nuggets: selectedNuggets,
    actions: actions.slice(0, 3),
  };
}

export const localAdvisorProvider: AdvisorProvider = {
  async analyze(parsed) {
    return analyzeChat(parsed);
  },
};
