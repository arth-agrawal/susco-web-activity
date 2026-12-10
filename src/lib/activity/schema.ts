export const activitySchema = String.raw`
  CREATE TABLE IF NOT EXISTS activity_users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, handle TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL, password_hash TEXT NOT NULL,
    instagram TEXT NOT NULL DEFAULT '', is_public INTEGER NOT NULL DEFAULT 0,
    on_leaderboard INTEGER NOT NULL DEFAULT 0, joined_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity_sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES activity_users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity_auth_attempts (
    attempt_key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity_purchases (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES activity_users(id) ON DELETE CASCADE,
    request_id TEXT NOT NULL, group_id TEXT NOT NULL, product_id TEXT NOT NULL,
    product_json TEXT NOT NULL, baseline_json TEXT, price_delta INTEGER, plastic_delta REAL,
    created_at INTEGER NOT NULL, removed_at INTEGER, UNIQUE(user_id, request_id)
  );
  CREATE INDEX IF NOT EXISTS activity_purchases_recent ON activity_purchases(user_id, group_id, created_at DESC) WHERE removed_at IS NULL;
  CREATE INDEX IF NOT EXISTS activity_purchases_weekly ON activity_purchases(created_at, user_id, group_id) WHERE removed_at IS NULL;
`;
