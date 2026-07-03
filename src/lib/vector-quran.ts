// Semantic Quran search: dot product over precomputed verse embeddings (binary).
// The embeddings files are optional — if they haven't been built (npm run
// build:embeddings) or the query can't be embedded, callers fall back to the
// lexical search in quran.ts.

import { join } from "node:path";
import { embedText, EmbeddingVector } from "@/lib/local-embeddings";
import { EmbeddingStore, loadEmbeddingStore, topKByDot } from "@/lib/embedding-store";
import { getVerseById, QuranVerse } from "@/lib/quran";

export type SemanticMatch = { verse: QuranVerse; score: number };

const BIN_PATH = join(process.cwd(), "src", "data", "quran", "quran-embeddings.bin");
const META_PATH = join(process.cwd(), "src", "data", "quran", "quran-embeddings.meta.json");

let cachedStore: EmbeddingStore | null | undefined;

function loadStore(): EmbeddingStore | null {
  if (cachedStore === undefined) cachedStore = loadEmbeddingStore(BIN_PATH, META_PATH);
  return cachedStore;
}

export function isVectorIndexAvailable(): boolean {
  return loadStore() !== null;
}

/**
 * Returns the top-k semantically closest verses, or null when semantic search
 * is unavailable (no index or embedding failure) so the caller can fall back.
 */
export async function semanticSearchQuran(question: string, k = 6): Promise<SemanticMatch[] | null> {
  const store = loadStore();
  if (!store) return null;

  let queryEmbedding: EmbeddingVector;
  try {
    queryEmbedding = await embedText(question);
  } catch {
    return null;
  }

  const matches: SemanticMatch[] = [];
  for (const { id, score } of topKByDot(store, queryEmbedding, k)) {
    const verse = getVerseById(id);
    if (verse) matches.push({ verse, score });
  }
  return matches;
}
