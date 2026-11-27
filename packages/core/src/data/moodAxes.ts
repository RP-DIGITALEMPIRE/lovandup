import type {
  CognitiveLevel,
  CognitiveLoad,
  EmotionalColor,
  IntentionalNeed,
  MoodCheckin,
  MoodTag,
  RelationalLevel,
  SomaticLevel,
} from '../types/index.js';

/** 6 plots sans point neutre central : 1-3 côté fatigué/épuisé, 4-6 côté en forme/énergique */
export const SOMATIC_LEVELS: { value: SomaticLevel; label: string; short: string }[] = [
  { value: 1, label: 'Épuisé', short: '1' },
  { value: 2, label: 'Très fatigué', short: '2' },
  { value: 3, label: 'Fatigué', short: '3' },
  { value: 4, label: 'Correct', short: '4' },
  { value: 5, label: 'En forme', short: '5' },
  { value: 6, label: 'Plein d’énergie', short: '6' },
];

/** 6 plots sans point neutre central : 1-3 côté saturé/chargé, 4-6 côté disponible/léger */
export const COGNITIVE_LEVELS: { value: CognitiveLevel; label: string; short: string; hint: string }[] = [
  { value: 1, label: 'Saturé', short: '1', hint: 'Trop d’onglets ouverts' },
  { value: 2, label: 'Très chargé', short: '2', hint: 'Pression constante' },
  { value: 3, label: 'Chargé', short: '3', hint: 'Peu de marge mentale' },
  { value: 4, label: 'Gérable', short: '4', hint: 'Ça tient la route' },
  { value: 5, label: 'Disponible', short: '5', hint: 'Esprit clair et posé' },
  { value: 6, label: 'Léger', short: '6', hint: 'Esprit totalement libre' },
];

export const EMOTIONAL_OPTIONS: {
  id: EmotionalColor;
  label: string;
  short: string;
  description: string;
  polarity: 'negative' | 'neutral' | 'positive';
  swatch: string;
  score: number;
  mappedTag: MoodTag;
}[] = [
  // À gauche : humeurs en baisse / en tension (4)
  {
    id: 'accable',
    label: 'Accablé / Démuni',
    short: 'Accablé',
    description: 'Saturation totale ou détresse, énergie au plus bas, besoin fort d’être soutenu ou ménagé.',
    polarity: 'negative',
    swatch: '#6B5878',
    score: 1,
    mappedTag: 'Fatigué',
  },
  {
    id: 'triste',
    label: 'Triste / Mélancolique',
    short: 'Triste',
    description: 'Chagrin, spleen, repli intérieur ou manque affectif.',
    polarity: 'negative',
    swatch: '#5C7294',
    score: 1.5,
    mappedTag: 'Fatigué',
  },
  {
    id: 'irritable',
    label: 'Irritable / Agacé',
    short: 'Irritable',
    description: 'Tension, impatience, faible tolérance aux frictions ou aux imprévus.',
    polarity: 'negative',
    swatch: '#C85A4B',
    score: 1.8,
    mappedTag: 'Tendu',
  },
  {
    id: 'stresse',
    label: 'Anxieux / Tendu',
    short: 'Anxieux',
    description: 'Anticipation négative, inquiétude, esprit en alerte ou crispé.',
    polarity: 'negative',
    swatch: '#D98C4A',
    score: 2,
    mappedTag: 'Tendu',
  },
  // Au milieu : neutre (1)
  {
    id: 'neutre',
    label: 'Neutre / Calme plat',
    short: 'Neutre',
    description: 'État équilibré mais sans relief particulier, journée ordinaire ou en retrait.',
    polarity: 'neutral',
    swatch: '#8A847A',
    score: 3.2,
    mappedTag: 'Complice',
  },
  // À droite : humeurs positives (4)
  {
    id: 'serein',
    label: 'Serein / Posé',
    short: 'Serein',
    description: 'Apaisement, stabilité intérieure, esprit clair et disponible.',
    polarity: 'positive',
    swatch: '#5E8B82',
    score: 4.2,
    mappedTag: 'Paisible',
  },
  {
    id: 'reconnaissant',
    label: 'Reconnaissant / Touché',
    short: 'Reconnaissant',
    description: 'Gratitude, sensibilité douce à ce qui est partagé ou reçu.',
    polarity: 'positive',
    swatch: '#C88A4B',
    score: 4.5,
    mappedTag: 'Amoureux',
  },
  {
    id: 'joyeux',
    label: 'Joyeux / Léger',
    short: 'Joyeux',
    description: 'Entrain, bonne humeur, envie de rire, d’échanger et de profiter.',
    polarity: 'positive',
    swatch: '#4B8A68',
    score: 4.8,
    mappedTag: 'Énergique',
  },
  {
    id: 'euphorique',
    label: 'Euphorique / Rayonnant',
    short: 'Euphorique',
    description: 'Pic d’énergie positive, enthousiasme débordant et forte connexion.',
    polarity: 'positive',
    swatch: '#2F7D57',
    score: 5,
    mappedTag: 'Énergique',
  },
];

/** 6 plots sans point neutre central : 1-3 côté distance/tension, 4-6 côté proximité/alignement */
export const RELATIONAL_LEVELS: { value: RelationalLevel; label: string; short: string }[] = [
  { value: 1, label: 'Distant / Tendu', short: '1' },
  { value: 2, label: 'Fragile', short: '2' },
  { value: 3, label: 'Un peu décalé', short: '3' },
  { value: 4, label: 'Présent', short: '4' },
  { value: 5, label: 'Complice', short: '5' },
  { value: 6, label: 'Fusionnel / Aligné', short: '6' },
];

export const INTENTIONAL_NEEDS: { id: IntentionalNeed; label: string; short: string; swatch: string }[] = [
  { id: 'reconfort', label: 'Réconfort / Écoute', short: 'Réconfort', swatch: '#5C7294' },
  { id: 'tendresse', label: 'Tendresse / Contact', short: 'Tendresse', swatch: '#C8765A' },
  { id: 'legerete', label: 'Légèreté / Fun', short: 'Légèreté', swatch: '#D98C4A' },
  { id: 'calme', label: 'Calme / Espace pour moi', short: 'Calme', swatch: '#4E6E8E' },
  { id: 'savoure', label: 'Rien, je savoure', short: 'Je savoure', swatch: '#5B8A72' },
];

export function normalizeCognitiveLevel(value: CognitiveLoad): CognitiveLevel {
  if (typeof value === 'number') {
    const clamped = Math.max(1, Math.min(6, Math.round(value)));
    return clamped as CognitiveLevel;
  }
  if (value === 'sature') return 1;
  if (value === 'occupe') return 4;
  return 6;
}

export const getSomaticLabel = (v: SomaticLevel) => SOMATIC_LEVELS.find((s) => s.value === v)?.label ?? 'Correct';
export const getCognitiveOption = (v: CognitiveLoad) => {
  const lvl = normalizeCognitiveLevel(v);
  return COGNITIVE_LEVELS.find((c) => c.value === lvl) ?? COGNITIVE_LEVELS[3];
};
export const getEmotionalOption = (id: EmotionalColor) => EMOTIONAL_OPTIONS.find((e) => e.id === id) ?? EMOTIONAL_OPTIONS[0];
export const getRelationalLabel = (v: RelationalLevel) => RELATIONAL_LEVELS.find((r) => r.value === v)?.label ?? 'Présent';
export const getNeedOption = (id: IntentionalNeed) => INTENTIONAL_NEEDS.find((n) => n.id === id) ?? INTENTIONAL_NEEDS[4];

/**
 * Convertit les 5 axes en scores /20 compatibles avec les courbes historiques
 * et le calcul du statut relationnel lov&Up.
 */
export function computeScoresFromCheckin(c: MoodCheckin): { personal: number; relation: number; tag: MoodTag } {
  const somOn5 = 1 + ((c.somatic - 1) / 5) * 4; // 1..6 → 1..5
  const cogLvl = normalizeCognitiveLevel(c.cognitive);
  const cogOn5 = 1 + ((cogLvl - 1) / 5) * 4; // 1..6 → 1..5
  const emo = getEmotionalOption(c.emotional);

  // Axe perso = moyenne pondérée Somatique (35%) + Cognitif (30%) + Émotionnel (35%) ramenée sur /20
  const weighted = somOn5 * 0.35 + cogOn5 * 0.3 + emo.score * 0.35;
  const personal = Math.max(1, Math.min(20, Math.round(weighted * 4)));

  // Axe relationnel = 1..6 → 3..20
  const relation = Math.max(1, Math.min(20, Math.round((c.relational / 6) * 20)));

  let tag: MoodTag = emo.mappedTag;
  if (c.somatic <= 2 && c.emotional === 'neutre') tag = 'Fatigué';
  else if (c.somatic === 6 && c.emotional === 'serein') tag = 'Énergique';
  else if (c.relational === 6 && c.emotional === 'serein') tag = 'Amoureux';
  else if (c.relational >= 5 && c.emotional === 'serein') tag = 'Complice';

  return { personal, relation, tag };
}
