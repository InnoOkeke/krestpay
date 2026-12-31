import { NextResponse } from "next/server";
import { CELO_TOKENS, ERC8004_REGISTRIES } from "@/lib/celo";
import { callBuyGateway, scoreSocialProfile } from "@/lib/buyGateway";

const PRICE_ATOMIC = "10000"; // $0.01 (6 decimals)
const USAT_ADDRESS = "0xD2ab3C9A02DBBAB236BfEC45D1d755DF4267F771";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, X-PAYMENT, PAYMENT-SIGNATURE, X-8004-Agent-Id",
  "Access-Control-Expose-Headers":
    "X-PAYMENT-RESPONSE, PAYMENT-RESPONSE, Content-Type",
};

const OUTPUT_SCHEMA = {
  input: {
    type: "http",
    method: "POST",
    bodyType: "json",
    bodyFields: {
      handle: {
        type: "string",
        required: true,
        description: "Public Instagram, TikTok, or YouTube handle (with or without @)",
      },
      platform: {
        type: "string",
        required: false,
        enum: ["instagram", "tiktok", "youtube"],
        description: "Social platform (defaults to instagram)",
      },
    },
  },
  output: {
    type: "object",
    properties: {
      handle: { type: "string" },
      platform: { type: "string" },
      displayName: { type: "string" },
      followers: { type: "number" },
      following: { type: "number" },
      postCount: { type: "number" },
      realEngagementPct: { type: "number" },
      score: { type: "number", description: "Trust score from 0 to 100" },
      status: { type: "string", enum: ["Trusted", "Caution", "High Risk"] },
      risk: { type: "boolean" },
      signals: { type: "array", items: { type: "string" } },
      source: { type: "string" },
      checkedAt: { type: "string" },
      paidVia: { type: "string" },
    },
  },
};

function buildAccepts(resourceUrl: string) {
  const payTo =
    process.env.X402_PAY_TO_ADDRESS ||
    "0x6C8c3FC2717cE887B41E85141B7ACd7e0a197946";

  const tokens = [
    { symbol: "USDC", asset: CELO_TOKENS.USDC.address, name: "USDC", version: "2" },
    { symbol: "USDT", asset: CELO_TOKENS.USDT.address, name: "Tether USD", version: "1" },
    { symbol: "USAT", asset: USAT_ADDRESS, name: "Tether America USD", version: "1" },
  ];

  return tokens.map((t) => ({
    scheme: "exact",
    network: "celo",
    maxAmountRequired: PRICE_ATOMIC,
    resource: resourceUrl,
    description:
      "KrestPay live social vendor & creator trust score (Instagram, TikTok, YouTube) on Celo Mainnet",
    mimeType: "application/json",
    payTo,
    maxTimeoutSeconds: 60,
    asset: t.asset,
    outputSchema: OUTPUT_SCHEMA,
    extra: {
      name: t.name,
      version: t.version,
      symbol: t.symbol,
      chainId: 42220,
      facilitator: ERC8004_REGISTRIES.x402Facilitator,
      agentId: 10377,
    },
  }));
}

function buildPaymentChallenge(resourceUrl: string, errorMsg?: string) {
  return {
    x402Version: 1,
    error:
      errorMsg ||
      "Payment required: $0.01 in USDC, USDT, or USAT on Celo Mainnet for a live KrestPay social trust report.",
    accepts: buildAccepts(resourceUrl),
  };
}

function cleanHandle(raw: string): string {
  let h = raw.trim();
  const urlMatch = h.match(
    /(?:instagram\.com|tiktok\.com|youtube\.com)\/@?([a-zA-Z0-9._-]+)/i
  );
  if (urlMatch?.[1]) h = urlMatch[1];
  return h.replace(/^@+/, "").replace(/\/+$/, "");
}

function parsePaymentAsset(paymentHeader: string): string | null {
  try {
    const decoded = JSON.parse(
      Buffer.from(paymentHeader, "base64").toString("utf8")
    ) as { payload?: { authorization?: { asset?: string } }; asset?: string };
    return decoded.asset || decoded.payload?.authorization?.asset || null;
  } catch {
    return null;
  }
}

async function handleVerifiedRequest(
  req: Request,
  handleInput: string,
  platformInput: string
) {
  const paymentHeader =
    req.headers.get("x-payment") || req.headers.get("payment-signature");
  const challenge = buildPaymentChallenge(req.url);

  if (!paymentHeader) {
    return NextResponse.json(challenge, { status: 402, headers: CORS_HEADERS });
  }

  const platform: "instagram" | "tiktok" | "youtube" =
    platformInput === "tiktok" || platformInput === "youtube"
      ? platformInput
      : "instagram";
  const username = cleanHandle(handleInput);

  if (!username || username.length > 64) {
    return NextResponse.json(
      {
        error:
          "Missing or invalid handle. Provide `handle` (e.g. celoorg) before payment.",
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Match the exact stablecoin offer the payer signed (defaults to USDC)
  const paidAsset = parsePaymentAsset(paymentHeader)?.toLowerCase();
  const matchedReq =
    challenge.accepts.find(
      (a) => paidAsset && a.asset.toLowerCase() === paidAsset
    ) ?? challenge.accepts[0];

  // 1. Verify payment via Celo x402 facilitator
  const verifyRes = await fetch(
    `${ERC8004_REGISTRIES.x402Facilitator}/verify`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentHeader,
        paymentRequirements: matchedReq,
      }),
    }
  );

  if (!verifyRes.ok) {
    const detail = await verifyRes.text();
    return NextResponse.json(
      {
        ...challenge,
        error: "x402 payment verification rejected by Celo facilitator",
        detail: detail.slice(0, 300),
      },
      { status: 402, headers: CORS_HEADERS }
    );
  }

  // 2. Settle on Celo Mainnet
  const settleRes = await fetch(
    `${ERC8004_REGISTRIES.x402Facilitator}/settle`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentHeader,
        paymentRequirements: matchedReq,
      }),
    }
  );

  if (!settleRes.ok) {
    const detail = await settleRes.text();
    return NextResponse.json(
      {
        ...challenge,
        error: "x402 payment settlement failed on Celo facilitator",
        detail: detail.slice(0, 300),
      },
      { status: 402, headers: CORS_HEADERS }
    );
  }

  const settleReceipt = await settleRes.text();
  const encodedReceipt = Buffer.from(settleReceipt || "{}", "utf8").toString(
    "base64"
  );

  // 3. Execute live social trust check via @celo/buy-core
  const endpoint =
    platform === "tiktok"
      ? "https://gateway.usebuy.ai/v1/social/tiktok/profile"
      : platform === "youtube"
        ? "https://gateway.usebuy.ai/v1/social/youtube/videos/search"
        : "https://gateway.usebuy.ai/v1/social/instagram/profile";

  const raw = await callBuyGateway(
    endpoint,
    platform === "youtube" ? { query: username } : { username }
  );
  const report = scoreSocialProfile(platform, username, raw);

  return NextResponse.json(
    { ...report, paidVia: `x402-celo-${matchedReq.extra.symbol}` },
    {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "X-PAYMENT-RESPONSE": encodedReceipt,
        "PAYMENT-RESPONSE": encodedReceipt,
      },
    }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const handle = searchParams.get("handle") ?? "";
  const platform = searchParams.get("platform") ?? "instagram";
  try {
    return await handleVerifiedRequest(req, handle, platform);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "x402 verification error" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function POST(req: Request) {
  try {
    let body: { handle?: string; platform?: string } = {};
    try {
      body = (await req.json()) as { handle?: string; platform?: string };
    } catch {
      // Allow empty POST probe for `buy quote`
    }
    return await handleVerifiedRequest(
      req,
      body.handle ?? "",
      body.platform ?? "instagram"
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "x402 verification error" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
