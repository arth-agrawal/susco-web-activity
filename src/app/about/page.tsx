import Link from "next/link";
import { ArrowRight, ArrowUpRight, Fingerprint } from "lucide-react";
import { Rating } from "@/components/experience/shared";
import type { SustainabilityBand } from "@/lib/types/scoring";
import {
  anchorLabels,
  evidenceMetricDefinitions,
  evidenceMetricOrder,
  PUBLISH_COVERAGE_THRESHOLD,
} from "@/lib/scoring/evidence-method";
import { getAllProducts } from "@/lib/services/product-service";
import { catalogueSnapshotDate } from "@/lib/data/catalogue";
import { formatIsoDate } from "@/lib/utils/date";

const bands: Array<[SustainabilityBand, string]> = [
  ["Excellent", "80–100 · Strong documented performance across the assessed metrics."],
  ["Strong", "65–79 · Well-supported practice on most assessed metrics."],
  ["Moderate", "45–64 · Partial performance, with clear room to improve."],
  ["Weak", "0–44 · Limited documented practice in the evidence found so far."],
  [
    "Insufficient Evidence",
    `Less than ${PUBLISH_COVERAGE_THRESHOLD}% of the scoring weight has evidence, so no overall score is published.`,
  ],
];

const registries: Array<[string, string]> = [
  ["PETA Beauty Without Bunnies", "https://crueltyfree.peta.org/"],
  ["Leaping Bunny", "https://www.leapingbunny.org/"],
  ["COSMOS certified products", "https://www.cosmos-standard.org/en/databases/products-directory/"],
  ["Open Beauty Facts", "https://world.openbeautyfacts.org/"],
];

export default function AboutPage() {
  const beauty = getAllProducts().filter((p) => p.rating.method === "evidence-v1");
  const scored = beauty.filter((p) => p.rating.numericScore !== undefined).length;
  const brands = new Set(beauty.map((p) => p.brandName)).size;
  return (
    <div className="wrap page-section">
      <section className="approach-hero">
        <div>
          <p className="eyebrow" style={{ marginBottom: 18 }}>
            OUR APPROACH
          </p>
          <h1>
            Less green talk.
            <br />
            <i>More to go on.</i>
          </h1>
          <p>
            You shouldn’t need a research degree to understand the things you
            buy. SusCo brings the available evidence into one clear picture, so
            you can make a choice that feels right for you.
          </p>
          <Link href="/search" className="text-link" style={{ marginTop: 25 }}>
            Explore a product’s story
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="approach-emblem">
          <Fingerprint size={55} strokeWidth={1} />
          <span>
            Independent.
            <br />
            <i>By design.</i>
          </span>
        </div>
      </section>
      <div className="method-grid">
        {[
          [
            "01 / FIND",
            "Start with your everyday.",
            "Search for the product you already had in mind. Beauty, what you wear, or your morning coffee.",
          ],
          [
            "02 / UNDERSTAND",
            "Look beyond the label.",
            "Read the assessment, follow the sources, and see what remains unknown. Compare alternatives side by side.",
          ],
          [
            "03 / CHOOSE",
            "Make it your choice.",
            "Continue to the original retailer when you’re ready. Save and log your choices at your own pace.",
          ],
        ].map(([n, title, description]) => (
          <div key={n}>
            <p className="eyebrow">{n}</p>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
      </div>
      <section className="rating-guide" id="ratings">
        <div>
          <p className="eyebrow" style={{ marginBottom: 15 }}>
            TWO DIFFERENT QUESTIONS
          </p>
          <h2>
            How does it look?
            <br />
            <i>How much do we know?</i>
          </h2>
          <p>
            A rating describes a product’s assessment within its category.
            Evidence confidence describes how well the available information
            supports that assessment. A strong rating with low confidence should
            invite more questions.
          </p>
          <p style={{ marginTop: 20 }}>
            Bands apply to beauty products scored with the evidence method
            below. A low score means little documented practice was found, not
            that a product works badly. Fashion and food are illustrative
            previews with example ratings.
          </p>
        </div>
        <div>
          {bands.map(([band, description]) => (
            <div className="band-row" key={band}>
              <div>
                <Rating band={band} />
              </div>
              <span>{description}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="metric-methodology" aria-labelledby="metric-method-title">
        <div className="metric-method-intro">
          <p className="eyebrow">THE BEAUTY EVIDENCE METHOD</p>
          <h2 id="metric-method-title">
            Four metrics.
            <br />
            <i>Scored only from evidence.</i>
          </h2>
          <p>
            {beauty.length} beauty listings from {brands} brands are scored.
            Each metric gets a 0–4 score from the evidence found:{" "}
            {Object.entries(anchorLabels)
              .map(([n, label]) => `${n} ${label.toLowerCase()}`)
              .join(", ")}
            . A metric without evidence is left blank (“not assessed”), never
            counted as zero. The overall score is the weighted average of the
            assessed metrics, and it is published only when at least{" "}
            {PUBLISH_COVERAGE_THRESHOLD}% of the weight has evidence. Today{" "}
            {scored} of {beauty.length} listings reach that bar.
          </p>
          <p>
            Independent evidence (a registry such as PETA or COSMOS) outranks
            the brand’s own statements for the same metric. Brand-wide
            evidence counts for every product of that brand and is labelled as
            such. Confidence is High only when every assessed metric has
            independent evidence.
          </p>
        </div>
        <div className="metric-method-list">
          {evidenceMetricOrder.map((key, index) => {
            const metric = evidenceMetricDefinitions[key];
            return (
              <article key={key}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{metric.label}</h3>
                  <p>{metric.description}</p>
                </div>
                <strong>{metric.weight}%</strong>
              </article>
            );
          })}
        </div>
        <div className="method-sources">
          <p>
            Evidence comes from each product’s own store page (ingredient
            lists, pack statements, claims), brand pages, and public
            registries. Leaping Bunny’s directory could not be searched
            automatically, so it is not yet counted. This is not a
            certification, and SusCo does not claim formal alignment with any
            standard.
          </p>
          <div>
            {registries.map(([name, href]) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer">
                {name} <ArrowUpRight size={13} />
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="trust-block" style={{ marginTop: 20 }}>
        <div>
          <p className="eyebrow">TRUST IS THE PRODUCT</p>
          <h2>
            The full picture.
            <br />
            <i>Even when it’s incomplete.</i>
          </h2>
        </div>
        <div className="trust-points">
          {[
            [
              "01",
              "Sources you can follow.",
              "Every evidence record links to where it was read, with the date it was checked, who stands behind it, and whether it covers the product or the whole brand.",
            ],
            [
              "02",
              "Room for “we don’t know.”",
              "Missing, outdated or conflicting evidence belongs in the explanation. Missing evidence is not automatically proof of poor performance.",
            ],
            [
              "03",
              "Ratings that can’t be bought.",
              "Brands may submit evidence. They cannot pay for a better rating or ranking.",
            ],
          ].map(([n, title, copy]) => (
            <div className="trust-point" key={n}>
              <span>{n}</span>
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="faq" id="retailers" style={{ marginTop: 65 }}>
        <p className="eyebrow" style={{ marginBottom: 15 }}>
          GOOD QUESTIONS
        </p>
        <h2>A few things worth knowing.</h2>
        {[
          [
            "Do I buy products on SusCo?",
            "You discover and compare here, then follow a clearly named link to the product’s own page on the brand’s website or Tata 1mg. The store handles checkout, payment, delivery and returns. SusCo has no shopping cart.",
          ],
          [
            "Are the ratings and prices live?",
            `Beauty prices and stock are a snapshot taken on ${formatIsoDate(catalogueSnapshotDate)} from each store, so check the store for today’s price. Beauty scores come from the evidence dated on each product page and are refreshed when the catalogue is re-imported. Fashion and food are illustrative previews: their brands, ratings and prices are examples.`,
          ],
          [
            "What does evidence confidence mean?",
            "High, Medium and Low describe the strength and coverage of the information supporting an assessment. Confidence is shown separately from the sustainability band. A source’s age, independence, relevance and remaining gaps all need to be considered.",
          ],
          [
            "Where is my collection saved?",
            "Your saved finds and manually logged choices stay in this browser’s local storage. They are not synced to an account. Clearing browser data removes them. Downloading a story card saves a local image; it does not publish a profile.",
          ],
          [
            "Is visiting a store counted as a purchase?",
            "No. A store visit never counts as a purchase or environmental benefit. If you choose a product, you can manually log it in your collection. You can undo that log any time.",
          ],
          [
            "Do better choices mean buying more?",
            "No. Using what you own, repairing, refilling or deciding not to buy can be considered choices too. This experience helps when you have a decision to make; it does not measure your worth through purchases.",
          ],
        ].map(([q, a], i) => (
          <details key={q} open={i === 0}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <p className="soft-note" style={{ marginTop: 35 }}>
        SusCo ratings describe the evidence we could find. They are not a
        certification, an environmental guarantee, or an endorsement of a
        brand or store.
      </p>
    </div>
  );
}
