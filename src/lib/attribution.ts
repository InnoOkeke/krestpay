import { codeFromHostname, toDataSuffix } from "@celo/attribution-tags";
import type { Hex } from "viem";

/**
 * Generates KrestPay's ERC-8021 calldata suffix for Celo Mainnet attribution.
 * Uses NEXT_PUBLIC_ATTRIBUTION_CODE if configured, otherwise derives deterministically
 * from the live hostname (zero-registration MiniPay standard).
 */
export function getAttributionDataSuffix(): Hex {
  const explicit = process.env.NEXT_PUBLIC_ATTRIBUTION_CODE?.trim();
  const host =
    typeof window !== "undefined" && window.location.hostname
      ? window.location.hostname
      : "krestpay.xyz";
  const code = explicit || codeFromHostname(host);
  return toDataSuffix(code) as Hex;
}

export function appendAttribution(calldata: Hex): Hex {
  const suffix = getAttributionDataSuffix().replace(/^0x/, "");
  return `${calldata}${suffix}` as Hex;
}
