import type { Address, Hash, Hex, WalletClient } from "viem";
import { celo } from "viem/chains";

/**
 * Sends a Celo Mainnet transaction with CIP-64 `feeCurrency` gas abstraction
 * automatically enabled when running inside Opera MiniPay (zero CELO required).
 */
export async function sendCeloTransaction(
  walletClient: WalletClient,
  params: {
    account: Address;
    to: Address;
    data: Hex;
    feeCurrency?: Address;
  }
): Promise<Hash> {
  const isMiniPay =
    typeof window !== "undefined" && Boolean(window.ethereum?.isMiniPay);

  if (isMiniPay && params.feeCurrency) {
    return walletClient.sendTransaction({
      account: params.account,
      chain: celo,
      to: params.to,
      data: params.data,
      feeCurrency: params.feeCurrency,
    } as Parameters<WalletClient["sendTransaction"]>[0]);
  }

  return walletClient.sendTransaction({
    account: params.account,
    chain: celo,
    to: params.to,
    data: params.data,
  });
}
