"use client";

import * as React from "react";
import { formatUnits } from "viem";
import { useAccount, useConnect, useDisconnect, useReadContracts, useSwitchChain } from "wagmi";
import { celo } from "wagmi/chains";
import { Check, LogOut, Shield, Wallet } from "lucide-react";
import { SelfVerifyModal } from "@/components/app/SelfVerifyModal";
import { CELO_TOKENS, ERC20_ABI } from "@/lib/celo";
import { type CurrencyCode, formatLiveCurrency } from "@/styles/tokens";

function shortAddr(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function WalletCard({
  currency,
  fxRates,
}: {
  currency: CurrencyCode;
  fxRates: Record<string, number> | null;
}) {
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const [isMiniPay, setIsMiniPay] = React.useState(false);
  const [selfVerified, setSelfVerified] = React.useState(false);
  const [selfModalOpen, setSelfModalOpen] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setIsMiniPay(Boolean(window.ethereum?.isMiniPay));
    }
  }, []);

  const refreshSelfStatus = React.useCallback(async () => {
    if (!address) {
      setSelfVerified(false);
      return;
    }
    try {
      const res = await fetch(`/api/self/verify?address=${address}`);
      if (res.ok) {
        const data = (await res.json()) as { verified?: boolean };
        setSelfVerified(Boolean(data.verified));
      }
    } catch {
      // Ignore transient network errors
    }
  }, [address]);

  React.useEffect(() => {
    void refreshSelfStatus();
  }, [refreshSelfStatus]);

  const { data: balances, isLoading } = useReadContracts({
    contracts: address
      ? [
          {
            address: CELO_TOKENS.USDC.address,
            abi: ERC20_ABI,
            functionName: "balanceOf",
            args: [address],
            chainId: celo.id,
          },
          {
            address: CELO_TOKENS.USDT.address,
            abi: ERC20_ABI,
            functionName: "balanceOf",
            args: [address],
            chainId: celo.id,
          },
          {
            address: CELO_TOKENS.USDm.address,
            abi: ERC20_ABI,
            functionName: "balanceOf",
            args: [address],
            chainId: celo.id,
          },
        ]
      : [],
    query: { enabled: Boolean(address) },
  });

  const usdc =
    balances?.[0]?.status === "success"
      ? Number(formatUnits(balances[0].result as bigint, CELO_TOKENS.USDC.decimals))
      : 0;
  const usdt =
    balances?.[1]?.status === "success"
      ? Number(formatUnits(balances[1].result as bigint, CELO_TOKENS.USDT.decimals))
      : 0;
  const usdm =
    balances?.[2]?.status === "success"
      ? Number(formatUnits(balances[2].result as bigint, CELO_TOKENS.USDm.decimals))
      : 0;

  const totalUsd = usdc + usdt + usdm;
  const wrongChain = isConnected && chainId !== celo.id;

  return (
    <>
      <section
        aria-label="Celo Mainnet Wallet"
        className="rounded-[24px] p-5 bg-[var(--silver)] dark:bg-[var(--surface)] border border-[var(--border)] flex flex-col justify-between gap-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#4A4A4F] dark:text-[var(--ink-muted)]">
            {isMiniPay ? "MiniPay · Celo Mainnet" : "Celo Mainnet (42220)"}
          </span>

          {isConnected && address ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelfModalOpen(true)}
                className="h-7 px-2.5 rounded-full bg-black/10 dark:bg-white/10 text-[#111113] dark:text-[var(--ink)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-black/15 dark:hover:bg-white/15 transition-colors"
              >
                {selfVerified ? (
                  <>
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                    <span>Self Verified</span>
                  </>
                ) : (
                  <>
                    <Shield className="h-3 w-3" />
                    <span>Verify Self</span>
                  </>
                )}
              </button>
              <span className="text-xs font-mono font-medium text-[#111113] dark:text-[var(--ink)]">
                {shortAddr(address)}
              </span>
              {!isMiniPay && (
                <button
                  type="button"
                  onClick={() => disconnect()}
                  aria-label="Disconnect wallet"
                  className="h-7 w-7 rounded-full bg-black/10 dark:bg-white/10 text-[#111113] dark:text-[var(--ink)] inline-flex items-center justify-center cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            !isMiniPay && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  if (connectors[0]) {
                    connect({ connector: connectors[0], chainId: celo.id });
                  }
                }}
                className="h-8 px-3.5 rounded-full bg-[#111113] dark:bg-[#F5F5F7] text-white dark:text-black text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>{isPending ? "Connecting..." : "Connect Wallet"}</span>
              </button>
            )
          )}
        </div>

        {wrongChain ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-[#111113] dark:text-[var(--ink)]">
              Switch to Celo Mainnet (42220) to transact.
            </p>
            <button
              type="button"
              onClick={() => switchChain({ chainId: celo.id })}
              className="h-9 px-4 rounded-full bg-[#111113] dark:bg-[#F5F5F7] text-white dark:text-black text-xs font-semibold shrink-0 cursor-pointer"
            >
              Switch Network
            </button>
          </div>
        ) : (
          <div>
            <h1 className="text-[34px] font-semibold tracking-[-0.035em] leading-none tabular-nums text-[#111113] dark:text-[var(--ink)]">
              {isConnected
                ? isLoading
                  ? "..."
                  : formatLiveCurrency(totalUsd, currency, fxRates)
                : formatLiveCurrency(0, currency, fxRates)}
            </h1>
            <p className="text-xs tabular-nums text-[#4A4A4F] dark:text-[var(--ink-muted)] mt-2">
              {isConnected
                ? `${usdc.toFixed(2)} USDC · ${usdt.toFixed(2)} USDT · ${usdm.toFixed(2)} USDm`
                : "Connect a Celo Mainnet wallet or open inside MiniPay"}
            </p>
          </div>
        )}
      </section>

      {address && (
        <SelfVerifyModal
          open={selfModalOpen}
          address={address}
          verified={selfVerified}
          onClose={() => setSelfModalOpen(false)}
          onRefreshStatus={refreshSelfStatus}
        />
      )}
    </>
  );
}
