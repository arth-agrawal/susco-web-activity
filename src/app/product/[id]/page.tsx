import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import {
  getAllProducts,
  getComparisonGroupProducts,
  getProductByIdOrSlug,
  getProductEvidence,
  getSimilarProductsService,
} from "@/lib/services/product-service";
import { toProductSummary } from "@/lib/data/product-summary";
import {
  CompareButton,
  EditorialProductCard,
  SaveButton,
} from "@/components/experience/product-card";
import {
  price,
  ProductPhoto,
  Rating,
  SectionHeading,
} from "@/components/experience/shared";
import { MetricScorecard } from "@/components/experience/scorecard";
import type { EvidenceItem } from "@/lib/types/evidence";

// Every product page is built at deploy time; anything else is a real 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllProducts().map((p) => ({ id: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = getProductByIdOrSlug(id);
  if (!product) return {};
  const variant = product.catalogue?.variant ? ` (${product.catalogue.variant})` : "";
  const fold = (s: string) =>
    s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const name = fold(product.canonicalName).startsWith(fold(product.brandName))
    ? product.canonicalName
    : `${product.brandName} ${product.canonicalName}`;
  return {
    title: `${name}${variant}`,
    description: product.catalogue
      ? `${product.rating.numericScore !== undefined ? `SusCo score ${product.rating.numericScore}/100 (${product.rating.band})` : `Not yet scored: ${product.rating.coverage}% evidence coverage`}. See the evidence on packaging, ingredients, manufacturing and ethics.`
      : product.description,
  };
}

const formatDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const categoryParam = (categoryId: string) =>
  categoryId === "beauty" ? "Beauty" : categoryId === "fashion" ? "Fashion" : "Food";

const levelLabel: Record<NonNullable<EvidenceItem["level"]>, string> = {
  independent: "Independent",
  official: "Brand",
  retailer: "Retailer",
};
const metricLabel: Record<NonNullable<EvidenceItem["metric"]>, string> = {
  packaging_circularity: "Packaging",
  ingredients_sourcing: "Ingredients",
  manufacturing_impact: "Manufacturing",
  ethics_claims: "Ethics",
};

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = getProductByIdOrSlug(id);
  if (!product) notFound();
  const real = product.rating.method === "evidence-v1";
  const meta = product.catalogue;
  const summary = toProductSummary(product);
  const evidence = getProductEvidence(product.id);
  const group = real ? getComparisonGroupProducts(product) : [];
  const similar = real
    ? group.slice(0, 4)
    : getSimilarProductsService(product.id, 4);
  const ingredients = product.ingredientsOrMaterials;
  return (
    <div className="wrap page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/search">Discover</Link>
        <ChevronRight size={11} />
        <Link href={`/search?category=${categoryParam(product.categoryId)}`}>
          {product.category}
        </Link>
        {meta && (
          <>
            <ChevronRight size={11} />
            <Link
              href={`/search?category=Beauty&department=${encodeURIComponent(meta.department)}`}
            >
              {meta.department}
            </Link>
          </>
        )}
        <ChevronRight size={11} />
        <span>{product.productType}</span>
      </nav>
      <section className="product-hero">
        <div className="product-detail-photo">
          <ProductPhoto product={product} priority />
          <span className="photo-caption">
            {meta
              ? `Image from ${product.listings[0]?.seller ?? product.brandName} · ${meta.imageMatch.toLowerCase()}`
              : "Illustrative product photography"}
          </span>
        </div>
        <div className="product-story">
          <p className="eyebrow">
            {product.brandName} · {product.productType}
          </p>
          <h1>{product.canonicalName}</h1>
          {meta?.variant && <p className="small-label">{meta.variant}</p>}
          <p className="description">{product.description}</p>
          <div className="product-rating-panel">
            <div>
              <Rating
                band={product.rating.band}
                numericScore={product.rating.numericScore}
                coverage={real ? product.rating.coverage : undefined}
              />
              <span className="confidence-label">
                <ShieldCheck size={14} />
                {product.rating.confidence} evidence confidence
              </span>
            </div>
            <p>{product.rating.explanation}</p>
            <MetricScorecard rating={product.rating} />
            <a href="#evidence">
              See what’s behind this rating <ArrowDown size={12} />
            </a>
          </div>
          <div className="detail-actions">
            <SaveButton product={summary} label />
            <CompareButton product={summary} />
            {meta && <Link href={"/activity?product=" + encodeURIComponent(product.id) + "#log"} className="secondary-button">
              <ShoppingBag size={16} /> Log purchase
            </Link>}
          </div>
          <section className="stores" aria-label="Where to buy">
            <div className="stores-title">
              <h2>{real ? "Where it was listed." : "Find it at your kind of store."}</h2>
              <span>
                {real && meta
                  ? `Prices as of ${formatDate(meta.snapshotDate)}`
                  : "Example prices"}
              </span>
            </div>
            {product.listings.map((listing) => {
              const placeholder =
                new URL(listing.url).hostname === "example.com";
              const store =
                listing.seller ??
                (listing.platform === "Brand Site"
                  ? `${product.brandName} website`
                  : listing.platform);
              return (
                <div className="store-row" key={listing.id}>
                  <div>
                    <strong>{store}</strong>
                    <small>
                      {price(listing.price)}
                      {real
                        ? ` · ${meta?.variant ? `${meta.variant} · ` : ""}${listing.availability === "In Stock" ? "listed in stock" : "listed unavailable"}`
                        : " · illustrative listing"}
                    </small>
                    {meta?.pageNotFound && (
                      <small className="stock-note">
                        When checked on {formatDate(meta.pageCheckedAt ?? meta.snapshotDate)}, this page no longer showed the product.
                      </small>
                    )}
                  </div>
                  {placeholder ? (
                    <span className="store-unavailable">
                      Brand link unavailable in preview
                    </span>
                  ) : (
                    <a
                      href={listing.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${real ? `View this product at ${store}` : `Visit ${listing.platform} homepage`}, opens in a new tab`}
                    >
                      {real ? `View at ${store}` : `Visit ${listing.platform}`}
                      <ArrowUpRight size={15} />
                    </a>
                  )}
                </div>
              );
            })}
            <p className="retailer-note">
              {real
                ? "You’ll continue to the store’s own product page in a new tab. Prices and stock change; the store’s page is the current source. Payment, delivery and returns are handled by the store."
                : "You’ll continue to the original store in a new tab. This preview links to retailer homepages; product availability and current prices are not verified. Payment, delivery and returns are handled by the retailer."}
            </p>
          </section>
        </div>
      </section>
      <section className="evidence-section" id="evidence">
        <div className="evidence-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: 12 }}>
              THE STORY BEHIND THE SCORE
            </p>
            <h2>A closer look, in the open.</h2>
          </div>
          <p>
            {real ? "Evidence method v1" : "Illustrative assessment"}
            <br />
            {real ? "Evidence checked: " : "Data snapshot: "}
            {formatDate(product.rating.updatedAt)}
          </p>
        </div>
        <div className="evidence-layout">
          <div>
            {product.rating.perDimension.map((d) => (
              <details className="dimension" key={d.key}>
                <summary>
                  <span>
                    {d.label}
                    {d.score !== undefined && (
                      <strong className="dimension-score">
                        {real ? `${d.score / 25}/4` : `${d.score}/100`}
                      </strong>
                    )}
                  </span>
                  <span className="dimension-state">
                    {d.status === "positive"
                      ? "Positive evidence"
                      : d.status === "mixed"
                        ? real
                          ? "Some evidence"
                          : "Mixed evidence"
                        : d.status === "missing"
                          ? real
                            ? "Not assessed"
                            : "Evidence missing"
                          : "Concerns noted"}
                    <ChevronDown size={14} />
                  </span>
                </summary>
                <p>{d.description}</p>
                <p>
                  <strong>{d.confidence} confidence</strong> ·{" "}
                  {d.evidenceItemIds.length} {real ? "" : "illustrative "}evidence{" "}
                  {d.evidenceItemIds.length === 1 ? "record" : "records"}
                </p>
                {d.missingData.length > 0 && (
                  <ul>
                    {d.missingData.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
              </details>
            ))}
            {ingredients && (
              <details className="dimension">
                <summary>
                  <span>Ingredients as listed on the product page</span>
                  <span className="dimension-state">
                    Show list
                    <ChevronDown size={14} />
                  </span>
                </summary>
                <p>{ingredients}</p>
                <p className="small-label">
                  Read from the store’s product page on{" "}
                  {formatDate(meta?.pageCheckedAt ?? product.rating.updatedAt)}. Check the pack
                  for the current formula.
                </p>
              </details>
            )}
            <div className="factors-grid">
              <div>
                <h3>About this product</h3>
                <ul>
                  {product.productFactors.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Brand & company context</h3>
                {product.brandFactors.length ? (
                  <ul>
                    {product.brandFactors.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="small-label">
                    No brand-level evidence has been recorded yet.
                  </p>
                )}
              </div>
            </div>
          </div>
          <aside className="evidence-side">
            <h3>Confidence matters.</h3>
            <p>
              A sustainability rating describes the assessment. Confidence
              describes how well the available evidence supports it. They tell
              different parts of the story.
            </p>
            <div className="gap-card">
              <h3>
                <CircleHelp size={16} />
                What we still don’t know
              </h3>
              {product.rating.missingData.length ? (
                <ul>
                  {product.rating.missingData.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              ) : (
                <p>
                  No gaps are listed. That does not mean the full supply chain
                  has been independently verified.
                </p>
              )}
            </div>
            <Link
              className="text-link"
              href="/about#ratings"
              style={{ marginTop: 22, fontSize: 10 }}
            >
              Understand our approach
              <ArrowUpRight size={13} />
            </Link>
          </aside>
        </div>
        <div className="sources">
          <h3>Follow the evidence.</h3>
          <p className="soft-note" style={{ marginBottom: 20 }}>
            {real
              ? "Each record links to where it was read. Independent sources outrank the brand’s own statements for the same metric. Brand-wide evidence applies to every product of that brand and says nothing about this exact pack."
              : "These records demonstrate how sources will be presented. They are not verified findings about real products. Source links may point to general reference websites."}
          </p>
          {evidence.length === 0 && (
            <p className="small-label">
              No evidence records yet. Every metric for this product is “not
              assessed”.
            </p>
          )}
          {evidence.map((item) => (
            <div className="source-row" key={item.id}>
              <span className="evidence-tier">
                {item.level
                  ? `${levelLabel[item.level]}${item.scope && item.scope !== "product" ? ` · ${item.scope}-wide` : ""}`
                  : `Tier ${item.evidenceTier}`}
              </span>
              <div>
                <h4>{item.claim}</h4>
                <p>{item.summary}</p>
                <p>
                  {item.metric
                    ? `${metricLabel[item.metric]} · supports ${item.anchor}/4 · ${item.sourceName} · checked ${formatDate(item.retrievedAt)}${item.sourceDate !== item.retrievedAt ? ` · source dated ${formatDate(item.sourceDate)}` : ""}`
                    : `${item.sourceName} · ${item.sourceDate} · ${item.confidence} confidence · ${item.verificationStatus.replaceAll("_", " ")}`}
                </p>
              </div>
              {!item.sourceUrl.includes("example.com") ? (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {real ? "Open source" : "Source website"}
                  <ArrowUpRight size={13} />
                </a>
              ) : (
                <span className="small-label">Illustrative source</span>
              )}
            </div>
          ))}
        </div>
      </section>
      {similar.length > 0 && (
        <section style={{ marginTop: 50 }}>
          <SectionHeading
            eyebrow={
              real && meta
                ? `SAME COMPARISON GROUP · ${meta.comparisonGroup.toUpperCase()}`
                : "KEEP YOUR OPTIONS OPEN"
            }
            title={real ? "Compare like with like." : "Another way to choose."}
            href={
              real && meta
                ? `/search?group=${meta.groupId}`
                : `/search?category=${categoryParam(product.categoryId)}`
            }
            link={real ? `See all ${group.length + 1} in this group` : "Keep exploring"}
          />
          <div className="product-grid">
            {similar.map((p) => (
              <EditorialProductCard key={p.id} product={toProductSummary(p)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
