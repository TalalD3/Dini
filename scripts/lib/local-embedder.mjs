// Shared local embedder for the corpus build scripts (offline, no API).
// Documents are embedded with the "passage:" prefix; queries at runtime use
// "query:" (see src/lib/local-embeddings.ts) — the asymmetry E5 expects.

const MODEL = process.env.LOCAL_EMBEDDING_MODEL ?? "Xenova/multilingual-e5-small";

let pipelinePromise = null;

async function getPipeline() {
  if (!pipelinePromise) {
    const { pipeline } = await import("@huggingface/transformers");
    pipelinePromise = pipeline("feature-extraction", MODEL);
  }
  return pipelinePromise;
}

/** Embed an array of document texts into unit-normalized vectors (rounded to keep files small). */
export async function embedPassages(texts) {
  const pipe = await getPipeline();
  const output = await pipe(
    texts.map((text) => `passage: ${text}`),
    { pooling: "mean", normalize: true },
  );

  const [count, dim] = output.dims;
  const vectors = [];
  for (let i = 0; i < count; i += 1) {
    const vec = new Array(dim);
    for (let j = 0; j < dim; j += 1) {
      vec[j] = Math.round(output.data[i * dim + j] * 1e6) / 1e6;
    }
    vectors.push(vec);
  }
  return vectors;
}

export { MODEL as LOCAL_EMBEDDING_MODEL };
