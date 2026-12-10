// Reads the SusCo cosmetics catalogue workbook into plain rows.
// The workbook's parts use absolute paths (/xl/...) that common xlsx libraries
// reject, so this reads the sheet XML directly. It handles the cell types the
// workbook uses: str, inlineStr, s (shared), n and b.
import fs from "node:fs";
import { unzipSync, strFromU8 } from "fflate";

export const WORKBOOK_PATH = new URL(
  "../../data/catalogue/SusCo_Cosmetics_Catalogue_India.xlsx",
  import.meta.url,
).pathname;

const decode = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");

const stripNs = (xml) => xml.replace(/<(\/?)[a-z]+:/gi, "<$1");

function columnIndex(ref) {
  const letters = ref.match(/^[A-Z]+/)[0];
  return [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
}

/** Excel serial date → ISO date (1900 date system). */
export function serialToIso(serial) {
  return new Date(Date.UTC(1899, 11, 30) + serial * 86400000).toISOString().slice(0, 10);
}

function parseSheet(xml, shared) {
  const rows = new Map();
  for (const [, rowAttrs, body = ""] of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rowNum = rowAttrs.match(/\br="(\d+)"/)?.[1];
    if (!rowNum) continue;
    const cells = [];
    for (const [, attrs, inner = ""] of body.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attrs.match(/\br="([A-Z]+\d+)"/)?.[1];
      if (!ref) continue;
      const type = attrs.match(/\bt="([^"]+)"/)?.[1] ?? "n";
      let value = null;
      if (type === "inlineStr") value = decode([...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
      else {
        const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        if (v !== undefined) {
          if (type === "s") value = shared[Number(v)];
          else if (type === "str") value = decode(v);
          else if (type === "b") value = v === "1";
          else value = Number(v);
        }
      }
      cells[columnIndex(ref)] = typeof value === "string" ? value.trim() : value;
    }
    rows.set(Number(rowNum), cells);
  }
  return rows;
}

function recordsFrom(rows, headerRow = 4) {
  const headers = rows.get(headerRow) ?? [];
  const out = [];
  for (const [n, cells] of [...rows].sort((a, b) => a[0] - b[0])) {
    if (n <= headerRow) continue;
    const record = {};
    headers.forEach((h, i) => {
      if (h) record[h] = cells[i] ?? null;
    });
    if (Object.values(record).some((v) => v !== null && v !== "")) out.push(record);
  }
  return out;
}

export function readWorkbook(path = WORKBOOK_PATH) {
  const files = unzipSync(new Uint8Array(fs.readFileSync(path)));
  const text = (name) => stripNs(strFromU8(files[name.replace(/^\//, "")]));
  const shared = files["xl/sharedStrings.xml"]
    ? [...text("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
        decode([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")),
      )
    : [];
  const rels = Object.fromEntries(
    [...text("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b([^>]*)\/>/g)].map(([, a]) => [
      a.match(/\bId="([^"]+)"/)[1],
      a.match(/\bTarget="([^"]+)"/)[1].replace(/^\//, "").replace(/^(?!xl\/)/, "xl/"),
    ]),
  );
  const sheets = Object.fromEntries(
    [...text("xl/workbook.xml").matchAll(/<sheet\b([^>]*)\/>/g)].map(([, a]) => [
      decode(a.match(/\bname="([^"]+)"/)[1]),
      rels[a.match(/\bid="([^"]+)"/)[1]],
    ]),
  );
  const sheet = (name) => recordsFrom(parseSheet(text(sheets[name]), shared));

  const catalogue = sheet("Catalogue")
    .filter((r) => r["Listing ID"])
    .map((r) => ({
      ...r,
      "Snapshot date": typeof r["Snapshot date"] === "number" ? serialToIso(r["Snapshot date"]) : r["Snapshot date"],
    }));
  const scoring = sheet("Scoring input").filter((r) => r["Listing ID"]);
  return { catalogue, scoring };
}
