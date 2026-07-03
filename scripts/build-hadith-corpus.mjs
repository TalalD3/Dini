// Downloads the canonical Sunni hadith collections (Arabic + English) from the
// open fawazahmed0/hadith-api dataset (served over jsDelivr CDN — no Cloudflare,
// reachable from Node) and writes a single offline corpus.
//
// Usage:  npm run build:hadith
// Output: src/data/hadith/hadith-corpus.json

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(rootDir, "src", "data", "hadith");
const outputPath = join(outDir, "hadith-corpus.json");

const CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";

// The 6 canonical books + Malik's Muwatta + Nawawi 40 + Qudsi 40.
const BOOKS = [
  { book: "bukhari", label: "Sahih al-Bukhari" },
  { book: "muslim", label: "Sahih Muslim" },
  { book: "abudawud", label: "Sunan Abi Dawud" },
  { book: "tirmidhi", label: "Jami' at-Tirmidhi" },
  { book: "nasai", label: "Sunan an-Nasa'i" },
  { book: "ibnmajah", label: "Sunan Ibn Majah" },
  { book: "malik", label: "Muwatta Malik" },
  { book: "nawawi", label: "Forty Hadith of an-Nawawi" },
  { book: "qudsi", label: "Forty Hadith Qudsi" },
];

async function fetchJson(url, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
  throw lastError;
}

function gradeText(hadith) {
  if (!Array.isArray(hadith?.grades) || hadith.grades.length === 0) return undefined;
  return hadith.grades
    .map((g) => [g.name, g.grade].filter(Boolean).join(": "))
    .filter(Boolean)
    .join(" | ") || undefined;
}

const records = [];

for (const { book, label } of BOOKS) {
  const [ar, en] = await Promise.all([
    fetchJson(`${CDN}/ara-${book}.min.json`),
    fetchJson(`${CDN}/eng-${book}.min.json`).catch(() => null),
  ]);

  const englishByNumber = new Map();
  for (const h of en?.hadiths ?? []) englishByNumber.set(h.hadithnumber, h.text);

  for (const h of ar.hadiths ?? []) {
    const arabic = (h.text ?? "").trim();
    if (!arabic) continue;
    records.push({
      id: `${book}:${h.hadithnumber}`,
      collection: label,
      book,
      number: h.hadithnumber,
      reference: `${label} ${h.hadithnumber}`,
      arabic,
      english: (englishByNumber.get(h.hadithnumber) ?? "").trim() || undefined,
      grade: gradeText(h),
    });
  }

  console.log(`${label}: ${ar.hadiths?.length ?? 0} hadith`);
}

const payload = {
  metadata: {
    generatedAt: new Date().toISOString(),
    source: "fawazahmed0/hadith-api (jsDelivr)",
    books: BOOKS.map((b) => b.book),
    count: records.length,
  },
  hadiths: records,
};

mkdirSync(outDir, { recursive: true });
writeFileSync(outputPath, JSON.stringify(payload), "utf8");
console.log(`\nWrote ${records.length} hadith to ${outputPath}`);
