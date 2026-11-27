import type { CSSProperties, ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BatteryLow,
  BookOpen,
  Calendar,
  CalendarHeart,
  Clock,
  CloudFog,
  Coffee,
  Compass,
  Cookie,
  Feather,
  Flame,
  Flower2,
  Gift,
  HandHeart,
  Handshake,
  Heart,
  Home,
  KeyRound,
  Landmark,
  Layers,
  Leaf,
  Lightbulb,
  Lock,
  Mail,
  MessageCircle,
  Mic,
  Mountain,
  Palette,
  Plane,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Smile,
  Sparkles,
  Star,
  Store,
  Sun,
  User,
  Users,
  UtensilsCrossed,
  Wallet,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cx } from '../../lib/utils';
import type {
  Ambiance,
  DisputeReason,
  EventCategory,
  GivingCategory,
  LoveLanguage,
  MoodTag,
  PartnerCategory,
} from '../../types';
import type { ThemeId } from '../../theme/themes';

/* ───────────────────────────────────────────────────────────────────────────
 * 1. EMBLEMS D'AVATARS FLAT-DESIGN (12 vecteurs géométriques/botaniques)
 * ─────────────────────────────────────────────────────────────────────────── */
export const AVATAR_IDS = [
  'leaf',
  'sun',
  'moon',
  'bloom',
  'wave',
  'compass',
  'feather',
  'heart',
  'mountain',
  'bird',
  'gem',
  'orb',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

/** Compatibilité descendante : convertit d'anciens emojis localStorage vers un AvatarId flat. */
const LEGACY_EMOJI_MAP: Record<string, AvatarId> = {
  '🦊': 'sun',
  '🌻': 'bloom',
  '🐙': 'wave',
  '🐻': 'mountain',
  '🦋': 'bird',
  '🌙': 'moon',
  '🍓': 'heart',
  '🐢': 'leaf',
  '🔥': 'compass',
  '🌊': 'wave',
  '🍀': 'leaf',
  '🦄': 'gem',
  '🌿': 'leaf',
  '🕊️': 'bird',
  '🪷': 'bloom',
  '🐚': 'orb',
  '🪶': 'feather',
  '🍵': 'leaf',
  '🕯️': 'sun',
  '🌾': 'feather',
  '🍊': 'orb',
  '💌': 'heart',
  '💐': 'bloom',
  '🍽️': 'sun',
  '🧖': 'wave',
  '🥐': 'orb',
  '🏺': 'gem',
  '🪩': 'gem',
  '🌈': 'wave',
  '🦉': 'moon',
  '✨': 'compass',
};

export function normalizeAvatarId(value?: string): AvatarId {
  if (!value) return 'leaf';
  if ((AVATAR_IDS as readonly string[]).includes(value)) return value as AvatarId;
  return LEGACY_EMOJI_MAP[value] ?? 'bloom';
}

/** Glyphe SVG flat-design pur (sans fond), idéal dans les badges, onglets, listes. */
export function FlatAvatarGlyph({
  id,
  size = 18,
  className,
  style,
}: {
  id?: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const key = normalizeAvatarId(id);
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    className: cx('shrink-0', className),
    style,
    'aria-hidden': true as const,
  };

  switch (key) {
    case 'leaf':
      return (
        <svg {...props}>
          <path d="M5 19C5 10.5 10.5 5 19 5C19 13.5 13.5 19 5 19Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M5 19L14.5 9.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 3V5.2M12 18.8V21M3 12H5.2M18.8 12H21M5.6 5.6L7.2 7.2M16.8 16.8L18.4 18.4M18.4 5.6L16.8 7.2M7.2 16.8L5.6 18.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...props}>
          <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" />
        </svg>
      );
    case 'bloom':
      return (
        <svg {...props}>
          <circle cx="12" cy="7.5" r="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="16.5" r="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="7.5" cy="12" r="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="16.5" cy="12" r="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
      );
    case 'wave':
      return (
        <svg {...props}>
          <path d="M3 9.5C5.5 7 8.5 7 11 9.5C13.5 12 16.5 12 21 9.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M3 14.5C5.5 12 8.5 12 11 14.5C13.5 17 16.5 17 21 14.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeOpacity="0.55" />
          <circle cx="17.5" cy="6.5" r="2" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" strokeOpacity="0.45" />
          <path d="M12 4.5L14.2 9.8L19.5 12L14.2 14.2L12 19.5L9.8 14.2L4.5 12L9.8 9.8L12 4.5Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'feather':
      return (
        <svg {...props}>
          <path d="M19.5 4.5C14 4.5 9 8 6.5 13.5L4.5 19.5L10.5 17.5C16 15 19.5 10 19.5 4.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M4.5 19.5L15 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...props}>
          <path d="M12 19.5C12 19.5 4.5 14.8 4.5 9.4A4.2 4.2 0 0 1 12 6.8a4.2 4.2 0 0 1 7.5 2.6c0 5.4-7.5 10.1-7.5 10.1Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'mountain':
      return (
        <svg {...props}>
          <path d="M3 18.5L9.5 7.5L14 14.5L16.8 10.5L21 18.5H3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="17.5" cy="6" r="1.8" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
    case 'bird':
      return (
        <svg {...props}>
          <path d="M4 15.5C6.5 15.5 9 13.5 10.5 10.5C12 7.5 15 6 19.5 6.5C17.5 9 17 11.5 15 14C13 16.5 9 18 4 15.5Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10.5 10.5L6 7.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'gem':
      return (
        <svg {...props}>
          <path d="M12 3.5L20 12L12 20.5L4 12L12 3.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 3.5L15 12L12 20.5L9 12L12 3.5Z" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.6" />
        </svg>
      );
    case 'orb':
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="7.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7.5 12A4.5 4.5 0 0 1 12 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="14.5" cy="14.5" r="2" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
  }
}

export const AVATAR_LABELS: Record<AvatarId, string> = {
  leaf: 'Feuille',
  sun: 'Soleil',
  moon: 'Lune',
  bloom: 'Fleur',
  wave: 'Onde',
  compass: 'Étoile',
  feather: 'Plume',
  heart: 'Cœur',
  mountain: 'Sommet',
  bird: 'Oiseau',
  gem: 'Facette',
  orb: 'Sphère',
};

/* ───────────────────────────────────────────────────────────────────────────
 * 2. MARQUES FLAT-DESIGN DE MODE RELATIONNEL (COUPLE / TROUPLE)
 * ─────────────────────────────────────────────────────────────────────────── */
export function FlatModeMark({ mode, size = 14, className }: { mode: 'couple' | 'trouple'; size?: number; className?: string }) {
  if (mode === 'trouple') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={cx('shrink-0', className)} aria-hidden>
        <circle cx="10" cy="6.5" r="4" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="6.5" cy="13" r="4" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="13.5" cy="13" r="4" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={cx('shrink-0', className)} aria-hidden>
      <circle cx="7.5" cy="10" r="4.8" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12.5" cy="10" r="4.8" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * 3. EMBLEMS FLAT-DESIGN DES 4 PROFILS DE DESIGN
 * ─────────────────────────────────────────────────────────────────────────── */
export function FlatDesignMark({ themeId, size = 20, className }: { themeId: ThemeId; size?: number; className?: string }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', className: cx('shrink-0', className), 'aria-hidden': true as const };
  if (themeId === 'editorial') {
    return (
      <svg {...p}>
        <rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.7" />
        <path d="M8 16C8 11.5 11 8.5 16 8.5C16 13 13 16 8 16Z" fill="currentColor" fillOpacity="0.45" />
      </svg>
    );
  }
  if (themeId === 'solaire') {
    return (
      <svg {...p}>
        <circle cx="12" cy="12" r="5" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 3.5V5.5M12 18.5V20.5M3.5 12H5.5M18.5 12H20.5M6 6L7.5 7.5M16.5 16.5L18 18M18 6L16.5 7.5M7.5 16.5L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (themeId === 'pop') {
    return (
      <svg {...p}>
        <rect x="4.5" y="4.5" width="15" height="15" rx="5.5" transform="rotate(-8 12 12)" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.9" />
        <path d="M12 7.5L13.3 10.7L16.5 12L13.3 13.3L12 16.5L10.7 13.3L7.5 12L10.7 10.7L12 7.5Z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg {...p}>
      <path d="M19 14.5A7 7 0 0 1 9.5 5a7 7 0 1 0 9.5 9.5Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="17" cy="7" r="1.5" fill="currentColor" />
    </svg>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * 4. JAUGES FLAT-DESIGN POUR LES SLIDERS (0-20) — ZÉRO EMOJI
 * ─────────────────────────────────────────────────────────────────────────── */
export function FlatScoreGauge({
  value,
  kind,
  size = 22,
  color,
}: {
  value: number;
  kind: 'personal' | 'relation';
  size?: number;
  color?: string;
}) {
  if (kind === 'relation') {
    const fillOpacity = Math.max(0.08, Math.min(0.95, value / 20));
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ color }} aria-hidden>
        <path
          d="M12 20C12 20 4 15 4 9.2A4.5 4.5 0 0 1 12 6.5a4.5 4.5 0 0 1 8 2.7C20 15 12 20 12 20Z"
          fill="currentColor"
          fillOpacity={fillOpacity}
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {value >= 16 && <circle cx="12" cy="11.5" r="2" fill="#FFFFFF" fillOpacity="0.85" />}
      </svg>
    );
  }

  // Visage géométrique minimaliste dont la courbe de bouche varie selon 0..20
  const curveY = 14.5 + ((value - 10) / 10) * 3.2; // 11.3 (triste) -> 14.5 (neutre) -> 17.7 (sourire)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ color }} aria-hidden>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="9.2" cy="10" r="1.15" fill="currentColor" />
      <circle cx="14.8" cy="10" r="1.15" fill="currentColor" />
      <path d={`M8.6 14.6Q12 ${curveY.toFixed(1)} 15.4 14.6`} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * 5. ICÔNES FLAT-DESIGN PAR CATÉGORIE (Humeurs, Langages, Givings, RDV, etc.)
 * ─────────────────────────────────────────────────────────────────────────── */
const MOOD_ICON_MAP: Record<MoodTag, LucideIcon> = {
  Complice: Smile,
  Énergique: Zap,
  Fatigué: BatteryLow,
  Tendu: CloudFog,
  Paisible: Leaf,
  Amoureux: Heart,
};

export function FlatMoodIcon({ tag, size = 16, className }: { tag: MoodTag; size?: number; className?: string }) {
  const Icon = MOOD_ICON_MAP[tag] ?? Smile;
  return <Icon size={size} strokeWidth={2} className={cx('shrink-0', className)} aria-hidden />;
}

const LOVE_LANG_MAP: Record<LoveLanguage, LucideIcon> = {
  mots: MessageCircle,
  temps: Clock,
  cadeaux: Gift,
  services: Wrench,
  toucher: HandHeart,
};

export function FlatLoveLanguageIcon({ id, size = 15, className }: { id: LoveLanguage; size?: number; className?: string }) {
  const Icon = LOVE_LANG_MAP[id];
  return <Icon size={size} strokeWidth={2} className={cx('shrink-0', className)} aria-hidden />;
}

const GIVING_CAT_MAP: Record<GivingCategory, LucideIcon> = {
  express: Zap,
  mots: Mail,
  coupdemain: Wrench,
  surprise: Sparkles,
};

export function FlatGivingCatIcon({ id, size = 14, className }: { id: GivingCategory; size?: number; className?: string }) {
  const Icon = GIVING_CAT_MAP[id];
  return <Icon size={size} strokeWidth={2} className={cx('shrink-0', className)} aria-hidden />;
}

const STORY_CAT_MAP: Record<string, LucideIcon> = {
  'Première fois': Sparkles,
  Anniversaire: Award,
  Voyage: Plane,
  'Étape clé': Home,
  'Petit bonheur': Sun,
};

export function FlatStoryCatIcon({ id, size = 16, className }: { id: EventCategory; size?: number; className?: string }) {
  const Icon = STORY_CAT_MAP[id] ?? Star;
  return <Icon size={size} strokeWidth={1.9} className={cx('shrink-0', className)} aria-hidden />;
}

const AMBIANCE_MAP: Record<Ambiance, LucideIcon> = {
  Cocooning: Coffee,
  Insolite: Compass,
  Gastronomie: UtensilsCrossed,
  Aventure: Mountain,
  Culture: Landmark,
};

export function FlatAmbianceIcon({ id, size = 16, className }: { id: Ambiance; size?: number; className?: string }) {
  const Icon = AMBIANCE_MAP[id];
  return <Icon size={size} strokeWidth={1.9} className={cx('shrink-0', className)} aria-hidden />;
}

const DISPUTE_REASON_MAP: Record<DisputeReason, LucideIcon> = {
  Communication: MessageCircle,
  Décision: Scale,
  Quotidien: Layers,
  Jalousie: ShieldCheck,
  Argent: Wallet,
  Fatigue: BatteryLow,
  Autre: Wind,
};

export function FlatDisputeReasonIcon({ id, size = 16, className }: { id: DisputeReason; size?: number; className?: string }) {
  const Icon = DISPUTE_REASON_MAP[id] ?? Wind;
  return <Icon size={size} strokeWidth={1.9} className={cx('shrink-0', className)} aria-hidden />;
}

const PARTNER_CAT_MAP: Record<PartnerCategory, LucideIcon> = {
  fleurs: Flower2,
  restaurant: UtensilsCrossed,
  bienetre: Feather,
  gourmandise: Cookie,
  experience: Palette,
  cadeau: Gift,
};

export function FlatPartnerCatIcon({ id, size = 15, className }: { id: PartnerCategory; size?: number; className?: string }) {
  const Icon = PARTNER_CAT_MAP[id] ?? Store;
  return <Icon size={size} strokeWidth={1.9} className={cx('shrink-0', className)} aria-hidden />;
}

const GENERIC_ICON_MAP: Record<string, LucideIcon> = {
  timing: Clock,
  chores: Layers,
  budget: Wallet,
  fatigue: BatteryLow,
  family: Calendar,
  listening: MessageCircle,
  balance: Scale,
  repair: Leaf,
  checkin: Sun,
  gratitude: Mail,
  voice: Mic,
  peace: Leaf,
  handshake: Handshake,
  story: BookOpen,
  gift: Gift,
  store: Store,
  shop: ShoppingBag,
  calendar: CalendarHeart,
  shield: ShieldCheck,
  sparkles: Sparkles,
  user: User,
  users: Users,
  lock: Lock,
  alert: AlertTriangle,
  flame: Flame,
  key: KeyRound,
  star: Star,
  heart: Heart,
  bulb: Lightbulb,
  pulse: Activity,
};

export function FlatSymbolIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const Icon = GENERIC_ICON_MAP[name] ?? Sparkles;
  return <Icon size={size} strokeWidth={1.9} className={cx('shrink-0', className)} aria-hidden />;
}

/** Conteneur carré flat-design cohérent pour illustrer un bloc/carte. */
export function FlatIconBox({
  children,
  tone = 'primary',
  size = 'md',
  className,
}: {
  children: ReactNode;
  tone?: 'primary' | 'success' | 'accent' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const toneCls = {
    primary: 'bg-primary/12 text-primary',
    success: 'bg-success/14 text-success',
    accent: 'bg-accent/18 text-accent',
    neutral: 'bg-paper text-ink',
  }[tone];
  const sizeCls = {
    sm: 'h-9 w-9 rounded-control',
    md: 'h-11 w-11 rounded-control',
    lg: 'h-14 w-14 rounded-card',
  }[size];
  return <span className={cx('grid shrink-0 place-items-center', toneCls, sizeCls, className)}>{children}</span>;
}
