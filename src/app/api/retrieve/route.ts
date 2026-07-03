import { NextRequest, NextResponse } from "next/server";
import { classifyIntent } from "@/lib/intent";
import { retrieveSources } from "@/lib/retrieval";

// Retrieval-only endpoint (no LLM generation) for evaluating search quality.
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  if (!q.trim()) return NextResponse.json({ error: "pass ?q=..." }, { status: 400 });

  const intent = classifyIntent(q);
  const result = await retrieveSources(q, intent);

  return NextResponse.json({
    q,
    intent: intent.intent,
    mode: result.retrievalMode,
    sources: result.sources.map((s) => s.reference),
  });
}
