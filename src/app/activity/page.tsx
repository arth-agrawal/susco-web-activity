import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Activity as ActivityIcon, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { currentAccount } from "@/lib/activity/session";
import { readHistory, readMostRecentByGroup, readStats, readWeek } from "@/lib/activity/store";
import { displayMoney, displayPack, indiaTime, type Activity } from "@/lib/activity/model";
import { findCatalogItem } from "@/lib/activity/catalog";
import { PurchaseForm } from "@/components/activity/purchase-form";
import { ShareStory } from "@/components/activity/share-story";
import { removeLatest } from "./actions";

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: indiaTime });
const weekDayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: indiaTime });
const dayMs = 86_400_000;
export const metadata = { title: "Shopping activity", robots: { index: false } };

function PriceText({ price }: { price: number | null }) {
  if (price === null) return <span>Awaiting comparison</span>;
  if (price === 0) return <span>Even at listed prices</span>;
  return <span>{displayMoney(price)} {price > 0 ? "less" : "more"}</span>;
}

function TimelineEntry({ entry, newest }: { entry: Activity; newest: boolean }) {
  const price = entry.estimate.priceDifferencePaise;
  const plastic = entry.estimate.plasticDifferenceGrams;
  const piece = (item: Activity["product"]) => [item.brand, displayPack(item.pack), item.variant].filter(Boolean).join(" · ");
  return (
    <article className="border-t border-stone-200 py-5 first:border-t-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <small className="font-semibold text-emerald-900">{entry.baseline ? "Routine switch" : "Purchase logged"} · {entry.product.group}</small>
        <time className="text-sm text-stone-500" dateTime={new Date(entry.createdAt).toISOString()}>{dateFormat.format(entry.createdAt)}</time>
      </div>
      <a href={entry.product.productUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-baseline gap-2 text-lg font-semibold hover:text-emerald-800">
        {entry.product.title}<ArrowUpRight size={16} className="shrink-0" />
      </a>
      <p className="text-sm text-stone-600">{piece(entry.product)}</p>
      {entry.baseline && (
        <div className="activity-selected mt-3 text-sm">
          <p>Compared with your last purchase in this group</p>
          <a href={entry.baseline.productUrl} target="_blank" rel="noreferrer" className="font-semibold underline decoration-emerald-800/30 underline-offset-2">{entry.baseline.title}</a>
          <p className="mt-2"><PriceText price={price} />{price !== null && " for the same quantity at listed prices."}</p>
          {price !== null && <p className="mt-1 text-xs text-stone-600">Price snapshot · {dateFormat.format(new Date(entry.product.priceDate + "T00:00:00Z"))}</p>}
          {plastic !== null && <p>{Math.abs(plastic)} g {plastic >= 0 ? "less" : "more"} primary plastic packaging for the same quantity. <a className="underline" href={entry.product.packaging?.sourceUrl}>New pack</a> · <a className="underline" href={entry.baseline.packaging?.sourceUrl}>Previous pack</a></p>}
        </div>
      )}
      {newest && <form action={removeLatest} className="mt-3"><input type="hidden" name="activity" value={entry.id} /><button type="submit" className="text-sm font-medium text-stone-600 underline underline-offset-2">Undo latest log</button></form>}
    </article>
  );
}

function WeeklyRhythm({ days, start, now }: { days: number[]; start: number; now: number }) {
  return (
    <div className="activity-rhythm" aria-label="Purchases logged by day">
      <ol>
        {days.map((count, i) => {
          const date = start + i * dayMs;
          const day = weekDayFormat.format(date);
          return (
            <li key={day} data-logged={count > 0} data-today={date <= now && now < date + dayMs}>
              <span aria-hidden="true">{day.slice(0, 3)}</span>
              <strong aria-hidden="true">{count || "–"}</strong>
              <span className="sr-only">{day}, {count} {count === 1 ? "purchase" : "purchases"} logged</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ product?: string; log?: string }> }) {
  const account = await currentAccount();
  const { product, log } = await searchParams;
  const initialItem = typeof product === "string" ? findCatalogItem(product) : undefined;
  if (!account) return (
    <section className="activity-hero">
      <ActivityIcon size={36} className="text-[#e7fa95]" />
      <h1 className="activity-heading max-w-2xl">Your shopping activity</h1>
      <p className="activity-copy max-w-lg text-lg text-[#e2e9ce]">Log what you buy, see how each switch compares, and share your weekly progress.</p>
      <Link href={initialItem ? "/account?product=" + encodeURIComponent(initialItem.id) : "/account"} className="activity-button lime mt-5">Sign in or create an account <ArrowRight size={18} /></Link>
    </section>
  );
  const logging = Boolean(initialItem || log === "1");
  const [{ now, start: week, stats, days }, lifetime, history, previous] = await Promise.all([
    readWeek(account.id, true), readStats(account.id), readHistory(account.id),
    logging ? readMostRecentByGroup(account.id) : [],
  ]);

  return (
    <>
      <section className="activity-hero">
        <div className="activity-hero-top">
          <div>
            <p className="activity-period">Week of {dateFormat.format(week)}</p>
            <h1 className="activity-heading break-words">{account.display_name}&apos;s activity</h1>
          </div>
          {!logging && <Link href="/activity?log=1#log" className="activity-button lime"><Plus size={18} /> Log a purchase</Link>}
        </div>
        <WeeklyRhythm days={days} start={week} now={now} />
        <div className="activity-metrics activity-overview-metrics">
          <div><small>Routine switches</small><strong>{stats.swaps}</strong><p>{stats.purchases} purchases logged this week</p></div>
          <div><small>Estimated price difference</small><strong><PriceText price={stats.price} /></strong><p>All time · <PriceText price={lifetime.price} /> at listed prices</p></div>
          {stats.plastic !== null && <div><small>Primary plastic packaging</small><strong>{Math.abs(stats.plastic)} g {stats.plastic >= 0 ? "less" : "more"}</strong><p>Compared using measured pack data</p></div>}
        </div>
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-6">
          {logging && <PurchaseForm key={initialItem?.id ?? "search"} previous={previous} initialItem={initialItem} nonce={randomUUID()} />}
          <section className="activity-card scroll-mt-24" id="activity">
            <h2 className="activity-title">Recent activity</h2>
            <p className="mt-1 text-sm text-stone-600">Your purchase details are private.</p>
            {history.length ? <div className="mt-3">{history.map((entry, index) => <TimelineEntry entry={entry} key={entry.id} newest={index === 0} />)}</div>
              : <p className="activity-selected mt-5 text-sm">Your first log sets the starting point for your next switch.</p>}
          </section>
        </div>
        <aside className="grid min-w-0 gap-6">
          <section className="activity-card">
            <h2 className="activity-title">Share your week</h2>
            <div className="activity-mini-story my-4">
              <span>{dateFormat.format(week)}</span>
              <strong>{stats.swaps} routine {stats.swaps === 1 ? "switch" : "switches"}</strong>
              <span>@{account.handle} · SusCo</span>
            </div>
            <ShareStory name={"@" + account.handle}
              title={stats.swaps + " routine " + (stats.swaps === 1 ? "switch" : "switches")}
              detail={"My shopping activity · Week of " + dateFormat.format(week)}
              footnote="Self-reported product switches on SusCo."
              publicPath={account.is_public ? "/u/" + account.handle : undefined} />
          </section>
        </aside>
      </div>
    </>
  );
}
