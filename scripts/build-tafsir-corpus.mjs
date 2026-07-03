// Builds an offline tafsir corpus from the open spa5k/tafsir_api dataset
// (jsDelivr CDN). Downloads per-surah files (114 per edition) and writes one
// JSON per edition: { slug, name, language, count, ayat: { "surah:ayah": text } }.
//
// Usage: npm run build:tafsir

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(rootDir, "src", "data", "tafsir");
const CDN = "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir";
const MAX_CHARS = Number(process.env.TAFSIR_MAX_CHARS ?? "3000");
const CONCURRENCY = 8;

const EDITIONS = [
  { slug: "ar-tafsir-al-mukhtasar", name: "المختصر في التفسير", language: "ar" },
  { slug: "ar-tafsir-as-saadi", name: "تفسير السعدي", language: "ar" },
  { slug: "ar-tafsir-ibn-kathir", name: "تفسير ابن كثير", language: "ar" },
  { slug: "en-tafsir-al-mukhtasar", name: "Al-Mukhtasar (English)", language: "en" },
  { slug: "en-tafisr-ibn-kathir", name: "Tafsir Ibn Kathir (English)", language: "en" },
];

function stripHtml(value) {
  return String(value ?? "")
    .replace(/<br\s*\/?>(?=)/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text) {
  if (text.length <= MAX_CHARS) return text;
  const cut = text.lastIndexOf(" ", MAX_CHARS);
  return text.slice(0, cut > 0 ? cut : MAX_CHARS).trim() + " …";
}

async function fetchJson(url, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      lastError = e;
      await new Promise((res) => setTimeout(res, 500 * (i + 1)));
    }
  }
  throw lastError;
}

async function buildEdition(edition) {
  const ayat = {};
  const surahs = Array.from({ length: 114 }, (_, i) => i + 1);

  for (let start = 0; start < surahs.length; start += CONCURRENCY) {
    const batch = surahs.slice(start, start + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (surah) => {
        try {
          return await fetchJson(`${CDN}/${edition.slug}/${surah}.json`);
        } catch {
          return [];
        }
      }),
    );
    for (const list of results) {
      for (const entry of Array.isArray(list) ? list : []) {
        const text = truncate(stripHtml(entry.text));
        if (text) ayat[`${entry.surah}:${entry.ayah}`] = text;
      }
    }
  }

  return ayat;
}

mkdirSync(outDir, { recursive: true });
const manifest = [];

for (const edition of EDITIONS) {
  const ayat = await buildEdition(edition);
  const count = Object.keys(ayat).length;
  writeFileSync(join(outDir, `${edition.slug}.json`), JSON.stringify({ ...edition, count, ayat }));
  manifest.push({ ...edition, count });
  console.log(`${edition.slug}: ${count} ayat`);
}

writeFileSync(join(outDir, "editions.json"), JSON.stringify(manifest, null, 2));
console.log(`\nWrote ${manifest.length} tafsir editions to ${outDir}`);
