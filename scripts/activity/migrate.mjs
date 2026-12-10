import { createClient } from "@libsql/client";
import { activitySchema } from "../../src/lib/activity/schema.ts";

const { SUSCO_ACTIVITY_DB_URL: url, SUSCO_ACTIVITY_DB_TOKEN: authToken } = process.env;
if (!url) {
  throw new Error("Set SUSCO_ACTIVITY_DB_URL before applying the activity schema.");
}
const database = createClient({ url, authToken });
try {
  await database.executeMultiple(activitySchema);
  console.log("SusCo activity schema is ready.");
} finally {
  database.close();
}
