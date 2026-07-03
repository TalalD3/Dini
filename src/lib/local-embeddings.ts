// Local, offline embeddings via transformers.js (no API, no rate limits).
// Uses a multilingual sentence model (strong on Arabic) so questions match
// Quran/Hadith text by meaning. The model is loaded once per process.
//
// The corpus vectors are built with the SAME model (scripts/lib/local-embedder.mjs),
// using the "passage:" prefix; queries here use the "query:" prefix, as E5 expects.

export type EmbeddingVector = number[];

export const LOCAL_EMBEDDING_MODEL = process.env.LOCAL_EMBEDDING_MODEL ?? "Xenova/multilingual-e5-small";

let pipelinePromise: Promise<unknown> | null = null;

async function getPipeline() {
  if (!pipelinePromise) {
    pipelinePromise = import("@huggingface/transformers").then(({ pipeline }) =>
      pipeline("feature-extraction", LOCAL_EMBEDDING_MODEL),
    );
  }
  return pipelinePromise;
}

// Small LRU cache so repeated/common questions skip the CPU embedding work.
const CACHE_MAX = Number(process.env.EMBED_CACHE_SIZE ?? "500");
const cache = new Map<string, EmbeddingVector>();

function cacheKey(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Embed a user query into a unit-normalized vector (cached). */
export async function embedText(text: string): Promise<EmbeddingVector> {
  const key = cacheKey(text);

  const cached = cache.get(key);
  if (cached) {
    // Mark as most-recently-used.
    cache.delete(key);
    cache.set(key, cached);
    return cached;
  }

  const pipe = (await getPipeline()) as (
    input: string[],
    opts: { pooling: "mean"; normalize: boolean },
  ) => Promise<{ data: Float32Array }>;

  const output = await pipe([`query: ${key}`], { pooling: "mean", normalize: true });
  const vector = Array.from(output.data);

  cache.set(key, vector);
  if (cache.size > CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  return vector;
}

/**
 * Load the model (and run one tiny embed) so the first real request is fast.
 * Called at server startup from instrumentation.ts. Safe to call repeatedly.
 */
export async function warmUp(): Promise<void> {
  try {
    await embedText("warm up");
  } catch {
    // Model download/init may fail in restricted envs; the first query will retry.
  }
}

export function dotProduct(a: EmbeddingVector, b: EmbeddingVector): number {
  let sum = 0;
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i += 1) sum += a[i] * b[i];
  return sum;
}

/** Cosine similarity. Vectors from this model are normalized, so this equals the dot product. */
export function cosineSimilarity(a: EmbeddingVector, b: EmbeddingVector): number {
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i += 1) magA += a[i] * a[i];
  for (let i = 0; i < b.length; i += 1) magB += b[i] * b[i];
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dotProduct(a, b) / denom;
}
