import { NextResponse } from "next/server";
import { CELO_TOKENS, ERC8004_REGISTRIES } from "@/lib/celo";
import { callBuyGateway, scoreSocialProfile } from "@/lib/buyGateway";

const PRICE_ATOMIC_USDC = "10000"; // $0.01 USDC (6 decimals)

function buildPaymentChallenge(resourceUrl: string) {
  const payTo =
    process.env.X402_PAY_TO_ADDRESS ||
    "0x6C8c3FC2717cE887B41E85141B7ACd7e0a197946";

  return {
    x402Version: 1,
    error: "Payment required: $0.01 USDC on Celo Mainnet for live social trust report.",
    accepts: [
      {
        scheme: "exact",
        network: "celo",
        maxAmountRequired: PRICE_ATOMIC_USDC,
        resource: resourceUrl,
        description: "KrestPay live social vendor & creator trust score via usebuy.ai",
        mimeType: "application/json",
        payTo,
        maxTimeoutSeconds: 60,
        asset: CELO_TOKENS.USDC.address,
        extra: {
          name: "USDC",
          version: "2",
          chainId: 42220,
          facilitator: ERC8004_REGISTRIES.x402Facilitator,
        },
      },
    ],
  };
}

export async function GET(req: Request) {
  return NextResponse.json(buildPaymentChallenge(req.url), { status: 402 });
}

export async function POST(req: Request) {
  const paymentHeader =
    req.headers.get("x-payment") || req.headers.get("payment-signature");
  const challenge = buildPaymentChallenge(req.url);

  if (!paymentHeader) {
    return NextResponse.json(challenge, { status: 402 });
  }

  try {
    // Verify and settle x402 payment through Celo's native x402 facilitator
    const settleRes = await fetch(`${ERC8004_REGISTRIES.x402Facilitator}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentHeader,
        paymentRequirements: challenge.accepts[0],
      }),
    });

    if (!settleRes.ok) {
      const detail = await settleRes.text();
      return NextResponse.json(
        { error: "x402 settlement rejected by Celo facilitator", detail },
        { status: 402 }
      );
    }

    const body = (await req.json()) as {
      handle?: string;
      platform?: "instagram" | "tiktok" | "youtube";
    };
    const platform = body.platform ?? "instagram";
    const username = (body.handle ?? "").replace(/^@+/, "").trim();
    if (!username) {
      return NextResponse.json({ error: "Missing handle" }, { status: 400 });
    }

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

    return NextResponse.json({ ...report, paidVia: "x402-celo-mainnet" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "x402 verification error" },
      { status: 500 }
    );
  }
}
