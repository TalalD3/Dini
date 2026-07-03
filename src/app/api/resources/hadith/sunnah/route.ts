import { NextRequest, NextResponse } from "next/server";
import { searchSunnahCommunity } from "@/lib/hadith";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();

  if (!query) {
    return NextResponse.json(
      {
        data: [],
        message: "Use ?q=hadith search text",
      },
      { status: 400 },
    );
  }

  return NextResponse.json(await searchSunnahCommunity(query));
}
