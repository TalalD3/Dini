// Human-readable citation formatting (no internal codes like "S1").
import surahNamesRaw from "@/data/quran/surah-names.json";

export type RefLang = "ar" | "en" | "fr";

const SURAH = surahNamesRaw as Record<string, { ar: string; en: string }>;

export function surahName(chapter: number, lang: RefLang): string {
  const entry = SURAH[String(chapter)];
  if (!entry) return String(chapter);
  return lang === "ar" ? entry.ar : entry.en;
}

export function ayahReference(chapter: number, verse: number, lang: RefLang): string {
  const name = surahName(chapter, lang);
  if (lang === "ar") return `سورة ${name}، الآية ${verse}`;
  if (lang === "fr") return `Sourate ${name}, verset ${verse}`;
  return `Surah ${name}, Ayah ${verse}`;
}

const HADITH_AR: Record<string, string> = {
  "Sahih al-Bukhari": "صحيح البخاري",
  "Sahih Muslim": "صحيح مسلم",
  "Sunan Abi Dawud": "سنن أبي داود",
  "Jami' at-Tirmidhi": "جامع الترمذي",
  "Sunan an-Nasa'i": "سنن النسائي",
  "Sunan Ibn Majah": "سنن ابن ماجه",
  "Muwatta Malik": "موطأ مالك",
  "Forty Hadith of an-Nawawi": "الأربعون النووية",
  "Forty Hadith Qudsi": "الأربعون القدسية",
};

export function hadithReference(collection: string, number: number | string, lang: RefLang): string {
  if (lang === "ar") {
    const name = HADITH_AR[collection] ?? collection;
    return `${name}، حديث ${number}`;
  }
  return `${collection} ${number}`;
}
