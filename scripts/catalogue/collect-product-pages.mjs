#!/usr/bin/env node
// Visits each catalogue product page and records what the brand states about
// that exact product: its ingredient list, any pack-level packaging statement,
// and self-declared claims. Output: data/catalogue/product-pages.json.
//
//   node scripts/catalogue/collect-product-pages.mjs [--cache DIR] [--delay MS] [--only C001-1,C002-3]
//
// Polite by default: one request at a time, alternating between stores,
// 5 s apart, with a 5-minute pause whenever a store answers 429.
// With --cache, raw HTML is kept (gzipped) so extraction can be re-run offline.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { readWorkbook } from "./read-workbook.mjs";
import {
  extractIngredients,
  extractPackaging,
  extractSelfClaims,
  isNotFoundPage,
  visibleText,
} from "./extract.mjs";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1]?.startsWith("--") ? true : all[i + 1] ?? true]);
    return acc;
  }, []),
);
const OUT = new URL("../../data/catalogue/product-pages.json", import.meta.url).pathname;
const cacheDir = typeof args.cache === "string" ? args.cache : null;
const delay = Number(args.delay ?? 5000);
const offline = Boolean(args.offline); // extract from cache only, no network
const only = typeof args.only === "string" ? new Set(args.only.split(",")) : null;
const UA = "Mozilla/5.0 (compatible; SusCoCatalogueCheck/1.0; +https://susco-web-xi.vercel.app/about)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);

const previous = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { pages: {} };
const pages = previous.pages;

const { catalogue } = readWorkbook();
// Interleave stores so no single store sees back-to-back requests.
const byHost = new Map();
for (const row of catalogue) {
  if (only && !only.has(row["Listing ID"])) continue;
  const host = new URL(row["Product URL"]).hostname;
  if (!byHost.has(host)) byHost.set(host, []);
  byHost.get(host).push(row);
}
const queues = [...byHost.values()];
const order = [];
for (let i = 0; queues.some((q) => i < q.length); i++)
  for (const q of queues) if (q[i]) order.push(q[i]);

function cachePath(id) {
  return cacheDir ? path.join(cacheDir, `${id}.html.gz`) : null;
}

async function getHtml(row) {
  const id = row["Listing ID"];
  const cached = cachePath(id);
  if (cached && fs.existsSync(cached))
    return { status: 200, html: zlib.gunzipSync(fs.readFileSync(cached)).toString("utf8"), finalUrl: null, fromCache: true };
  if (offline) return null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(row["Product URL"], {
        headers: { "user-agent": UA, accept: "text/html" },
        redirect: "follow",
        signal: AbortSignal.timeout(45000),
      });
      if (res.status === 429 || res.status === 430 || res.status === 503) {
        console.warn(`  ${res.status} from ${new URL(row["Product URL"]).hostname}; pausing 5 min`);
        await sleep(300000);
        continue;
      }
      const html = await res.text();
      if (cached && res.ok) fs.writeFileSync(cached, zlib.gzipSync(html));
      return { status: res.status, html, finalUrl: res.url };
    } catch (err) {
      console.warn(`  ${id}: ${err.message}`);
      await sleep(10000);
    }
  }
  return { status: "failed", html: "", finalUrl: null };
}

if (cacheDir) fs.mkdirSync(cacheDir, { recursive: true });
let done = 0;
for (const row of order) {
  const id = row["Listing ID"];
  const result = await getHtml(row);
  if (!result) continue;
  const text = visibleText(result.html);
  const notFound = result.status === 404 || isNotFoundPage(text);
  pages[id] = {
    url: row["Product URL"],
    finalUrl: result.finalUrl ?? pages[id]?.finalUrl ?? null,
    httpStatus: result.status,
    checkedAt: result.fromCache ? pages[id]?.checkedAt ?? today : today,
    notFound,
    textLength: text.length,
    ingredients: notFound ? null : extractIngredients(text),
    packaging: notFound ? [] : extractPackaging(text),
    selfClaims: notFound ? [] : extractSelfClaims(text),
  };
  done++;
  if (done % 10 === 0 || !result.fromCache)
    console.log(`${done}/${order.length} ${id} ${result.status}${notFound ? " not-found" : ""} ingredients=${pages[id].ingredients?.length ?? 0}`);
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: today, pages }, null, 1));
  if (!result.fromCache) await sleep(delay);
}
console.log(`Wrote ${Object.keys(pages).length} pages to ${path.relative(process.cwd(), OUT)}`);
