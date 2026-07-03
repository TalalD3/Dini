import { NextRequest, NextResponse } from "next/server";

// Returns the cities of a country (for the prayer-times city dropdown).
// Proxies countriesnow.space so the browser avoids CORS.
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const country = request.nextUrl.searchParams.get("country");
  if (!country) return NextResponse.json({ error: "country is required" }, { status: 400 });

  try {
    const response = await fetch("https://countriesnow.space/api/v0.1/countries/cities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ country }),
      next: { revalidate: 86400 },
    });
    const payload = await response.json().catch(() => null);

    if (!response.ok || payload?.error || !Array.isArray(payload?.data)) {
      return NextResponse.json({ cities: [] });
    }

    const cities = [...new Set(payload.data as string[])].sort((a, b) => a.localeCompare(b));
    return NextResponse.json({ cities });
  } catch {
    return NextResponse.json({ error: "Cities service is unavailable right now." }, { status: 502 });
  }
}
