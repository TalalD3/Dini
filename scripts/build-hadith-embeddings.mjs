// Precomputes a local embedding for every hadith (offline, no API).
//
// Usage:  npm run build:hadith   (first, to create the corpus)
//         npm run build:hadith-embeddings
// Resumable: re-run to continue after an interruption.

import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { embedPassages, LOCAL_EMBEDDING_MODEL } from "./lib/local-embedder.mjs";
import { writeBinary, readBinaryAsMap } from "./lib/embedding-file.mjs";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const corpusPath = join(rootDir, "src", "data", "hadith", "hadith-corpus.json");
const binPath = join(rootDir, "src", "data", "hadith", "hadith-embeddings.bin");
const metaPath = join(rootDir, "src", "data", "hadith", "hadith-embeddings.meta.json");

const BATCH_SIZE = Number(process.env.EMBEDDING_BATCH_SIZE ?? "32");

if (!existsSync(corpusPath)) {
  console.error("hadith-corpus.json not found. Run `npm run build:hadith` first.");
  process.exit(1);
}

const corpus = JSON.parse(readFileSync(corpusPath, "utf8"));
const hadiths = corpus.hadiths ?? [];

const done = readBinaryAsMap(binPath, metaPath);
if (done.size > 0) console.log(`Resuming: ${done.size} embeddings already present.`);

const pending = hadiths.filter((h) => !done.has(h.id));
console.log(`Model: ${LOCAL_EMBEDDING_MODEL} | to embed: ${pending.length} / ${hadiths.length}`);

function hadithText(h) {
  return [h.arabic, h.english].filter(Boolean).join(" — ");
}

function flush() {
  const entries = [...done.entries()].map(([id, embedding]) => ({ id, embedding }));
  writeBinary(binPath, metaPath, entries, LOCAL_EMBEDDING_MODEL);
}

let processed = 0;
const startedAt = Date.now();
for (let start = 0; start < pending.length; start += BATCH_SIZE) {
  const slice = pending.slice(start, start + BATCH_SIZE);
  const vectors = await embedPassages(slice.map(hadithText));
  slice.forEach((h, i) => done.set(h.id, vectors[i]));
  processed += slice.length;

  if (processed % (BATCH_SIZE * 10) === 0) {
    flush();
    const rate = processed / ((Date.now() - startedAt) / 1000);
    const remaining = Math.round((pending.length - processed) / rate);
    console.log(`Embedded ${done.size} / ${hadiths.length}  (~${remaining}s left)`);
  }
}

flush();
console.log(`Done. Wrote ${done.size} hadith embeddings to ${binPath}`);
