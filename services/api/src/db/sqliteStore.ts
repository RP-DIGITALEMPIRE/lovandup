import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_THEME,
  DEMO_MEMBERS,
  RH_SPACE_ID,
  addDays,
  buildRaphHortenseEvents,
  buildRaphHortenseMoods,
  buildRaphHortensePlanned,
  buildRaphHortenseQuizzes,
  buildRaphHortenseSpaceRecord,
  hashPassword,
  isThemeId,
  makeDemoState,
  normalizeCognitiveLevel,
  RAPH_HORTENSE_CUSTOM_CATEGORIES,
  todayISO,
  type CoupleStatusState,
  type CustomEventCategory,
  type Dispute,
  type Member,
  type MemberId,
  type Mission,
  type MoodEntry,
  type OfferedCoupon,
  type PlannedEvent,
  type QuizQuestion,
  type RelationMode,
  type SpaceRecord,
  type StoryEvent,
  type ThemeId,
  type TruthDareChallenge,
} from '@lovandup/core';
import type {
  ApiRepository,
  PasswordResetRecord,
  SpaceSnapshotData,
  StorageEngineStats,
  StoredUserRecord,
} from './repository.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEMO_PASSWORD = 'Lov&Up#2026';
const DEMO_SALT = 'lovup_user_demo_salt_v1';

/** Normalise les anciennes valeurs textuelles de charge cognitive en entier 1..6 pour Swift / Kotlin. */
function normalizeMoodList(moods: MoodEntry[]): MoodEntry[] {
  return moods.map((m) =>
    m.checkin
      ? {
          ...m,
          checkin: {
            ...m.checkin,
            cognitive: normalizeCognitiveLevel(m.checkin.cognitive),
          },
        }
      : m,
  );
}

/**
 * Implémentation SQLite relationnelle (`node:sqlite`, Node 22 natif).
 *
 * Optimisations de performance intégrées :
 * - Pragmas SQLite WAL (`journal_mode = WAL`, `synchronous = NORMAL`, cache RAM 16 Mo)
 * - Cache mémoire des snapshots par `spaceId` invalidé sur chaque écriture,
 *   évitant de re-parser 10 colonnes JSON sur les lectures fréquentes.
 */
export class SqliteRepository implements ApiRepository {
  private db: DatabaseSync;
  private dbPath: string;
  private isMemory: boolean;
  private snapshotCache = new Map<string, SpaceSnapshotData>();

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    this.isMemory = dbPath === ':memory:';
    if (!this.isMemory) {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
  }

  async init(): Promise<void> {
    // Optimisation SQLite : accès concurrents non bloquants (WAL) + cache mémoire
    this.db.exec(
      this.isMemory
        ? 'PRAGMA foreign_keys = ON; PRAGMA temp_store = MEMORY;'
        : 'PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA temp_store = MEMORY; PRAGMA cache_size = -16000;',
    );

    const schemaPath = path.resolve(__dirname, '../../src/db/schema.sql');
    const fallbackSchemaPath = path.resolve(__dirname, './schema.sql');
    const sqlPath = fs.existsSync(schemaPath) ? schemaPath : fallbackSchemaPath;
    this.db.exec(fs.readFileSync(sqlPath, 'utf8'));

    const row = this.db.prepare('SELECT COUNT(*) as count FROM spaces').get();
    const count = Number(row?.count ?? 0);
    if (count === 0) {
      await this.seedInitialData();
    }
  }

  close(): void {
    this.snapshotCache.clear();
    this.db.close();
  }

  private invalidateSpaceCache(spaceId: string): void {
    this.snapshotCache.delete(spaceId);
  }

  private async seedInitialData(): Promise<void> {
    const today = todayISO();
    const passwordHash = await hashPassword(DEMO_SALT, DEMO_PASSWORD);

    // 1. Espace Raphaël & Hortense (50 souvenirs + 20 jours de météo + 3 catégories perso)
    const rhSpace = buildRaphHortenseSpaceRecord(today);
    rhSpace.coupleStatus = {
      confirmed: {
        status: 'en_couple',
        confirmedAt: addDays(today, -20),
        proposedBy: 'alex',
        approvedBy: ['alex', 'sam'],
      },
    };
    this.upsertSpace(rhSpace, DEFAULT_THEME);
    this.saveSnapshotContent(rhSpace.id, {
      moods: normalizeMoodList(buildRaphHortenseMoods('alex', 'sam', today)),
      missions: [],
      events: buildRaphHortenseEvents(today),
      customEventCategories: RAPH_HORTENSE_CUSTOM_CATEGORIES,
      disputes: [],
      plannedEvents: buildRaphHortensePlanned('alex', 'sam', today),
      quizQuestions: buildRaphHortenseQuizzes('alex', 'sam', today),
      truthDareChallenges: [],
      offeredCoupons: [],
    });

    // 2. Espace Démo principal (Alex & Sam)
    const demo = makeDemoState(true);
    const demoSpace: SpaceRecord = {
      id: 'space-demo-main',
      inviteCode: 'DEMO26',
      mode: 'couple',
      startDate: demo.startDate,
      createdAt: today,
      joinedMemberIds: ['alex', 'sam'],
      members: demo.members,
      inviteUsedBy: [{ memberId: 'sam', name: demo.members.sam.name, joinedAt: today }],
      coupleStatus: demo.coupleStatus,
    };
    this.upsertSpace(demoSpace, DEFAULT_THEME);
    this.saveSnapshotContent(demoSpace.id, {
      moods: normalizeMoodList(demo.moods),
      missions: demo.missions,
      events: demo.events,
      customEventCategories: demo.customEventCategories ?? [],
      disputes: demo.disputes,
      plannedEvents: demo.plannedEvents,
      quizQuestions: demo.quizQuestions,
      truthDareChallenges: demo.truthDareChallenges ?? [],
      offeredCoupons: demo.offeredCoupons ?? [],
    });

    // 3. Espace ouvert avec code d'invitation LOVE26 (1/2)
    const openMembers = JSON.parse(JSON.stringify(DEMO_MEMBERS)) as Record<MemberId, Member>;
    openMembers.alex = {
      ...openMembers.alex,
      name: 'Camille',
      emoji: 'bird',
      color: '#7C6FD6',
      email: 'camille@lovandup.app',
      joinedAt: addDays(today, -3),
    };
    const openSpace: SpaceRecord = {
      id: 'space-open-demo',
      inviteCode: 'LOVE26',
      mode: 'couple',
      startDate: addDays(today, -180),
      createdAt: addDays(today, -3),
      joinedMemberIds: ['alex'],
      members: openMembers,
      inviteUsedBy: [],
    };
    this.upsertSpace(openSpace, DEFAULT_THEME);
    this.saveSnapshotContent(openSpace.id, {
      moods: [],
      missions: [],
      events: [],
      customEventCategories: [],
      disputes: [],
      plannedEvents: [],
      quizQuestions: [],
      truthDareChallenges: [],
      offeredCoupons: [],
    });

    // 4. Comptes utilisateurs pré-créés
    const users: StoredUserRecord[] = [
      {
        id: 'u-rh-raphael',
        email: 'raphael@lovandup.app',
        salt: DEMO_SALT,
        passwordHash,
        spaceId: RH_SPACE_ID,
        memberId: 'alex',
        name: 'Raphaël',
        emoji: 'compass',
        createdAt: today,
      },
      {
        id: 'u-rh-hortense',
        email: 'hortense@lovandup.app',
        salt: DEMO_SALT,
        passwordHash,
        spaceId: RH_SPACE_ID,
        memberId: 'sam',
        name: 'Hortense',
        emoji: 'bloom',
        createdAt: today,
      },
      {
        id: 'u-demo-alex',
        email: 'alex@lovandup.app',
        salt: DEMO_SALT,
        passwordHash,
        spaceId: 'space-demo-main',
        memberId: 'alex',
        name: 'Alex',
        emoji: 'leaf',
        createdAt: today,
      },
      {
        id: 'u-demo-sam',
        email: 'sam@lovandup.app',
        salt: DEMO_SALT,
        passwordHash,
        spaceId: 'space-demo-main',
        memberId: 'sam',
        name: 'Sam',
        emoji: 'bloom',
        createdAt: today,
      },
      {
        id: 'u-demo-camille',
        email: 'camille@lovandup.app',
        salt: DEMO_SALT,
        passwordHash,
        spaceId: 'space-open-demo',
        memberId: 'alex',
        name: 'Camille',
        emoji: 'bird',
        createdAt: today,
      },
    ];
    for (const u of users) this.createUser(u);
  }

  private mapUserRow(row: Record<string, unknown> | undefined): StoredUserRecord | null {
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      salt: String(row.salt),
      passwordHash: String(row.password_hash),
      spaceId: String(row.space_id),
      memberId: String(row.member_id) as MemberId,
      name: String(row.name),
      emoji: String(row.emoji),
      createdAt: String(row.created_at),
    };
  }

  private mapSpaceRow(row: Record<string, unknown> | undefined): (SpaceRecord & { theme: ThemeId; updatedAt: string }) | null {
    if (!row) return null;
    const rawTheme = String(row.theme ?? DEFAULT_THEME);
    return {
      id: String(row.id),
      inviteCode: String(row.invite_code),
      mode: (row.mode === 'trouple' ? 'trouple' : 'couple') as RelationMode,
      startDate: String(row.start_date),
      createdAt: String(row.created_at),
      theme: isThemeId(rawTheme) ? rawTheme : DEFAULT_THEME,
      joinedMemberIds: JSON.parse(String(row.joined_member_ids_json)) as MemberId[],
      members: JSON.parse(String(row.members_json)) as Record<MemberId, Member>,
      inviteUsedBy: JSON.parse(String(row.invite_used_by_json || '[]')) as SpaceRecord['inviteUsedBy'],
      coupleStatus: row.couple_status_json
        ? (JSON.parse(String(row.couple_status_json)) as CoupleStatusState)
        : undefined,
      updatedAt: String(row.updated_at),
    };
  }

  findUserByEmail(email: string): StoredUserRecord | null {
    const row = this.db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email.trim());
    return this.mapUserRow(row);
  }

  findUserById(id: string): StoredUserRecord | null {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    return this.mapUserRow(row);
  }

  listAllUsers(): StoredUserRecord[] {
    const rows = this.db.prepare('SELECT * FROM users ORDER BY created_at DESC, email ASC').all();
    return rows.map((r) => this.mapUserRow(r)).filter((u): u is StoredUserRecord => u !== null);
  }

  createUser(user: StoredUserRecord): void {
    this.db
      .prepare(
        `INSERT INTO users (id, email, salt, password_hash, space_id, member_id, name, emoji, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        user.id,
        user.email.trim().toLowerCase(),
        user.salt,
        user.passwordHash,
        user.spaceId,
        user.memberId,
        user.name,
        user.emoji,
        user.createdAt,
      );
  }

  updateUserPassword(email: string, salt: string, passwordHash: string): void {
    this.db
      .prepare('UPDATE users SET salt = ?, password_hash = ? WHERE lower(email) = lower(?)')
      .run(salt, passwordHash, email.trim());
  }

  updateUserProfile(spaceId: string, memberId: MemberId, patch: { name?: string; emoji?: string; email?: string }): void {
    const existing = this.db
      .prepare('SELECT * FROM users WHERE space_id = ? AND member_id = ?')
      .get(spaceId, memberId);
    const user = this.mapUserRow(existing);
    if (!user) return;
    this.db
      .prepare('UPDATE users SET name = ?, emoji = ?, email = ? WHERE id = ?')
      .run(
        patch.name?.trim() || user.name,
        patch.emoji || user.emoji,
        patch.email?.trim().toLowerCase() || user.email,
        user.id,
      );
  }

  upsertResetToken(record: PasswordResetRecord): void {
    this.db
      .prepare(
        `INSERT INTO password_reset_tokens (email, code, expires_at, attempts)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at, attempts = excluded.attempts`,
      )
      .run(record.email.trim().toLowerCase(), record.code, record.expiresAt, record.attempts);
  }

  getResetToken(email: string): PasswordResetRecord | null {
    const row = this.db.prepare('SELECT * FROM password_reset_tokens WHERE lower(email) = lower(?)').get(email.trim());
    if (!row) return null;
    return {
      email: String(row.email),
      code: String(row.code),
      expiresAt: Number(row.expires_at),
      attempts: Number(row.attempts),
    };
  }

  deleteResetToken(email: string): void {
    this.db.prepare('DELETE FROM password_reset_tokens WHERE lower(email) = lower(?)').run(email.trim());
  }

  findSpaceById(spaceId: string): (SpaceRecord & { theme: ThemeId }) | null {
    const row = this.db.prepare('SELECT * FROM spaces WHERE id = ?').get(spaceId);
    const mapped = this.mapSpaceRow(row);
    if (!mapped) return null;
    const { updatedAt: _ignored, ...rest } = mapped;
    return rest;
  }

  findSpaceByInviteCode(code: string): (SpaceRecord & { theme: ThemeId }) | null {
    const row = this.db.prepare('SELECT * FROM spaces WHERE upper(invite_code) = upper(?)').get(code.trim());
    const mapped = this.mapSpaceRow(row);
    if (!mapped) return null;
    const { updatedAt: _ignored, ...rest } = mapped;
    return rest;
  }

  upsertSpace(space: SpaceRecord, theme?: ThemeId): void {
    const existing = this.findSpaceById(space.id);
    const resolvedTheme = theme ?? existing?.theme ?? DEFAULT_THEME;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO spaces (id, invite_code, mode, start_date, created_at, theme, joined_member_ids_json, members_json, invite_used_by_json, couple_status_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           invite_code = excluded.invite_code,
           mode = excluded.mode,
           start_date = excluded.start_date,
           theme = excluded.theme,
           joined_member_ids_json = excluded.joined_member_ids_json,
           members_json = excluded.members_json,
           invite_used_by_json = excluded.invite_used_by_json,
           couple_status_json = excluded.couple_status_json,
           updated_at = excluded.updated_at`,
      )
      .run(
        space.id,
        space.inviteCode.toUpperCase(),
        space.mode,
        space.startDate,
        space.createdAt,
        resolvedTheme,
        JSON.stringify(space.joinedMemberIds),
        JSON.stringify(space.members),
        JSON.stringify(space.inviteUsedBy ?? []),
        space.coupleStatus ? JSON.stringify(space.coupleStatus) : null,
        now,
      );
    this.invalidateSpaceCache(space.id);
  }

  updateSpaceTheme(spaceId: string, theme: ThemeId): void {
    this.db
      .prepare('UPDATE spaces SET theme = ?, updated_at = ? WHERE id = ?')
      .run(theme, new Date().toISOString(), spaceId);
    this.invalidateSpaceCache(spaceId);
  }

  updateSpaceCoupleStatus(spaceId: string, coupleStatus: CoupleStatusState): void {
    this.db
      .prepare('UPDATE spaces SET couple_status_json = ?, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(coupleStatus), new Date().toISOString(), spaceId);
    this.invalidateSpaceCache(spaceId);
  }

  getSnapshot(spaceId: string): SpaceSnapshotData | null {
    const cached = this.snapshotCache.get(spaceId);
    if (cached) return cached;

    const spaceWithTheme = this.findSpaceById(spaceId);
    if (!spaceWithTheme) return null;
    const { theme, ...space } = spaceWithTheme;
    const row = this.db.prepare('SELECT * FROM space_snapshots WHERE space_id = ?').get(spaceId);
    const snapshot: SpaceSnapshotData = !row
      ? {
          space,
          theme,
          moods: [],
          missions: [],
          events: [],
          customEventCategories: [],
          disputes: [],
          plannedEvents: [],
          quizQuestions: [],
          truthDareChallenges: [],
          offeredCoupons: [],
          updatedAt: new Date().toISOString(),
        }
      : {
          space,
          theme,
          moods: normalizeMoodList(JSON.parse(String(row.moods_json || '[]')) as MoodEntry[]),
          missions: JSON.parse(String(row.missions_json || '[]')) as Mission[],
          events: JSON.parse(String(row.events_json || '[]')) as StoryEvent[],
          customEventCategories: JSON.parse(String(row.custom_categories_json || '[]')) as CustomEventCategory[],
          disputes: JSON.parse(String(row.disputes_json || '[]')) as Dispute[],
          plannedEvents: JSON.parse(String(row.planned_events_json || '[]')) as PlannedEvent[],
          quizQuestions: JSON.parse(String(row.quiz_questions_json || '[]')) as QuizQuestion[],
          truthDareChallenges: JSON.parse(String(row.challenges_json || '[]')) as TruthDareChallenge[],
          offeredCoupons: JSON.parse(String(row.coupons_json || '[]')) as OfferedCoupon[],
          updatedAt: String(row.updated_at),
        };
    this.snapshotCache.set(spaceId, snapshot);
    return snapshot;
  }

  listAllSnapshots(): SpaceSnapshotData[] {
    const rows = this.db.prepare('SELECT id FROM spaces ORDER BY updated_at DESC').all();
    const out: SpaceSnapshotData[] = [];
    for (const row of rows) {
      const snap = this.getSnapshot(String(row.id));
      if (snap) out.push(snap);
    }
    return out;
  }

  getStorageStats(): StorageEngineStats {
    let dbSizeBytes = 0;
    if (!this.isMemory && fs.existsSync(this.dbPath)) {
      try {
        dbSizeBytes = fs.statSync(this.dbPath).size;
      } catch {
        dbSizeBytes = 0;
      }
    }
    const modeRow = this.db.prepare('PRAGMA journal_mode').get();
    const journalMode = modeRow ? String(Object.values(modeRow)[0] ?? 'memory').toUpperCase() : 'MEMORY';
    return {
      engine: this.isMemory ? 'SQLite (in-memory)' : 'SQLite 3 (node:sqlite)',
      journalMode,
      dbSizeBytes,
      cachedSnapshots: this.snapshotCache.size,
    };
  }

  saveSnapshotContent(
    spaceId: string,
    patch: Partial<Omit<SpaceSnapshotData, 'space' | 'theme' | 'updatedAt'>>,
  ): SpaceSnapshotData {
    const current = this.getSnapshot(spaceId);
    if (!current) throw new Error(`Espace introuvable (${spaceId})`);
    const now = new Date().toISOString();

    const nextMoods = patch.moods !== undefined ? normalizeMoodList(patch.moods) : current.moods;
    const nextMissions = patch.missions ?? current.missions;
    const nextEvents = patch.events ?? current.events;
    const nextCats = patch.customEventCategories ?? current.customEventCategories;
    const nextDisputes = patch.disputes ?? current.disputes;
    const nextPlanned = patch.plannedEvents ?? current.plannedEvents;
    const nextQuizzes = patch.quizQuestions ?? current.quizQuestions;
    const nextChallenges = patch.truthDareChallenges ?? current.truthDareChallenges;
    const nextCoupons = patch.offeredCoupons ?? current.offeredCoupons;

    this.db
      .prepare(
        `INSERT INTO space_snapshots (
           space_id, moods_json, missions_json, events_json, custom_categories_json,
           disputes_json, planned_events_json, quiz_questions_json, challenges_json, coupons_json, updated_at
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(space_id) DO UPDATE SET
           moods_json = excluded.moods_json,
           missions_json = excluded.missions_json,
           events_json = excluded.events_json,
           custom_categories_json = excluded.custom_categories_json,
           disputes_json = excluded.disputes_json,
           planned_events_json = excluded.planned_events_json,
           quiz_questions_json = excluded.quiz_questions_json,
           challenges_json = excluded.challenges_json,
           coupons_json = excluded.coupons_json,
           updated_at = excluded.updated_at`,
      )
      .run(
        spaceId,
        JSON.stringify(nextMoods),
        JSON.stringify(nextMissions),
        JSON.stringify(nextEvents),
        JSON.stringify(nextCats),
        JSON.stringify(nextDisputes),
        JSON.stringify(nextPlanned),
        JSON.stringify(nextQuizzes),
        JSON.stringify(nextChallenges),
        JSON.stringify(nextCoupons),
        now,
      );

    const nextSnapshot: SpaceSnapshotData = {
      ...current,
      moods: nextMoods,
      missions: nextMissions,
      events: nextEvents,
      customEventCategories: nextCats,
      disputes: nextDisputes,
      plannedEvents: nextPlanned,
      quizQuestions: nextQuizzes,
      truthDareChallenges: nextChallenges,
      offeredCoupons: nextCoupons,
      updatedAt: now,
    };
    this.snapshotCache.set(spaceId, nextSnapshot);
    return nextSnapshot;
  }
}
