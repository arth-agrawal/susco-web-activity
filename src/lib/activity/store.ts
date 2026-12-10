import "server-only";
import { randomUUID } from "node:crypto";
import type { InArgs, Row } from "@libsql/client";
import { activityDb } from "./database";
import { findCatalogItem } from "./catalog";
import { calculateEstimate, startOfIndiaWeek, type Activity, type CatalogItem } from "./model";

export type Account = {
  id: string; handle: string; display_name: string; instagram: string;
  is_public: number; on_leaderboard: number;
};

export type Leader = { handle: string; display_name: string; swaps: number; rank: number };
type Stats = { purchases: number; swaps: number; price: number | null; plastic: number | null };
type LogRow = {
  id: string; product_json: string; baseline_json: string | null;
  price_delta: number | null; plastic_delta: number | null; created_at: number;
};

const accountFields = "u.id, u.handle, u.display_name, u.instagram, u.is_public, u.on_leaderboard";

async function query(sql: string, args: InArgs = []) {
  return (await activityDb()).execute({ sql, args });
}

function typed<T>(result: Row | undefined) {
  return result ? ({ ...result } as T) : undefined;
}

export async function findCredentials(email: string) {
  const { rows } = await query("SELECT id, password_hash FROM activity_users WHERE email = ?", [email]);
  return typed<{ id: string; password_hash: string }>(rows[0]);
}

export async function createAccount(email: string, handle: string, displayName: string, passwordHash: string) {
  const id = randomUUID();
  const result = await query(
    "INSERT INTO activity_users (id,email,handle,display_name,password_hash,joined_at) VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING",
    [id, email, handle, displayName, passwordHash, Date.now()],
  );
  return result.rowsAffected ? id : null;
}

export async function findPublicAccount(handle: string) {
  const { rows } = await query(`SELECT ${accountFields} FROM activity_users u WHERE handle = ? AND is_public = 1`, [handle]);
  return typed<Account>(rows[0]);
}

export async function savePreferences(accountId: string, name: string, instagram: string, visible: boolean, leaderboard: boolean) {
  await query(
    "UPDATE activity_users SET display_name = ?, instagram = ?, is_public = ?, on_leaderboard = ? WHERE id = ?",
    [name, instagram, Number(visible), Number(visible && leaderboard), accountId],
  );
}

export async function createSession(userId: string, tokenHash: string, expiresAt: number, priorToken?: string) {
  const db = await activityDb();
  await db.batch([
    { sql: "DELETE FROM activity_sessions WHERE expires_at <= ? OR token_hash = ?", args: [Date.now(), priorToken ?? ""] },
    { sql: "INSERT INTO activity_sessions (token_hash, user_id, expires_at) VALUES (?,?,?)", args: [tokenHash, userId, expiresAt] },
  ], "write");
}

export async function removeSession(tokenHash: string) {
  await query("DELETE FROM activity_sessions WHERE token_hash = ?", [tokenHash]);
}

export async function sessionAccount(tokenHash: string) {
  const { rows } = await query(`
    SELECT ${accountFields}
    FROM activity_users u JOIN activity_sessions s ON s.user_id = u.id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `, [tokenHash, Date.now()]);
  return typed<Account>(rows[0]);
}

export async function allowAuthAttempt(key: string) {
  const now = Date.now();
  const db = await activityDb();
  const increment = (attemptKey: string) => ({
    sql: `
      INSERT INTO activity_auth_attempts (attempt_key,attempts,expires_at) VALUES (?,1,?)
      ON CONFLICT(attempt_key) DO UPDATE SET attempts = attempts + 1 RETURNING attempts
    `, args: [attemptKey, now + 10 * 60_000],
  });
  const [, email, overall] = await db.batch([
    { sql: "DELETE FROM activity_auth_attempts WHERE expires_at <= ?", args: [now] },
    increment(key), increment("global"),
  ], "write");
  return Number(email.rows[0]?.attempts) <= 8 && Number(overall.rows[0]?.attempts) <= 40;
}

function toActivity(row: LogRow): Activity {
  return {
    id: row.id, product: JSON.parse(row.product_json),
    baseline: row.baseline_json ? JSON.parse(row.baseline_json) : null,
    estimate: { priceDifferencePaise: row.price_delta, plasticDifferenceGrams: row.plastic_delta },
    createdAt: row.created_at,
  };
}

export async function recordPurchase(accountId: string, item: CatalogItem, requestId: string) {
  const db = await activityDb();
  const tx = await db.transaction("write");
  try {
    const duplicate = await tx.execute({
      sql: "SELECT id FROM activity_purchases WHERE user_id = ? AND request_id = ?",
      args: [accountId, requestId],
    });
    if (!duplicate.rows.length) {
      const { rows } = await tx.execute({ sql: `
        SELECT product_json FROM activity_purchases WHERE user_id = ? AND group_id = ? AND removed_at IS NULL
        ORDER BY created_at DESC, rowid DESC LIMIT 1
      `, args: [accountId, item.groupId] });
      const previous = rows[0] ? JSON.parse(String(rows[0].product_json)) as CatalogItem : null;
      // Use current values for both items only when the previous product is still in this group.
      const currentPrevious = previous && findCatalogItem(previous.id);
      const baseline = previous && previous.id !== item.id
        ? (currentPrevious && currentPrevious.groupId === item.groupId ? currentPrevious : previous) : null;
      const estimate = calculateEstimate(item, baseline);
      await tx.execute({ sql: `
        INSERT INTO activity_purchases (id,user_id,request_id,group_id,product_id,product_json,baseline_json,price_delta,plastic_delta,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)
      `,
      args: [randomUUID(), accountId, requestId, item.groupId, item.id, JSON.stringify(item),
        baseline ? JSON.stringify(baseline) : null, estimate.priceDifferencePaise, estimate.plasticDifferenceGrams, Date.now()] });
    }
    await tx.commit();
  } finally {
    tx.close();
  }
}

export async function readHistory(accountId: string) {
  const { rows } = await query(`
    SELECT id, product_json, baseline_json, price_delta, plastic_delta, created_at FROM activity_purchases
    WHERE user_id = ? AND removed_at IS NULL ORDER BY created_at DESC, rowid DESC LIMIT 30
  `, [accountId]);
  return rows.map((row) => toActivity(typed<LogRow>(row)!));
}

export async function readMostRecentByGroup(accountId: string) {
  const { rows } = await query(`
    SELECT product_json FROM (
      SELECT product_json, ROW_NUMBER() OVER (PARTITION BY group_id ORDER BY created_at DESC, rowid DESC) AS position
      FROM activity_purchases WHERE user_id = ? AND removed_at IS NULL
    ) WHERE position = 1
  `, [accountId]);
  return rows.map((row) => {
    const previous = JSON.parse(String(row.product_json)) as CatalogItem;
    const current = findCatalogItem(previous.id);
    return current?.groupId === previous.groupId ? current : previous;
  });
}

export async function undoMostRecent(accountId: string, activityId: string) {
  await query(`
    UPDATE activity_purchases SET removed_at = ? WHERE user_id = ? AND id = ? AND id = (
      SELECT id FROM activity_purchases WHERE user_id = ? AND removed_at IS NULL
      ORDER BY created_at DESC, rowid DESC LIMIT 1
    )
  `, [Date.now(), accountId, activityId, accountId]);
}

export async function readStats(accountId: string, start = 0) {
  const { rows } = await query(`
    SELECT COUNT(*) AS purchases, COUNT(DISTINCT CASE WHEN baseline_json IS NOT NULL THEN group_id END) AS swaps,
      SUM(price_delta) AS price, ROUND(SUM(plastic_delta),1) AS plastic
    FROM activity_purchases WHERE user_id = ? AND created_at >= ? AND removed_at IS NULL
  `, [accountId, start]);
  return typed<Stats>(rows[0])!;
}

export async function readWeek(accountId: string, includeDays = false) {
  const now = Date.now();
  const start = startOfIndiaWeek(now);
  const [stats, daily] = await Promise.all([
    readStats(accountId, start),
    includeDays ? query(`
      SELECT CAST((created_at - ?) / 86400000 AS INTEGER) AS day, COUNT(*) AS total
      FROM activity_purchases
      WHERE user_id = ? AND created_at >= ? AND created_at < ? AND removed_at IS NULL
      GROUP BY day
    `, [start, accountId, start, start + 7 * 86_400_000]) : null,
  ]);
  const days = Array<number>(7).fill(0);
  daily?.rows.forEach((row) => { days[Number(row.day)] = Number(row.total); });
  return { now, start, stats, days };
}

export async function readLeaderboard(now: number, handle: string) {
  const { rows } = await query(`
    WITH weekly AS (
      SELECT u.handle, u.display_name, COUNT(DISTINCT p.group_id) AS swaps
      FROM activity_users u JOIN activity_purchases p ON p.user_id = u.id
      WHERE u.is_public = 1 AND u.on_leaderboard = 1 AND p.created_at >= ?
        AND p.baseline_json IS NOT NULL AND p.removed_at IS NULL
      GROUP BY u.id
    ), ranked AS (
      SELECT *, DENSE_RANK() OVER (ORDER BY swaps DESC) AS rank,
        ROW_NUMBER() OVER (ORDER BY swaps DESC, handle) AS position FROM weekly
    )
    SELECT handle, display_name, swaps, rank FROM ranked
    WHERE position <= 12 OR handle = ? ORDER BY rank, handle
  `, [startOfIndiaWeek(now), handle]);
  return rows.map((row) => typed<Leader>(row)!);
}
