// Reads precomputed embeddings stored as a compact binary file (Float32) plus a
// small JSON sidecar of ids. This keeps files under GitHub's 100MB limit and
// loads far faster / with less memory than parsing a big JSON array.
//
// Layout:
//   <name>.bin        raw little-endian Float32, count * dims values, row-major
//   <name>.meta.json  { model, dims, count, ids: string[] }  (ids[i] = row i)

import { readFileSync, existsSync } from "node:fs";

export type EmbeddingStore = {
  ids: string[];
  dims: number;
  count: number;
  data: Float32Array; // length = count * dims
};

export function loadEmbeddingStore(binPath: string, metaPath: string): EmbeddingStore | null {
  if (!existsSync(binPath) || !existsSync(metaPath)) return null;
  try {
    const meta = JSON.parse(readFileSync(metaPath, "utf8")) as {
      dims: number;
      count: number;
      ids: string[];
    };
    const buffer = readFileSync(binPath);
    const data = new Float32Array(buffer.buffer, buffer.byteOffset, Math.floor(buffer.byteLength / 4));
    if (!Array.isArray(meta.ids) || meta.ids.length === 0 || data.length < meta.count * meta.dims) {
      return null;
    }
    return { ids: meta.ids, dims: meta.dims, count: meta.count, data };
  } catch {
    return null;
  }
}

export type ScoredId = { id: string; score: number };

/**
 * Top-k rows by dot product with the query vector. Vectors are unit-normalized
 * (build + query), so dot product equals cosine similarity.
 */
export function topKByDot(store: EmbeddingStore, query: number[], k: number): ScoredId[] {
  const { data, dims, count, ids } = store;
  const scores: ScoredId[] = new Array(count);

  for (let i = 0; i < count; i += 1) {
    let dot = 0;
    const offset = i * dims;
    for (let j = 0; j < dims; j += 1) dot += query[j] * data[offset + j];
    scores[i] = { id: ids[i], score: dot };
  }

  scores.sort((a, b) => b.score - a.score);
  return scores.slice(0, k);
}
