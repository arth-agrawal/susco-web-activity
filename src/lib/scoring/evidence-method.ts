/**
 * SusCo cosmetics scoring method (from the catalogue workbook, "Method and sources").
 *
 * - Four metrics, each scored on the 0–4 anchor scale from evidence:
 *   0 criterion unmet · 1 limited practice · 2 partial performance ·
 *   3 well-supported performance · 4 strong documented performance.
 * - A metric with no evidence is left blank (null). Blank is "not assessed",
 *   never zero.
 * - Overall = 100 × Σ(weight × score ÷ 4) ÷ Σ(weights of assessed metrics).
 * - Coverage = assessed weight ÷ applicable weight. An overall score is only
 *   published at or above the coverage threshold (70% in the pilot).
 *
 * This file must stay free of path aliases and runtime imports so the
 * Node test runner can load it directly.
 */
import type {
  ConfidenceLevel,
  SustainabilityBand,
  SustainabilityMetric,
} from "../types/scoring";

export const EVIDENCE_METHOD_VERSION = "susco-cosmetics-v1";
export const PUBLISH_COVERAGE_THRESHOLD = 70;

export type EvidenceMetricKey =
  | "packaging_circularity"
  | "ingredients_sourcing"
  | "manufacturing_impact"
  | "ethics_claims";

export type AnchorScore = 0 | 1 | 2 | 3 | 4;

/** Who stands behind a piece of evidence, from strongest to weakest. */
export type EvidenceLevel = "independent" | "official" | "retailer";

/** What the evidence actually covers. */
export type EvidenceScope = "product" | "brand" | "company";

export const evidenceMetricDefinitions: Record<
  EvidenceMetricKey,
  Omit<SustainabilityMetric, "score">
> = {
  packaging_circularity: {
    key: "packaging_circularity",
    label: "Packaging & circularity",
    shortLabel: "Packaging",
    description:
      "Pack and closure materials, documented recycled content, verified refills for the same product, and disposal or take-back routes. Evidence for the exact pack counts more than brand-wide programmes.",
    weight: 35,
  },
  ingredients_sourcing: {
    key: "ingredients_sourcing",
    label: "Ingredients & sourcing",
    shortLabel: "Ingredients",
    description:
      "Product-specific ingredient disclosure and traceable sourcing for substantiated claims. Certified inputs count only within the certification’s scope.",
    weight: 25,
  },
  manufacturing_impact: {
    key: "manufacturing_impact",
    label: "Manufacturing impact",
    shortLabel: "Making",
    description:
      "Water, energy, waste or emissions figures tied to the relevant site or product, with boundaries, year and method recorded.",
    weight: 20,
  },
  ethics_claims: {
    key: "ethics_claims",
    label: "Ethics & claims",
    shortLabel: "Ethics",
    description:
      "Third-party evidence for animal-testing policy, supply-chain practices or a specific claim, recorded with what it covers: company, brand, formula or pack.",
    weight: 20,
  },
};

export const evidenceMetricOrder: EvidenceMetricKey[] = [
  "packaging_circularity",
  "ingredients_sourcing",
  "manufacturing_impact",
  "ethics_claims",
];

export const anchorLabels: Record<AnchorScore, string> = {
  0: "Criterion unmet",
  1: "Limited practice",
  2: "Partial performance",
  3: "Well-supported performance",
  4: "Strong documented performance",
};

export type MetricAnchors = Record<EvidenceMetricKey, AnchorScore | null>;

export type EvidenceScoreResult = {
  metrics: SustainabilityMetric[];
  /** Assessed weight ÷ applicable weight, 0–100, rounded. */
  coverage: number;
  /** Present only when coverage reaches the publishing threshold. */
  numericScore?: number;
  /** The unrounded overall, even below the threshold, for reviewers. */
  provisionalScore?: number;
  band: SustainabilityBand;
};

export function bandForScore(score: number): Exclude<
  SustainabilityBand,
  "Insufficient Evidence"
> {
  if (score >= 80) return "Excellent";
  if (score >= 65) return "Strong";
  if (score >= 45) return "Moderate";
  return "Weak";
}

export function computeEvidenceScore(
  anchors: MetricAnchors,
  applicable: Partial<Record<EvidenceMetricKey, boolean>> = {},
  threshold = PUBLISH_COVERAGE_THRESHOLD,
): EvidenceScoreResult {
  let applicableWeight = 0;
  let assessedWeight = 0;
  let weightedSum = 0;

  const metrics = evidenceMetricOrder.map((key) => {
    const definition = evidenceMetricDefinitions[key];
    const isApplicable = applicable[key] ?? true;
    const anchor = isApplicable ? anchors[key] : null;
    if (isApplicable) applicableWeight += definition.weight;
    if (anchor !== null) {
      assessedWeight += definition.weight;
      weightedSum += definition.weight * (anchor / 4);
    }
    return {
      ...definition,
      score: anchor === null ? null : anchor * 25,
      anchor,
      applicable: isApplicable,
    } satisfies SustainabilityMetric;
  });

  const rawCoverage =
    applicableWeight === 0 ? 0 : (assessedWeight / applicableWeight) * 100;
  const coverage = Math.round(rawCoverage);
  const provisionalScore =
    assessedWeight === 0
      ? undefined
      : Math.round((100 * weightedSum) / assessedWeight);
  const publishable = provisionalScore !== undefined && rawCoverage >= threshold;

  return {
    metrics,
    coverage,
    provisionalScore,
    numericScore: publishable ? provisionalScore : undefined,
    band: publishable ? bandForScore(provisionalScore) : "Insufficient Evidence",
  };
}

export type ScoredEvidence = {
  metric: EvidenceMetricKey;
  level: EvidenceLevel;
  score: AnchorScore;
};

/**
 * Turn the evidence for one metric into its 0–4 anchor.
 * Independent evidence takes precedence over self-declared or retailer
 * evidence for the same metric; within a level the strongest record wins.
 */
export function anchorFromEvidence(
  records: ScoredEvidence[],
): AnchorScore | null {
  if (records.length === 0) return null;
  const independent = records.filter((r) => r.level === "independent");
  const pool = independent.length > 0 ? independent : records;
  return pool.reduce<AnchorScore>(
    (best, r) => (r.score > best ? r.score : best),
    0,
  );
}

/**
 * Confidence describes how well the evidence supports the rating:
 * High when every assessed metric has independent evidence,
 * Low when coverage is below the threshold or a metric rests only on a
 * retailer listing, Medium otherwise.
 */
export function confidenceFor(
  records: ScoredEvidence[],
  anchors: MetricAnchors,
  coverage: number,
  threshold = PUBLISH_COVERAGE_THRESHOLD,
): ConfidenceLevel {
  if (coverage < threshold) return "Low";
  const assessed = evidenceMetricOrder.filter((k) => anchors[k] !== null);
  const levelsFor = (k: EvidenceMetricKey) =>
    records.filter((r) => r.metric === k).map((r) => r.level);
  if (assessed.some((k) => levelsFor(k).every((l) => l === "retailer")))
    return "Low";
  if (assessed.every((k) => levelsFor(k).includes("independent")))
    return "High";
  return "Medium";
}
