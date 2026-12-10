"use client";

import { useActionState, useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Search } from "lucide-react";
import { logPurchase } from "@/app/activity/actions";
import { calculateEstimate, displayMoney, displayPack, type CatalogItem } from "@/lib/activity/model";

export function PurchaseForm({ previous, initialItem, nonce }: { previous: CatalogItem[]; initialItem?: CatalogItem; nonce: string }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(initialItem);
  const [result, setResult] = useState<{ query: string; products: CatalogItem[]; error?: boolean }>();
  const [state, action, pending] = useActionState(logPurchase, {});
  const term = query.trim();
  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/activity/catalogue?q=" + encodeURIComponent(term), { signal: controller.signal });
        if (!response.ok) throw new Error("Catalogue unavailable");
        const { products } = await response.json() as { products: CatalogItem[] };
        if (!controller.signal.aborted) setResult({ query: term, products });
      } catch {
        if (!controller.signal.aborted) setResult({ query: term, products: [], error: true });
      }
    }, 150);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [term]);
  const matching = result?.query === term ? result : undefined;
  const baseline = selected ? previous.find((item) => item.groupId === selected.groupId && item.id !== selected.id) : undefined;
  const price = selected ? calculateEstimate(selected, baseline ?? null).priceDifferencePaise : null;

  return (
    <section id="log" className="activity-card scroll-mt-24">
      <h2 className="activity-title">Log a purchase</h2>
      <p className="mt-1 text-sm text-stone-600">Find the product and pack you bought.</p>
      <form action={action} className="mt-4 grid gap-3">
        <input type="hidden" name="product" value={selected?.id ?? ""} />
        <input type="hidden" name="request" value={nonce} />
        <label htmlFor="activity-search" className="sr-only">Search the cosmetics catalogue</label>
        <div className="relative">
          <Search size={17} className="absolute left-3 top-3.5 text-stone-500" />
          <input id="activity-search" className="pl-9!" value={query} onChange={(event) => { setQuery(event.target.value); setSelected(undefined); }}
            placeholder="Search by brand, product, or pack" autoComplete="off" maxLength={100} />
        </div>
        {!selected && term.length >= 2 && <div className="activity-results" aria-busy={!matching}>
          {matching?.products.length ? matching.products.map((item) => (
            <button key={item.id} type="button" onClick={() => { setSelected(item); setQuery(""); }}>
              <strong>{item.brand} · {item.title}</strong>
              <span>{[item.group, displayPack(item.pack), item.variant].filter(Boolean).join(" · ")}</span>
            </button>
          )) : <p role="status" className="p-3 text-sm text-stone-600">{!matching ? "Searching…" : matching.error
            ? "Catalogue search is unavailable. Try again in a moment." : "No matches. Try the brand name or a shorter search."}</p>}
        </div>}
        {selected && <div className="activity-selected">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <Image src={selected.imageUrl} unoptimized alt="" width={56} height={56} className="size-14 shrink-0 rounded-md bg-white object-contain" />
              <div className="min-w-0"><strong className="break-words">{selected.title}</strong><p className="text-sm text-stone-600">{[selected.brand, displayPack(selected.pack), selected.variant].filter(Boolean).join(" · ")}</p></div>
            </div>
            <a href={selected.productUrl} target="_blank" rel="noreferrer" className="activity-back">Listing <ArrowUpRight size={14} /></a>
          </div>
          <p className="mt-2 text-sm">
            {baseline ? <>Compared with your last {selected.group.toLowerCase()}<br /><strong>{baseline.title}</strong>
              {price !== null && <><br />{price === 0 ? "Same estimated price" : displayMoney(price) + (price > 0 ? " less" : " more")} for the same quantity at listed prices.</>}
            </> : previous.some((item) => item.id === selected.id) ? "This repeats the last product you logged in this group." : "This starts your purchase history for this group."}
          </p>
        </div>}
        {selected && <label className="activity-toggle"><input type="checkbox" name="confirm" required /><span>I bought this product</span></label>}
        {state.error && <p className="activity-error" role="alert">{state.error}</p>}
        <button type="submit" className="activity-button justify-self-start" disabled={!selected || pending}>{pending ? "Saving…" : "Log purchase"}</button>
      </form>
    </section>
  );
}
