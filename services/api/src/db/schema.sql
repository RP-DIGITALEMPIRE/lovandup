-- Schéma relationnel unifié lov&Up (SQLite local / portable 1:1 PostgreSQL production)

CREATE TABLE IF NOT EXISTS spaces (
  id TEXT PRIMARY KEY,
  invite_code TEXT NOT NULL UNIQUE,
  mode TEXT NOT NULL DEFAULT 'couple',
  start_date TEXT NOT NULL,
  created_at TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'editorial',
  joined_member_ids_json TEXT NOT NULL,
  members_json TEXT NOT NULL,
  invite_used_by_json TEXT NOT NULL DEFAULT '[]',
  couple_status_json TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  space_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS space_snapshots (
  space_id TEXT PRIMARY KEY,
  moods_json TEXT NOT NULL DEFAULT '[]',
  missions_json TEXT NOT NULL DEFAULT '[]',
  events_json TEXT NOT NULL DEFAULT '[]',
  custom_categories_json TEXT NOT NULL DEFAULT '[]',
  disputes_json TEXT NOT NULL DEFAULT '[]',
  planned_events_json TEXT NOT NULL DEFAULT '[]',
  quiz_questions_json TEXT NOT NULL DEFAULT '[]',
  challenges_json TEXT NOT NULL DEFAULT '[]',
  coupons_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  email TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_users_space_id ON users(space_id);
CREATE INDEX IF NOT EXISTS idx_spaces_invite_code ON spaces(invite_code);
