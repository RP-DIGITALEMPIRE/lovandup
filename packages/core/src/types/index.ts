import type { ThemeId } from '../theme/designTokens.js';

export type { ThemeId };
export type MemberId = 'alex' | 'sam' | 'charlie';
export type RelationMode = 'couple' | 'trouple';
export type LoveLanguage = 'mots' | 'temps' | 'cadeaux' | 'services' | 'toucher';
export type MoodTag = 'Complice' | 'Énergique' | 'Fatigué' | 'Tendu' | 'Paisible' | 'Amoureux';
export type TabId = 'today' | 'moments' | 'partners' | 'games' | 'coach';

export interface Member {
  id: MemberId;
  name: string;
  emoji: string;
  color: string;
  loveLanguage: LoveLanguage;
  kiffs: string[];
  email?: string;
  birthDate?: string;
  bio?: string;
  joinedAt?: string;
}

/** 1. Axe Somatique (Corps & Énergie) : 6 plots (1 = Épuisé → 6 = Plein d'énergie) */
export type SomaticLevel = 1 | 2 | 3 | 4 | 5 | 6;
/** 2. Axe Cognitif (Bande passante mentale) : 6 plots (1 = Saturé → 6 = Léger), rétrocompatible avec anciens libellés */
export type CognitiveLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type CognitiveLoad = CognitiveLevel | 'sature' | 'occupe' | 'leger';
/** 3. Axe Émotionnel (Humeur intérieure) — 9 nuances : 4 en baisse · 1 neutre · 4 positives */
export type EmotionalColor =
  | 'accable'
  | 'triste'
  | 'irritable'
  | 'stresse'
  | 'neutre'
  | 'serein'
  | 'reconnaissant'
  | 'joyeux'
  | 'euphorique';
/** 4. Axe Relationnel (Connexion à l'autre) : 6 plots (1 = Distant/Tendu → 6 = Fusionnel/Aligné) */
export type RelationalLevel = 1 | 2 | 3 | 4 | 5 | 6;
/** 5. Axe Intentionnel (Besoin prioritaire) */
export type IntentionalNeed = 'reconfort' | 'tendresse' | 'legerete' | 'calme' | 'savoure';

export interface MoodCheckin {
  somatic: SomaticLevel;
  cognitive: CognitiveLoad;
  emotional: EmotionalColor;
  relational: RelationalLevel;
  need: IntentionalNeed;
}

export interface MoodEntry {
  date: string; // YYYY-MM-DD
  memberId: MemberId;
  personal: number; // 0-20 (synthèse calculée)
  relation: number; // 0-20 (synthèse calculée)
  tag: MoodTag;
  checkin?: MoodCheckin;
}

export type GivingCategory = 'express' | 'mots' | 'coupdemain' | 'surprise';

export type PartnerCategory = 'fleurs' | 'restaurant' | 'bienetre' | 'gourmandise' | 'experience' | 'cadeau';

export interface PartnerAccount {
  id: string;
  login: string;
  salt: string;
  passwordHash: string;
  businessName: string;
  category: PartnerCategory;
  emoji: string;
  city: string;
  tagline: string;
  description: string;
  website?: string;
  accentColor: string;
  status: 'active' | 'pending' | 'paused';
  verified: boolean;
  createdAt: string;
}

export interface PartnerOffer {
  id: string;
  partnerId: string;
  title: string;
  description: string;
  category: PartnerCategory;
  givingCategory: GivingCategory;
  priceLabel: string;
  priceValue: number;
  promoCode?: string;
  promoLabel?: string;
  ctaLabel: string;
  suggestInGivings: boolean;
  givingPitch: string;
  active: boolean;
  bookingsCount: number;
}

export interface PartnerBooking {
  id: string;
  offerId: string;
  partnerId: string;
  offerTitle: string;
  customerName: string;
  recipientName: string;
  note?: string;
  date: string;
  amount: number;
  promoCode?: string;
  status: 'new' | 'confirmed' | 'completed';
  createdAt: string;
}

export interface GivingIdea {
  id: string;
  category: GivingCategory;
  text: string; // peut contenir {name} et {kiff}
  languages: LoveLanguage[];
  usesKiff?: boolean;
}

export interface GivingSuggestion {
  ideaId: string;
  category: GivingCategory;
  text: string;
  reason: string;
  partnerMatch?: {
    partner: PartnerAccount;
    offer: PartnerOffer;
  };
}

export interface Mission {
  id: string;
  giverId: MemberId;
  targetId: MemberId;
  category: GivingCategory;
  text: string;
  status: 'accepted' | 'done';
  acceptedAt: string;
  doneAt?: string;
}

export type DefaultEventCategory = 'Première fois' | 'Anniversaire' | 'Voyage' | 'Étape clé' | 'Petit bonheur';
export type EventCategory = DefaultEventCategory | (string & {});

export interface CustomEventCategory {
  name: string;
  color: string;
}

export interface EventLocation {
  place?: string; // restaurant, lieu précis, hôtel…
  city?: string;
  country?: string;
  lat?: number;
  lng?: number;
}

export interface StoryEvent {
  id: string;
  title: string;
  date: string;
  category: EventCategory;
  description: string;
  image?: string; // data URL
  location?: EventLocation;
}

export type DisputeReason =
  | 'Communication'
  | 'Décision'
  | 'Quotidien'
  | 'Jalousie'
  | 'Argent'
  | 'Fatigue'
  | 'Autre';

export type DisputeStatus =
  | 'draft_1' // 1) En cours de création 1 : vision initiale du créateur (en attente de l'autre)
  | 'draft_2' // 2) En cours de création 2 : visions des deux partenaires renseignées
  | 'open' // 3) Tension ouverte (en cours de résolution / réparations)
  | 'resolved' // 4) Tension fermée car résolue (réparations validées des deux côtés)
  | 'abandoned'; // 5) Tension abandonnée (ce n'était finalement pas une tension)

export interface DisputeAction {
  id: string;
  text: string;
  assigneeId: MemberId;
  done: boolean;
}

export interface ReceivedRepairValidation {
  /** Gestes de réparation reçus du partenaire (ex : Un câlin, Une excuse…). */
  gestures: string[];
  /** Ce que le partenaire a fait pour arranger la situation. */
  note: string;
  /** Date de validation de clôture de ce côté. */
  validatedAt: string;
}

export interface Dispute {
  id: string;
  date: string;
  location?: string;
  reason: DisputeReason;
  tension: number; // 1-5
  description: string;
  createdBy: MemberId;
  /** Versions complémentaires rédigées par le(s) partenaire(s). */
  partnerVersions?: Partial<Record<MemberId, string>>;
  /** Réparations reçues & validation de clôture de chaque partenaire. */
  repairsReceived?: Partial<Record<MemberId, ReceivedRepairValidation>>;
  status: DisputeStatus;
  understanding: string;
  actions: DisputeAction[];
  resolvedAt?: string;
  abandonedAt?: string;
  abandonedBy?: MemberId;
}

export type Budget = '€' | '€€' | '€€€';
export type Ambiance = 'Cocooning' | 'Insolite' | 'Gastronomie' | 'Aventure' | 'Culture';
export type Duration = '1h' | 'Soirée' | 'Week-end';

export interface DateIdea {
  id: string;
  title: string;
  description: string;
  emoji: string;
  budget: Budget;
  ambiance: Ambiance;
  duration: Duration;
  troupleTip?: string;
}

export type CoupleStatusKey =
  | 'rencontre'
  | 'en_couple'
  | 'sous_le_meme_toit'
  | 'fiances'
  | 'pacses'
  | 'maries'
  | 'parents'
  | 'distance'
  | 'libre';

export interface CoupleStatusProposal {
  status: CoupleStatusKey;
  customLabel?: string;
  proposedBy: MemberId;
  proposedAt: string;
  approvedBy: MemberId[];
}

export interface CoupleStatusState {
  confirmed?: {
    status: CoupleStatusKey;
    customLabel?: string;
    confirmedAt: string;
    proposedBy: MemberId;
    approvedBy: MemberId[];
  };
  pending?: CoupleStatusProposal;
}

export interface SpaceRecord {
  id: string;
  inviteCode: string;
  mode: RelationMode;
  startDate: string;
  createdAt: string;
  joinedMemberIds: MemberId[];
  members: Record<MemberId, Member>;
  inviteUsedBy: Array<{ memberId: MemberId; name: string; joinedAt: string }>;
  coupleStatus?: CoupleStatusState;
}

export type Rhythm777 = '7d' | '7w' | '7m';

export interface PlannedEvent {
  id: string;
  title: string;
  rhythm: Rhythm777;
  date: string; // YYYY-MM-DD
  location?: string;
  notes?: string;
  organizerId: MemberId;
  status: 'planned' | 'done';
  createdAt: string;
  completedAt?: string;
}

export interface QuizAnswer {
  chosenIndex: number;
  isCorrect: boolean;
  answeredAt: string;
}

export interface QuizQuestion {
  id: string;
  date: string; // YYYY-MM-DD
  authorId: MemberId;
  question: string;
  options: string[];
  correctIndex: number;
  points: number;
  answers: Partial<Record<MemberId, QuizAnswer>>;
  createdAt: string;
}

export type TruthDareChallengeStatus = 'pending_answer' | 'pending_validation' | 'validated' | 'refused';

export interface TruthDareChallenge {
  id: string;
  type: 'action' | 'verite';
  prompt: string;
  fromId: MemberId;
  toId: MemberId;
  createdAt: string;
  status: TruthDareChallengeStatus;
  /** Réponse textuelle (Mot doux) ou précision de réalisation (Action). */
  responseText?: string;
  /** Photo preuve compressée (data URL) pour valider une Action ou illustrer un Mot doux. */
  proofImage?: string;
  answeredAt?: string;
  validatedAt?: string;
  /** Nombre de points maximum promis à la création. */
  points: number;
  /** Nombre de points réellement attribués lors de la validation (0 si refusée). */
  awardedPoints?: number;
}

export type CouponCategory = 'mignon' | 'sortie' | 'coquin';
export type CouponHotLevel = 1 | 2 | 3 | 4;
export type OfferedCouponStatus = 'pending' | 'accepted' | 'refused' | 'used';

export interface CouponTemplate {
  id: string;
  category: CouponCategory;
  hotLevel?: CouponHotLevel;
  title: string;
  description: string; // commence toujours par "Bon pour ..."
  points: number;
}

export interface OfferedCoupon {
  id: string;
  templateId: string;
  category: CouponCategory;
  hotLevel?: CouponHotLevel;
  title: string;
  description: string;
  points: number;
  fromId: MemberId;
  toId: MemberId;
  proposedDate: string; // YYYY-MM-DD
  acceptedDate?: string; // YYYY-MM-DD (peut différer si le partenaire change la date)
  dateChangedByPartner?: boolean;
  note?: string;
  status: OfferedCouponStatus;
  createdAt: string;
  respondedAt?: string;
  usedAt?: string;
}

export interface AppState {
  version: number;
  theme: ThemeId;
  onboardingDone: boolean;
  spaceId: string;
  mode: RelationMode;
  activeMemberId: MemberId;
  joinedMemberIds: MemberId[];
  members: Record<MemberId, Member>;
  inviteCode: string;
  startDate: string;
  coupleStatus?: CoupleStatusState;
  moods: MoodEntry[];
  missions: Mission[];
  events: StoryEvent[];
  customEventCategories?: CustomEventCategory[];
  disputes: Dispute[];
  plannedEvents: PlannedEvent[];
  quizQuestions: QuizQuestion[];
  truthDareChallenges?: TruthDareChallenge[];
  offeredCoupons?: OfferedCoupon[];
}
