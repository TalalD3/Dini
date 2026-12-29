# Dini (دِيني)

Dini answers questions about the Quran, hadith and tafsir in Arabic, English and French, and lists the texts behind each answer.

<a href="https://talald3-dini.hf.space">
<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/dini-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/dini-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dini-dark.svg">
  <img src="docs/images/dini-light.svg" width="100%" alt="Dini, دِيني. Every answer shows its sources. Next to it, the home page of Dini.">
</picture>
</a>

**[Try Dini](https://talald3-dini.hf.space)**. The menus are in Arabic, and it answers in the language of your question.

## How an answer is made

1. **Sort the question.** Simple rules, not AI, decide if it is about one verse, a hadith, a ruling or a general topic. [`intent.ts`](src/lib/intent.ts)
2. **Find the texts.** For one verse, Dini takes the verse and its tafsir. For the rest, it searches by keyword and by meaning, and merges the two rankings with Reciprocal Rank Fusion. [`retrieval.ts`](src/lib/retrieval.ts), [`rrf.ts`](src/lib/rrf.ts)
3. **Write the answer.** The AI model gets only the texts that were found. If Gemini fails, Groq and then DeepSeek are tried. [`ai-provider.ts`](src/lib/ai-provider.ts)
4. **Check the citations.** Code checks that every citation points to a text the model was given. If one is wrong or missing, Dini asks for a new answer once. [`citations.ts`](src/lib/citations.ts)

If nothing is found, Dini says it has no source. If every AI provider is down, it shows the texts it found.

## What it searches

| Texts | What is included |
|---|---|
| **Quran** | 6,236 verses in Arabic, English (Saheeh International, Yusuf Ali) and French (Hamidullah) |
| **Hadith** | 36,064 texts from 9 collections: Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i, Ibn Majah, Muwatta Malik, and the Forty of Nawawi and Forty Qudsi |
| **Tafsir** | Al-Mukhtasar and Ibn Kathir in Arabic and English, as-Saadi in Arabic |

The app also has adhkar and prayer times by city. The model for searching by meaning, `multilingual-e5-small`, runs inside the app, so searching needs no API.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/TalalD3/Dini.git
cd Dini
pnpm install
cp .env.example .env.local
pnpm dev
```

Then open http://localhost:3000. Put at least one key in `.env.local` to get written answers: `GEMINI_API_KEY`, `GROQ_API_KEY` or `DEEPSEEK_API_KEY`. The first start is slow, because it downloads the search model (about 110 MB).

With the app running, `pnpm eval` asks 20 questions with known sources and shows how many the search finds.

To put it online, read [docs/deployment.md](docs/deployment.md). It needs 1 to 2 GB of memory and a server that stays on.

## Limits

- **It does not give rulings.** There are no fiqh books in it yet. For these questions it shows related verses and hadith, and advises asking a scholar.
- **The check has a limit.** It proves that a cited text was really given to the model, not that the model understood it well. Read the sources.
- **Tafsir is not searched.** It is used when a question is about one verse.

## Sources and thanks

- Quran text and translations: [Tanzil Project](https://tanzil.net)
- Hadith: [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api). Tafsir: [spa5k/tafsir_api](https://github.com/spa5k/tafsir_api)
- Adhkar: [rn0x/Adhkar-json](https://github.com/rn0x/Adhkar-json). Prayer times: [Aladhan](https://aladhan.com)

Built with Next.js, TypeScript and Transformers.js by [Talal Douibi](https://github.com/TalalD3).
