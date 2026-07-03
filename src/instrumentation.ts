// Runs once when the server starts. Instrumentation is also compiled for the
// edge runtime, so it must stay free of node-only imports (node:fs). We warm the
// embedding model here (edge-safe), and warm the corpus indexes via a self-request
// to the nodejs API route once the server is accepting connections.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { warmUp } = await import("./lib/local-embeddings");
  void warmUp(); // pre-load the embedding model (~90s) so the first visitor is fast

  // Trigger retrieval once to pre-build the Quran/Hadith indexes and load tafsir
  // (a reference query hits the TAFSIR_LOOKUP path).
  const port = process.env.PORT ?? "3000";
  setTimeout(() => {
    fetch(`http://127.0.0.1:${port}/api/retrieve?q=${encodeURIComponent("معنى الآية 2:255")}`).catch(() => {});
  }, 8000);
}
