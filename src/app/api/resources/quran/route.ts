import { NextRequest, NextResponse } from "next/server";
import { getQuranMetadata, getVerse, searchQuran } from "@/lib/quran";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const reference = searchParams.get("reference");
  const query = searchParams.get("q");
  const limit = Number(searchParams.get("limit") ?? "5");

  if (reference) {
    const verse = getVerse(reference);
    return NextResponse.json({
      metadata: getQuranMetadata(),
      data: verse ? [verse] : [],
    });
  }

  if (query) {
    return NextResponse.json({
      metadata: getQuranMetadata(),
      data: searchQuran(query, Number.isFinite(limit) ? limit : 5),
    });
  }

  return NextResponse.json({
    metadata: getQuranMetadata(),
    data: [],
    message: "Use ?reference=2:255 or ?q=search text",
  });
}
