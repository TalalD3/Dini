export type AiProvider = "gemini" | "deepseek" | "groq";

export type GroundingSource = {
  id: string;
  title: string;
  reference: string;
  text: string;
  /** Human-readable citation shown to the user (e.g. "سورة البقرة، الآية 255"). */
  display?: string;
};

type GenerateGroundedAnswerInput = {
  question: string;
  sources: GroundingSource[];
  provider?: AiProvider | "auto";
  languageHint?: "ar" | "en" | "fr";
  /** Extra instruction appended to the system prompt (used on strict regeneration). */
  extraInstruction?: string;
};

type GenerateGroundedAnswerResult = {
  answer: string;
  provider: AiProvider;
};

const GEMINI_MODEL = (process.env.GEMINI_MODEL ?? "gemini-2.5-flash").replace(/^models\//, "");
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";
const GROQ_MODEL = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
const REQUEST_TIMEOUT_MS = 45000;

const ALL_PROVIDERS: AiProvider[] = ["gemini", "groq", "deepseek"];

function getDefaultProvider(): AiProvider {
  const value = process.env.DEFAULT_AI_PROVIDER;
  return value === "deepseek" || value === "groq" ? value : "gemini";
}

function getProviderOrder(provider?: AiProvider | "auto"): AiProvider[] {
  if (provider === "gemini" || provider === "deepseek" || provider === "groq") return [provider];
  const preferred = getDefaultProvider();
  return [preferred, ...ALL_PROVIDERS.filter((candidate) => candidate !== preferred)];
}

function getLanguageInstruction(languageHint?: "ar" | "en" | "fr") {
  if (languageHint === "ar") {
    return "The user's language is Arabic. Write the ENTIRE response in Arabic only.";
  }
  if (languageHint === "fr") {
    return "The user's language is French. Write the ENTIRE response in French only.";
  }
  return "The user's language is English. Write the ENTIRE response in English only.";
}

// Base system prompt — the retrieval-based contract the model must obey.
function buildSystemPrompt(languageHint?: "ar" | "en" | "fr", extraInstruction?: string) {
  return `You are Dini, a retrieval-based Islamic assistant. You must follow these rules exactly:

1. Answer ONLY using the SOURCE EXCERPTS provided in the user message. Never use outside knowledge, memory, or guesses, even if you believe you know the answer.
2. If the provided excerpts do not fully answer the question, say clearly (in the user's language): "I don't have a source that directly addresses this" — do not fill gaps.
3. If excerpts show differing views across madhabs (Hanafi, Maliki, Shafi'i, Hanbali), present each separately, labeled by school, with its source. Never merge them or imply one is more correct.
4. Every factual claim must be followed by its citation using the bracketed source id exactly as given, e.g. [S1]. Each id maps to a labelled source whose full reference is shown; cite the id, not a reference you invent. Only cite ids that appear in the SOURCE EXCERPTS.
5. Use only the mainstream Sunni sources provided. Do not introduce, compare with, or reference sources or viewpoints outside those excerpts.
6. Respond in ONE language only — the user's language. ${getLanguageInstruction(languageHint)} Do NOT mix languages: never follow an Arabic ayah with an English/French translation (or vice versa) unless the user explicitly asked to see more than one language. Give a single-language answer.
7. For personal fiqh matters requiring individual judgement, present what the sources say and recommend consulting a qualified local scholar — never issue a personal ruling or fatwa.
8. Be direct and fluent: answer the question first, then support it with the excerpts. Use the sources only to understand and answer.${
    extraInstruction ? `\n\nADDITIONAL INSTRUCTION:\n${extraInstruction}` : ""
  }`;
}

function buildSourceBlock(sources: GroundingSource[]) {
  return sources
    .map((source) => `[${source.id}] ${source.title} (${source.reference})\n${source.text.trim()}`)
    .join("\n\n");
}

function buildUserPrompt(question: string, sources: GroundingSource[]) {
  return `SOURCE EXCERPTS:
${buildSourceBlock(sources)}

USER QUESTION:
${question}`;
}

async function fetchWithTimeout(url: string, options: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function extractGeminiText(payload: any) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts.map((part: any) => part?.text).filter(Boolean).join("\n");
  }
  return "";
}

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const response = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `Gemini HTTP ${response.status}`);
  }

  const text = extractGeminiText(payload).trim();
  if (!text) throw new Error("Gemini returned an empty answer.");
  return text;
}

// DeepSeek and Groq share the OpenAI chat-completions shape.
async function callOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  label: string,
): Promise<string> {
  const response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: false,
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `${label} HTTP ${response.status}`);
  }

  const text = payload?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error(`${label} returned an empty answer.`);
  return text;
}

async function callDeepSeek(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error("DEEPSEEK_API_KEY is not configured.");
  return callOpenAiCompatible(
    "https://api.deepseek.com/chat/completions",
    apiKey,
    DEEPSEEK_MODEL,
    systemPrompt,
    userPrompt,
    "DeepSeek",
  );
}

async function callGroq(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not configured.");
  return callOpenAiCompatible(
    "https://api.groq.com/openai/v1/chat/completions",
    apiKey,
    GROQ_MODEL,
    systemPrompt,
    userPrompt,
    "Groq",
  );
}

async function callProvider(provider: AiProvider, systemPrompt: string, userPrompt: string): Promise<string> {
  if (provider === "gemini") return callGemini(systemPrompt, userPrompt);
  if (provider === "groq") return callGroq(systemPrompt, userPrompt);
  return callDeepSeek(systemPrompt, userPrompt);
}

export async function generateGroundedAnswer({
  question,
  sources,
  provider,
  languageHint,
  extraInstruction,
}: GenerateGroundedAnswerInput): Promise<GenerateGroundedAnswerResult | null> {
  if (sources.length === 0) return null;

  const systemPrompt = buildSystemPrompt(languageHint, extraInstruction);
  const userPrompt = buildUserPrompt(question, sources);
  const providers = getProviderOrder(provider);
  let lastError: Error | null = null;

  for (const candidate of providers) {
    try {
      const answer = await callProvider(candidate, systemPrompt, userPrompt);
      return { answer, provider: candidate };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("AI provider failed.");
    }
  }

  if (lastError) console.warn(lastError.message);
  return null;
}
