// Binary embedding I/O shared by the build scripts and the converter.
// Format: <name>.bin (raw Float32) + <name>.meta.json ({ model, dims, count, ids }).

import { readFileSync, writeFileSync, existsSync } from "node:fs";

/** entries: Array<{ id: string, embedding: number[] }> */
export function writeBinary(binPath, metaPath, entries, model) {
  const count = entries.length;
  const dims = count > 0 ? entries[0].embedding.length : 0;
  const f32 = new Float32Array(count * dims);
  const ids = new Array(count);
  for (let i = 0; i < count; i += 1) {
    ids[i] = entries[i].id;
    f32.set(entries[i].embedding, i * dims);
  }
  writeFileSync(binPath, Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength));
  writeFileSync(metaPath, JSON.stringify({ model, dims, count, ids }));
}

/** Read back as a Map<id, number[]> so builds can resume. */
export function readBinaryAsMap(binPath, metaPath) {
  const map = new Map();
  if (!existsSync(binPath) || !existsSync(metaPath)) return map;
  try {
    const meta = JSON.parse(readFileSync(metaPath, "utf8"));
    const buf = readFileSync(binPath);
    const data = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
    for (let i = 0; i < meta.ids.length; i += 1) {
      map.set(meta.ids[i], Array.from(data.subarray(i * meta.dims, (i + 1) * meta.dims)));
    }
  } catch {
    return new Map();
  }
  return map;
}
