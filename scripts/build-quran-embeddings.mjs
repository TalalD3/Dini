// Precomputes a local embedding for every Quran verse (offline, no API).
//
// Usage:  npm run build:embeddings
// Resumable: re-run to continue if interrupted.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { embedPassages, LOCAL_EMBEDDING_MODEL } from "./lib/local-embedder.mjs";
import { writeBinary, readBinaryAsMap } from "./lib/embedding-file.mjs";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const quranPath = join(rootDir, "src", "data", "quran", "quran-verses.json");
const binPath = join(rootDir, "src", "data", "quran", "quran-embeddings.bin");
const metaPath = join(rootDir, "src", "data", "quran", "quran-embeddings.meta.json");

const BATCH_SIZE = Number(process.env.EMBEDDING_BATCH_SIZE ?? "32");

const corpus = JSON.parse(readFileSync(quranPath, "utf8"));
const verses = corpus.verses ?? [];
if (verses.length === 0) {
  console.error("No verses found. Run `npm run build:quran` first.");
  process.exit(1);
}

const done = readBinaryAsMap(binPath, metaPath);
if (done.size > 0) console.log(`Resuming: ${done.size} embeddings already present.`);

const pending = verses.filter((v) => !done.has(v.id));
console.log(`Model: ${LOCAL_EMBEDDING_MODEL} | to embed: ${pending.length} / ${verses.length}`);

function verseText(verse) {
  return [
    verse.arabic,
    verse.translations?.en?.sahih,
    verse.translations?.en?.yusufAli,
    verse.translations?.fr?.hamidullah,
  ]
    .filter(Boolean)
    .join(" — ");
}

function flush() {
  const entries = [...done.entries()].map(([id, embedding]) => ({ id, embedding }));
  writeBinary(binPath, metaPath, entries, LOCAL_EMBEDDING_MODEL);
}

let processed = 0;
for (let start = 0; start < pending.length; start += BATCH_SIZE) {
  const slice = pending.slice(start, start + BATCH_SIZE);
  const vectors = await embedPassages(slice.map(verseText));
  slice.forEach((v, i) => done.set(v.id, vectors[i]));
  processed += slice.length;
  if (processed % (BATCH_SIZE * 10) === 0) {
    flush();
    console.log(`Embedded ${done.size} / ${verses.length}`);
  }
}

flush();
console.log(`Done. Wrote ${done.size} verse embeddings to ${binPath}`);
