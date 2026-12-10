import { test } from "node:test";
import assert from "node:assert/strict";
import {
  anchorFromEvidence,
  bandForScore,
  computeEvidenceScore,
  confidenceFor,
} from "./evidence-method.ts";

test("all four metrics assessed: weighted mean of anchors", () => {
  // 100 × (0.35·4/4 + 0.25·2/4 + 0.20·1/4 + 0.20·3/4) / 1.00
  // = 100 × (0.35 + 0.125 + 0.05 + 0.15) = 67.5 → 68
  const r = computeEvidenceScore({
    packaging_circularity: 4,
    ingredients_sourcing: 2,
    manufacturing_impact: 1,
    ethics_claims: 3,
  });
  assert.equal(r.coverage, 100);
  assert.equal(r.numericScore, 68);
  assert.equal(r.band, "Strong");
  assert.deepEqual(
    r.metrics.map((m) => m.score),
    [100, 50, 25, 75],
  );
});

test("a blank metric is excluded, never counted as zero", () => {
  // Manufacturing blank: assessed weight 0.80 → coverage 80%.
  // 100 × (0.35·2/4 + 0.25·1/4 + 0.20·2/4) / 0.80
  // = 100 × (0.175 + 0.0625 + 0.10) / 0.80 = 42.1875 → 42
  const r = computeEvidenceScore({
    packaging_circularity: 2,
    ingredients_sourcing: 1,
    manufacturing_impact: null,
    ethics_claims: 2,
  });
  assert.equal(r.coverage, 80);
  assert.equal(r.numericScore, 42);
  assert.equal(r.band, "Weak");
  assert.equal(r.metrics[2].score, null);
});

test("below 70% coverage the overall is withheld", () => {
  // Only ingredients + ethics assessed: 0.45 → coverage 45%.
  const r = computeEvidenceScore({
    packaging_circularity: null,
    ingredients_sourcing: 4,
    manufacturing_impact: null,
    ethics_claims: 4,
  });
  assert.equal(r.coverage, 45);
  assert.equal(r.numericScore, undefined);
  assert.equal(r.provisionalScore, 100);
  assert.equal(r.band, "Insufficient Evidence");
});

test("a non-applicable metric shrinks the denominator", () => {
  // Manufacturing marked not applicable: assessed 0.60 of applicable 0.80 = 75%.
  const r = computeEvidenceScore(
    {
      packaging_circularity: 2,
      ingredients_sourcing: 2,
      manufacturing_impact: null,
      ethics_claims: null,
    },
    { manufacturing_impact: false },
  );
  assert.equal(r.coverage, 75);
  assert.equal(r.numericScore, 50);
});

test("coverage threshold uses the unrounded value", () => {
  // Packaging + ethics with manufacturing not applicable: 0.55 / 0.80 = 68.75%.
  const r = computeEvidenceScore(
    {
      packaging_circularity: 4,
      ingredients_sourcing: null,
      manufacturing_impact: null,
      ethics_claims: 4,
    },
    { manufacturing_impact: false },
  );
  assert.equal(r.coverage, 69);
  assert.equal(r.numericScore, undefined);
});

test("no evidence at all", () => {
  const r = computeEvidenceScore({
    packaging_circularity: null,
    ingredients_sourcing: null,
    manufacturing_impact: null,
    ethics_claims: null,
  });
  assert.equal(r.coverage, 0);
  assert.equal(r.provisionalScore, undefined);
  assert.equal(r.band, "Insufficient Evidence");
});

test("independent evidence outranks self-declared evidence", () => {
  assert.equal(
    anchorFromEvidence([
      { metric: "ethics_claims", level: "official", score: 1 },
      { metric: "ethics_claims", level: "independent", score: 0 },
    ]),
    0,
  );
  assert.equal(
    anchorFromEvidence([
      { metric: "packaging_circularity", level: "official", score: 1 },
      { metric: "packaging_circularity", level: "official", score: 2 },
    ]),
    2,
  );
  assert.equal(anchorFromEvidence([]), null);
});

test("band thresholds", () => {
  assert.equal(bandForScore(80), "Excellent");
  assert.equal(bandForScore(79), "Strong");
  assert.equal(bandForScore(65), "Strong");
  assert.equal(bandForScore(64), "Moderate");
  assert.equal(bandForScore(45), "Moderate");
  assert.equal(bandForScore(44), "Weak");
});

test("confidence", () => {
  const anchors = {
    packaging_circularity: 1,
    ingredients_sourcing: 1,
    manufacturing_impact: null,
    ethics_claims: 2,
  } as const;
  const official = [
    { metric: "packaging_circularity", level: "official", score: 1 },
    { metric: "ingredients_sourcing", level: "official", score: 1 },
    { metric: "ethics_claims", level: "independent", score: 2 },
  ] as const;
  assert.equal(confidenceFor([...official], anchors, 80), "Medium");
  assert.equal(confidenceFor([...official], anchors, 65), "Low");
});
