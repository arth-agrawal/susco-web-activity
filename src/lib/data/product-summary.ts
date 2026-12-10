/**
 * The slim product shape sent to the browser: enough for cards, the compare
 * table, the comparison tray and the collection. Full evidence stays on the
 * server and is rendered on product pages.
 *
 * `Product` is assignable to `ProductSummary`, so components typed with it
 * accept either.
 */
import type { PlatformListing } from "@/lib/types/commerce";
import type { CatalogueMeta, Product } from "@/lib/types/product";
import type { SustainabilityMetric, SustainabilityRating } from "@/lib/types/scoring";

export type ProductSummary = Pick<
  Product,
  | "id"
  | "slug"
  | "canonicalName"
  | "brandName"
  | "categoryId"
  | "category"
  | "subcategory"
  | "productType"
  | "imageUrls"
> & {
  listings: Pick<PlatformListing, "platform" | "price" | "availability" | "seller" | "url">[];
  rating: Pick<
    SustainabilityRating,
    | "band"
    | "numericScore"
    | "coverage"
    | "confidence"
    | "method"
    | "shortReason"
    | "missingData"
  > & {
    metrics: Pick<
      SustainabilityMetric,
      "key" | "label" | "shortLabel" | "score" | "anchor" | "weight"
    >[];
  };
  catalogue?: Pick<
    CatalogueMeta,
    "groupId" | "comparisonGroup" | "variant" | "snapshotDate" | "pageNotFound"
  >;
};

export function toProductSummary(p: Product): ProductSummary {
  return {
    id: p.id,
    slug: p.slug,
    canonicalName: p.canonicalName,
    brandName: p.brandName,
    categoryId: p.categoryId,
    category: p.category,
    subcategory: p.subcategory,
    productType: p.productType,
    imageUrls: p.imageUrls.slice(0, 1),
    listings: p.listings.map(({ platform, price, availability, seller, url }) => ({
      platform,
      price,
      availability,
      seller,
      url,
    })),
    rating: {
      band: p.rating.band,
      numericScore: p.rating.numericScore,
      coverage: p.rating.coverage,
      confidence: p.rating.confidence,
      method: p.rating.method,
      shortReason: p.rating.shortReason,
      missingData: p.rating.missingData,
      metrics: p.rating.metrics.map(({ key, label, shortLabel, score, anchor, weight }) => ({
        key,
        label,
        shortLabel,
        score,
        anchor,
        weight,
      })),
    },
    catalogue: p.catalogue && {
      groupId: p.catalogue.groupId,
      comparisonGroup: p.catalogue.comparisonGroup,
      variant: p.catalogue.variant,
      snapshotDate: p.catalogue.snapshotDate,
      pageNotFound: p.catalogue.pageNotFound,
    },
  };
}
