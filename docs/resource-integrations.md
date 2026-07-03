# Dini Resource Integrations

## Hosted AI

Dini should call AI providers only from server routes. Never expose API keys in browser code.

If a key is pasted into chat, screenshots, GitHub, or any public channel, rotate it before production deployment.

Current environment variables:

```bash
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-v4-flash
DEFAULT_AI_PROVIDER=gemini
```

The chat flow (retrieval pipeline) is:

1. **Intent classification** (`src/lib/intent.ts`) — rule-based, no AI: routes to
   `TAFSIR_LOOKUP`, `HADITH_SEARCH`, `FIQH_SEARCH`, or `GENERAL_SEMANTIC_SEARCH`.
2. **Retrieval + assembly** (`src/lib/retrieval.ts`) — gathers only the source
   excerpts that match: reference lookup, semantic Quran search, or hadith
   connectors. Fiqh/tafsir corpora are not connected yet (extension points exist).
3. **Generation** (`src/lib/ai-provider.ts`) — sends system prompt + context block
   + question to the selected provider. Answers only from the excerpts.
4. **Citation validation** (`src/lib/citations.ts`) — code checks every `[S#]`
   citation maps to a real source; invalid → one stricter regeneration.
5. **Return** the answer with source references. If nothing is retrieved, the
   assistant says it has no source instead of answering from memory.

Providers: **Gemini** (default), **Groq**, and **DeepSeek**. In `auto` mode they are
tried in order starting from `DEFAULT_AI_PROVIDER`; any can be forced from the chat UI.

### Semantic search

Quran retrieval uses cosine similarity over precomputed verse embeddings. Build the
index once (re-run whenever the corpus changes):

```bash
npm run build:embeddings   # writes src/data/quran/quran-embeddings.json
```

If the embeddings file is absent (or the query can't be embedded), retrieval falls
back to the lexical search in `src/lib/quran.ts`, so the app still works.

## Quran

The app now has an offline Quran corpus built from:

- `src/data/quran/raw/quran-simple.txt`
- `src/data/quran/raw/en.sahih.txt`
- `src/data/quran/raw/en.yusufali.txt`
- `src/data/quran/raw/fr.hamidullah.txt`

Run this after replacing or updating any of those files:

```bash
npm run build:quran
```

Runtime endpoints:

- `GET /api/resources/quran?reference=2:255`
- `GET /api/resources/quran?q=آية الكرسي`
- `POST /api/chat` with `{ "question": "ما معنى آية الكرسي؟" }`

Quran Foundation / Quran.com should be added later as an authenticated live source once app credentials are available. The local corpus is the first source of truth for now.

### Quran.Foundation Credentials

Store Quran.Foundation credentials only in `.env.local` or hosting environment variables:

```bash
QURAN_FOUNDATION_PREVIEW_CLIENT_ID=
QURAN_FOUNDATION_PREVIEW_CLIENT_SECRET=
QURAN_FOUNDATION_PREVIEW_OAUTH_ENDPOINT=https://preview-oauth2.quran.foundation
QURAN_FOUNDATION_PRODUCTION_CLIENT_ID=
QURAN_FOUNDATION_PRODUCTION_CLIENT_SECRET=
QURAN_FOUNDATION_PRODUCTION_OAUTH_ENDPOINT=https://oauth2.quran.foundation
```

The command from Quran.Foundation:

```bash
npx @quranjs/create-app@latest my-quran-app --template next --package-manager npm --install --git --sdk-source npm --yes
```

creates a new standalone starter app. Do not run it inside this project unless you intentionally want a separate sample app. For Dini, use the SDK/API ideas from that starter, but integrate them into the existing Next app.

## Hadith

Hadith is an **offline corpus**, just like the Quran — no live API, no scraping, no
proxy. It is built from the open [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api)
dataset (served over the jsDelivr CDN) and bundled into the app:

- `src/data/hadith/hadith-corpus.json` — ~36k hadith across the 6 canonical books
  (Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i, Ibn Majah) + Malik's Muwatta +
  Nawawi 40 + Qudsi 40, Arabic + English.

Build / refresh it with:

```bash
npm run build:hadith             # download + assemble the corpus
npm run build:hadith-embeddings  # optional: semantic search index (large, resumable)
```

Retrieval (`src/lib/hadith-corpus.ts`) uses semantic search when the embeddings file
exists, and falls back to keyword search otherwise. Wiring is in `src/lib/retrieval.ts`:
`HADITH_SEARCH` questions search the hadith corpus, and `GENERAL` questions search the
Quran and hadith corpora together.

## Tafsir

Tafsir is an **offline corpus** keyed by ayah (`surah:ayah`) — a direct lookup, no
embeddings needed. Built from the open [spa5k/tafsir_api](https://github.com/spa5k/tafsir_api)
dataset:

- `src/data/tafsir/ar-tafsir-al-mukhtasar.json` — المختصر في التفسير (concise)
- `src/data/tafsir/ar-tafsir-as-saadi.json` — تفسير السعدي
- `src/data/tafsir/ar-tafsir-ibn-kathir.json` — تفسير ابن كثير (excerpted to ~3000 chars/ayah)
- `src/data/tafsir/en-tafsir-al-mukhtasar.json`, `en-tafisr-ibn-kathir.json` — English
- `src/data/tafsir/editions.json` — manifest

Build / refresh with `npm run build:tafsir`. Lookup and language selection live in
`src/lib/tafsir.ts`; wiring is the `TAFSIR_LOOKUP` path in `src/lib/retrieval.ts`.
When a question resolves to an ayah (by reference `2:255`, "surah 112 verse 1", or a
named verse like آية الكرسي), the tafsir for that ayah is added as a cited source
(`[T1]`, `[T2]`) so the model explains its meaning grounded in real tafsir.

### Why not a live Dorar/Sunnah API?

dorar.net sits behind **Cloudflare bot protection** that returns `403` to every
Node.js HTTP client (verified: `curl` passes, Node `fetch` does not, regardless of
User-Agent/headers). The `dorar-hadith-api` proxy uses Node too, so it is blocked the
same way. The offline corpus avoids this entirely and works on any host. The old
`hadith.ts` connectors and `/api/resources/hadith/*` routes remain for reference but
are no longer part of the answer pipeline.
