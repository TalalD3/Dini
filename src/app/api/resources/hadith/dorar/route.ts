import { NextRequest, NextResponse } from "next/server";
import { searchDorarOfficial, searchDorarProxy } from "@/lib/hadith";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  const provider = request.nextUrl.searchParams.get("provider") ?? "official";

  if (!query) {
    return NextResponse.json(
      {
        data: [],
        message: "Use ?q=hadith search text",
      },
      { status: 400 },
    );
  }

  const result = provider === "proxy" ? await searchDorarProxy(query) : await searchDorarOfficial(query);
  return NextResponse.json(result);
}
