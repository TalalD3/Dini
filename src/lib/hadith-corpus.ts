// Offline hadith corpus + search. Replaces the Cloudflare-blocked live
// connectors: everything is bundled locally, so it works on any host.
// Semantic search runs when hadith-embeddings.json exists; otherwise it falls
// back to keyword search (same pattern as the Quran).

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { embedText, EmbeddingVector } from "@/lib/local-embeddings";
import { EmbeddingStore, loadEmbeddingStore, topKByDot } from "@/lib/embedding-store";
import { getSearchTerms, normalizeSearchText } from "@/lib/quran";
import { reciprocalRankFusion } from "@/lib/rrf";

export type HadithRecord = {
  id: string;
  collection: string;
  book: string;
  number: number;
  reference: string;
  arabic: string;
  english?: string;
  grade?: string;
};

type HadithCorpus = { metadata: { count: number }; hadiths: HadithRecord[] };

export type HadithMatch = { record: HadithRecord; score: number };

const CORPUS_PATH = join(process.cwd(), "src", "data", "hadith", "hadith-corpus.json");
const BIN_PATH = join(process.cwd(), "src", "data", "hadith", "hadith-embeddings.bin");
const META_PATH = join(process.cwd(), "src", "data", "hadith", "hadith-embeddings.meta.json");

let corpusCache: HadithCorpus | null | undefined;
let recordById: Map<string, HadithRecord> | null = null;
let embeddingsCache: EmbeddingStore | null | undefined;

function loadCorpus(): HadithCorpus | null {
  if (corpusCache !== undefined) return corpusCache;
  try {
    if (!existsSync(CORPUS_PATH)) {
      corpusCache = null;
    } else {
      corpusCache = JSON.parse(readFileSync(CORPUS_PATH, "utf8")) as HadithCorpus;
      recordById = new Map(corpusCache.hadiths.map((h) => [h.id, h]));
    }
  } catch {
    corpusCache = null;
  }
  return corpusCache;
}

function loadEmbeddings(): EmbeddingStore | null {
  if (embeddingsCache === undefined) embeddingsCache = loadEmbeddingStore(BIN_PATH, META_PATH);
  return embeddingsCache;
}

export function isHadithCorpusAvailable(): boolean {
  return loadCorpus() !== null;
}

// Normalized text is precomputed ONCE (not per query) — normalizing 36k hadith
// on every request was the main latency cost.
type SearchableRecord = { record: HadithRecord; arabicNorm: string; englishNorm: string };
let searchableCache: SearchableRecord[] | null = null;

function getSearchable(): SearchableRecord[] {
  if (searchableCache) return searchableCache;
  const corpus = loadCorpus();
  searchableCache = corpus
    ? corpus.hadiths.map((record) => ({
        record,
        arabicNorm: normalizeSearchText(record.arabic),
        englishNorm: record.english ? normalizeSearchText(record.english) : "",
      }))
    : [];
  return searchableCache;
}

export function keywordSearchHadith(query: string, limit = 5): HadithMatch[] {
  const terms = getSearchTerms(query);
  if (terms.length === 0) return [];
  const normalizedQuery = normalizeSearchText(query);

  const results: HadithMatch[] = [];
  for (const { record, arabicNorm, englishNorm } of getSearchable()) {
    let score =
      arabicNorm.includes(normalizedQuery) || (englishNorm && englishNorm.includes(normalizedQuery)) ? 1000 : 0;
    for (const term of terms) {
      if (arabicNorm.includes(term)) score += 4 + term.length;
      if (englishNorm && englishNorm.includes(term)) score += 2 + term.length;
    }
    if (score > 0) results.push({ record, score });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

async function semanticSearchHadith(query: string, limit: number): Promise<HadithMatch[] | null> {
  const store = loadEmbeddings();
  loadCorpus(); // ensure recordById is populated
  if (!store || !recordById) return null;

  let queryEmbedding: EmbeddingVector;
  try {
    queryEmbedding = await embedText(query);
  } catch {
    return null;
  }

  const matches: HadithMatch[] = [];
  for (const { id, score } of topKByDot(store, queryEmbedding, limit)) {
    const record = recordById.get(id);
    if (record) matches.push({ record, score });
  }
  return matches;
}

/** Pre-build the corpus, normalized index, and embeddings at startup. */
export async function warmHadith(): Promise<void> {
  getSearchable();
  loadEmbeddings();
}

/**
 * Hybrid search: fuse keyword (lexical) and semantic (vector) rankings via RRF.
 * Falls back to keyword-only when the embedding index isn't built.
 */
export async function searchHadith(query: string, limit = 5): Promise<HadithMatch[]> {
  const keyword = keywordSearchHadith(query, 20);
  const semantic = await semanticSearchHadith(query, 20);

  if (!semantic || semantic.length === 0) return keyword.slice(0, limit);

  const fused = reciprocalRankFusion<HadithRecord>([
    semantic.map((match) => ({ id: match.record.id, item: match.record })),
    keyword.map((match) => ({ id: match.record.id, item: match.record })),
  ]).slice(0, limit);

  return fused.map((record) => ({ record, score: 1 }));
}
