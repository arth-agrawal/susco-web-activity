/**
 * Every product the site shows: the real cosmetics catalogue, plus the
 * illustrative fashion and food previews. Server only — the catalogue and its
 * evidence are far too large for the browser; client components fetch
 * /api/products summaries instead.
 */
import "server-only";
import { catalogueProducts, getCatalogueEvidence } from "./catalogue";
import { getEvidenceForProduct } from "./mock-evidence";
import { mockProducts } from "./mock-products";
import type { EvidenceItem } from "@/lib/types/evidence";
import type { Product } from "@/lib/types/product";

export const allProducts: Product[] = [...catalogueProducts, ...mockProducts];

const byKey = new Map<string, Product>();
for (const p of allProducts) {
  byKey.set(p.id, p);
  byKey.set(p.slug, p);
}

export function findProduct(idOrSlug: string): Product | undefined {
  return byKey.get(idOrSlug);
}

export function evidenceForProduct(idOrSlug: string): EvidenceItem[] {
  const product = findProduct(idOrSlug);
  if (!product) return [];
  return product.catalogue
    ? getCatalogueEvidence(product.slug)
    : getEvidenceForProduct(product.id);
}
