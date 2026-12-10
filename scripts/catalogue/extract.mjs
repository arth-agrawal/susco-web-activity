// Extraction rules for product-page text (visible text, one element per line).
// They only look for what the brand states about this exact product. Lines that
// repeat across most of a brand's pages are dropped later as site boilerplate.

/** Words that appear in almost every INCI list. Used to tell a list from prose. */
const INCI_HINT =
  /\b(aqua|water|glycerin|glycol|dimethicone|phenoxyethanol|tocopher|parfum|fragrance|ci \d{5}|talc|mica|cera\b|oil|extract|acid|alcohol|butter|gum|sodium|potassium|silica|oxide|stearate|glucoside|polymer|copolymer|ceramide|panthenol|niacinamide|edta|benzoate|methicone|triglyceride|lecithin|betaine|xanthan|squalane|caprylyl|cetearyl|carbomer|hexanediol)\b/i;

const NOT_FOUND =
  /\b(page not found|404 not found|this page could not be found|might have been removed, had its name changed)\b/i;

export function isNotFoundPage(text) {
  return text.length < 4000 && NOT_FOUND.test(text);
}

function looksLikeIngredient(token) {
  const t = token.trim();
  // "(and)" blends can be long; plain names are not
  if (t.length < 2 || t.length > (/\(and\)/i.test(t) ? 260 : 110)) return false;
  if (!/^[\p{Lu}\d(\[{"']/u.test(t)) return false; // INCI names start capitalised
  if (/=>|[{}<>]|\*\*|\\n|":/.test(t)) return false; // page data or markup, not a name
  if (/[.!?]\s+\p{Lu}\p{Ll}+\s+\p{Ll}+/u.test(t)) return false; // a sentence
  if (/\b(you|your|we|our|helps?|skin|hair|apply|use|daily|reviews?|cart|shop|offer)\b/i.test(t))
    return false;
  return true;
}

function clean(list) {
  return list
    .map((p) =>
      p
        .replace(/\s+/g, " ")
        .replace(/^(?:full |all |see full )?ingredients?(?: list)?\s*[:\-–]\s*/i, "")
        .replace(/[.*]+$/, "")
        .trim(),
    )
    .filter(Boolean);
}

/** Comma-separated lists on one line ("Aqua, Glycerin, ..."). */
function commaLists(lines) {
  const found = [];
  for (const line of lines) {
    if ((line.match(/,/g) || []).length < 4) continue;
    // split on commas that are not inside parentheses or between digits (1,3-)
    const tokens = line.split(/,(?![^()]*\))(?!\d)/);
    let run = [];
    const flush = () => {
      if (run.length >= 5) found.push(run);
      run = [];
    };
    for (const raw of tokens) {
      const token = raw.trim();
      if (looksLikeIngredient(token)) run.push(token);
      else {
        // a list often ends with "Last Ingredient. Some other text"
        const head = token.split(/\.\s|\s\|\s/)[0].trim();
        if (run.length && looksLikeIngredient(head)) run.push(head);
        flush();
      }
    }
    flush();
  }
  return found.filter(
    (run) => run.filter((t) => INCI_HINT.test(t)).length >= Math.min(3, run.length - 2),
  );
}

/** One ingredient per line after an "Ingredients" heading (e.g. Lakmé). */
function lineLists(lines) {
  const found = [];
  lines.forEach((line, i) => {
    if (!/^(?:full |all |product )?ingredients?(?: list)?\s*[:\-–]?$/i.test(line)) return;
    const run = [];
    for (let j = i + 1; j < Math.min(lines.length, i + 80); j++) {
      const l = lines[j];
      if (!looksLikeIngredient(l) || l.length > 70) break;
      if (/^(information|product details|additional information|how to use|benefits|faqs?|reviews?|description|details)$/i.test(l))
        continue;
      run.push(l);
    }
    const hinted = run.filter((t) => INCI_HINT.test(t)).length;
    if (run.length >= 4 && hinted >= 3 && hinted / run.length >= 0.6 && !run.some((t) => /view all|shop|explore/i.test(t)))
      found.push(run);
  });
  return found;
}

/** Ingredient tables: Ingredient | Ingredient Type | Source | Benefit (e.g. Pilgrim). */
function tableLists(lines) {
  const found = [];
  lines.forEach((line, i) => {
    if (!/^ingredient(?: name)?$/i.test(line) || !/^ingredient type$/i.test(lines[i + 1] || ""))
      return;
    let width = 2;
    while (width < 6 && !/^(?:one |key )?(benefit|function|purpose)s?$/i.test(lines[i + width] || "")) width++;
    width += 1;
    const run = [];
    for (let j = i + width; j + width - 1 < lines.length; j += width) {
      const name = lines[j];
      if (!looksLikeIngredient(name) || /^(ingredients?(?: name)?|ingredient type|source|(?:one )?benefit|view all|kits|faqs?)$/i.test(name)) break;
      run.push(name);
    }
    if (run.length >= 4) found.push(run);
  });
  return found;
}

/** Re-join comma lists that the page split across elements. */
function joinWrappedLists(lines) {
  const out = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    const prevIsList = prev && (prev.match(/,/g) || []).length >= 3 && !/[.!?:]$/.test(prev);
    const continues = /,/.test(line.slice(0, 90)) || /,$/.test(prev ?? "") || /\(and\)$/i.test(prev ?? "");
    if (prevIsList && continues) out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
  }
  return out;
}

export function extractIngredients(text) {
  const lines = joinWrappedLists(
    text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
  );
  const candidates = [...tableLists(lines), ...commaLists(lines), ...lineLists(lines)]
    .map(clean)
    .filter((l) => l.length >= 4);
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => b.length - a.length)[0];
}

const PACK_PATTERNS = [
  { re: /\brefill(?:able)?\s+(?:pack|pouch|bottle|cartridge|jar|option)\b[^.|\n]{0,120}/i, kind: "refill" },
  { re: /\b(?:plastic[- ]free|zero[- ]waste)\s+(?:format|packaging|pack)\b[^.|\n]{0,120}/i, kind: "plastic-free" },
  { re: /\b(?:100%\s+)?recyclable\s+(?:glass|aluminium|aluminum|paper|packaging|pack|bottle|tube|jar|carton)\b[^.|\n]{0,120}/i, kind: "recyclable" },
  { re: /\b(?:made (?:with|from)|uses?)\s+\d{1,3}\s*%\s+(?:recycled|PCR|post[- ]consumer)[^.|\n]{0,120}/i, kind: "recycled-content" },
  { re: /\b(?:PCR|post[- ]consumer recycled)\s+(?:plastic|packaging|bottle|tube|jar)\b[^.|\n]{0,120}/i, kind: "recycled-content" },
  { re: /\b(?:packaged|packed|comes|housed)\s+in\s+(?:a\s+)?(?:glass|aluminium|aluminum|paper|biodegradable|compostable)\b[^.|\n]{0,120}/i, kind: "material" },
];

/** Returns [{kind, excerpt, line}] — `line` lets the caller drop boilerplate. */
export function extractPackaging(text) {
  const found = [];
  for (const line of text.split("\n")) {
    for (const { re, kind } of PACK_PATTERNS) {
      const m = line.match(re);
      if (m && !found.some((f) => f.kind === kind)) {
        found.push({ kind, excerpt: m[0].replace(/\s+/g, " ").trim().slice(0, 200), line: line.trim() });
      }
    }
  }
  return found;
}

const CLAIM_PATTERNS = [
  { re: /\bcruelty[- ]free\b/i, claim: "cruelty-free" },
  { re: /\bvegan\b/i, claim: "vegan" },
];

export function extractSelfClaims(text) {
  return CLAIM_PATTERNS.filter(({ re }) => re.test(text)).map(({ claim }) => claim);
}

/** Visible text from HTML: one element per line, scripts and styles removed. */
export function visibleText(html) {
  return html
    .replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|li|div|h\d|tr|td|th|span|a|button|label|summary|dt|dd)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&#8217;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}
