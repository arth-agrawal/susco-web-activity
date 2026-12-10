import "server-only";
import { getAllProducts } from "@/lib/services/product-service";
import type { Product } from "@/lib/types/product";
import type { CatalogItem, Pack } from "./model";
import { displayPack } from "./model";

function packFor(variant: string) {
  // A variant can contain a shade and one size. Ambiguous quantities stay unknown.
  const matches = [...variant.matchAll(/(?:^|[\s·(])(\d+(?:\.\d+)?)\s*(ml|gm|g|kg|l)\b/gi)];
  if (matches.length !== 1 || /\b(?:pack of|bundle|set of)\b|\d\s*[×x]\s*\d/i.test(variant)) return null;
  const [, value, sourceUnit] = matches[0];
  const unit = sourceUnit.toLowerCase();
  const amount = Number(value) * (unit === "l" || unit === "kg" ? 1000 : 1);
  return { amount, unit: unit === "ml" || unit === "l" ? "ml" : "g" } satisfies Pack;
}

function toItem(product: Product): CatalogItem | null {
  const { catalogue, listings: [listing] } = product;
  if (!catalogue || !listing) return null;
  const size = catalogue.variant ?? "";
  const pack = packFor(size);
  const variant = pack && displayPack(pack).replace(" ", "") === size.toLowerCase().replace(" ", "") ? "" : size;
  return {
    id: product.id, groupId: catalogue.groupId, group: catalogue.comparisonGroup,
    department: catalogue.department, title: product.canonicalName, brand: product.brandName,
    variant, pack, pricePaise: Math.round(listing.price * 100),
    priceDate: catalogue.snapshotDate,
    productUrl: catalogue.pageNotFound ? "/product/" + product.slug : listing.url,
    imageUrl: listing.imageUrl ?? product.imageUrls[0],
    packaging: catalogue.primaryPackaging,
  };
}

const catalogue = getAllProducts().map(toItem).filter((item) => item !== null);
const byId = new Map(catalogue.map((item) => [item.id, item]));

export function findCatalogItem(id: string) {
  return byId.get(id);
}

function searchKey(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/moisturi[sz]/g, "moisturis")
    .replace(/\b(lotion|moisturiser|cream|serum|shampoo|sunscreen|cleanser|gel|lipstick|conditioner)s\b/g, "$1");
}

export function findActivityProducts(query: string) {
  const terms = searchKey(query.trim().slice(0, 100)).split(/\s+/);
  if (terms.join("").length < 2) return [];
  return catalogue.filter((item) => {
    const text = searchKey([item.title, item.brand, item.group, displayPack(item.pack), item.variant].join(" "));
    return terms.every((word) => text.includes(word));
  }).slice(0, 9);
}
