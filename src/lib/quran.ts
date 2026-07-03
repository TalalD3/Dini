import quranIndex from "@/data/quran/quran-verses.json";

export type QuranVerse = {
  id: string;
  chapter: number;
  verse: number;
  arabic: string;
  translations: {
    en: {
      sahih: string;
      yusufAli: string;
    };
    fr: {
      hamidullah: string;
    };
  };
};

export type QuranSearchResult = {
  verse: QuranVerse;
  score: number;
  matchType: "reference" | "alias" | "text";
};

export type QuranChapterMetadata = {
  chapter: number;
  arabicName?: string;
  englishName?: string;
  englishMeaning?: string;
  verseCount: number;
};

export type NamedVerseMetadata = {
  name: string;
  reference: string;
  chapter: number;
  verse: number;
};

type QuranIndex = {
  metadata: {
    verseCount: number;
  };
  verses: QuranVerse[];
};

const corpus = quranIndex as QuranIndex;
const verses = corpus.verses;
const verseById = new Map(verses.map((verse) => [verse.id, verse]));
const chapterVerseCounts = new Map<number, number>();
for (const verse of verses) {
  chapterVerseCounts.set(verse.chapter, Math.max(chapterVerseCounts.get(verse.chapter) ?? 0, verse.verse));
}

const chapterAliases: Record<string, number> = {
  الفاتحة: 1,
  البقرة: 2,
  "آل عمران": 3,
  النساء: 4,
  المائدة: 5,
  الانعام: 6,
  الأعراف: 7,
  الانفال: 8,
  التوبة: 9,
  يونس: 10,
  هود: 11,
  يوسف: 12,
  الرعد: 13,
  ابراهيم: 14,
  الحجر: 15,
  النحل: 16,
  الاسراء: 17,
  الكهف: 18,
  مريم: 19,
  طه: 20,
  الانبياء: 21,
  الحج: 22,
  المؤمنون: 23,
  النور: 24,
  الفرقان: 25,
  الشعراء: 26,
  النمل: 27,
  القصص: 28,
  العنكبوت: 29,
  الروم: 30,
  لقمان: 31,
  السجدة: 32,
  الاحزاب: 33,
  سبأ: 34,
  فاطر: 35,
  يس: 36,
  الصافات: 37,
  ص: 38,
  الزمر: 39,
  غافر: 40,
  فصلت: 41,
  الشورى: 42,
  الزخرف: 43,
  الدخان: 44,
  الجاثية: 45,
  الاحقاف: 46,
  محمد: 47,
  الفتح: 48,
  الحجرات: 49,
  ق: 50,
  الذاريات: 51,
  الطور: 52,
  النجم: 53,
  القمر: 54,
  الرحمن: 55,
  الواقعة: 56,
  الحديد: 57,
  المجادلة: 58,
  الحشر: 59,
  الممتحنة: 60,
  الصف: 61,
  الجمعة: 62,
  المنافقون: 63,
  التغابن: 64,
  الطلاق: 65,
  التحريم: 66,
  الملك: 67,
  القلم: 68,
  الحاقة: 69,
  المعارج: 70,
  نوح: 71,
  الجن: 72,
  المزمل: 73,
  المدثر: 74,
  القيامة: 75,
  الانسان: 76,
  المرسلات: 77,
  النبأ: 78,
  النازعات: 79,
  عبس: 80,
  التكوير: 81,
  الانفطار: 82,
  المطففين: 83,
  الانشقاق: 84,
  البروج: 85,
  الطارق: 86,
  الاعلى: 87,
  الغاشية: 88,
  الفجر: 89,
  البلد: 90,
  الشمس: 91,
  الليل: 92,
  الضحى: 93,
  الشرح: 94,
  التين: 95,
  العلق: 96,
  القدر: 97,
  البينة: 98,
  الزلزلة: 99,
  العاديات: 100,
  القارعة: 101,
  التكاثر: 102,
  العصر: 103,
  الهمزة: 104,
  الفيل: 105,
  قريش: 106,
  الماعون: 107,
  الكوثر: 108,
  الكافرون: 109,
  النصر: 110,
  المسد: 111,
  الاخلاص: 112,
  الفلق: 113,
  الناس: 114,
};

const namedVerseAliases: Record<string, string> = {
  "اية الكرسي": "2:255",
  "آية الكرسي": "2:255",
  "ayatul kursi": "2:255",
  "ayat al kursi": "2:255",
};

const namedVerseMetadata: Record<string, NamedVerseMetadata> = {
  "2:255": {
    name: "آية الكرسي",
    reference: "2:255",
    chapter: 2,
    verse: 255,
  },
};

const chapterDisplayMetadata: Record<number, Omit<QuranChapterMetadata, "chapter" | "verseCount">> = {
  1: { arabicName: "الفاتحة", englishName: "Al-Fatihah", englishMeaning: "The Opening" },
  2: { arabicName: "البقرة", englishName: "Al-Baqarah", englishMeaning: "The Cow" },
  3: { arabicName: "آل عمران", englishName: "Ali 'Imran", englishMeaning: "Family of Imran" },
  16: { arabicName: "النحل", englishName: "An-Nahl", englishMeaning: "The Bee" },
  27: { arabicName: "النمل", englishName: "An-Naml", englishMeaning: "The Ant" },
  29: { arabicName: "العنكبوت", englishName: "Al-'Ankabut", englishMeaning: "The Spider" },
  105: { arabicName: "الفيل", englishName: "Al-Fil", englishMeaning: "The Elephant" },
};

const transliteratedChapterAliases: Record<string, number> = {
  fatiha: 1,
  fatihah: 1,
  "al fatiha": 1,
  "al fatihah": 1,
  baqara: 2,
  baqarah: 2,
  "al baqara": 2,
  "al baqarah": 2,
  cow: 2,
  imran: 3,
  nahl: 16,
  bee: 16,
  naml: 27,
  ant: 27,
  ankabut: 29,
  spider: 29,
  fil: 105,
  elephant: 105,
};

const animalTerms = [
  "بقرة",
  "البقرة",
  "عجل",
  "كلب",
  "حمار",
  "خيل",
  "طير",
  "نمل",
  "نحل",
  "عنكبوت",
  "فيل",
  "ذئب",
  "حوت",
  "cow",
  "cattle",
  "calf",
  "animal",
  "dog",
  "donkey",
  "horse",
  "bird",
  "ant",
  "bee",
  "spider",
  "elephant",
  "wolf",
  "fish",
  "whale",
  "vache",
  "veau",
  "chien",
  "oiseau",
  "fourmi",
  "abeille",
  "araignée",
  "éléphant",
];

function normalizeArabic(value: string) {
  return value
    .replace(/[ًٌٍَُِّْٰـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه");
}

export function normalizeSearchText(value: string) {
  return normalizeArabic(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}:]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const stopwords = new Set(
  [
    "ما",
    "ماذا",
    "من",
    "هو",
    "هي",
    "هل",
    "في",
    "عن",
    "على",
    "الى",
    "إلى",
    "كم",
    "رقم",
    "ايه",
    "اية",
    "آية",
    "سوره",
    "سورة",
    "الذي",
    "التي",
    "هذا",
    "هذه",
    "اين",
    "أين",
    "اذكر",
    "ذكر",
    "المذكور",
    "المذكورة",
    "what",
    "which",
    "who",
    "where",
    "when",
    "how",
    "is",
    "are",
    "the",
    "a",
    "an",
    "in",
    "of",
    "to",
    "for",
    "surah",
    "sura",
    "verse",
    "ayah",
    "ayat",
    "number",
    "reference",
    "quel",
    "quelle",
    "quels",
    "quelles",
    "qui",
    "quoi",
    "dans",
    "de",
    "des",
    "le",
    "la",
    "les",
    "une",
    "un",
    "sourate",
    "verset",
    "nombre",
  ].map(normalizeSearchText),
);

export function getSearchTerms(query: string) {
  return normalizeSearchText(query)
    .split(" ")
    .map((term) => term.trim())
    .filter((term) => term.length > 1 && !stopwords.has(term));
}

export function getQuranMetadata() {
  return corpus.metadata;
}

export function queryAsksForReference(query: string) {
  const normalized = normalizeSearchText(query);
  return /رقم|ايه رقم|اية رقم|ما رقم|reference|number|which verse|quel numero|numero/.test(normalized);
}

export function findNamedVerseInQuery(query: string) {
  const normalized = normalizeSearchText(query);

  for (const [alias, reference] of Object.entries(namedVerseAliases)) {
    if (normalized.includes(normalizeSearchText(alias))) {
      return namedVerseMetadata[reference] ?? null;
    }
  }

  return null;
}

export function getChapterMetadata(chapter: number): QuranChapterMetadata | null {
  const verseCount = chapterVerseCounts.get(chapter);
  if (!verseCount) return null;

  return {
    chapter,
    verseCount,
    ...chapterDisplayMetadata[chapter],
  };
}

export function getChapterVerses(chapter: number) {
  return verses.filter((verse) => verse.chapter === chapter);
}

// Chapter number -> Arabic name, derived from the existing alias table.
const arabicNameByChapter = new Map<number, string>();
for (const [name, chapter] of Object.entries(chapterAliases)) {
  if (!arabicNameByChapter.has(chapter)) arabicNameByChapter.set(chapter, name);
}

export function arabicSurahName(chapter: number): string | undefined {
  return chapterDisplayMetadata[chapter]?.arabicName ?? arabicNameByChapter.get(chapter);
}

function queryContainsAlias(normalizedQuery: string, normalizedAlias: string) {
  const paddedQuery = ` ${normalizedQuery} `;
  const paddedAlias = ` ${normalizedAlias} `;

  if (normalizedAlias.length <= 1) {
    return (
      paddedQuery.includes(` ${normalizeSearchText("سورة")} ${normalizedAlias} `) ||
      paddedQuery.includes(` ${normalizeSearchText("سوره")} ${normalizedAlias} `) ||
      paddedQuery.includes(` surah ${normalizedAlias} `) ||
      paddedQuery.includes(` sura ${normalizedAlias} `)
    );
  }

  return paddedQuery.includes(paddedAlias);
}

function explicitlyMentionsSingleLetterChapter(query: string, chapter: number) {
  if (chapter === 50) {
    return /(?:^|\s)(?:سورة|سوره)\s*ق(?:\s|$)/u.test(query) || /\bsurah\s+q\b/i.test(query);
  }

  if (chapter === 38) {
    return /(?:^|\s)(?:سورة|سوره)\s*ص(?:\s|$)/u.test(query) || /\bsurah\s+sad\b/i.test(query);
  }

  return true;
}

// Normalized verse text is precomputed ONCE per verse (cached), not per query —
// normalizing all 6236 verses on every search was needless CPU work.
type NormalizedFields = Array<{ text: string; weight: number }>;
const normalizedVerseCache = new Map<string, NormalizedFields>();

function getNormalizedFields(verse: QuranVerse): NormalizedFields {
  let fields = normalizedVerseCache.get(verse.id);
  if (!fields) {
    fields = [
      { text: normalizeSearchText(verse.arabic), weight: 4 },
      { text: normalizeSearchText(verse.translations.en.sahih), weight: 2 },
      { text: normalizeSearchText(verse.translations.en.yusufAli), weight: 2 },
      { text: normalizeSearchText(verse.translations.fr.hamidullah), weight: 2 },
    ];
    normalizedVerseCache.set(verse.id, fields);
  }
  return fields;
}

/** Warm the normalized-verse cache so the first search isn't slow. */
export function warmQuranSearch() {
  for (const verse of verses) getNormalizedFields(verse);
}

function scoreVerseAgainstTerms(verse: QuranVerse, terms: string[]) {
  return getNormalizedFields(verse).reduce((score, field) => {
    return (
      score +
      terms.reduce(
        (termScore, term) => (field.text.includes(term) ? termScore + field.weight + term.length : termScore),
        0,
      )
    );
  }, 0);
}

export function searchQuranInChapter(chapter: number, query: string, limit = 8) {
  const terms = getSearchTerms(query);
  if (terms.length === 0) return [];

  return getChapterVerses(chapter)
    .map((verse) => ({
      verse,
      score: scoreVerseAgainstTerms(verse, terms),
      matchType: "text" as const,
    }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.verse.verse - b.verse.verse)
    .slice(0, limit);
}

export function findChapterInQuery(query: string) {
  const normalized = normalizeSearchText(query);

  for (const [alias, chapter] of Object.entries(chapterAliases)) {
    if (!explicitlyMentionsSingleLetterChapter(query, chapter)) continue;
    if (queryContainsAlias(normalized, normalizeSearchText(alias))) {
      return getChapterMetadata(chapter);
    }
  }

  for (const [alias, chapter] of Object.entries(transliteratedChapterAliases)) {
    if (queryContainsAlias(normalized, normalizeSearchText(alias))) {
      return getChapterMetadata(chapter);
    }
  }

  const surahNumber = normalized.match(/(?:surah|sura|sourate|سوره|سورة)\s+(\d{1,3})/);
  if (surahNumber) {
    return getChapterMetadata(Number(surahNumber[1]));
  }

  return null;
}

// Resolves "surah <name> + verse number" references like "تفسير الآية 140 لسورة
// البقرة", "سورة البقرة آية 140", "Al-Baqarah 140" — cases the numeric a:b pattern
// misses. Also handles Arabic-Indic digits.
export function findChapterVerseReference(query: string): { chapter: number; verse: number } | null {
  const chapter = findChapterInQuery(query);
  if (!chapter) return null;

  const western = query.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
  const numbers = (western.match(/\d{1,3}/g) ?? []).map(Number).filter((n) => n >= 1 && n <= 286);
  if (numbers.length === 0) return null;

  // Avoid mistaking the surah number (e.g. "سورة 2") for the verse.
  const verse = numbers.find((n) => n !== chapter.chapter) ?? numbers[0];
  return { chapter: chapter.chapter, verse };
}

export function queryAsksForVerseCount(query: string) {
  const normalized = normalizeSearchText(query);
  return /عدد|كم|ayah|ayahs|ayat|verses|number|combien|nombre/.test(normalized);
}

export function queryAsksForAnimals(query: string) {
  const normalized = normalizeSearchText(query);
  return /حيوان|حيوانات|animal|animals|ذكر|mentioned|mentionne|mentionnee/.test(normalized);
}

export function getAnimalMentionsInChapter(chapter: number, limit = 12) {
  const normalizedTerms = animalTerms.map(normalizeSearchText);

  return getChapterVerses(chapter)
    .map((verse) => {
      const haystack = normalizeSearchText(
        [
          verse.arabic,
          verse.translations.en.sahih,
          verse.translations.en.yusufAli,
          verse.translations.fr.hamidullah,
        ].join(" "),
      );
      const score = normalizedTerms.reduce((total, term) => (haystack.includes(term) ? total + 1 : total), 0);
      return { verse, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.verse.verse - b.verse.verse)
    .slice(0, limit)
    .map((result) => result.verse);
}

export function getVerse(reference: string) {
  const match = reference.match(/(\d{1,3})\s*[:|./-]\s*(\d{1,3})/);
  if (!match) return null;

  return verseById.get(`${Number(match[1])}:${Number(match[2])}`) ?? null;
}

export function getVerseById(id: string): QuranVerse | null {
  return verseById.get(id) ?? null;
}

function collectReferenceMatches(query: string) {
  const results: QuranSearchResult[] = [];
  const seen = new Set<string>();
  const referencePattern = /(?:^|[^\d])(\d{1,3})\s*[:|./-]\s*(\d{1,3})(?=$|[^\d])/g;

  for (const match of query.matchAll(referencePattern)) {
    const verse = verseById.get(`${Number(match[1])}:${Number(match[2])}`);
    if (verse && !seen.has(verse.id)) {
      seen.add(verse.id);
      results.push({ verse, score: 100, matchType: "reference" });
    }
  }

  const normalized = normalizeSearchText(query);
  for (const [alias, reference] of Object.entries(namedVerseAliases)) {
    if (!normalized.includes(normalizeSearchText(alias))) continue;
    const verse = verseById.get(reference);
    if (verse && !seen.has(verse.id)) {
      seen.add(verse.id);
      results.push({ verse, score: 96, matchType: "alias" });
    }
  }

  for (const [alias, chapter] of Object.entries(chapterAliases)) {
    if (!explicitlyMentionsSingleLetterChapter(query, chapter)) continue;
    if (!normalized.includes(normalizeSearchText(alias))) continue;
    const chapterVerses = verses.filter((verse) => verse.chapter === chapter).slice(0, 8);
    for (const verse of chapterVerses) {
      if (!seen.has(verse.id)) {
        seen.add(verse.id);
        results.push({ verse, score: 88, matchType: "alias" });
      }
    }
  }

  return results;
}

export function searchQuran(query: string, limit = 5) {
  const referenceMatches = collectReferenceMatches(query);
  if (referenceMatches.length > 0) {
    return referenceMatches.slice(0, limit);
  }

  const terms = getSearchTerms(query);
  if (terms.length === 0) return [];

  const normalizedQuery = normalizeSearchText(query);

  return verses
    .map((verse) => {
      const fields = getNormalizedFields(verse);
      const exactBonus = fields.some((field) => field.text.includes(normalizedQuery)) ? 1000 : 0;

      return { verse, score: exactBonus + scoreVerseAgainstTerms(verse, terms), matchType: "text" as const };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.verse.chapter - b.verse.chapter || a.verse.verse - b.verse.verse)
    .slice(0, limit);
}
