import { DiscoverExperience } from "@/components/experience/discover";
import { toProductSummary } from "@/lib/data/product-summary";
import { searchProductsService } from "@/lib/services/product-service";
import type { ProductSearchFilters } from "@/lib/search/filters";

const PAGE_SIZE = 24;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params[key] = value;
  }
  const amount = (s?: string) =>
    s && Number.isFinite(Number(s)) && Number(s) >= 0 ? Number(s) : undefined;
  const result = searchProductsService({
    query: params.q,
    category: params.category,
    rating: params.rating as ProductSearchFilters["rating"],
    confidence: params.confidence as ProductSearchFilters["confidence"],
    platform: params.platform as ProductSearchFilters["platform"],
    department: params.department || undefined,
    group: params.group || undefined,
    sort: params.sort as ProductSearchFilters["sort"],
    ...(amount(params.maxPrice) !== undefined
      ? { maxPrice: amount(params.maxPrice) }
      : {}),
    ...(amount(params.minPrice) !== undefined
      ? { minPrice: amount(params.minPrice) }
      : {}),
  });
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.page)) || 1));
  const products = result.products
    .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    .map(toProductSummary);
  const groupName = params.group
    ? result.products[0]?.catalogue?.comparisonGroup
    : undefined;
  return (
    <DiscoverExperience
      products={products}
      total={result.total}
      page={page}
      pages={pages}
      params={params}
      groupName={groupName}
    />
  );
}
