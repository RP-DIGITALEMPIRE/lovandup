/** Point d'entrée unique du design system : `import { Button, Card } from '../ui'`. */
export { Button, type ButtonProps, type ButtonVariant } from './Button';
export { Card, Chip, IconButton, SectionHeader, EmptyState, Avatar } from './primitives';
export { BottomSheet } from './BottomSheet';
export { Segmented } from './Segmented';
export { ToastProvider, useToast } from './Toast';
export { Confetti } from './Confetti';
export { Flames } from './Flames';
export { HorizontalRail } from './HorizontalRail';
export { DesignProfilePicker } from './DesignProfilePicker';
export {
  AVATAR_IDS,
  AVATAR_LABELS,
  normalizeAvatarId,
  FlatAvatarGlyph,
  FlatModeMark,
  FlatDesignMark,
  FlatScoreGauge,
  FlatMoodIcon,
  FlatLoveLanguageIcon,
  FlatGivingCatIcon,
  FlatStoryCatIcon,
  FlatAmbianceIcon,
  FlatDisputeReasonIcon,
  FlatPartnerCatIcon,
  FlatSymbolIcon,
  FlatIconBox,
  type AvatarId,
} from './FlatIcons';
