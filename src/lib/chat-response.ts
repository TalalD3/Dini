import { ChatMessage, phaseOneSources, SourcePreview } from "@/lib/demo-engine";
import { AiProvider, generateGroundedAnswer, GroundingSource } from "@/lib/ai-provider";
import { classifyIntent } from "@/lib/intent";
import { retrieveSources } from "@/lib/retrieval";
import { buildRegenerationInstruction, validateCitations } from "@/lib/citations";
import { findChapterInQuery, findChapterVerseReference, findNamedVerseInQuery } from "@/lib/quran";

type Language = "ar" | "en" | "fr";

// A compact view of the conversation so far, for resolving follow-up references.
export type HistoryMessage = { role: "user" | "assistant"; content: string; refs?: string[] };

const AYAH_REF = /(\d{1,3})\s*:\s*(\d{1,3})/;

function referenceFromText(text: string): { chapter: number; verse: number } | null {
  const byName = findChapterVerseReference(text);
  if (byName) return byName;
  const named = findNamedVerseInQuery(text);
  if (named) return { chapter: named.chapter, verse: named.verse };
  const m = text.match(AYAH_REF);
  if (m) {
    const chapter = Number(m[1]);
    const verse = Number(m[2]);
    if (chapter >= 1 && chapter <= 114 && verse >= 1) return { chapter, verse };
  }
  return null;
}

// The most recent ayah discussed in the conversation (from assistant source
// references or from the text of earlier messages), newest first.
function resolveFocusReference(history: HistoryMessage[]): { chapter: number; verse: number } | null {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const message = history[i];
    if (message.role === "user") {
      // The user's own words are the most reliable statement of the topic.
      const fromText = referenceFromText(message.content);
      if (fromText) return fromText;
    } else {
      // The assistant's structured source references (e.g. "Quran 2:255").
      for (const ref of message.refs ?? []) {
        const m = ref.match(AYAH_REF);
        if (m) return { chapter: Number(m[1]), verse: Number(m[2]) };
      }
    }
  }
  return null;
}

function hasOwnSubject(question: string): boolean {
  return Boolean(findChapterVerseReference(question) || findChapterInQuery(question) || findNamedVerseInQuery(question));
}

// A reference-less "what's its number / tafsir / meaning?" that refers to the
// ayah already under discussion, rather than introducing a new subject.
function isContextualFollowup(question: string): boolean {
  if (hasOwnSubject(question)) return false;
  const q = question.trim();
  if (/تفسيرها|معناها|رقمها|شرحها|اشرحها|إعرابها|فضلها|فسرها|معناه|تفسيره|رقمه/.test(q)) return true;
  if (/^(?:و?\s*)?(?:ما\s+)?(?:هو\s+)?(?:ال)?(?:تفسير|معنى|رقم|شرح|إعراب|فضل)\s*[؟?]?$/.test(q)) return true;
  if (/\bits?\b/i.test(q) && /(number|tafsir|meaning|explain|reference|virtue)/i.test(q)) return true;
  return false;
}

function detectLanguage(question: string): Language {
  if (/[؀-ۿ]/.test(question)) return "ar";
  if (/\b(le|la|les|des|une|sourate|combien|quel|quelle|mentionne|signification|verset)\b/i.test(question)) return "fr";
  return "en";
}

function providerLabel(provider: AiProvider) {
  if (provider === "gemini") return "Gemini";
  if (provider === "groq") return "Groq";
  return "DeepSeek";
}

function toSourcePreviews(sources: GroundingSource[]): SourcePreview[] {
  return sources.map((source) => ({
    title: source.title,
    reference: source.display ?? source.reference,
    status: "ready" as const,
  }));
}

// Remove internal citation codes like [S1]/[T2] and tidy the surrounding text —
// the reader sees clean prose plus the human-readable source chips.
function stripCitations(text: string): string {
  return text
    .replace(/\[[A-Za-z]+\d+\]/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+([.,،؛:!؟)])/g, "$1")
    .replace(/(?:،\s*){2,}/g, "، ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function localize(language: Language, ar: string, en: string, fr: string) {
  if (language === "ar") return ar;
  if (language === "fr") return fr;
  return en;
}

function emptyPromptReply(): ChatMessage {
  return {
    id: Date.now() + 1,
    role: "assistant",
    content: "اكتب سؤالك للبدء. ديني لن يجيب إلا بعد استرجاع مصادر موثوقة.",
    sources: phaseOneSources,
  };
}

function noSourceReply(language: Language, coverageNote?: string): ChatMessage {
  const base = localize(
    language,
    "لا يوجد لدي مصدر يعالج هذا السؤال بشكل مباشر ضمن المصادر المتاحة (القرآن والحديث).",
    "I don't have a source that directly addresses this within the available sources (Quran and Hadith).",
    "Je n'ai pas de source qui traite directement cette question dans les sources disponibles (Coran et Hadith).",
  );

  return {
    id: Date.now() + 1,
    role: "assistant",
    content: coverageNote ? `${base}\n\n${coverageNote}` : base,
    sources: phaseOneSources,
  };
}

// Shown only when every AI provider is unreachable: display retrieved text so
// the app stays useful without generation.
function retrievedSourcesFallback(language: Language, sources: GroundingSource[]): ChatMessage {
  const intro = localize(
    language,
    "تعذر الوصول إلى مزود الذكاء الاصطناعي، لذلك أعرض النصوص المسترجعة كما هي:",
    "The AI provider was unreachable, so here are the retrieved sources as-is:",
    "Le fournisseur d'IA est injoignable ; voici les sources récupérées telles quelles :",
  );

  return {
    id: Date.now() + 1,
    role: "assistant",
    content: [intro, "", sources.map((source) => `${source.display ?? source.reference}\n${source.text}`).join("\n\n")].join("\n"),
    sources: toSourcePreviews(sources),
  };
}

export async function createGroundedAssistantReply(
  question: string,
  provider?: AiProvider | "auto",
  history: HistoryMessage[] = [],
): Promise<ChatMessage> {
  const trimmed = question.trim();
  if (!trimmed) return emptyPromptReply();

  const language = detectLanguage(trimmed);

  // Steps 2-4: classify intent, then retrieve + assemble context.
  let intentResult = classifyIntent(trimmed);

  // Conversation memory: a reference-less follow-up ("وما تفسيرها؟", "ما رقمها؟")
  // inherits the ayah already under discussion instead of drifting off-topic.
  if (!intentResult.reference && isContextualFollowup(trimmed)) {
    const focus = resolveFocusReference(history);
    if (focus) intentResult = { intent: "TAFSIR_LOOKUP", reference: focus };
  }

  const retrieval = await retrieveSources(trimmed, intentResult, language);

  if (retrieval.sources.length === 0) {
    return noSourceReply(language, retrieval.coverageNote);
  }

  // Step 5: generate a grounded answer.
  let generated = await generateGroundedAnswer({
    question: trimmed,
    sources: retrieval.sources,
    provider,
    languageHint: language,
  });

  // Step 6: validate citations; regenerate once with a stricter instruction.
  if (generated) {
    const check = validateCitations(generated.answer, retrieval.sources);
    if (!check.valid) {
      const retry = await generateGroundedAnswer({
        question: trimmed,
        sources: retrieval.sources,
        provider: generated.provider,
        languageHint: language,
        extraInstruction: buildRegenerationInstruction(check),
      });
      // Keep the stricter re-generation when it produced a cleaner answer.
      if (retry) generated = retry;
    }
  }

  if (!generated) {
    return retrievedSourcesFallback(language, retrieval.sources);
  }

  // Step 7: return answer + sources (with internal citation codes removed).
  const answer = stripCitations(generated.answer);
  const footer = `${localize(language, "المزود", "Provider", "Fournisseur")}: ${providerLabel(generated.provider)}`;
  const content = retrieval.coverageNote
    ? [answer, "", retrieval.coverageNote, "", footer].join("\n")
    : [answer, "", footer].join("\n");

  return {
    id: Date.now() + 1,
    role: "assistant",
    content,
    sources: toSourcePreviews(retrieval.sources),
  };
}
