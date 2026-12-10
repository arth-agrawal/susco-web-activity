import "server-only";
import { createClient, type Client } from "@libsql/client";
import { activitySchema } from "./schema";

// SUSCO_ACTIVITY_* wins when set; otherwise use the Turso database that the
// Vercel Marketplace integration connects (TURSO_DATABASE_URL / TURSO_AUTH_TOKEN).
const configuredUrl = process.env.SUSCO_ACTIVITY_DB_URL ?? process.env.TURSO_DATABASE_URL;
const token = process.env.SUSCO_ACTIVITY_DB_TOKEN ?? process.env.TURSO_AUTH_TOKEN;
const isWorker = globalThis.navigator?.userAgent === "Cloudflare-Workers";
const hosted = isWorker || Boolean(process.env.VERCEL);
const url = configuredUrl ?? (!hosted && process.env.NODE_ENV === "development" ? "file:./.susco-activity.db" : undefined);
const local = Boolean(url?.startsWith("file:"));
export const activityEnabled = Boolean(url && (local ? !hosted : /^(libsql|https):\/\//.test(url) && token));

let localConnection: Promise<Client> | undefined;
let remoteConnection: Client | undefined;

export async function activityDb() {
  if (!activityEnabled || !url) throw new Error("SusCo activity database is not configured");
  if (!local) {
    // One HTTP client per server instance, so warm requests reuse its connections.
    remoteConnection ??= createClient({ url: url.replace(/^libsql:/, "https:"), authToken: token });
    return remoteConnection;
  }
  localConnection ??= (async () => {
    const db = createClient({ url });
    await db.executeMultiple(activitySchema);
    return db;
  })().catch((error) => {
    localConnection = undefined;
    throw error;
  });
  return localConnection;
}
