"use client";

import { useEffect, useState } from "react";
import type { ProductSummary } from "@/lib/data/product-summary";

let cache: Promise<ProductSummary[]> | null = null;

function load(): Promise<ProductSummary[]> {
  cache ??= fetch("/api/products")
    .then((res) => {
      if (!res.ok) throw new Error(`Products request failed: ${res.status}`);
      return res.json() as Promise<{ products: ProductSummary[] }>;
    })
    .then((data) => data.products)
    .catch((error) => {
      cache = null; // allow a retry on the next mount
      throw error;
    });
  return cache;
}

/**
 * Product summaries for client components. Fetched once per page load from
 * the static /api/products route. `null` while loading.
 * Pass `enabled: false` to skip the request until it is needed.
 */
export function useProductSummaries(enabled = true): {
  products: ProductSummary[] | null;
  error: boolean;
} {
  const [products, setProducts] = useState<ProductSummary[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load()
      .then((list) => live && setProducts(list))
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [enabled]);
  return { products, error };
}

export function pickByIds(
  products: ProductSummary[] | null,
  ids: string[],
): ProductSummary[] {
  if (!products) return [];
  const byId = new Map(products.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is ProductSummary => Boolean(p));
}
