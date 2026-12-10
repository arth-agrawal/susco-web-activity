import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateEstimate, startOfIndiaWeek, type CatalogItem } from "./model.ts";

const previous: CatalogItem = {
  id: "previous", groupId: "lotions", group: "Face lotion", department: "Skincare",
  title: "Previous lotion", brand: "Previous brand", variant: "", pack: { amount: 50, unit: "ml" },
  pricePaise: 30000, priceDate: "2026-12-08", productUrl: "https://example.com/previous",
  imageUrl: "https://example.com/previous.jpg",
  packaging: { plasticGrams: 15, scope: "primary-packaging", sourceUrl: "https://example.com/previous" },
};
const chosen: CatalogItem = {
  ...previous, id: "chosen", pack: { amount: 100, unit: "ml" },
  pricePaise: 40000,
  packaging: { plasticGrams: 10, scope: "primary-packaging", sourceUrl: "https://example.com/chosen" },
};
const unavailable = { priceDifferencePaise: null, plasticDifferenceGrams: null };

test("activity compares like quantities and preserves increases", () => {
  assert.deepEqual(calculateEstimate(chosen, previous), { priceDifferencePaise: 20000, plasticDifferenceGrams: 20 });
  assert.deepEqual(calculateEstimate(previous, chosen), { priceDifferencePaise: -10000, plasticDifferenceGrams: -10 });
});

test("activity leaves estimates unavailable without a comparable baseline and evidence", () => {
  assert.deepEqual(calculateEstimate(chosen, null), unavailable);
  assert.deepEqual(calculateEstimate(chosen, chosen), unavailable);
  assert.deepEqual(calculateEstimate({ ...chosen, groupId: "shampoo" }, previous), unavailable);
  assert.deepEqual(calculateEstimate({ ...chosen, pack: { amount: 100, unit: "g" } }, previous), unavailable);
  assert.deepEqual(calculateEstimate({ ...chosen, pack: null }, previous), unavailable);
  assert.equal(calculateEstimate({ ...chosen, priceDate: "2026-12-10" }, previous).priceDifferencePaise, null);
  assert.equal(calculateEstimate({ ...chosen, packaging: undefined }, previous).plasticDifferenceGrams, null);
});

test("activity week changes at Monday midnight in India", () => {
  assert.equal(startOfIndiaWeek(Date.parse("2026-12-06T18:30:00.000Z")), Date.parse("2026-12-06T18:30:00.000Z"));
  assert.equal(startOfIndiaWeek(Date.parse("2026-12-06T18:29:59.999Z")), Date.parse("2026-11-29T18:30:00.000Z"));
});
