export type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: SourcePreview[];
};

export type SourcePreview = {
  title: string;
  reference: string;
  status: "ready" | "planned";
};

export const phaseOneSources: SourcePreview[] = [
  {
    title: "القرآن الكريم",
    reference: "نص عربي مع ترجمات Sahih International و Yusuf Ali و Hamidullah",
    status: "ready",
  },
  {
    title: "الحديث الشريف",
    reference: "الكتب الستة والموطأ والأربعينيات (بحث دلالي محلي)",
    status: "ready",
  },
  {
    title: "التفسير",
    reference: "المختصر، السعدي، ابن كثير (عربي وإنجليزي)",
    status: "ready",
  },
  {
    title: "الفقه والمذاهب",
    reference: "مرحلة لاحقة بعد تنظيم كتب الفقه",
    status: "planned",
  },
];

export function createSafeAssistantReply(question: string, content?: string, sources = phaseOneSources): ChatMessage {
  const trimmed = question.trim();
  const hasQuestion = trimmed.length > 0;

  return {
    id: Date.now() + 1,
    role: "assistant",
    content: content ?? (hasQuestion
      ? "لا أستطيع الإجابة بعد، لأنه لم يتم ربط مقاطع موثوقة من القرآن أو التفسير أو الحديث. عند ربط قاعدة المصادر، سيجيب ديني فقط اعتمادا على النصوص المسترجعة مع إظهار المراجع."
      : "اكتب سؤالك للبدء. ديني لن يجيب إلا بعد استرجاع مصادر موثوقة."),
    sources,
  };
}
