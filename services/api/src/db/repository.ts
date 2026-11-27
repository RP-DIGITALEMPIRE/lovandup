import type {
  CoupleStatusState,
  CustomEventCategory,
  Dispute,
  MemberId,
  Mission,
  MoodEntry,
  OfferedCoupon,
  PlannedEvent,
  QuizQuestion,
  SpaceRecord,
  StoryEvent,
  ThemeId,
  TruthDareChallenge,
} from '@lovandup/core';

export interface StoredUserRecord {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  spaceId: string;
  memberId: MemberId;
  name: string;
  emoji: string;
  createdAt: string;
}

export interface SpaceSnapshotData {
  space: SpaceRecord;
  theme: ThemeId;
  moods: MoodEntry[];
  missions: Mission[];
  events: StoryEvent[];
  customEventCategories: CustomEventCategory[];
  disputes: Dispute[];
  plannedEvents: PlannedEvent[];
  quizQuestions: QuizQuestion[];
  truthDareChallenges: TruthDareChallenge[];
  offeredCoupons: OfferedCoupon[];
  updatedAt: string;
}

export interface PasswordResetRecord {
  email: string;
  code: string;
  expiresAt: number;
  attempts: number;
}

export interface StorageEngineStats {
  engine: string;
  journalMode: string;
  dbSizeBytes: number;
  cachedSnapshots: number;
}

/**
 * Contrat d'abstraction de persistance pour @lovandup/api.
 * Implémenté localement par `SqliteRepository` (`node:sqlite`) et directement
 * remplaçable par un adaptateur PostgreSQL / Supabase en production.
 */
export interface ApiRepository {
  init(): Promise<void>;
  close(): void;

  // Users & Auth
  findUserByEmail(email: string): StoredUserRecord | null;
  findUserById(id: string): StoredUserRecord | null;
  listAllUsers(): StoredUserRecord[];
  createUser(user: StoredUserRecord): void;
  updateUserPassword(email: string, salt: string, passwordHash: string): void;
  updateUserProfile(spaceId: string, memberId: MemberId, patch: { name?: string; emoji?: string; email?: string }): void;

  // Password Reset OTP
  upsertResetToken(record: PasswordResetRecord): void;
  getResetToken(email: string): PasswordResetRecord | null;
  deleteResetToken(email: string): void;

  // Spaces & Snapshots
  findSpaceById(spaceId: string): (SpaceRecord & { theme: ThemeId }) | null;
  findSpaceByInviteCode(code: string): (SpaceRecord & { theme: ThemeId }) | null;
  upsertSpace(space: SpaceRecord, theme?: ThemeId): void;
  updateSpaceTheme(spaceId: string, theme: ThemeId): void;
  updateSpaceCoupleStatus(spaceId: string, coupleStatus: CoupleStatusState): void;
  getSnapshot(spaceId: string): SpaceSnapshotData | null;
  listAllSnapshots(): SpaceSnapshotData[];
  getStorageStats(): StorageEngineStats;
  saveSnapshotContent(
    spaceId: string,
    patch: Partial<Omit<SpaceSnapshotData, 'space' | 'theme' | 'updatedAt'>>,
  ): SpaceSnapshotData;
}
