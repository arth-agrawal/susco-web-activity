export type Pack = { amount: number; unit: "ml" | "g" };

export type PackagingEvidence = {
  plasticGrams: number;
  scope: "primary-packaging";
  sourceUrl: string;
};

export type CatalogItem = {
  id: string;
  groupId: string;
  group: string;
  department: string;
  title: string;
  brand: string;
  variant: string;
  pack: Pack | null;
  pricePaise: number;
  priceDate: string;
  productUrl: string;
  imageUrl: string;
  packaging?: PackagingEvidence;
};

export type Estimate = {
  priceDifferencePaise: number | null;
  plasticDifferenceGrams: number | null;
};

export type Activity = {
  id: string;
  product: CatalogItem;
  baseline: CatalogItem | null;
  estimate: Estimate;
  createdAt: number;
};

export const indiaTime = "Asia/Kolkata";
const DAY = 86_400_000;
const OFFSET = 330 * 60_000;

export function startOfIndiaWeek(now: number) {
  const local = new Date(now + OFFSET);
  const weekday = (local.getUTCDay() + 6) % 7;
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return midnight - weekday * DAY - OFFSET;
}

export function calculateEstimate(chosen: CatalogItem, previous: CatalogItem | null): Estimate {
  const result: Estimate = { priceDifferencePaise: null, plasticDifferenceGrams: null };
  if (!previous || chosen.id === previous.id || chosen.groupId !== previous.groupId
    || !chosen.pack || !previous.pack || chosen.pack.unit !== previous.pack.unit
    || chosen.pack.amount <= 0 || previous.pack.amount <= 0) return result;
  const multiplier = chosen.pack.amount / previous.pack.amount;
  if (chosen.priceDate === previous.priceDate
    && Number.isSafeInteger(chosen.pricePaise) && chosen.pricePaise >= 0
    && Number.isSafeInteger(previous.pricePaise) && previous.pricePaise >= 0) {
    result.priceDifferencePaise = Math.round(previous.pricePaise * multiplier - chosen.pricePaise);
  }
  const before = previous.packaging;
  const after = chosen.packaging;
  if (before && after && before.scope === after.scope
    && before.sourceUrl.startsWith("https://") && after.sourceUrl.startsWith("https://")
    && Number.isFinite(before.plasticGrams) && before.plasticGrams >= 0
    && Number.isFinite(after.plasticGrams) && after.plasticGrams >= 0) {
    result.plasticDifferenceGrams = Math.round((before.plasticGrams * multiplier - after.plasticGrams) * 10) / 10;
  }
  return result;
}

export function displayMoney(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: paise % 100 ? 2 : 0,
  }).format(Math.abs(paise) / 100);
}

export function displayPack(pack: Pack | null) {
  return pack ? pack.amount + " " + pack.unit : "";
}
