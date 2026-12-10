# Customer activity

Use **Discover** for product scoring and **Activity** for your weekly overview, leaderboard and saved products. **Log purchase** on a cosmetics product page opens Activity with that product selected, and account creation preserves the selection. Older /tracker links open the Activity overview. The **Saved** view keeps the existing device-local collection. Personal activity, purchase comparisons and public sharing settings use the account database.

## Local preview

Run npm ci and npm run dev, then open /account. Next.js development uses .susco-activity.db in the project folder and initializes it on first use. Use an explicit SUSCO_ACTIVITY_DB_URL=file:./.susco-activity.db for a local production build. Over HTTP on loopback, set SUSCO_ACTIVITY_LOCAL_HTTP=1 when starting the local production build.

## Shared deployment

Accounts use **Turso** (hosted libSQL/SQLite), added through the Vercel Marketplace on the free Starter plan, region Mumbai (`bom1`):

| Turso database | Connected to Vercel environments |
| --- | --- |
| `susco-activity-prod` | Production |
| `susco-activity-dev` | Preview, Development |

The integration sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in each environment; the app reads them when `SUSCO_ACTIVITY_DB_URL` / `SUSCO_ACTIVITY_DB_TOKEN` are not set. Vercel functions run in `bom1` (see `vercel.json`) so each query stays in Mumbai. Manage both databases from the Vercel dashboard under Storage / Integrations → Turso.

Product data does not live in the database: the catalogue stays a versioned file (`src/lib/data/catalogue/catalogue.generated.json`) built into static pages. The database holds accounts, sessions, sign-in attempt counters and logged purchases.

To apply schema changes, pull an environment's variables to a file outside the repo and run the migration with them, then delete the file:

```bash
npx vercel env pull /tmp/susco-dev.env --environment=development --yes
node --env-file=/tmp/susco-dev.env --experimental-strip-types scripts/activity/migrate.mjs
rm /tmp/susco-dev.env
```

Hosted sessions use secure cookies. The account page offers the device collection if durable storage is unconfigured. Set up verified emails and account recovery before a public signup rollout.

## Comparison and evidence

- The first purchase in a comparison group sets the baseline. The next distinct product in that group is compared with the user's preceding purchase. The log preserves the products, prices, evidence links and computed differences as snapshots.
- Prices come from the existing dated catalogue. For a comparable pack, scale the baseline to the new pack's amount. Matching pack units and price dates are required. Display increases as well as reductions, and leave unavailable quantities blank. These are estimates based on listed prices and exclude checkout discounts and fees.
- The catalogue adapter reads the existing product IDs and group IDs. Keep those IDs stable across refreshes, and alias any migrated IDs to the same canonical pack before changing an existing catalogue. Merchant links and images come from the same selected product record.
- A plastic difference requires measured primary plastic grams, matching measurement scope and a cited HTTPS source for both packs. The optional primaryPackaging field on a catalogue record carries that data. General product or brand packaging claims contribute to the site's evidence score separately.
- The leaderboard counts at most one switch in each group per week and resets Monday at midnight India time. Purchases are self-reported. Opt-in public profiles show display name, handle, weekly switch count and optional Instagram handle. Purchase history and prices stay private. A user can download a 1080 × 1920 PNG or use browser sharing on supported devices.
