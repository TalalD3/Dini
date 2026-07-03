import { NextRequest, NextResponse } from "next/server";
import { createGroundedAssistantReply, HistoryMessage } from "@/lib/chat-response";

export const runtime = "nodejs";

function parseHistory(value: unknown): HistoryMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-8)
    .map((m) => ({
      role: m.role,
      content: m.content,
      refs: Array.isArray(m.refs) ? m.refs.filter((r: unknown) => typeof r === "string") : undefined,
    }));
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question : "";
  const provider =
    body?.provider === "gemini" ||
    body?.provider === "deepseek" ||
    body?.provider === "groq" ||
    body?.provider === "auto"
      ? body.provider
      : "auto";

  const reply = await createGroundedAssistantReply(question, provider, parseHistory(body?.history));
  return NextResponse.json(reply);
}
