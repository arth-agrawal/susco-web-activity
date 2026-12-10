import "server-only";
import { createClient, type Client } from "@libsql/client";
import { activitySchema } from "./schema";

const configuredUrl = process.env.SUSCO_ACTIVITY_DB_URL;
const token = process.env.SUSCO_ACTIVITY_DB_TOKEN;
const isWorker = globalThis.navigator?.userAgent === "Cloudflare-Workers";
const hosted = isWorker || Boolean(process.env.VERCEL);
const url = configuredUrl ?? (!hosted && process.env.NODE_ENV === "development" ? "file:./.susco-activity.db" : undefined);
const local = Boolean(url?.startsWith("file:"));
export const activityEnabled = Boolean(url && (local ? !hosted : /^(libsql|https):\/\//.test(url) && token));

let localConnection: Promise<Client> | undefined;

export async function activityDb() {
  if (!activityEnabled || !url) throw new Error("SusCo activity database is not configured");
  if (!local) {
    return createClient({ url: url.replace(/^libsql:/, "https:"), authToken: token });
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
