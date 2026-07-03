// Fetches the 114 surah names (Arabic + English) into an offline data file,
// used to render human-readable citations. Usage: npm run build:surah-names

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(rootDir, "src", "data", "quran");

const res = await fetch("https://api.alquran.cloud/v1/surah");
const json = await res.json();
const names = {};
for (const s of json.data ?? []) {
  names[s.number] = { ar: (s.name ?? "").replace(/^سُورَةُ\s*/, "").trim(), en: s.englishName ?? "" };
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "surah-names.json"), JSON.stringify(names));
console.log(`Wrote ${Object.keys(names).length} surah names.`);
