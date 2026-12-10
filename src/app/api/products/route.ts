import { allProducts } from "@/lib/data/products";
import { toProductSummary } from "@/lib/data/product-summary";

// Built once at deploy time and served from the CDN.
export const dynamic = "force-static";

export function GET() {
  return Response.json({ products: allProducts.map(toProductSummary) });
}
