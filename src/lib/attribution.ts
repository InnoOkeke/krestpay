import { codeFromHostname, toDataSuffix } from "@celo/attribution-tags";
import type { Hex } from "viem";

/**
 * Generates KrestPay's pinned ERC-8021 calldata suffix for Celo Mainnet attribution.
 * Pinned to krestpay.velumx.xyz so all mainnet volume stays under one builder code.
 */
export function getAttributionDataSuffix(): Hex {
  const explicit = process.env.NEXT_PUBLIC_ATTRIBUTION_CODE?.trim();
  const code = explicit || codeFromHostname("krestpay.velumx.xyz");
  return toDataSuffix(code) as Hex;
}

export function appendAttribution(calldata: Hex): Hex {
  const suffix = getAttributionDataSuffix().replace(/^0x/, "");
  return `${calldata}${suffix}` as Hex;
}
