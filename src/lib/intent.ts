// Step 2 of the pipeline: rule-based intent classification (no AI needed).
// Routes a question to the retrieval strategy that fits it best.

import { findChapterVerseReference, findNamedVerseInQuery } from "@/lib/quran";

export type Intent = "TAFSIR_LOOKUP" | "HADITH_SEARCH" | "FIQH_SEARCH" | "GENERAL_SEMANTIC_SEARCH";

export type IntentResult = {
  intent: Intent;
  // Extracted signals so retrieval doesn't have to re-parse.
  reference?: { chapter: number; verse: number };
};

const REFERENCE_PATTERN = /(?:^|[^\d])(\d{1,3})\s*[:|.\-]\s*(\d{1,3})(?=$|[^\d])/;
// "surah 112 verse 1", "سورة 112 آية 1", "ayah 1 of surah 112", etc.
const SURAH_VERSE_PATTERN =
  /(?:surah|sura|sourate|سورة|سوره)\s*(\d{1,3})\D{0,20}?(?:verse|ayah|ayat|آية|اية|رقم)\s*(\d{1,3})/i;
const VERSE_SURAH_PATTERN =
  /(?:verse|ayah|ayat|آية|اية)\s*(\d{1,3})\D{0,20}?(?:surah|sura|sourate|سورة|سوره)\s*(\d{1,3})/i;

const TAFSIR_HINTS =
  /تفسير|معنى|فسر|اشرح|شرح الآية|ماذا تعني|ما معنى|meaning|explain|tafsir|tafseer|what does .* mean|signification|explique/i;

const HADITH_HINTS =
  /حديث|أحاديث|رواه|صحيح|سنن|البخاري|مسلم|أبو داود|الترمذي|النسائي|ابن ماجه|hadith|hadeeth|narrat|sunnah|bukhari|muslim/i;

const FIQH_HINTS =
  /حكم|حلال|حرام|مكروه|مباح|واجب|فرض|يجوز|جائز|فتوى|صلاة|صيام|زكاة|طهارة|وضوء|نكاح|طلاق|ruling|halal|haram|permissible|forbidden|allowed|obligatory|makruh|fatwa|fiqh|madhhab|madhab|hanafi|maliki|shafi|hanbali|licite|interdit|permis/i;

function extractReference(question: string): { chapter: number; verse: number } | undefined {
  const direct = question.match(REFERENCE_PATTERN);
  if (direct) return { chapter: Number(direct[1]), verse: Number(direct[2]) };

  const sv = question.match(SURAH_VERSE_PATTERN);
  if (sv) return { chapter: Number(sv[1]), verse: Number(sv[2]) };

  const vs = question.match(VERSE_SURAH_PATTERN);
  if (vs) return { chapter: Number(vs[2]), verse: Number(vs[1]) };

  // Surah by NAME + verse number (e.g. "البقرة 140", "سورة البقرة آية 255").
  const byName = findChapterVerseReference(question);
  if (byName) return byName;

  // Named verse (e.g. "آية الكرسي") resolves even without "tafsir/meaning".
  const named = findNamedVerseInQuery(question);
  if (named) return { chapter: named.chapter, verse: named.verse };

  return undefined;
}

export function classifyIntent(question: string): IntentResult {
  const reference = extractReference(question);

  // Hadith questions take priority (a "meaning of a hadith" question is not tafsir).
  if (HADITH_HINTS.test(question)) {
    return { intent: "HADITH_SEARCH" };
  }

  // A reference, a named verse ("meaning of ..."), or an explanation request →
  // tafsir lookup. Retrieval resolves the exact ayah (reference / named verse).
  if (reference || TAFSIR_HINTS.test(question)) {
    return { intent: "TAFSIR_LOOKUP", reference };
  }

  if (FIQH_HINTS.test(question)) {
    return { intent: "FIQH_SEARCH" };
  }

  return { intent: "GENERAL_SEMANTIC_SEARCH" };
}
