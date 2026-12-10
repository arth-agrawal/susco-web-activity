import type {
  RatingMethod,
  SustainabilityMetric,
  SustainabilityRating,
} from "@/lib/types/scoring";

type StripMetric = Pick<
  SustainabilityMetric,
  "key" | "label" | "shortLabel" | "score" | "anchor" | "weight"
>;

const anchorText = [
  "Criterion unmet",
  "Limited practice",
  "Partial performance",
  "Well-supported performance",
  "Strong documented performance",
];

function metricValue(metric: StripMetric) {
  if (metric.anchor === null || metric.score === null) return null;
  return metric.anchor !== undefined ? `${metric.anchor}/4` : `${metric.score}`;
}

export function MetricStrip({
  metrics,
  compact = false,
}: {
  metrics: StripMetric[];
  compact?: boolean;
}) {
  return (
    <div
      className={`metric-strip ${compact ? "compact" : ""}`}
      style={{ gridTemplateColumns: `repeat(${metrics.length}, minmax(0, 1fr))` }}
      aria-label="Sustainability metric scores"
    >
      {metrics.map((metric) => {
        const value = metricValue(metric);
        return (
          <div
            className={`metric-strip-item ${value === null ? "not-assessed" : ""}`}
            key={metric.key}
            title={
              value === null
                ? `${metric.label}: not assessed (no evidence yet)`
                : metric.anchor !== undefined && metric.anchor !== null
                  ? `${metric.label}: ${metric.anchor} of 4, ${anchorText[metric.anchor]}`
                  : `${metric.label}: ${metric.score} out of 100`
            }
          >
            <span className="metric-strip-number">{value ?? "—"}</span>
            <span className="metric-strip-label">{metric.shortLabel}</span>
            <span className="metric-strip-track" aria-hidden="true">
              <span style={{ width: `${metric.score ?? 0}%` }} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function CoverageMeter({
  coverage,
  threshold = 70,
}: {
  coverage: number;
  threshold?: number;
}) {
  return (
    <div className="coverage-meter">
      <div>
        <span>Evidence coverage</span>
        <strong>{coverage}%</strong>
      </div>
      <span className="coverage-track" aria-hidden="true">
        <span style={{ width: `${coverage}%` }} />
        <i style={{ left: `${threshold}%` }} />
      </span>
      <small>
        Share of the scoring weight with evidence. An overall score is published
        from {threshold}%.
      </small>
    </div>
  );
}

export function MetricScorecard({
  rating,
}: {
  rating: Pick<SustainabilityRating, "metrics" | "coverage"> & {
    method: RatingMethod;
  };
}) {
  if (rating.method === "evidence-v1") {
    return (
      <div className="metric-scorecard">
        <div className="metric-scorecard-heading">
          <div>
            <span className="score-kicker">Four-metric evidence breakdown</span>
            <strong>0–4 per metric</strong>
          </div>
          <p>
            Each metric is scored 0–4 from the evidence below. A metric without
            evidence is “not assessed” and left out, never counted as zero.
          </p>
        </div>
        <div className="metric-scorecard-list">
          {rating.metrics.map((metric) => (
            <div
              className={`metric-score-row ${metric.anchor == null ? "not-assessed" : ""}`}
              key={metric.key}
            >
              <div>
                <span>
                  {metric.label} <small>· {metric.weight}% weight</small>
                </span>
                <strong>
                  {metric.anchor == null
                    ? "Not assessed"
                    : `${metric.anchor}/4 · ${anchorText[metric.anchor]}`}
                </strong>
              </div>
              <span className="metric-score-track" aria-hidden="true">
                <span style={{ width: `${metric.score ?? 0}%` }} />
              </span>
            </div>
          ))}
        </div>
        {rating.coverage !== undefined && (
          <CoverageMeter coverage={rating.coverage} />
        )}
      </div>
    );
  }
  return (
    <div className="metric-scorecard">
      <div className="metric-scorecard-heading">
        <div>
          <span className="score-kicker">Five metric breakdown</span>
          <strong>20% each</strong>
        </div>
        <p>
          Illustrative preview: five equally weighted metrics with example
          scores, not an assessment of a real product.
        </p>
      </div>
      <div className="metric-scorecard-list">
        {rating.metrics.map((metric) => (
          <div className="metric-score-row" key={metric.key}>
            <div>
              <span>{metric.label}</span>
              <strong>{metric.score ?? "—"}</strong>
            </div>
            <span className="metric-score-track" aria-hidden="true">
              <span style={{ width: `${metric.score ?? 0}%` }} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
