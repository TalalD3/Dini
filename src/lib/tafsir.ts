// Offline tafsir lookup. Tafsir is keyed by ayah (surah:ayah), so this is a
// direct lookup — no embeddings needed. Used by the TAFSIR_LOOKUP retrieval path
// to ground "what does this ayah mean?" answers in real tafsir with citations.

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export type TafsirSource = { edition: string; text: string };

type Edition = { slug: string; name: string; language: string; count: number };
type EditionFile = { slug: string; name: string; language: string; ayat: Record<string, string> };

const DIR = join(process.cwd(), "src", "data", "tafsir");
const MANIFEST_PATH = join(DIR, "editions.json");

let manifestCache: Edition[] | undefined;
const editionCache = new Map<string, EditionFile | null>();

// Preference order per language: concise first, then comprehensive.
const PREFERRED: Record<"ar" | "en", string[]> = {
  ar: ["ar-tafsir-al-mukhtasar", "ar-tafsir-as-saadi", "ar-tafsir-ibn-kathir"],
  en: ["en-tafsir-al-mukhtasar", "en-tafisr-ibn-kathir"],
};

function loadManifest(): Edition[] {
  if (manifestCache === undefined) {
    try {
      manifestCache = existsSync(MANIFEST_PATH) ? (JSON.parse(readFileSync(MANIFEST_PATH, "utf8")) as Edition[]) : [];
    } catch {
      manifestCache = [];
    }
  }
  return manifestCache;
}

function loadEdition(slug: string): EditionFile | null {
  if (editionCache.has(slug)) return editionCache.get(slug) ?? null;
  let data: EditionFile | null = null;
  try {
    const path = join(DIR, `${slug}.json`);
    if (existsSync(path)) data = JSON.parse(readFileSync(path, "utf8")) as EditionFile;
  } catch {
    data = null;
  }
  editionCache.set(slug, data);
  return data;
}

export function isTafsirAvailable(): boolean {
  return loadManifest().length > 0;
}

/** Tafsir excerpts for an ayah, in the user's language (fr falls back to en), concise first. */
export function getTafsirForAyah(
  surah: number,
  ayah: number,
  language: "ar" | "en" | "fr",
  max = 2,
): TafsirSource[] {
  const lang: "ar" | "en" = language === "ar" ? "ar" : "en";
  const key = `${surah}:${ayah}`;
  const sources: TafsirSource[] = [];

  for (const slug of PREFERRED[lang]) {
    if (sources.length >= max) break;
    const edition = loadEdition(slug);
    const text = edition?.ayat?.[key];
    if (text) sources.push({ edition: edition.name, text });
  }
  return sources;
}

/** Warm the tafsir editions into memory at startup. */
export function warmTafsir(): void {
  for (const edition of loadManifest()) loadEdition(edition.slug);
}
