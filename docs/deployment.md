# Deploying Dini (GitHub → Render)

Dini is a **single always-on Node app**. Both knowledge sources are bundled
offline (Quran + Hadith corpora and their embeddings), and the embedding model
runs in-process. That means it needs a host that keeps the process alive — **not**
a serverless host (Vercel/Netlify), where the model can't load within the function
time limit and cold starts reload everything.

**Render** (or Railway / Fly / a VPS) is the right home: push to GitHub, it
auto-deploys, and the process stays warm.

---

## Why not Netlify/Vercel (serverless)?

- The embedding model takes ~90 s to load; serverless functions time out (~10 s).
- Every cold instance would reload the model + corpora — the warm-up/cache don't
  persist across invocations.
- Bundle/memory limits are exceeded by the model + native onnxruntime + data.

## Memory

The model (~150 MB) + hadith corpus (~57 MB parsed) + embeddings (~53 MB) + Next
runtime need roughly **1 GB, and 2 GB is comfortable**. Render **Free/Starter
(512 MB) will OOM** — use **Standard (2 GB)**. `render.yaml` already sets this.

---

## Files that must ship in git

Committed (all under GitHub's 100 MB/file limit thanks to the binary format):

- `src/data/quran/quran-verses.json`, `quran-embeddings.bin`, `quran-embeddings.meta.json`
- `src/data/hadith/hadith-corpus.json` (~57 MB), `hadith-embeddings.bin` (~53 MB), `hadith-embeddings.meta.json`
- `src/data/tafsir/*.json` — tafsir editions (largest ~30 MB) + `editions.json`

`.gitignore` excludes `.env*` (your keys stay local) but keeps `.env.example`.

> If you change the corpora, rebuild embeddings locally (`npm run build:embeddings`,
> `npm run build:hadith-embeddings` — they write the `.bin`/`.meta.json` directly)
> and commit the results.

---

## Deploy steps

1. **Push to GitHub**
   ```bash
   git init && git add . && git commit -m "Dini"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```
2. **Render** → New → **Blueprint** → pick this repo. It reads `render.yaml`.
3. After the first build, open the service → **Environment** and set the secrets:
   `GEMINI_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY` (at least one LLM key).
4. Every `git push` now auto-deploys.

On boot the app warms the model + search indexes (see `src/instrumentation.ts`), so
the first visitor isn't the one who waits. The first boot also downloads the
embedding model (~110 MB) from the Hugging Face CDN — that's a one-time cold-start
cost per deploy.

---

## Alternative: a VPS with PM2

`ecosystem.config.js` runs the app under PM2 (auto-restart, auto-start on boot):

```bash
npm i -g pm2
pnpm install && pnpm build
pm2 start ecosystem.config.js && pm2 save && pm2 startup
```

## Verify (locally or on the host)

```bash
curl -X POST http://localhost:3000/api/chat -H "content-type: application/json" \
  --data '{"question":"حديث إنما الأعمال بالنيات"}'
```
(On Windows, post from a file with `--data-binary @body.json` to avoid the shell
mangling Arabic UTF-8.)
