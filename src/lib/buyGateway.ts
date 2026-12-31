import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getPermit2Allowance, getTokenBalance, x402 } from "@celo/buy-core";
import { privateKeyToAccount } from "viem/accounts";

function readStarterCreditToken(origin: string): string | undefined {
  const envToken = process.env.BUY_STARTER_CREDIT_TOKEN?.trim();
  if (envToken) return envToken;

  // Local dev fallback: read the token stored by `buy starter-credit claim`
  try {
    const file = path.join(os.homedir(), ".config", "cpay", "starter-credit.json");
    if (!fs.existsSync(file)) return undefined;
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
    if (typeof raw.token === "string" && raw.token.trim()) return raw.token.trim();
    const byOrigin = raw[origin] as { token?: string } | undefined;
    if (byOrigin?.token) return byOrigin.token;
    const entries = Object.values(raw);
    for (const val of entries) {
      if (val && typeof val === "object" && typeof (val as { token?: string }).token === "string") {
        return (val as { token: string }).token;
      }
    }
  } catch {
    // Ignore on serverless environments where ~/.config is absent
  }
  return undefined;
}

async function callWithWalletX402(
  url: string,
  payload: Record<string, unknown>,
  headers: Record<string, string>,
  tokenSymbol: "USDC" | "USDT" | "USAT"
): Promise<unknown> {
  const rawKey =
    process.env.VERIFIER_PRIVATE_KEY?.trim() ||
    process.env.DEPLOYER_PRIVATE_KEY?.trim();

  if (!rawKey) {
    throw new Error(
      "No starter credit token or Celo agent wallet configured. Set BUY_STARTER_CREDIT_TOKEN or VERIFIER_PRIVATE_KEY in Vercel environment variables."
    );
  }

  const account = privateKeyToAccount(
    (rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`) as `0x${string}`
  );

  const response = await x402.payingFetch(
    {
      account: async () => account,
      network: "celo",
      defaultToken: tokenSymbol,
      readBalance: getTokenBalance,
      readPermit2Allowance: getPermit2Allowance,
    },
    url,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    }
  );

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`usebuy.ai x402 request failed (${response.status}): ${text.slice(0, 240)}`);
  }
  return JSON.parse(text);
}

/**
 * Pure TypeScript Celo @celo/buy-core client for gateway.usebuy.ai.
 * Works natively on Vercel serverless functions and localhost with zero CLI spawn.
 */
export async function callBuyGateway<T = unknown>(
  url: string,
  payload: Record<string, unknown>,
  options?: { funding?: "starter_credit" | "wallet"; token?: "USDC" | "USDT" | "USAT" }
): Promise<T> {
  const funding =
    options?.funding ??
    (process.env.BUY_FUNDING as "starter_credit" | "wallet" | undefined) ??
    "starter_credit";
  const tokenSymbol = options?.token ?? "USDC";
  const agentId = process.env.ERC8004_AGENT_ID || "10377";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-8004-Agent-Id": agentId,
  };

  if (funding === "starter_credit") {
    const origin = new URL(url).origin;
    const starterToken = readStarterCreditToken(origin);

    if (starterToken) {
      const result = await x402.callWithStarterCredit({
        url,
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        readToken: async () => starterToken,
        words: {
          claim: "Claim credits with `buy starter-credit claim`",
          restart: "Refresh credits with `buy starter-credit claim --restart`",
          status: "`buy starter-credit status`",
          funding: "starter_credit",
          setter: "KrestPay",
          payFromWallet: "set VERIFIER_PRIVATE_KEY with Celo Mainnet USDC",
          quoteThenWallet: "switch BUY_FUNDING=wallet",
          name: "KrestPay",
        },
      });

      if (result.kind === "response" && !result.isError) {
        return JSON.parse(result.body) as T;
      }

      // If starter credit ran out or expired and an agent wallet key is available, seamlessly fall back to x402 USDC
      const hasWallet = Boolean(
        process.env.VERIFIER_PRIVATE_KEY?.trim() ||
          process.env.DEPLOYER_PRIVATE_KEY?.trim()
      );
      if (!hasWallet) {
        const msg =
          result.kind === "response"
            ? result.summary.join(" — ")
            : result.message;
        throw new Error(msg);
      }
    }
  }

  return (await callWithWalletX402(url, payload, headers, tokenSymbol)) as T;
}

export interface ComputedTrustReport {
  handle: string;
  platform: "instagram" | "tiktok" | "youtube";
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  verifiedByPlatform: boolean;
  followers: number;
  following: number;
  postCount: number;
  realEngagementPct: number;
  score: number;
  status: "Trusted" | "Caution" | "High Risk";
  risk: boolean;
  signals: string[];
  source: "usebuy.ai";
  checkedAt: string;
  cached: boolean;
}

function extractMetricNumber(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val))) {
    return Number(val);
  }
  if (val && typeof val === "object" && "count" in (val as Record<string, unknown>)) {
    return extractMetricNumber((val as Record<string, unknown>).count);
  }
  return 0;
}

function deepFindNumber(root: unknown, keys: string[], depth = 0): number {
  if (!root || typeof root !== "object" || depth > 5) return 0;
  const obj = root as Record<string, unknown>;
  for (const k of keys) {
    if (k in obj) {
      const n = extractMetricNumber(obj[k]);
      if (n > 0) return n;
    }
  }
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const found = deepFindNumber(v, keys, depth + 1);
      if (found > 0) return found;
    }
  }
  return 0;
}

function deepFindBool(root: unknown, keys: string[], depth = 0): boolean {
  if (!root || typeof root !== "object" || depth > 5) return false;
  const obj = root as Record<string, unknown>;
  for (const k of keys) {
    if (obj[k] === true) return true;
  }
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      if (deepFindBool(v, keys, depth + 1)) return true;
    }
  }
  return false;
}

function readNum(obj: Record<string, unknown>, keys: string[]): number {
  for (const k of keys) {
    if (k in obj) {
      const n = extractMetricNumber(obj[k]);
      if (n > 0) return n;
    }
  }
  return 0;
}

function readStr(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

function unwrapOutput(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const out = (r.output ?? r.data ?? r) as Record<string, unknown>;
  if (out && typeof out === "object") {
    if (out.user && typeof out.user === "object") return out.user as Record<string, unknown>;
    if (out.profile && typeof out.profile === "object") return out.profile as Record<string, unknown>;
    if (out.data && typeof out.data === "object") return out.data as Record<string, unknown>;
    return out;
  }
  return {};
}

export function scoreSocialProfile(
  platform: "instagram" | "tiktok" | "youtube",
  handle: string,
  raw: unknown
): Omit<ComputedTrustReport, "cached"> {
  const top = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out = (
    top.output && typeof top.output === "object"
      ? (top.output as Record<string, unknown>)
      : top
  ) as Record<string, unknown>;
  const user = unwrapOutput(raw);

  const followers = deepFindNumber(raw, [
    "followerCount",
    "followersCount",
    "followers",
    "followers_count",
    "follower_count",
    "edge_followed_by",
    "subscriberCount",
  ]);
  const following = deepFindNumber(raw, [
    "followingCount",
    "followsCount",
    "following",
    "following_count",
    "edge_follow",
  ]);
  const postCount = deepFindNumber(raw, [
    "videoCount",
    "postsCount",
    "posts_count",
    "posts",
    "media_count",
    "postCount",
    "mediaCount",
    "edge_owner_to_timeline_media",
  ]);
  const totalLikes = deepFindNumber(raw, [
    "heartCount",
    "heart",
    "diggCount",
    "totalLikes",
    "likesCount",
  ]);

  const displayName =
    readStr(user, ["full_name", "fullName", "nickname", "name", "username", "uniqueId"]) ||
    handle;
  const bio = readStr(user, ["biography", "bio", "signature", "description"]);
  const avatarUrl =
    readStr(user, [
      "profile_pic_url_hd",
      "profile_pic_url",
      "avatarLarger",
      "avatarMedium",
      "avatar",
      "avatarUrl",
    ]) || null;
  const verifiedByPlatform = deepFindBool(raw, ["is_verified", "verified", "isVerified"]);

  let realEngagementPct = 0;
  const mediaList = Array.isArray(out.media)
    ? out.media
    : Array.isArray(out.posts)
      ? out.posts
      : Array.isArray(out.items)
        ? out.items
        : [];

  if (mediaList.length > 0 && followers > 0) {
    let sumInteractions = 0;
    let counted = 0;
    for (const item of mediaList.slice(0, 12)) {
      if (item && typeof item === "object") {
        const m = item as Record<string, unknown>;
        const likes = readNum(m, ["like_count", "likes", "likeCount", "diggCount"]);
        const comments = readNum(m, ["comment_count", "comments", "commentCount"]);
        sumInteractions += likes + comments * 2;
        counted++;
      }
    }
    if (counted > 0) {
      realEngagementPct = Number(
        ((sumInteractions / counted / Math.max(followers, 1)) * 100).toFixed(2)
      );
    }
  } else if (totalLikes > 0 && followers > 0 && postCount > 0) {
    const avgLikes = totalLikes / postCount;
    realEngagementPct = Number(((avgLikes / followers) * 100).toFixed(2));
  }

  let score = 40;
  const signals: string[] = [];

  if (verifiedByPlatform) {
    score += 18;
    signals.push("Platform-verified identity");
  }

  if (followers >= 10_000) {
    score += 14;
    signals.push(`${followers.toLocaleString()} public followers`);
  } else if (followers >= 1_000) {
    score += 9;
    signals.push(`${followers.toLocaleString()} followers`);
  } else if (followers >= 100) {
    score += 4;
  } else {
    score -= 10;
    signals.push("Very low follower footprint");
  }

  if (postCount >= 25) {
    score += 12;
    signals.push(`${postCount.toLocaleString()} published posts`);
  } else if (postCount >= 5) {
    score += 6;
  } else if (postCount > 0) {
    score -= 4;
    signals.push(`${postCount} published posts`);
  }

  if (following > 0 && followers > 0) {
    const ratio = followers / following;
    if (ratio >= 1.5) {
      score += 8;
    } else if (ratio < 0.25 && followers < 500) {
      score -= 8;
      signals.push("Follow-spam ratio detected");
    }
  }

  if (realEngagementPct >= 2.0) {
    score += 10;
    signals.push(`Healthy ${realEngagementPct}% engagement`);
  } else if (realEngagementPct >= 0.5) {
    score += 4;
  } else if (followers > 5_000 && realEngagementPct > 0 && realEngagementPct < 0.3) {
    score -= 14;
    signals.push("Low engagement vs follower count");
  }

  if (bio.length >= 12) {
    score += 4;
  }

  score = Math.max(5, Math.min(99, Math.round(score)));
  const status: ComputedTrustReport["status"] =
    score >= 75 ? "Trusted" : score >= 50 ? "Caution" : "High Risk";

  if (signals.length === 0) {
    signals.push("Live profile verified via usebuy.ai");
  }

  return {
    handle: handle.startsWith("@") ? handle : `@${handle}`,
    platform,
    displayName,
    avatarUrl,
    bio,
    verifiedByPlatform,
    followers,
    following,
    postCount,
    realEngagementPct,
    score,
    status,
    risk: score < 50,
    signals: signals.slice(0, 3),
    source: "usebuy.ai",
    checkedAt: new Date().toISOString(),
  };
}
