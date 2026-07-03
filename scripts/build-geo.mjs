// Vendors the list of countries offline (for the prayer-times country dropdown).
// Cities are fetched on demand per country via /api/cities. Source: countriesnow.space.
//
// Usage: npm run build:geo

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(rootDir, "src", "data", "geo");

const res = await fetch("https://countriesnow.space/api/v0.1/countries/positions");
const json = await res.json();
const countries = (json.data ?? [])
  .map((c) => c.name)
  .filter(Boolean)
  .sort((a, b) => a.localeCompare(b));

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "countries.json"), JSON.stringify(countries));
console.log(`Wrote ${countries.length} countries.`);
