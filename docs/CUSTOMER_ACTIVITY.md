# Customer activity

Account holders can open **Shopping activity** from My collection, or use **Log purchase** on a cosmetics product page. Account creation preserves the selected product. The saved collection at /tracker remains available on the device. Personal activity, purchase comparisons and public sharing settings use the account database.

## Local preview

Run npm ci and npm run dev, then open /account. Next.js development uses .susco-activity.db in the project folder and initializes it on first use. Use an explicit SUSCO_ACTIVITY_DB_URL=file:./.susco-activity.db for a local production build. Over HTTP on loopback, set SUSCO_ACTIVITY_LOCAL_HTTP=1 when starting the local production build.

## Shared deployment

Set SUSCO_ACTIVITY_DB_URL and SUSCO_ACTIVITY_DB_TOKEN to a Turso/libSQL database for the hosting environment. Run npm run activity:migrate once with the same variables to initialize the tables. Use separate databases or credentials for preview and production. Hosted sessions use secure cookies. The account page offers the device collection if durable storage is unconfigured. Set up verified emails and account recovery before a public signup rollout.

## Comparison and evidence

- The first purchase in a comparison group sets the baseline. The next distinct product in that group is compared with the user's preceding purchase. The log preserves the products, prices, evidence links and computed differences as snapshots.
- Prices come from the existing dated catalogue. For a comparable pack, scale the baseline to the new pack's amount. Matching pack units and price dates are required. Display increases as well as reductions, and leave unavailable quantities blank. These are estimates based on listed prices and exclude checkout discounts and fees.
- The catalogue adapter reads the existing product IDs and group IDs. Keep those IDs stable across refreshes, and alias any migrated IDs to the same canonical pack before changing an existing catalogue. Merchant links and images come from the same selected product record.
- A plastic difference requires measured primary plastic grams, matching measurement scope and a cited HTTPS source for both packs. The optional primaryPackaging field on a catalogue record carries that data. General product or brand packaging claims contribute to the site's evidence score separately.
- The leaderboard counts at most one switch in each group per week and resets Monday at midnight India time. Purchases are self-reported. Opt-in public profiles show display name, handle, weekly switch count and optional Instagram handle. Purchase history and prices stay private. A user can download a 1080 × 1920 PNG or use browser sharing on supported devices.
