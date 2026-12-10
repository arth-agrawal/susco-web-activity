/**
 * The SusCo cosmetics catalogue: 491 real listings from the India pilot
 * workbook, scored with the workbook's evidence method.
 *
 * Data flow:
 *   workbook + product pages → scripts/catalogue/import-catalogue.mjs
 *   → catalogue.generated.json → (this file) → Product[]
 */
import "server-only";
import generated from "./catalogue.generated.json";
import { brandEvidence, brandNotes, type CatalogueEvidence } from "./brand-evidence";
import {
  anchorFromEvidence,
  anchorLabels,
  computeEvidenceScore,
  confidenceFor,
  EVIDENCE_METHOD_VERSION,
  evidenceMetricDefinitions,
  evidenceMetricOrder,
  PUBLISH_COVERAGE_THRESHOLD,
  type AnchorScore,
  type EvidenceLevel,
  type EvidenceMetricKey,
  type MetricAnchors,
} from "@/lib/scoring/evidence-method";
import type { EvidenceItem, EvidenceTier } from "@/lib/types/evidence";
import type { PlatformListing } from "@/lib/types/commerce";
import type { Product } from "@/lib/types/product";
import type {
  ConfidenceLevel,
  RatingDimension,
  RatingDimensionKey,
  ReasonCode,
  SustainabilityRating,
} from "@/lib/types/scoring";

type PackagingStatement = { kind: string; excerpt: string; repeated?: boolean };
type ReviewMetric = { score: number; evidence: string | null };
export type CatalogueRecord = {
  listingId: string;
  groupId: string;
  slug: string;
  department: string;
  comparisonGroup: string;
  brand: string;
  range: string | null;
  title: string;
  variant: string | null;
  seller: string;
  priceInr: number;
  inStock: boolean;
  productUrl: string;
  imageUrl: string;
  imageMatch: string;
  snapshotDate: string;
  sourceProductId: string | null;
  primaryPackaging?: NonNullable<Product["catalogue"]>["primaryPackaging"];
  page: {
    checkedAt: string;
    notFound: boolean;
    ingredients: string[] | null;
    packaging: PackagingStatement[];
    selfClaims: string[];
  } | null;
  review: {
    metrics: Partial<Record<EvidenceMetricKey, ReviewMetric>>;
    level: EvidenceLevel | null;
    notes: string | null;
  } | null;
};

const records = (generated as { products: CatalogueRecord[] }).products;
export const catalogueSnapshotDate =
  (generated as { snapshotDate?: string }).snapshotDate ?? "2026-12-08";

export const departments = ["Skincare", "Haircare", "Bath & body", "Makeup"] as const;

const dimensionForMetric: Record<EvidenceMetricKey, RatingDimensionKey> = {
  packaging_circularity: "packaging",
  ingredients_sourcing: "ingredient_transparency",
  manufacturing_impact: "manufacturing",
  ethics_claims: "claim_credibility",
};
const tierForLevel: Record<EvidenceLevel, EvidenceTier> = {
  independent: "B",
  official: "C",
  retailer: "D",
};
const confidenceForLevel: Record<EvidenceLevel, ConfidenceLevel> = {
  independent: "High",
  official: "Medium",
  retailer: "Low",
};

/** Ask the image CDN for a sensible size instead of the original upload. */
export function sizedImage(url: string, width = 640): string {
  try {
    const u = new URL(url);
    if (u.hostname === "cdn.shopify.com") {
      u.searchParams.set("width", String(width));
      return u.toString();
    }
    if (u.hostname.endsWith("gumlet.io")) {
      return url.replace(/a_ignore,w_\d+,h_\d+/, `a_ignore,w_${width},h_${width}`);
    }
  } catch {
    // fall through
  }
  return url;
}

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function isRetailer(r: CatalogueRecord) {
  return r.seller !== r.brand;
}

/** Evidence for one listing: product page, brand registry and reviewer. */
function evidenceFor(r: CatalogueRecord): CatalogueEvidence[] {
  const out: CatalogueEvidence[] = [];
  const pageSource = `${isRetailer(r) ? r.seller : r.brand} product page`;
  const level: EvidenceLevel = isRetailer(r) ? "retailer" : "official";
  const id = (suffix: string) => `${r.listingId}-${suffix}`;
  const page = r.page;

  if (page && !page.notFound) {
    const ingredients = page.ingredients;
    if (ingredients && ingredients.length >= 5) {
      out.push({
        id: id("ingredients"),
        metric: "ingredients_sourcing",
        score: 1,
        level,
        scope: "product",
        claim: `Full ingredient list published (${ingredients.length} ingredients)`,
        summary:
          "The product page lists the ingredients for this exact product. That is useful disclosure, but it does not show where ingredients come from or whether sourcing claims are substantiated.",
        sourceName: pageSource,
        sourceUrl: r.productUrl,
        checkedAt: page.checkedAt,
      });
    }
    page.packaging.forEach((p, i) => {
      const strong =
        !p.repeated && ["refill", "plastic-free", "recycled-content", "material"].includes(p.kind);
      out.push({
        id: id(`packaging-${i}`),
        metric: "packaging_circularity",
        score: strong ? 2 : 1,
        level,
        scope: "product",
        claim: `Product page: “${p.excerpt}”`,
        summary: p.repeated
          ? "This sentence is on this product’s page, and the same wording appears on several of the brand’s other product pages, so it describes the brand’s packaging in general rather than this exact pack. Whether a pack is actually recycled depends on local collection."
          : strong
            ? "A statement about this product’s own format or pack. It is the brand’s description and has not been independently verified."
            : "A recyclability statement on the product page. Whether the pack is actually recycled depends on local collection.",
        sourceName: pageSource,
        sourceUrl: r.productUrl,
        checkedAt: page.checkedAt,
      });
    });
  }

  const brandRecords = (brandEvidence[r.brand] ?? []).map((e, i) => ({
    ...e,
    id: id(`brand-${i}`),
  }));
  out.push(...brandRecords);

  const hasIndependentEthics = brandRecords.some(
    (e) => e.metric === "ethics_claims" && e.level === "independent",
  );
  if (
    !hasIndependentEthics &&
    page &&
    !page.notFound &&
    page.selfClaims.includes("cruelty-free")
  ) {
    out.push({
      id: id("cruelty-free-claim"),
      metric: "ethics_claims",
      score: 1,
      level,
      scope: "brand",
      claim: "The product page describes it as cruelty-free",
      summary:
        "A self-declared claim. No third-party registry listing was found to confirm it, so it counts as limited evidence.",
      sourceName: pageSource,
      sourceUrl: r.productUrl,
      checkedAt: page.checkedAt,
    });
  }

  for (const metric of evidenceMetricOrder) {
    const review = r.review?.metrics[metric];
    if (!review) continue;
    const isUrl = review.evidence?.startsWith("http");
    out.push({
      id: id(`review-${metric}`),
      metric,
      score: review.score as AnchorScore,
      level: r.review?.level ?? "official",
      scope: "product",
      claim: "SusCo reviewer assessment",
      summary: isUrl ? "Scored by a SusCo reviewer from the linked source." : review.evidence ?? "Scored by a SusCo reviewer.",
      sourceName: "SusCo review",
      sourceUrl: isUrl ? review.evidence! : r.productUrl,
      checkedAt: catalogueSnapshotDate,
    });
  }
  return out;
}

const missingText: Record<EvidenceMetricKey, string> = {
  packaging_circularity:
    "Packaging: no pack-level or brand-level packaging evidence found yet (materials, recycled content, refills or take-back).",
  ingredients_sourcing:
    "Ingredients: no full ingredient list could be read on the product page, and no sourcing evidence was found.",
  manufacturing_impact:
    "Manufacturing: no water, energy, waste or emissions figures tied to a site or product were found.",
  ethics_claims:
    "Ethics: no registry listing or product-page claim about animal testing or supply-chain practice was found.",
};

function joinList(items: string[]) {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function buildRating(r: CatalogueRecord, evidence: CatalogueEvidence[]): SustainabilityRating {
  const anchors = Object.fromEntries(
    evidenceMetricOrder.map((metric) => {
      const review = r.review?.metrics[metric];
      if (review) return [metric, review.score as AnchorScore];
      return [metric, anchorFromEvidence(evidence.filter((e) => e.metric === metric))];
    }),
  ) as MetricAnchors;
  const result = computeEvidenceScore(anchors);
  const confidence = confidenceFor(evidence, anchors, result.coverage);
  const missing = evidenceMetricOrder.filter((m) => anchors[m] === null);
  const missingData = [
    ...missing.map((m) => missingText[m]),
    ...(r.page?.notFound
      ? ["The store’s product page no longer showed this product when checked; price and availability may have changed."]
      : []),
  ];

  const perDimension: RatingDimension[] = evidenceMetricOrder.map((metric) => {
    const anchor = anchors[metric];
    const items = evidence.filter((e) => e.metric === metric);
    const best = items.some((e) => e.level === "independent")
      ? "independent"
      : items.some((e) => e.level === "official")
        ? "official"
        : items.length
          ? "retailer"
          : null;
    return {
      key: dimensionForMetric[metric],
      label: evidenceMetricDefinitions[metric].label,
      description:
        anchor === null
          ? `Not assessed. ${evidenceMetricDefinitions[metric].description}`
          : `${anchor}/4 · ${anchorLabels[anchor]}. ${evidenceMetricDefinitions[metric].description}`,
      status:
        anchor === null ? "missing" : anchor === 0 ? "negative" : anchor >= 3 ? "positive" : "mixed",
      score: anchor === null ? undefined : anchor * 25,
      confidence: best ? confidenceForLevel[best] : "Low",
      evidenceItemIds: items.map((e) => e.id),
      missingData: anchor === null ? [missingText[metric]] : [],
    };
  });

  const assessedLabels = evidenceMetricOrder
    .filter((m) => anchors[m] !== null)
    .map((m) => evidenceMetricDefinitions[m].shortLabel.toLowerCase());
  const missingLabels = missing.map((m) => evidenceMetricDefinitions[m].shortLabel.toLowerCase());
  const explanation =
    result.numericScore !== undefined
      ? `Scored from evidence on ${joinList(assessedLabels)} (${result.coverage}% of the weight). ${
          missingLabels.length ? `No evidence was found for ${joinList(missingLabels)}, so it is left out rather than counted as zero.` : ""
        } A low score here means little documented practice, not a judgement of how well the product works.`
      : assessedLabels.length
        ? `Only ${result.coverage}% of the scoring weight has evidence (${joinList(assessedLabels)}); SusCo publishes an overall score from ${PUBLISH_COVERAGE_THRESHOLD}%. The metric scores below show what is known so far.`
        : "No usable evidence has been found for this product yet, so it is not scored.";

  const highlights: string[] = [];
  if (anchors.ingredients_sourcing !== null) highlights.push("ingredients disclosed");
  if (evidence.some((e) => e.metric === "ethics_claims" && e.level === "independent" && e.score >= 2))
    highlights.push("PETA-listed cruelty-free brand");
  if (evidence.some((e) => e.metric === "ethics_claims" && e.score === 0))
    highlights.push("PETA lists the company as testing on animals");
  if (anchors.packaging_circularity !== null)
    highlights.push(
      evidence.some((e) => e.metric === "packaging_circularity" && e.scope === "product")
        ? "pack-level packaging statement"
        : "brand-level packaging evidence only",
    );
  else highlights.push("packaging evidence missing");
  const shortReason = `${highlights[0][0].toUpperCase()}${highlights[0].slice(1)}${
    highlights.length > 1 ? `; ${highlights.slice(1).join("; ")}` : ""
  }.`;

  const reasonCodes = new Set<ReasonCode>();
  if (anchors.ingredients_sourcing !== null) reasonCodes.add("PRODUCT_DISCLOSURE_FOUND");
  if (evidence.some((e) => e.level === "independent")) reasonCodes.add("CERTIFICATION_VERIFIED");
  if (anchors.packaging_circularity === null || anchors.packaging_circularity <= 1)
    reasonCodes.add("PACKAGING_EVIDENCE_LIMITED");
  if (anchors.manufacturing_impact === null) reasonCodes.add("SUPPLY_CHAIN_MISSING");
  if (evidence.some((e) => e.metric === "ethics_claims" && e.level !== "independent"))
    reasonCodes.add("CLAIMS_UNVERIFIED");
  if (evidence.some((e) => e.scope !== "product")) reasonCodes.add("BRAND_DISCLOSURE_PRESENT");
  if (result.numericScore === undefined) reasonCodes.add("MISSING_DATA_CAP_APPLIED");

  return {
    id: `${r.listingId}-rating`,
    entityType: "product",
    entityId: r.slug,
    ratingVersion: EVIDENCE_METHOD_VERSION,
    method: "evidence-v1",
    band: result.band,
    numericScore: result.numericScore,
    provisionalScore: result.provisionalScore,
    coverage: result.coverage,
    metrics: result.metrics,
    confidence,
    perDimension,
    capsApplied:
      result.numericScore === undefined
        ? [`Overall withheld below ${PUBLISH_COVERAGE_THRESHOLD}% evidence coverage`]
        : [],
    explanation,
    shortReason,
    reasonCodes: [...reasonCodes],
    missingData,
    evidenceItemIds: evidence.map((e) => e.id),
    inputsSnapshotRef: `catalogue://${r.listingId}@${catalogueSnapshotDate}`,
    updatedAt: r.page?.checkedAt ?? catalogueSnapshotDate,
  };
}

function toEvidenceItem(e: CatalogueEvidence, productSlug: string): EvidenceItem {
  return {
    id: e.id,
    entityType: e.scope === "product" ? "product" : e.scope === "brand" ? "brand" : "company",
    entityId: productSlug,
    dimension: dimensionForMetric[e.metric],
    claim: e.claim,
    rawText: e.claim,
    summary: e.summary,
    sourceId: e.sourceUrl,
    sourceName: e.sourceName,
    sourceUrl: e.sourceUrl,
    sourceDate: e.sourceDate ?? e.checkedAt,
    retrievedAt: e.checkedAt,
    evidenceTier: tierForLevel[e.level],
    verificationStatus: e.level === "independent" ? "verified" : "unverified",
    confidence: confidenceForLevel[e.level],
    createdAt: e.checkedAt,
    metric: e.metric,
    anchor: e.score,
    scope: e.scope,
    level: e.level,
  };
}

function toProduct(r: CatalogueRecord): { product: Product; evidence: EvidenceItem[] } {
  const evidence = evidenceFor(r);
  const rating = buildRating(r, evidence);
  const name = r.title;
  const listing: PlatformListing = {
    id: `${r.slug}-listing`,
    productId: r.slug,
    platform: r.seller === "Tata 1mg" ? "Tata 1mg" : "Brand Site",
    platformProductId: r.sourceProductId ?? undefined,
    title: name,
    price: r.priceInr,
    currency: "INR",
    url: r.productUrl,
    availability: r.inStock ? "In Stock" : "Out of Stock",
    seller: r.seller,
    imageUrl: r.imageUrl,
    lastSeenAt: r.snapshotDate,
  };
  const productFactors = [
    `Listed at ₹${r.priceInr.toLocaleString("en-IN")} by ${r.seller}${r.variant ? ` (${r.variant})` : ""} on ${formatDate(r.snapshotDate)}${r.inStock ? "" : ", marked unavailable"}.`,
    ...evidence.filter((e) => e.scope === "product").map((e) => e.claim),
  ];
  const brandFactors = [
    ...evidence.filter((e) => e.scope !== "product").map((e) => e.claim),
    ...(brandNotes[r.brand] ?? []),
  ];
  return {
    evidence: evidence.map((e) => toEvidenceItem(e, r.slug)),
    product: {
      id: r.slug,
      canonicalName: name,
      slug: r.slug,
      brandId: r.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      brandName: r.brand,
      categoryId: "beauty",
      category: "Beauty / Personal Care",
      subcategory: r.department,
      productType: r.comparisonGroup,
      imageUrls: [sizedImage(r.imageUrl)],
      description: `${name}${r.variant ? `, ${r.variant}` : ""} from ${r.brand}${
        r.range && !name.toLowerCase().includes(r.range.toLowerCase()) ? ` (${r.range} range)` : ""
      }. ${r.comparisonGroup} in ${r.department.toLowerCase()}.`,
      ingredientsOrMaterials: r.page?.ingredients?.join(", "),
      claimTags: [r.department, r.comparisonGroup, r.range, r.variant, r.seller].filter(
        (x): x is string => Boolean(x),
      ),
      listings: [listing],
      rating,
      productFactors,
      brandFactors,
      createdAt: r.snapshotDate,
      updatedAt: rating.updatedAt,
      catalogue: {
        listingId: r.listingId,
        groupId: r.groupId,
        comparisonGroup: r.comparisonGroup,
        department: r.department,
        range: r.range ?? undefined,
        variant: r.variant ?? undefined,
        snapshotDate: r.snapshotDate,
        pageCheckedAt: r.page?.checkedAt,
        pageNotFound: r.page?.notFound,
        imageMatch: r.imageMatch,
        primaryPackaging: r.primaryPackaging,
      },
    },
  };
}

const built = records.map(toProduct);
export const catalogueProducts: Product[] = built.map((b) => b.product);
const evidenceBySlug = new Map(built.map((b) => [b.product.slug, b.evidence]));

export function getCatalogueEvidence(slug: string): EvidenceItem[] {
  return evidenceBySlug.get(slug) ?? [];
}

export function getComparisonGroup(groupId: string): Product[] {
  return catalogueProducts.filter((p) => p.catalogue?.groupId === groupId);
}
