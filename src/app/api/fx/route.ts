import { NextResponse } from "next/server";

interface FxCache {
  rates: Record<string, number>;
  updatedAt: string;
  source: string;
  expiresAt: number;
}

let fxCache: FxCache | null = null;

export async function GET() {
  const now = Date.now();
  if (fxCache && fxCache.expiresAt > now) {
    return NextResponse.json({
      rates: fxCache.rates,
      updatedAt: fxCache.updatedAt,
      source: fxCache.source,
      cached: true,
    });
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 900 },
    });
    if (!res.ok) {
      throw new Error(`FX feed returned ${res.status}`);
    }
    const data = (await res.json()) as {
      rates?: Record<string, number>;
      time_last_update_utc?: string;
    };

    const r = data.rates ?? {};
    const rates = {
      USD: 1,
      NGN: r.NGN ?? 1550,
      KES: r.KES ?? 129,
      ARS: r.ARS ?? 1150,
      BRL: r.BRL ?? 5.8,
      EUR: r.EUR ?? 0.92,
    };

    fxCache = {
      rates,
      updatedAt: data.time_last_update_utc ?? new Date().toISOString(),
      source: "open.er-api.com",
      expiresAt: now + 15 * 60 * 1000,
    };

    return NextResponse.json({
      rates: fxCache.rates,
      updatedAt: fxCache.updatedAt,
      source: fxCache.source,
      cached: false,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Unable to load live FX rates",
      },
      { status: 502 }
    );
  }
}
