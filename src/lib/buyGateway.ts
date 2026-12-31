import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function resolveBuyCommand(): { cmd: string; prefixArgs: string[] } {
  const custom = process.env.BUY_CLI_PATH;
  if (custom && fs.existsSync(custom)) {
    return process.platform === "win32"
      ? { cmd: "cmd.exe", prefixArgs: ["/c", custom] }
      : { cmd: custom, prefixArgs: [] };
  }

  if (process.platform === "win32") {
    const winDefault = path.join(
      os.homedir(),
      "AppData",
      "Roaming",
      "npm",
      "buy.cmd"
    );
    if (fs.existsSync(winDefault)) {
      return { cmd: "cmd.exe", prefixArgs: ["/c", winDefault] };
    }
    return { cmd: "cmd.exe", prefixArgs: ["/c", "buy"] };
  }

  return { cmd: "buy", prefixArgs: [] };
}

export async function callBuyGateway<T = unknown>(
  url: string,
  payload: Record<string, unknown>,
  options?: { funding?: "starter_credit" | "wallet"; token?: "USDC" | "USDT" | "USAT" }
): Promise<T> {
  const funding = options?.funding ?? (process.env.BUY_FUNDING as "starter_credit" | "wallet") ?? "starter_credit";
  const token = options?.token ?? "USDC";
  const agentId = process.env.ERC8004_AGENT_ID || "10377";

  const tmpFile = path.join(
    os.tmpdir(),
    `krestpay-buy-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
  );
  fs.writeFileSync(tmpFile, JSON.stringify(payload), "utf8");

  const { cmd, prefixArgs } = resolveBuyCommand();
  const buyArgs = [
    ...prefixArgs,
    "curl",
    "--funding",
    funding,
    ...(funding === "wallet" ? ["--token", token] : []),
    "--data-file",
    tmpFile,
    "-sS",
    "-X",
    "POST",
    "-H",
    "Content-Type: application/json",
    ...(agentId ? ["-H", `X-8004-Agent-Id: ${agentId}`] : []),
    url,
  ];

  try {
    const { stdout, stderr } = await execFileAsync(cmd, buyArgs, {
      timeout: 35_000,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
    });

    const trimmed = stdout.trim();
    if (!trimmed) {
      throw new Error(stderr?.trim() || "Empty response from buy gateway");
    }

    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && "error" in parsed && parsed.error) {
      const msg =
        typeof parsed.error === "string"
          ? parsed.error
          : parsed.error.message || JSON.stringify(parsed.error);
      throw new Error(msg);
    }
    return parsed as T;
  } finally {
    try {
      fs.unlinkSync(tmpFile);
    } catch {
      // Ignore temp cleanup failure
    }
  }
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

function readBool(obj: Record<string, unknown>, keys: string[]): boolean {
  for (const k of keys) {
    if (obj[k] === true) return true;
  }
  return false;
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
  const top = (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {});
  const out = (top.output && typeof top.output === "object"
    ? (top.output as Record<string, unknown>)
    : top) as Record<string, unknown>;
  const user = unwrapOutput(raw);
  const stats =
    (out.stats && typeof out.stats === "object"
      ? (out.stats as Record<string, unknown>)
      : user.stats && typeof user.stats === "object"
        ? (user.stats as Record<string, unknown>)
        : user) as Record<string, unknown>;

  const followers =
    deepFindNumber(raw, [
      "followerCount",
      "followersCount",
      "followers",
      "followers_count",
      "follower_count",
      "edge_followed_by",
      "subscriberCount",
    ]);
  const following =
    deepFindNumber(raw, [
      "followingCount",
      "followsCount",
      "following",
      "following_count",
      "edge_follow",
    ]);
  const postCount =
    deepFindNumber(raw, [
      "videoCount",
      "postsCount",
      "posts_count",
      "posts",
      "media_count",
      "postCount",
      "mediaCount",
      "edge_owner_to_timeline_media",
    ]);
  const totalLikes =
    deepFindNumber(raw, ["heartCount", "heart", "diggCount", "totalLikes", "likesCount"]);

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

  // Estimate engagement rate from recent media array or TikTok likes/followers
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
        (((sumInteractions / counted) / Math.max(followers, 1)) * 100).toFixed(2)
      );
    }
  } else if (totalLikes > 0 && followers > 0 && postCount > 0) {
    const avgLikes = totalLikes / postCount;
    realEngagementPct = Number(((avgLikes / followers) * 100).toFixed(2));
  }

  // Transparent deterministic trust scoring (0-100)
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
  } else {
    score -= 10;
    signals.push("Minimal posting history");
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
    signals.push("Low engagement vs follower count (possible bot inflation)");
  }

  if (bio.length >= 12) {
    score += 4;
  }

  score = Math.max(5, Math.min(99, Math.round(score)));
  const status: ComputedTrustReport["status"] =
    score >= 75 ? "Trusted" : score >= 50 ? "Caution" : "High Risk";

  if (signals.length === 0) {
    signals.push("Live profile checked via usebuy.ai");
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
