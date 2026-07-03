// Vendors the Hisn al-Muslim adhkar (rn0x/Adhkar-json) into an offline JSON so
// the Adhkar page works with no external dependency. Keeps text + repeat count.
//
// Usage: npm run build:adhkar

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(rootDir, "src", "data", "adhkar");
const SOURCE = "https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json";

const raw = await (await fetch(SOURCE)).json();

const categories = raw
  .map((entry) => ({
    category: entry.category?.trim(),
    items: (entry.array ?? [])
      .map((item) => ({ text: (item.text ?? "").replace(/\s+/g, " ").trim(), count: Number(item.count) || 1 }))
      .filter((item) => item.text),
  }))
  .filter((entry) => entry.category && entry.items.length > 0);

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "adhkar.json"), JSON.stringify({ source: "Hisn al-Muslim", categories }));
console.log(`Wrote ${categories.length} adhkar categories (${categories.reduce((n, c) => n + c.items.length, 0)} items).`);
