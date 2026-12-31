import { NextResponse } from "next/server";
import { CELO_TOKENS, ERC8004_REGISTRIES, KRESTPAY_ESCROW_ADDRESS } from "@/lib/celo";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "KrestPay x402 Social Trust Oracle",
      network: "celo",
      chainId: 42220,
      agentId: 10377,
      agentRegistry: `eip155:42220:${ERC8004_REGISTRIES.identity}`,
      escrowContract: KRESTPAY_ESCROW_ADDRESS,
      endpoints: {
        verify: "https://krestpay.vercel.app/api/x402/verify",
        manifest: "https://krestpay.vercel.app/agent-registration.json",
      },
      acceptedTokens: [
        CELO_TOKENS.USDC.symbol,
        CELO_TOKENS.USDT.symbol,
        "USAT",
      ],
      priceUsd: "0.01",
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=60",
      },
    }
  );
}
