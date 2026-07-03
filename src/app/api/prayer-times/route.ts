import { NextRequest, NextResponse } from "next/server";

// Proxies the Aladhan prayer-times API (by city) and caches for an hour.
export const runtime = "nodejs";

function cleanTime(value: string): string {
  return (value ?? "").split(" ")[0];
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const city = searchParams.get("city");
  const country = searchParams.get("country");
  const method = searchParams.get("method") ?? "5";

  if (!city || !country) {
    return NextResponse.json({ error: "city and country are required" }, { status: 400 });
  }

  const url = new URL("https://api.aladhan.com/v1/timingsByCity");
  url.searchParams.set("city", city);
  url.searchParams.set("country", country);
  url.searchParams.set("method", method);

  try {
    const response = await fetch(url, { next: { revalidate: 3600 } });
    const payload = await response.json().catch(() => null);

    if (!response.ok || payload?.code !== 200 || !payload?.data?.timings) {
      return NextResponse.json({ error: "Could not find prayer times for that location." }, { status: 404 });
    }

    const t = payload.data.timings;
    return NextResponse.json({
      timings: {
        Fajr: cleanTime(t.Fajr),
        Sunrise: cleanTime(t.Sunrise),
        Dhuhr: cleanTime(t.Dhuhr),
        Asr: cleanTime(t.Asr),
        Maghrib: cleanTime(t.Maghrib),
        Isha: cleanTime(t.Isha),
      },
      hijri: payload.data.date?.hijri ?? null,
      gregorian: payload.data.date?.gregorian ?? null,
      meta: {
        timezone: payload.data.meta?.timezone ?? null,
        method: payload.data.meta?.method?.name ?? null,
      },
    });
  } catch {
    return NextResponse.json({ error: "Prayer-times service is unavailable right now." }, { status: 502 });
  }
}
