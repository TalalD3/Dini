// One-time: convert existing *-embeddings.json into the compact binary format
// (*.bin + *.meta.json). Keeps files under GitHub's 100MB limit and loads faster.
//
// Usage: node scripts/convert-embeddings-to-bin.mjs

import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeBinary } from "./lib/embedding-file.mjs";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));

const targets = [
  { json: "src/data/quran/quran-embeddings.json", base: "src/data/quran/quran-embeddings" },
  { json: "src/data/hadith/hadith-embeddings.json", base: "src/data/hadith/hadith-embeddings" },
];

const mb = (p) => (statSync(p).size / 1024 / 1024).toFixed(1);

for (const { json, base } of targets) {
  const jsonPath = join(rootDir, json);
  if (!existsSync(jsonPath)) {
    console.log(`skip (missing): ${json}`);
    continue;
  }
  const data = JSON.parse(readFileSync(jsonPath, "utf8"));
  const entries = data.vectors ?? [];
  const binPath = join(rootDir, `${base}.bin`);
  const metaPath = join(rootDir, `${base}.meta.json`);
  writeBinary(binPath, metaPath, entries, data.metadata?.model);
  console.log(`${json} (${mb(jsonPath)}MB) → ${base}.bin (${mb(binPath)}MB) + .meta.json  [${entries.length} vectors]`);
}
