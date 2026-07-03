export type HadithSearchItem = {
  hadith?: string;
  rawi?: string;
  mohdith?: string;
  book?: string;
  numberOrPage?: string;
  grade?: string;
  explainGrade?: string;
  takhrij?: string;
  source: "dorar-official" | "dorar-proxy" | "sunnah-community";
};

export type HadithSearchResponse = {
  provider: HadithSearchItem["source"];
  configured: boolean;
  data: HadithSearchItem[];
  message?: string;
};

type ExternalRecord = Record<string, any>;

const DEFAULT_DORAR_URLS = ["https://dorar.net/dorar_api.json", "http://dorar.net/dorar_api.json"];
const FETCH_TIMEOUT_MS = 8000;

function stripHtml(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchJson(url: URL | string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        accept: "application/json,text/javascript,*/*",
        // dorar.net returns 403 to non-browser User-Agents, so present as a browser.
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const body = await response.text();
    const trimmed = body.trim();
    const jsonpMatch = trimmed.match(/^[\w$.]+\(([\s\S]*)\);?$/);
    return JSON.parse(jsonpMatch?.[1] ?? trimmed);
  } finally {
    clearTimeout(timeout);
  }
}

// Field labels used in dorar.net's `hadith-info` block, in the order they appear.
const DORAR_LABELS: Array<[keyof HadithSearchItem, string]> = [
  ["rawi", "الراوي:"],
  ["mohdith", "المحدث:"],
  ["book", "المصدر:"],
  ["numberOrPage", "الصفحة أو الرقم:"],
  ["grade", "خلاصة حكم المحدث:"],
  ["takhrij", "التخريج:"],
];

function extractLabeledField(infoText: string, label: string): string | undefined {
  const start = infoText.indexOf(label);
  if (start === -1) return undefined;

  const rest = infoText.slice(start + label.length);
  let cut = rest.length;
  for (const [, otherLabel] of DORAR_LABELS) {
    if (otherLabel === label) continue;
    const idx = rest.indexOf(otherLabel);
    if (idx !== -1 && idx < cut) cut = idx;
  }
  return rest.slice(0, cut).trim() || undefined;
}

// Parse dorar.net's `ahadith.result` HTML into structured hadith items.
function parseDorarResult(html: string, limit: number): HadithSearchItem[] {
  const blockPattern =
    /<div class="hadith"[^>]*>([\s\S]*?)<\/div>\s*<div class="hadith-info">([\s\S]*?)<\/div>/g;
  const items: HadithSearchItem[] = [];

  for (const match of html.matchAll(blockPattern)) {
    if (items.length >= limit) break;

    const hadith = stripHtml(match[1]).replace(/^\d+\s*-\s*/, "").trim();
    const infoText = stripHtml(match[2]);
    if (!hadith) continue;

    const item: HadithSearchItem = { source: "dorar-official", hadith };
    for (const [key, label] of DORAR_LABELS) {
      const value = extractLabeledField(infoText, label);
      if (value) (item as Record<string, string>)[key] = value;
    }
    items.push(item);
  }

  // Fallback: some responses omit the info block; keep the raw text if so.
  if (items.length === 0) {
    const text = stripHtml(html).trim();
    if (text) items.push({ source: "dorar-official", hadith: text });
  }

  return items;
}

export async function searchDorarOfficial(query: string): Promise<HadithSearchResponse> {
  try {
    let payload: any = null;
    let lastError: Error | null = null;

    for (const baseUrl of DEFAULT_DORAR_URLS) {
      const url = new URL(baseUrl);
      url.searchParams.set("skey", query);

      try {
        payload = await fetchJson(url);
        lastError = null;
        break;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error("تعذر الاتصال بالدرر السنية.");
      }
    }

    if (!payload && lastError) {
      throw lastError;
    }

    const result = payload?.ahadith?.result;

    if (typeof result !== "string" || result.trim().length === 0) {
      return {
        provider: "dorar-official",
        configured: true,
        data: [],
        message: "لم ترجع الدرر السنية نتائج واضحة لهذا البحث.",
      };
    }

    return {
      provider: "dorar-official",
      configured: true,
      data: parseDorarResult(result, 8),
    };
  } catch (error) {
    return {
      provider: "dorar-official",
      configured: true,
      data: [],
      message: error instanceof Error ? error.message : "تعذر الاتصال بالدرر السنية.",
    };
  }
}

export async function searchDorarProxy(query: string): Promise<HadithSearchResponse> {
  const baseUrl = process.env.DORAR_API_BASE_URL;
  if (!baseUrl) {
    return {
      provider: "dorar-proxy",
      configured: false,
      data: [],
      message: "اضبط DORAR_API_BASE_URL لاستخدام وسيط dorar-hadith-api.",
    };
  }

  const url = new URL("/v1/site/hadith/search", baseUrl);
  url.searchParams.set("value", query);
  url.searchParams.set("removehtml", "true");

  try {
    const payload = await fetchJson(url);
    const data: ExternalRecord[] = Array.isArray(payload?.data) ? payload.data : [];

    return {
      provider: "dorar-proxy",
      configured: true,
      data: data.map((item) => ({
        source: "dorar-proxy",
        hadith: item.hadith,
        rawi: item.rawi,
        mohdith: item.mohdith,
        book: item.book,
        numberOrPage: item.numberOrPage,
        grade: item.grade,
        explainGrade: item.explainGrade,
        takhrij: item.takhrij,
      })),
    };
  } catch (error) {
    return {
      provider: "dorar-proxy",
      configured: true,
      data: [],
      message: error instanceof Error ? error.message : "تعذر الاتصال بوسيط الدرر.",
    };
  }
}

export async function searchSunnahCommunity(query: string): Promise<HadithSearchResponse> {
  const baseUrl = process.env.SUNNAH_COMMUNITY_API_BASE_URL;
  if (!baseUrl) {
    return {
      provider: "sunnah-community",
      configured: false,
      data: [],
      message: "اضبط SUNNAH_COMMUNITY_API_BASE_URL بعد تشغيل/نشر sunnah-hadith-api.",
    };
  }

  const url = new URL("/v1/site/hadith/search", baseUrl);
  url.searchParams.set("value", query);
  url.searchParams.set("removeHTML", "true");

  try {
    const payload = await fetchJson(url);
    const data: ExternalRecord[] = Array.isArray(payload?.data) ? payload.data : [];

    return {
      provider: "sunnah-community",
      configured: true,
      data: data.map((item) => ({
        source: "sunnah-community",
        hadith: item.arabic?.fullHadith ?? item.english?.fullHadith,
        rawi: item.arabic?.hadithNarrated ?? item.english?.hadithNarrated,
        book: item.book,
        grade: item.arabic?.grade ?? item.english?.grade,
        numberOrPage:
          item.reference?.hadithNumberInCollection ?? item.reference?.hadithNumberInBook,
      })),
    };
  } catch (error) {
    return {
      provider: "sunnah-community",
      configured: true,
      data: [],
      message: error instanceof Error ? error.message : "تعذر الاتصال بواجهة السنة.",
    };
  }
}
