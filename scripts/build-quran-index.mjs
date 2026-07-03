import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const rawDir = join(rootDir, "src", "data", "quran", "raw");
const outputPath = join(rootDir, "src", "data", "quran", "quran-verses.json");

const sourceFiles = {
  arabic: "quran-simple.txt",
  enSahih: "en.sahih.txt",
  enYusufAli: "en.yusufali.txt",
  frHamidullah: "fr.hamidullah.txt",
};

function parsePipeFile(fileName) {
  const path = join(rawDir, fileName);
  const lines = readFileSync(path, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^\d+\|\d+\|/.test(line));

  return new Map(
    lines.map((line, index) => {
      const [chapter, verse, ...textParts] = line.split("|");
      const text = textParts.join("|").trim();

      if (!chapter || !verse || !text) {
        throw new Error(`Invalid Quran line ${index + 1} in ${fileName}`);
      }

      return [`${Number(chapter)}:${Number(verse)}`, text];
    }),
  );
}

const parsed = Object.fromEntries(
  Object.entries(sourceFiles).map(([key, fileName]) => [key, parsePipeFile(fileName)]),
);

const keys = [...parsed.arabic.keys()];
const missing = keys.flatMap((key) =>
  Object.entries(parsed)
    .filter(([, map]) => !map.has(key))
    .map(([name]) => `${name}:${key}`),
);

if (missing.length > 0) {
  throw new Error(`Missing translated verses: ${missing.slice(0, 10).join(", ")}`);
}

const verses = keys.map((key) => {
  const [chapter, verse] = key.split(":").map(Number);

  return {
    id: key,
    chapter,
    verse,
    arabic: parsed.arabic.get(key),
    translations: {
      en: {
        sahih: parsed.enSahih.get(key),
        yusufAli: parsed.enYusufAli.get(key),
      },
      fr: {
        hamidullah: parsed.frHamidullah.get(key),
      },
    },
  };
});

const payload = {
  metadata: {
    generatedAt: new Date().toISOString(),
    verseCount: verses.length,
    sources: {
      arabic: sourceFiles.arabic,
      enSahih: sourceFiles.enSahih,
      enYusufAli: sourceFiles.enYusufAli,
      frHamidullah: sourceFiles.frHamidullah,
    },
  },
  verses,
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(payload)}\n`, "utf8");
console.log(`Built Quran index with ${verses.length} verses at ${outputPath}`);
