// Steps 3-4 of the pipeline: retrieval + context assembly.
// Given a question and its classified intent, gather ONLY the source excerpts
// that will be handed to the model. No generation happens here.

import { GroundingSource } from "@/lib/ai-provider";
import { IntentResult } from "@/lib/intent";
import { HadithMatch, searchHadith } from "@/lib/hadith-corpus";
import { semanticSearchQuran } from "@/lib/vector-quran";
import { reciprocalRankFusion } from "@/lib/rrf";
import { getTafsirForAyah, TafsirSource } from "@/lib/tafsir";
import { ayahReference, hadithReference, surahName } from "@/lib/references";

export type Language = "ar" | "en" | "fr";
import {
  findChapterInQuery,
  findChapterVerseReference,
  findNamedVerseInQuery,
  getAnimalMentionsInChapter,
  getChapterVerses,
  getVerseById,
  QuranVerse,
  queryAsksForAnimals,
  queryAsksForVerseCount,
  searchQuran,
  searchQuranInChapter,
} from "@/lib/quran";

export type RetrievalResult = {
  sources: GroundingSource[];
  // Human note about coverage gaps (e.g. tafsir/fiqh not connected yet).
  coverageNote?: string;
  retrievalMode: "vector" | "keyword" | "reference" | "hadith" | "none";
};

// Only the target-language text goes to the model, so answers never mix languages.
function verseText(verse: QuranVerse, lang: Language): string {
  if (lang === "ar") return verse.arabic;
  if (lang === "fr") return verse.translations.fr.hamidullah;
  return verse.translations.en.sahih;
}

function formatVerseSource(verse: QuranVerse, lang: Language): string {
  return [`Reference: ${ayahReference(verse.chapter, verse.verse, lang)}`, verseText(verse, lang)].join("\n");
}

// Renumber a merged source list to sequential [S1..Sn] ids.
function reassignIds(sources: GroundingSource[]): GroundingSource[] {
  return sources.map((source, index) => ({ ...source, id: `S${index + 1}` }));
}

function versesToSources(verses: QuranVerse[], lang: Language, startIndex = 0): GroundingSource[] {
  return verses.map((verse, index) => ({
    id: `S${startIndex + index + 1}`,
    title: `Quran ${verse.id}`,
    reference: `Quran ${verse.chapter}:${verse.verse}`,
    display: ayahReference(verse.chapter, verse.verse, lang),
    text: formatVerseSource(verse, lang),
  }));
}

function chapterMetadataSource(question: string, id: string, lang: Language): GroundingSource | null {
  const chapter = findChapterInQuery(question);
  if (!chapter) return null;

  const name = surahName(chapter.chapter, lang);
  const display = lang === "ar" ? `سورة ${name}` : lang === "fr" ? `Sourate ${name}` : `Surah ${name}`;
  return {
    id,
    title: "Quran chapter metadata",
    reference: `Surah ${chapter.chapter}`,
    display,
    text: [`Surah: ${name} (number ${chapter.chapter})`, `Verse count: ${chapter.verseCount}`].join("\n"),
  };
}

async function retrieveQuranGeneral(
  question: string,
  lang: Language,
): Promise<{ sources: GroundingSource[]; mode: RetrievalResult["retrievalMode"] }> {
  const chapter = findChapterInQuery(question);

  // Deterministic chapter questions (verse count / animals mentioned): give the
  // model the metadata plus the most relevant verses so it can reason exactly.
  if (chapter && (queryAsksForVerseCount(question) || queryAsksForAnimals(question))) {
    const sources: GroundingSource[] = [];
    const meta = chapterMetadataSource(question, "S1", lang);
    if (meta) sources.push(meta);

    if (queryAsksForAnimals(question)) {
      const animalVerses = getAnimalMentionsInChapter(chapter.chapter, 6);
      sources.push(...versesToSources(animalVerses, lang, sources.length));
    }
    return { sources, mode: "keyword" };
  }

  // Hybrid: fuse semantic + lexical rankings (RRF). Semantic contributes only
  // when the embedding index is built; otherwise this is lexical-only.
  const [semantic, lexical] = await Promise.all([
    semanticSearchQuran(question, 15),
    Promise.resolve(searchQuran(question, 15)),
  ]);

  if (semantic && semantic.length > 0) {
    const fused = reciprocalRankFusion<QuranVerse>([
      semantic.map((match) => ({ id: match.verse.id, item: match.verse })),
      lexical.map((match) => ({ id: match.verse.id, item: match.verse })),
    ]).slice(0, 6);
    return { sources: versesToSources(fused, lang), mode: "vector" };
  }

  if (chapter) {
    const inChapter = searchQuranInChapter(chapter.chapter, question, 6).map((result) => result.verse);
    const verses = inChapter.length > 0 ? inChapter : getChapterVerses(chapter.chapter).slice(0, 6);
    const meta = chapterMetadataSource(question, "S1", lang);
    const verseSources = versesToSources(verses, lang, meta ? 1 : 0);
    return { sources: meta ? [meta, ...verseSources] : verseSources, mode: "keyword" };
  }

  const lexicalVerses = lexical.slice(0, 6).map((match) => match.verse);
  return { sources: versesToSources(lexicalVerses, lang), mode: lexicalVerses.length > 0 ? "keyword" : "none" };
}

function hadithMatchesToSources(matches: HadithMatch[], lang: Language): GroundingSource[] {
  return matches.map((match, index) => {
    const record = match.record;
    const text = lang === "ar" ? record.arabic : record.english || record.arabic;
    const display = hadithReference(record.collection, record.number, lang);
    return {
      id: `S${index + 1}`,
      title: record.collection,
      reference: record.reference,
      display,
      text: [`Reference: ${display}`, text, record.grade ? `Grade: ${record.grade}` : null]
        .filter(Boolean)
        .join("\n"),
    };
  });
}

async function retrieveHadith(question: string, lang: Language): Promise<RetrievalResult> {
  const matches = await searchHadith(question, 5);

  if (matches.length === 0) {
    return {
      sources: [],
      retrievalMode: "none",
      coverageNote: "No matching hadith was found in the offline corpus.",
    };
  }

  return { sources: hadithMatchesToSources(matches, lang), retrievalMode: "hadith" };
}

function localizedNote(language: Language, ar: string, en: string, fr: string): string {
  if (language === "ar") return ar;
  if (language === "fr") return fr;
  return en;
}

function tafsirToSources(tafsir: TafsirSource[], verse: QuranVerse, lang: Language): GroundingSource[] {
  return tafsir.map((source, index) => ({
    id: `T${index + 1}`,
    title: `Tafsir: ${source.edition}`,
    reference: `${source.edition} — Quran ${verse.id}`,
    display: `${source.edition} — ${ayahReference(verse.chapter, verse.verse, lang)}`,
    text: source.text,
  }));
}

// Search Quran + Hadith together and merge (used by GENERAL and FIQH intents).
async function retrieveGeneralMerged(
  question: string,
  lang: Language,
): Promise<{ sources: GroundingSource[]; mode: RetrievalResult["retrievalMode"] }> {
  const [general, hadithMatches] = await Promise.all([
    retrieveQuranGeneral(question, lang),
    searchHadith(question, 4),
  ]);

  const merged = reassignIds([...general.sources.slice(0, 4), ...hadithMatchesToSources(hadithMatches, lang)]);

  return {
    sources: merged,
    mode: merged.length === 0 ? "none" : general.mode === "vector" ? "vector" : "keyword",
  };
}

export async function retrieveSources(
  question: string,
  { intent, reference }: IntentResult,
  language: Language = "en",
): Promise<RetrievalResult> {
  if (intent === "HADITH_SEARCH") {
    return retrieveHadith(question, language);
  }

  if (intent === "FIQH_SEARCH") {
    // No dedicated fiqh corpus yet — but still surface relevant Quran/Hadith
    // evidence (a verse about fasting/prayer is a valid answer) with a caveat.
    const merged = await retrieveGeneralMerged(question, language);
    return {
      sources: merged.sources,
      retrievalMode: merged.mode,
      coverageNote: localizedNote(
        language,
        "ملاحظة: مصادر الفقه والمذاهب غير متصلة بعد، لذا هذه مصادر ذات صلة من القرآن والحديث وليست فتوى. يُرجى مراجعة عالم مختص.",
        "Note: fiqh/madhhab sources aren't connected yet, so these are related Quran and Hadith sources, not a ruling. Please consult a qualified scholar.",
        "Remarque : les sources de fiqh ne sont pas encore connectées ; voici des sources du Coran et du Hadith en lien, et non un avis juridique. Consultez un savant qualifié.",
      ),
    };
  }

  if (intent === "TAFSIR_LOOKUP") {
    const namedVerse = findNamedVerseInQuery(question);
    // "surah name + verse number" (e.g. البقرة 140) when no numeric a:b reference.
    const byName = reference ? null : findChapterVerseReference(question);
    const targetId = reference
      ? `${reference.chapter}:${reference.verse}`
      : namedVerse
      ? namedVerse.reference
      : byName
      ? `${byName.chapter}:${byName.verse}`
      : null;
    const verse = targetId ? getVerseById(targetId) : null;

    if (verse) {
      const tafsir = getTafsirForAyah(verse.chapter, verse.verse, language, 2);
      const sources = reassignIds([...versesToSources([verse], language), ...tafsirToSources(tafsir, verse, language)]);
      return {
        sources,
        retrievalMode: "reference",
        coverageNote: tafsir.length
          ? undefined
          : localizedNote(
              language,
              "لم يُعثر على تفسير لهذه الآية، فالإجابة مبنية على نص الآية فقط.",
              "No tafsir was found for this ayah, so the answer is grounded in the Quranic text only.",
              "Aucun tafsir trouvé pour ce verset ; la réponse s'appuie uniquement sur le texte du verset.",
            ),
      };
    }

    // No specific ayah resolved — treat it as a general question (Quran + Hadith).
    const merged = await retrieveGeneralMerged(question, language);
    return { sources: merged.sources, retrievalMode: merged.mode };
  }

  // GENERAL: search across everything — Quran and Hadith.
  const merged = await retrieveGeneralMerged(question, language);
  return { sources: merged.sources, retrievalMode: merged.mode };
}
