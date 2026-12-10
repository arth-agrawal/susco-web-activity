# SusCo cosmetics scoring method (v1)

This method scores the 491 beauty listings imported from
`data/catalogue/SusCo_Cosmetics_Catalogue_India.xlsx`. The workbook's
"Method and sources" sheet defines it. The code is in
`src/lib/scoring/evidence-method.ts` and its tests are in
`src/lib/scoring/evidence-method.test.ts`. Fashion and food products on the
site remain illustrative previews and do not use this method.

## Metrics and weights

| Metric | Weight | What counts |
|---|---|---|
| Packaging & circularity | 35% | Pack and closure materials, documented recycled content, verified refills for the same product, disposal or take-back routes. Evidence for the exact pack counts more than brand-wide programmes. |
| Ingredients & sourcing | 25% | Product-specific ingredient disclosure and traceable sourcing for substantiated claims. Certified inputs count only within the certification's scope. |
| Manufacturing impact | 20% | Water, energy, waste or emissions figures tied to the relevant site or product, with boundary, year and method recorded. |
| Ethics & claims | 20% | Third-party evidence for animal-testing policy, supply-chain practice or a specific claim, recorded with what it covers (company, brand, formula, pack). |

## Scoring

- **Scale.** Each metric gets a 0–4 anchor:
  - 0: criterion unmet
  - 1: limited practice
  - 2: partial performance
  - 3: well-supported performance
  - 4: strong documented performance
- **Missing evidence.** A metric with no evidence is **not assessed** (blank). It is never scored zero.
- **Overall score.** `100 × Σ(weight × anchor ÷ 4) ÷ Σ(weights of assessed metrics)`, rounded.
- **Coverage.** Assessed weight ÷ applicable weight. An overall score is published only at **70% coverage or more**, using unrounded coverage. Below that, the band is "Insufficient Evidence" and no number is shown anywhere public. The provisional figure is kept in data for reviewers only.
- **Bands:**
  - 80 and above: Excellent
  - 65–79: Strong
  - 45–64: Moderate
  - below 45: Weak
- **Evidence ranking.** Independent evidence (a registry or issuer database) outranks the brand's or retailer's own statements for the same metric. Within one level, the strongest record wins.
- **Confidence:**
  - High: every assessed metric has independent evidence.
  - Low: coverage is below 70%, or any assessed metric rests only on a retailer listing.
  - Medium: everything else.

## How evidence is mapped to anchors

These mappings are SusCo's judgement. The workbook defines the anchor labels but not per-metric thresholds, and a reviewer can change them.

| Evidence | Metric | Anchor | Level |
|---|---|---|---|
| Full ingredient list (5+ ingredients) on the product's own page | Ingredients | 1 | Brand (or retailer) |
| Brand appears in the COSMOS certified products directory (Juicy Chemistry). Product-level scope not confirmed. | Ingredients | 2 | Independent |
| Brand states a named certification covering its products | Ingredients | 2 | Brand |
| A documented take-back route the shopper can use (Plum #Empties4Good) | Packaging | 2 | Brand |
| A pack-level statement about refill, plastic-free, recycled content or material on the product page | Packaging | 2 | Brand |
| A general recyclability or recycled-material statement, or a plastic offset / "plastic positive" claim | Packaging | 1 | Brand |
| A packaging sentence on the product's page that is repeated word-for-word on 3+ of the brand's pages (e.g. Lotus Herbals) | Packaging | 1 | Brand |
| Listed as cruelty-free by PETA Beauty Without Bunnies (a signed assurance, not an audit) | Ethics | 2 | Independent, brand-wide |
| PETA lists the company as testing on animals | Ethics | 0 | Independent, company-wide |
| The product page says "cruelty-free" with no registry listing | Ethics | 1 | Brand |

The following are not counted:
- Absence from a registry.
- Opt-in "plastic neutral at checkout" schemes.
- Statements that repeat on 40% or more of a brand's product pages. These are treated as site boilerplate.

Brand-wide evidence applies to every product of that brand and is labelled "brand-wide" on product pages.

## Sources checked (10 Dec 2026)

- **Product pages.** All 491 listing URLs. Fetched one at a time with a 5-second delay and an identifying user agent, then interleaved across hosts. Blocked pages were not retried around their protection. Pages where the store showed "not found" are flagged on the product page.
- **PETA Beauty Without Bunnies.** All 28 brands looked up:
  - Listed cruelty-free: Colorbar, Deconstruct, Dot & Key, Fix My Curls, Juicy Chemistry, Just Herbs, Lakmé, MARS, mCaffeine, Pilgrim, Plum, RENÉE, SUGAR, Swiss Beauty.
  - Listed as testing: Neutrogena (Johnson & Johnson).
  - Listed as "may not be cruelty-free" (shown as a note, not scored): CeraVe, Cetaphil, The Face Shop.
  - Not found: the rest.
- **COSMOS products directory.** Juicy Chemistry is listed. These nine are not: Earth Rhythm, Just Herbs, Plum, Pilgrim, Deconstruct, Re'equil, Minimalist, Lotus Herbals and mCaffeine.
- **Brand pages.**
  - Plum: recycle page and FAQ.
  - Juicy Chemistry: sustainability and certifications pages.
  - Earth Rhythm: 2021 sustainability post.
  - mCaffeine: 2026 article.
  - Pilgrim: home page.
  - HUL (Lakmé's parent): its pages refused automated reading and were not used.
- **Not yet counted:**
  - Leaping Bunny: its directory needs JavaScript and was not searched.
  - The Cruelty Free International directory: only page 1 was read.
  - Open Beauty Facts: packaging data existed only for international versions of CeraVe, Cetaphil, Simple and Neutrogena, which could not be matched to these Indian listings.
  - Manufacturing: no metric evidence was found for any brand.

Because no brand has manufacturing evidence, the most coverage any product can reach is 80%. A product therefore needs packaging, ingredients and ethics evidence together to be scored.

## Reviewer overrides

Fill the "Scoring input" sheet in the workbook:
- the four scores (whole numbers 0–4)
- the evidence URL or note
- the evidence level (independent / official / retailer)

Then re-run the import. A reviewer score replaces the derived anchor for that metric and is shown as "SusCo reviewer assessment".

## Refreshing the data

The source workbook is not committed, because this repository is public. Put it at
`data/catalogue/SusCo_Cosmetics_Catalogue_India.xlsx` before running the scripts.
The site build itself only needs `src/lib/data/catalogue/catalogue.generated.json`.

```bash
npm run catalogue:collect -- --cache /path/to/html-cache --delay 5000   # re-read product pages (slow, polite)
npm run catalogue:collect -- --offline --cache /path/to/html-cache       # re-extract from the cache only
npm run catalogue:import                                                 # rebuild catalogue.generated.json
npm test && npm run build:next
```

`brand-evidence.ts` holds the brand and registry evidence by hand, with a source URL and check date on every record. Update it when a brand's registry status or published evidence changes.
