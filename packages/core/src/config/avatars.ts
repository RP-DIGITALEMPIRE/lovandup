/**
 * Identifiants d'avatars flat-design partagés entre Web, iOS et Android.
 * Aucune dépendance graphique (SVG / SF Symbols / Material Icons résolus par chaque app).
 */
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

/** Compatibilité descendante pour d'anciens identifiants hérités (encodés en séquences Unicode). */
const LEGACY_AVATAR_MAP: Record<string, AvatarId> = {
  '\u{1F98A}': 'sun',
  '\u{1F33B}': 'bloom',
  '\u{1F419}': 'wave',
  '\u{1F43B}': 'mountain',
  '\u{1F98B}': 'bird',
  '\u{1F319}': 'moon',
  '\u{1F353}': 'heart',
  '\u{1F422}': 'leaf',
  '\u{1F525}': 'compass',
  '\u{1F30A}': 'wave',
  '\u{1F340}': 'leaf',
  '\u{1F984}': 'gem',
};

export function resolveAvatarId(value?: string): AvatarId {
  if (!value) return 'bloom';
  if ((AVATAR_IDS as readonly string[]).includes(value)) return value as AvatarId;
  return LEGACY_AVATAR_MAP[value] ?? 'bloom';
}
