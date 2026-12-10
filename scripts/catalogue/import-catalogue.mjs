#!/usr/bin/env node
// Builds src/lib/data/catalogue/catalogue.generated.json from:
//   - data/catalogue/SusCo_Cosmetics_Catalogue_India.xlsx  (Catalogue + Scoring input sheets)
//   - data/catalogue/product-pages.json                     (from collect-product-pages.mjs)
//
//   node scripts/catalogue/import-catalogue.mjs
//
// Scores are not computed here. The app derives them from this evidence with
// src/lib/scoring/evidence-method.ts, so the method lives in one place.
// A reviewer's score in the "Scoring input" sheet overrides the derived one.
import fs from "node:fs";
import path from "node:path";
import { readWorkbook } from "./read-workbook.mjs";

const root = new URL("../../", import.meta.url).pathname;
const PAGES = path.join(root, "data/catalogue/product-pages.json");
const OUT = path.join(root, "src/lib/data/catalogue/catalogue.generated.json");

const { catalogue, scoring } = readWorkbook();
const pages = fs.existsSync(PAGES) ? JSON.parse(fs.readFileSync(PAGES, "utf8")).pages : {};

const slugify = (value) =>
  value
    .replace(/[™®©]/g, "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

// Packaging lines that repeat on most of a brand's pages are site furniture
// (footers, badges), not statements about the product on that page.
const lineCounts = new Map();
const pagesPerBrand = new Map();
for (const row of catalogue) {
  const page = pages[row["Listing ID"]];
  if (!page || page.notFound) continue;
  pagesPerBrand.set(row.Brand, (pagesPerBrand.get(row.Brand) ?? 0) + 1);
  for (const p of page.packaging ?? []) {
    const key = `${row.Brand}\u0000${p.line}`;
    lineCounts.set(key, (lineCounts.get(key) ?? 0) + 1);
  }
}
const isBoilerplate = (brand, line) => {
  const total = pagesPerBrand.get(brand) ?? 0;
  return total >= 4 && (lineCounts.get(`${brand}\u0000${line}`) ?? 0) / total >= 0.4;
};

const REVIEW_FIELDS = {
  packaging_circularity: ["Packaging score", "Packaging evidence URL or note"],
  ingredients_sourcing: ["Ingredients and sourcing score", "Ingredients and sourcing evidence"],
  manufacturing_impact: ["Manufacturing score", "Manufacturing evidence"],
  ethics_claims: ["Ethics and claims score", "Ethics and claims evidence"],
};
const levelFrom = (text) => {
  const t = String(text ?? "").toLowerCase();
  if (t.includes("independent")) return "independent";
  if (t.includes("official")) return "official";
  if (t.includes("retailer")) return "retailer";
  return null;
};
const reviews = new Map();
for (const row of scoring) {
  const metrics = {};
  for (const [metric, [scoreField, evidenceField]] of Object.entries(REVIEW_FIELDS)) {
    const score = row[scoreField];
    if (score === null || score === undefined || score === "") continue;
    const n = Number(score);
    if (!Number.isInteger(n) || n < 0 || n > 4) {
      console.warn(`Ignoring ${row["Listing ID"]} ${scoreField}=${score}: scores must be whole numbers 0–4`);
      continue;
    }
    metrics[metric] = { score: n, evidence: row[evidenceField] ? String(row[evidenceField]) : null };
  }
  if (Object.keys(metrics).length || row["Reviewer notes"])
    reviews.set(row["Listing ID"], {
      metrics,
      level: levelFrom(row["Evidence level"]),
      notes: row["Reviewer notes"] ? String(row["Reviewer notes"]) : null,
    });
}

const usedSlugs = new Set();
const products = catalogue.map((row) => {
  const id = row["Listing ID"];
  // Drop the variant when the listing title already states it ("Face Wash 50 ml" + "50 ml").
  const rawVariant = row["Pack or variant"] || null;
  const variant =
    rawVariant && slugify(row["Exact listing title"]).includes(slugify(rawVariant)) ? null : rawVariant;
  const brandSlug = slugify(row.Brand);
  const titleSlug = slugify(row["Exact listing title"]);
  // Many titles already start with the brand ("Lakmē Blush & Glow…"); don't repeat it.
  const base = titleSlug === brandSlug || titleSlug.startsWith(`${brandSlug}-`) ? titleSlug : `${brandSlug}-${titleSlug}`;
  let slug = slugify(`${base} ${variant ?? ""}`).slice(0, 90).replace(/-$/, "");
  if (usedSlugs.has(slug)) slug = `${slug}-${id.toLowerCase()}`;
  usedSlugs.add(slug);
  const page = pages[id];
  return {
    listingId: id,
    groupId: id.split("-")[0],
    slug,
    department: row.Department,
    comparisonGroup: row["Comparison group"],
    brand: row.Brand,
    range: row["Range or line"] || null,
    title: row["Exact listing title"],
    variant,
    seller: row.Seller,
    priceInr: Number(row["Price INR"]),
    inStock: row["Source stock"] === "Listed in stock",
    productUrl: row["URL after page check"] || row["Product URL"],
    imageUrl: row["Image URL"],
    imageMatch: row["Image match basis"],
    snapshotDate: row["Snapshot date"],
    sourceProductId: row["Product ID at source"] ? String(row["Product ID at source"]) : null,
    page: page
      ? {
          checkedAt: page.checkedAt,
          notFound: Boolean(page.notFound),
          ingredients: page.ingredients ?? null,
          packaging: (page.packaging ?? [])
            .filter((p) => !isBoilerplate(row.Brand, p.line))
            .map(({ kind, excerpt, line }) => ({
              kind,
              excerpt,
              // Word-for-word on 3+ of the brand's pages: brand copy, not a pack statement.
              repeated: (lineCounts.get(`${row.Brand}\u0000${line}`) ?? 0) >= 3,
            })),
          selfClaims: page.selfClaims ?? [],
        }
      : null,
    review: reviews.get(id) ?? null,
  };
});

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(
  OUT,
  JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), snapshotDate: products[0]?.snapshotDate, products }),
);
const withPages = products.filter((p) => p.page).length;
const withIngredients = products.filter((p) => p.page?.ingredients).length;
console.log(
  `Wrote ${products.length} products (${withPages} with page evidence, ${withIngredients} with ingredient lists, ${reviews.size} reviewed) to ${path.relative(process.cwd(), OUT)}`,
);
