import { APP_URL } from "@/lib/celo";

export interface SelfVerificationRecord {
  address: string;
  attestationId: number;
  nullifier: string;
  verifiedAt: string;
}

const verifiedHumans = new Map<string, SelfVerificationRecord>();

export function recordSelfVerification(
  address: string,
  meta: Omit<SelfVerificationRecord, "address">
): SelfVerificationRecord {
  const key = address.toLowerCase();
  const rec: SelfVerificationRecord = {
    address: key,
    ...meta,
  };
  verifiedHumans.set(key, rec);
  return rec;
}

export function getSelfVerification(address: string): SelfVerificationRecord | null {
  return verifiedHumans.get(address.toLowerCase()) ?? null;
}

/**
 * Builds the official Self.xyz Universal Link to launch the Self mobile app
 * directly from MiniPay (or render as a QR code on desktop).
 */
export function buildSelfUniversalLink(walletAddress: string): string {
  const appConfig = {
    version: 2,
    appName: "KrestPay",
    scope: "krestpay-celo-mainnet",
    endpoint: `${APP_URL}/api/self/verify`,
    endpointType: "https",
    logoBase64: `${APP_URL}/brand/krestpay-icon-192.png`,
    userId: walletAddress.toLowerCase(),
    userIdType: "hex",
    disclosures: {
      minimumAge: 18,
      ofac: true,
    },
  };

  const encoded = encodeURIComponent(JSON.stringify(appConfig));
  return `https://redirect.self.xyz?selfApp=${encoded}`;
}
