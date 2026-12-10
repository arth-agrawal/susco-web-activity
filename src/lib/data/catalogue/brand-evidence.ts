/**
 * Brand- and company-level evidence for the cosmetics catalogue.
 *
 * Every record was read at its source on the check date. Scores use the
 * workbook's 0–4 anchors and the rules in docs/SCORING_METHOD.md:
 *
 * - Ethics: a PETA "Beauty Without Bunnies" cruelty-free listing is
 *   independent, brand-level evidence of a non-animal-testing assurance
 *   (signed statement, not an audit) → 2. PETA listing a company as testing
 *   on animals is independent evidence the criterion is unmet → 0.
 * - Packaging: an offset or "plastic neutral/positive" claim, or a general
 *   statement that packaging is recycled or recyclable → 1. A documented
 *   take-back route the shopper can use for the product → 2.
 * - Ingredients: a named certification the brand says covers its products,
 *   not yet confirmed with the issuer → 2.
 *
 * Absence from a registry search is not recorded as evidence.
 */
import type {
  AnchorScore,
  EvidenceLevel,
  EvidenceMetricKey,
  EvidenceScope,
} from "@/lib/scoring/evidence-method";

export type CatalogueEvidence = {
  id: string;
  metric: EvidenceMetricKey;
  score: AnchorScore;
  level: EvidenceLevel;
  scope: EvidenceScope;
  /** Short headline shown in the evidence list. */
  claim: string;
  /** What the evidence shows, and what it does not. */
  summary: string;
  sourceName: string;
  sourceUrl: string;
  /** Date shown on the source, when it has one. */
  sourceDate?: string;
  checkedAt: string;
};

type BrandEvidence = Omit<CatalogueEvidence, "id">;

const CHECKED = "2026-12-10";

function petaCrueltyFree(company: string, slugOrUrl: string): BrandEvidence {
  return {
    metric: "ethics_claims",
    score: 2,
    level: "independent",
    scope: "brand",
    claim: `${company} is listed as cruelty-free by PETA`,
    summary:
      "PETA’s Beauty Without Bunnies database lists the company as cruelty-free: it has signed PETA’s assurance that neither ingredients nor finished products are tested on animals, including by suppliers. This is a signed statement covering the whole brand, not an audit of this product.",
    sourceName: "PETA Beauty Without Bunnies",
    sourceUrl: slugOrUrl.startsWith("https://")
      ? slugOrUrl
      : `https://crueltyfree.peta.org/company/${slugOrUrl}/`,
    checkedAt: CHECKED,
  };
}

export const brandEvidence: Record<string, BrandEvidence[]> = {
  Colorbar: [petaCrueltyFree("Colorbar Cosmetics", "colorbar-cosmetics")],
  Deconstruct: [
    petaCrueltyFree("Deconstruct (Baypure Lifestyle)", "deconstruct-baypure-lifestyle"),
  ],
  "Dot & Key": [petaCrueltyFree("Dot & Key Skincare", "dot-key-skincare")],
  "Fix My Curls": [
    petaCrueltyFree("Fix My Curls", "fixmycurls-india-private-limited"),
  ],
  "Just Herbs": [petaCrueltyFree("Just Herbs", "just-herbs")],
  Lakmé: [petaCrueltyFree("Lakmé (Unilever)", "lakme-unilever")],
  "MARS Cosmetics": [
    petaCrueltyFree("MARS Cosmetics", "mars-cosmetics-private-limited"),
  ],
  "SUGAR Cosmetics": [
    petaCrueltyFree(
      "SUGAR Cosmetics (Vellvette Lifestyle)",
      "sugar-cosmetics-vellvette-lifestyle",
    ),
  ],
  "Swiss Beauty": [petaCrueltyFree("Swiss Beauty Cosmetics", "swiss-beauty-cosmetics")],
  RENÉE: [petaCrueltyFree("RENEE Cosmetics", "renee-cosmetics")],
  Pilgrim: [
    petaCrueltyFree("Pilgrim", "pilgrim"),
    {
      metric: "packaging_circularity",
      score: 1,
      level: "official",
      scope: "brand",
      claim: "Pilgrim says it is “plastic positive”",
      summary:
        "Pilgrim’s website lists “Plastic positive: we recover more plastic than we put out” as a brand promise. This is a brand-wide recovery claim; it does not describe this product’s pack, its materials or recycled content, and no verifier is named.",
      sourceName: "Pilgrim website",
      sourceUrl: "https://discoverpilgrim.com/",
      checkedAt: CHECKED,
    },
  ],
  Plum: [
    petaCrueltyFree("Plum Goodness", "plum-goodness"),
    {
      metric: "packaging_circularity",
      score: 2,
      level: "official",
      scope: "brand",
      claim: "Plum runs a take-back programme for plastic empties (#Empties4Good)",
      summary:
        "Plum offers free pickup of plastic bottles, caps and jars from its products for recycling, with shopping credit per empty returned. This is a usable take-back route; recycling outcomes are not independently reported.",
      sourceName: "Plum — Empties4Good",
      sourceUrl: "https://plumgoodness.com/pages/recycle",
      checkedAt: CHECKED,
    },
    {
      metric: "packaging_circularity",
      score: 1,
      level: "official",
      scope: "brand",
      claim: "Plum says most of its packaging is recyclable (PET, PP, PE)",
      summary:
        "Plum’s FAQ states that most of its packaging is recyclable and names the plastics it uses. “Most” means not every pack; the specific pack for this product is not identified.",
      sourceName: "Plum — FAQs",
      sourceUrl: "https://plumgoodness.com/pages/faqs",
      checkedAt: CHECKED,
    },
  ],
  mCaffeine: [
    petaCrueltyFree("mCaffeine", "https://crueltyfree.peta.org/?s=mCaffeine"),
    {
      metric: "packaging_circularity",
      score: 1,
      level: "official",
      scope: "brand",
      claim: "mCaffeine says it has a “Zero Plastic Footprint” through offsetting",
      summary:
        "An mCaffeine article says the brand offsets its plastic use. Offsetting funds collection elsewhere; it does not change this product’s pack. No certificate or verifier is named on the page.",
      sourceName: "mCaffeine blog",
      sourceUrl:
        "https://www.mcaffeine.com/blogs/news/how-to-build-eco-friendly-skincare-routine",
      sourceDate: "2026-01-13",
      checkedAt: CHECKED,
    },
  ],
  "Juicy Chemistry": [
    petaCrueltyFree("Juicy Chemistry", "juicy-chemistry"),
    {
      metric: "packaging_circularity",
      score: 1,
      level: "official",
      scope: "brand",
      claim: "Juicy Chemistry says its packaging is recycled and recyclable",
      summary:
        "The brand’s sustainability page says products are minimally packaged with recycled and recyclable materials. It does not give recycled-content figures for any pack. Its plastic-neutral option is an opt-in contribution at checkout, so it is not credited here.",
      sourceName: "Juicy Chemistry — Sustainability",
      sourceUrl: "https://juicychemistry.com/pages/sustainability",
      checkedAt: CHECKED,
    },
    {
      metric: "ingredients_sourcing",
      score: 2,
      level: "independent",
      scope: "brand",
      claim: "Juicy Chemistry appears in the COSMOS certified products directory",
      summary:
        "The COSMOS-standard directory lists Juicy Chemistry as a company and brand with certified products. The directory could not be filtered to show which products are covered, so this is credited at brand level only, not as certification of this exact product.",
      sourceName: "COSMOS products directory",
      sourceUrl: "https://www.cosmos-standard.org/en/databases/products-directory/",
      checkedAt: CHECKED,
    },
    {
      metric: "ingredients_sourcing",
      score: 2,
      level: "official",
      scope: "brand",
      claim: "Juicy Chemistry says its products are certified organic by Ecocert (COSMOS)",
      summary:
        "The brand states it has been certified organic by Ecocert France under the COSMOS standard since 2017, with annual audits. The product-level certificate has not been matched to this exact listing.",
      sourceName: "Juicy Chemistry — Certifications",
      sourceUrl: "https://juicychemistry.com/pages/certifications",
      checkedAt: CHECKED,
    },
  ],
  "Earth Rhythm": [
    {
      metric: "packaging_circularity",
      score: 1,
      level: "official",
      scope: "brand",
      claim: "Earth Rhythm says it uses recycled plastic in its packaging",
      summary:
        "A 2021 brand article says its packaging uses recycled plastic. It gives no recycled-content figure or pack detail, and the article is several years old. The same article describes plastic neutrality only as a goal.",
      sourceName: "Earth Rhythm blog",
      sourceUrl: "https://earthrhythm.com/blogs/blogs/approach-towards-sustainability",
      sourceDate: "2021-11-24",
      checkedAt: CHECKED,
    },
  ],
  Neutrogena: [
    {
      metric: "ethics_claims",
      score: 0,
      level: "independent",
      scope: "company",
      claim: "PETA lists Neutrogena (Johnson & Johnson) as testing on animals",
      summary:
        "PETA’s database lists Neutrogena (Johnson & Johnson) as not cruelty-free because the company tests on animals. This applies to the company, not a specific product.",
      sourceName: "PETA Beauty Without Bunnies",
      sourceUrl: "https://crueltyfree.peta.org/?s=Neutrogena",
      checkedAt: CHECKED,
    },
  ],
};

/** Known gaps or conflicts shown with the brand’s products. */
export const brandNotes: Record<string, string[]> = {
  "Earth Rhythm": [
    "A 2021 Earth Rhythm article describes the brand as PETA-approved. No Earth Rhythm entry was found in PETA’s cruelty-free database when checked on 10 Dec 2026, so that claim is not credited here.",
  ],
  CeraVe: [
    "PETA lists CeraVe (L’Oréal) as “may not be cruelty-free”: the company has not signed PETA’s assurance.",
  ],
  Cetaphil: [
    "PETA lists Cetaphil as “may not be cruelty-free”: the company has not signed PETA’s assurance.",
  ],
  "The Face Shop": [
    "PETA lists The Face Shop as “may not be cruelty-free”: the company has not signed PETA’s assurance.",
  ],
  Minimalist: ["PETA’s database had no Minimalist entry when checked on 10 Dec 2026."],
  Foxtale: ["PETA’s database had no Foxtale entry when checked on 10 Dec 2026."],
};
