import { createClient } from "@libsql/client";
import { activitySchema } from "../../src/lib/activity/schema.ts";

const env = process.env;
const url = env.SUSCO_ACTIVITY_DB_URL ?? env.TURSO_DATABASE_URL;
const authToken = env.SUSCO_ACTIVITY_DB_TOKEN ?? env.TURSO_AUTH_TOKEN;
if (!url) {
  throw new Error("Set SUSCO_ACTIVITY_DB_URL or TURSO_DATABASE_URL before applying the activity schema.");
}
const database = createClient({ url, authToken });
try {
  await database.executeMultiple(activitySchema);
  const { rows } = await database.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'activity_%' ORDER BY name",
  );
  console.log("SusCo activity schema is ready: " + rows.map((row) => row.name).join(", "));
} finally {
  database.close();
}
