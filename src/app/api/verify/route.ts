import { NextResponse } from "next/server";
import {
  callBuyGateway,
  type ComputedTrustReport,
  scoreSocialProfile,
} from "@/lib/buyGateway";

interface CacheEntry {
  report: Omit<ComputedTrustReport, "cached">;
  expiresAt: number;
}

const reportCache = new Map<string, CacheEntry>();

function cleanHandle(input: string): string {
  let h = input.trim();
  // Extract handle if user pasted full Instagram/TikTok URL
  const urlMatch = h.match(/(?:instagram\.com|tiktok\.com|youtube\.com)\/@?([a-zA-Z0-9._-]+)/i);
  if (urlMatch?.[1]) {
    h = urlMatch[1];
  }
  return h.replace(/^@+/, "").replace(/\/+$/, "");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      handle?: string;
      platform?: "instagram" | "tiktok" | "youtube";
    };

    const platform = body.platform ?? "instagram";
    const username = cleanHandle(body.handle ?? "");

    if (!username || username.length > 64) {
      return NextResponse.json(
        { error: "Enter a valid public Instagram, TikTok, or YouTube handle." },
        { status: 400 }
      );
    }

    const cacheKey = `${platform}:${username.toLowerCase()}`;
    const existing = reportCache.get(cacheKey);
    if (existing && existing.expiresAt > Date.now()) {
      return NextResponse.json({ ...existing.report, cached: true });
    }

    let endpoint = "https://gateway.usebuy.ai/v1/social/instagram/profile";
    let payload: Record<string, unknown> = { username };

    if (platform === "tiktok") {
      endpoint = "https://gateway.usebuy.ai/v1/social/tiktok/profile";
      payload = { username };
    } else if (platform === "youtube") {
      endpoint = "https://gateway.usebuy.ai/v1/social/youtube/videos/search";
      payload = { query: username };
    }

    const raw = await callBuyGateway(endpoint, payload);
    const report = scoreSocialProfile(platform, username, raw);

    reportCache.set(cacheKey, {
      report,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    return NextResponse.json({ ...report, cached: false });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Live social verification failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
