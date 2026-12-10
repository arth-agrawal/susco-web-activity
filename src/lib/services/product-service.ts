import "server-only";
import { allProducts, evidenceForProduct, findProduct } from "@/lib/data/products";
import type { ProductSearchFilters } from "@/lib/search/filters";
import { searchProducts } from "@/lib/search/search-products";
import { getSimilarProducts } from "@/lib/search/similarity";
import type { EvidenceItem } from "@/lib/types/evidence";
import type { Product } from "@/lib/types/product";
import type { SustainabilityRating } from "@/lib/types/scoring";

export function getAllProducts(): Product[] {
  return allProducts;
}

export function getProductByIdOrSlug(idOrSlug: string): Product | undefined {
  return findProduct(idOrSlug);
}

export function getProductsByIds(ids: string[]): Product[] {
  return ids
    .map((id) => findProduct(id))
    .filter((product): product is Product => Boolean(product));
}

export function searchProductsService(filters: ProductSearchFilters = {}) {
  return searchProducts(allProducts, filters);
}

export function getSimilarProductsService(productId: string, limit = 4) {
  const product = findProduct(productId);
  if (!product) return [];
  return getSimilarProducts(allProducts, product, limit);
}

/** Other listings in the same catalogue comparison group. */
export function getComparisonGroupProducts(product: Product): Product[] {
  const groupId = product.catalogue?.groupId;
  if (!groupId) return [];
  return allProducts.filter(
    (p) => p.catalogue?.groupId === groupId && p.id !== product.id,
  );
}

export function getProductEvidence(productId: string): EvidenceItem[] {
  return evidenceForProduct(productId);
}

export function getProductRating(
  productId: string
): SustainabilityRating | undefined {
  return findProduct(productId)?.rating;
}
