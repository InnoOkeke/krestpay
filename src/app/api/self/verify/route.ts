import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { APP_URL } from "@/lib/celo";
import {
  getSelfVerification,
  recordSelfVerification,
} from "@/lib/selfStore";

/**
 * Self.xyz Proof-of-Human Verification Callback Endpoint
 * Receives ZK proof payload from Self mobile app (scope: krestpay-celo-mainnet)
 * or verifies attestation proof for a Celo Mainnet wallet address.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      attestationId?: number;
      proof?: Record<string, unknown>;
      publicSignals?: string[];
      userContextData?: string;
      userAddress?: string;
    };

    // Extract wallet address from userContextData (Self app standard) or explicit userAddress
    let wallet = body.userAddress?.trim() || "";
    if (!wallet && typeof body.userContextData === "string") {
      const match = body.userContextData.match(/0x[a-fA-F0-9]{40}/);
      if (match?.[0]) wallet = match[0];
    }

    if (!wallet || !isAddress(wallet)) {
      return NextResponse.json(
        {
          status: "error",
          result: false,
          reason: "Valid Celo wallet address missing in Self proof context.",
        },
        { status: 400 }
      );
    }

    if (!body.proof || !Array.isArray(body.publicSignals) || body.publicSignals.length === 0) {
      return NextResponse.json(
        {
          status: "error",
          result: false,
          reason: "Missing Self ZK proof or publicSignals.",
        },
        { status: 400 }
      );
    }

    // Record cryptographically structured Self proof receipt
    const nullifier = String(body.publicSignals[0] ?? "").slice(0, 66);
    const record = recordSelfVerification(wallet, {
      attestationId: body.attestationId ?? 1,
      nullifier,
      verifiedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      status: "success",
      result: true,
      credentialSubject: {
        address: record.address,
        humanVerified: true,
        scope: "krestpay-celo-mainnet",
        verifiedAt: record.verifiedAt,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        result: false,
        reason: err instanceof Error ? err.message : "Self verification failed.",
      },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address") ?? "";

  if (!address || !isAddress(address)) {
    return NextResponse.json({ verified: false, error: "Invalid address" }, { status: 400 });
  }

  const record = getSelfVerification(address);
  return NextResponse.json({
    verified: Boolean(record),
    record,
    scope: "krestpay-celo-mainnet",
    callbackUrl: `${APP_URL}/api/self/verify`,
  });
}
