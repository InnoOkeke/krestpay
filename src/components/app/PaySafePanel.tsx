"use client";

import * as React from "react";
import { encodeFunctionData, formatUnits, isAddress, parseUnits } from "viem";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useReadContracts,
  useWalletClient,
} from "wagmi";
import { celo } from "wagmi/chains";
import { ArrowRight, Check, Loader2, Lock } from "lucide-react";
import { appendAttribution } from "@/lib/attribution";
import { sendCeloTransaction } from "@/lib/sendCeloTx";
import {
  CELO_TOKENS,
  type CeloTokenSymbol,
  ERC20_ABI,
  KRESTPAY_ESCROW_ABI,
  KRESTPAY_ESCROW_ADDRESS,
} from "@/lib/celo";
import type { ComputedTrustReport } from "@/lib/buyGateway";
import { type CurrencyCode, formatLiveCurrency } from "@/styles/tokens";

const DEAL_STATUS_LABELS = ["Funded", "Released", "Disputed", "Refunded"] as const;

export function PaySafePanel({
  report,
  currency,
  fxRates,
}: {
  report: ComputedTrustReport | null;
  currency: CurrencyCode;
  fxRates: Record<string, number> | null;
}) {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient({ chainId: celo.id });
  const { data: walletClient } = useWalletClient({ chainId: celo.id });

  const [vendorHandle, setVendorHandle] = React.useState(report?.handle ?? "");
  const [vendorAddress, setVendorAddress] = React.useState("");
  const [tokenSymbol, setTokenSymbol] = React.useState<CeloTokenSymbol>("USDC");
  const [amountStr, setAmountStr] = React.useState("25");
  const [memo, setMemo] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [txMessage, setTxMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (report?.handle) setVendorHandle(report.handle);
  }, [report?.handle]);

  const contractConfigured = Boolean(KRESTPAY_ESCROW_ADDRESS);
  const amountNum = Number(amountStr) || 0;

  // Read live user deals from Celo Mainnet
  const { data: dealIds, refetch: refetchDealIds } = useReadContract({
    address: KRESTPAY_ESCROW_ADDRESS || undefined,
    abi: KRESTPAY_ESCROW_ABI,
    functionName: "getUserDealIds",
    args: address ? [address] : undefined,
    chainId: celo.id,
    query: { enabled: contractConfigured && Boolean(address) },
  });

  const ids = (dealIds as bigint[] | undefined) ?? [];

  const { data: rawDeals, refetch: refetchDeals } = useReadContracts({
    contracts: ids
      .slice(-10)
      .reverse()
      .map((id) => ({
        address: KRESTPAY_ESCROW_ADDRESS as `0x${string}`,
        abi: KRESTPAY_ESCROW_ABI,
        functionName: "deals" as const,
        args: [id],
        chainId: celo.id,
      })),
    query: { enabled: contractConfigured && ids.length > 0 },
  });

  const handleLockEscrow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTxMessage(null);

    if (!KRESTPAY_ESCROW_ADDRESS) {
      setError("Deploy KrestPayEscrow to Celo Mainnet and set NEXT_PUBLIC_KRESTPAY_ESCROW_ADDRESS.");
      return;
    }
    if (!isConnected || !address || !publicClient || !walletClient) {
      setError("Connect your MiniPay or Celo wallet first.");
      return;
    }
    if (!isAddress(vendorAddress.trim())) {
      setError("Enter a valid Celo vendor wallet address (0x...).");
      return;
    }
    if (amountNum <= 0) {
      setError("Enter an amount greater than 0.");
      return;
    }

    setSubmitting(true);
    try {
      const token = CELO_TOKENS[tokenSymbol];
      const atomic = parseUnits(amountStr, token.decimals);

      // 1. Approve token with ERC-8021 attribution + MiniPay CIP-64 feeCurrency
      const approveData = appendAttribution(
        encodeFunctionData({
          abi: ERC20_ABI,
          functionName: "approve",
          args: [KRESTPAY_ESCROW_ADDRESS, atomic],
        })
      );
      const approveHash = await sendCeloTransaction(walletClient, {
        account: address,
        to: token.address,
        data: approveData,
        feeCurrency: token.feeCurrency,
      });
      await publicClient.waitForTransactionReceipt({ hash: approveHash });

      // 2. Lock deal on Celo Mainnet (72h timeout)
      const dealData = appendAttribution(
        encodeFunctionData({
          abi: KRESTPAY_ESCROW_ABI,
          functionName: "createDeal",
          args: [
            token.address,
            vendorAddress.trim() as `0x${string}`,
            atomic,
            BigInt(72 * 60 * 60),
            vendorHandle.trim() || "vendor",
            memo.trim(),
          ],
        })
      );
      const txHash = await sendCeloTransaction(walletClient, {
        account: address,
        to: KRESTPAY_ESCROW_ADDRESS,
        data: dealData,
        feeCurrency: token.feeCurrency,
      });
      await publicClient.waitForTransactionReceipt({ hash: txHash });

      setTxMessage(`Escrow locked on Celo Mainnet (${txHash.slice(0, 12)}...)`);
      setMemo("");
      await refetchDealIds();
      await refetchDeals();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaction cancelled or failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelivery = async (dealId: bigint) => {
    if (!KRESTPAY_ESCROW_ADDRESS || !publicClient || !walletClient || !address) return;
    setSubmitting(true);
    setError(null);
    try {
      const token = CELO_TOKENS[tokenSymbol];
      const data = appendAttribution(
        encodeFunctionData({
          abi: KRESTPAY_ESCROW_ABI,
          functionName: "confirmDelivery",
          args: [dealId],
        })
      );
      const hash = await sendCeloTransaction(walletClient, {
        account: address,
        to: KRESTPAY_ESCROW_ADDRESS,
        data,
        feeCurrency: token.feeCurrency,
      });
      await publicClient.waitForTransactionReceipt({ hash });
      setTxMessage(`Deal #${dealId.toString()} released to vendor.`);
      await refetchDeals();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to release escrow.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-4">
      <p className="text-xs leading-relaxed text-[var(--ink-muted)] px-0.5">
        Lock USDC, USDT, or USDm on Celo Mainnet. Funds release only when you confirm delivery.
      </p>

      <form onSubmit={handleLockEscrow} className="kp-card rounded-[24px] p-5 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs text-[var(--ink-muted)]">1. Vendor details</label>
            {report && (
              <span className="text-xs font-semibold tabular-nums text-[var(--ink)]">
                Score {report.score}
              </span>
            )}
          </div>
          <input
            type="text"
            value={vendorHandle}
            onChange={(e) => setVendorHandle(e.target.value)}
            placeholder="Vendor social @handle"
            className="w-full h-11 rounded-xl px-3.5 text-xs bg-[var(--surface-2)] text-[var(--ink)] placeholder:text-[var(--ink-subtle)]"
          />
          <input
            type="text"
            required
            value={vendorAddress}
            onChange={(e) => setVendorAddress(e.target.value)}
            placeholder="Vendor Celo / MiniPay wallet (0x...)"
            className="w-full h-11 rounded-xl px-3.5 text-xs font-mono bg-[var(--surface-2)] text-[var(--ink)] placeholder:text-[var(--ink-subtle)]"
          />
        </div>

        <div className="rounded-2xl p-4 bg-[var(--surface-2)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--ink-muted)]">2. Escrow amount</span>
            <div className="flex items-center gap-1">
              {(["USDC", "USDT", "USDm"] as CeloTokenSymbol[]).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setTokenSymbol(sym)}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    tokenSymbol === sym
                      ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]"
                      : "text-[var(--ink-muted)]"
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              aria-label="Amount in USD stablecoin"
              className="w-32 bg-transparent text-3xl font-semibold tracking-[-0.035em] tabular-nums text-[var(--ink)] focus:outline-none"
            />
            <span className="text-sm font-medium tabular-nums text-[var(--ink-muted)]">
              ≈ {formatLiveCurrency(amountNum, currency, fxRates)}
            </span>
          </div>
        </div>

        <input
          type="text"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="3. Item note (optional)"
          className="w-full h-11 rounded-xl px-3.5 text-xs bg-[var(--surface-2)] text-[var(--ink)] placeholder:text-[var(--ink-subtle)]"
        />

        {error && <p className="text-xs text-[var(--status-risk)]">{error}</p>}
        {txMessage && (
          <div className="rounded-xl p-3 bg-[var(--surface-2)] flex items-center gap-2 text-xs text-[var(--ink)]">
            <Check className="h-4 w-4 shrink-0" />
            <span>{txMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !isConnected || !contractConfigured}
          className="w-full kp-btn-primary rounded-full px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Confirming on Celo Mainnet...</span>
            </>
          ) : !contractConfigured ? (
            <span>Deploy KrestPayEscrow to enable</span>
          ) : !isConnected ? (
            <span>Connect Wallet to Lock Escrow</span>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              <span>
                Lock {amountNum} {tokenSymbol}
              </span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Live Onchain Deals for Connected Wallet */}
      {rawDeals && rawDeals.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[var(--ink)] px-1">
            Your Onchain Escrows
          </div>
          {rawDeals.map((item, idx) => {
            if (item.status !== "success" || !item.result) return null;
            const d = item.result as readonly [
              bigint,
              string,
              string,
              string,
              bigint,
              bigint,
              bigint,
              number,
              string,
              string,
            ];
            const dec =
              d[3].toLowerCase() === CELO_TOKENS.USDm.address.toLowerCase() ? 18 : 6;
            const amt = Number(formatUnits(d[4], dec));
            const statusLabel = DEAL_STATUS_LABELS[d[7]] ?? "Unknown";
            const isBuyer = address && d[1].toLowerCase() === address.toLowerCase();

            return (
              <div key={idx} className="kp-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-[var(--ink)]">
                      {d[8]} · #{d[0].toString()}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {d[9] || "Protected deal"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                      {formatLiveCurrency(amt, currency, fxRates)}
                    </div>
                    <div className="text-[11px] text-[var(--ink-subtle)]">
                      {statusLabel}
                    </div>
                  </div>
                </div>

                {isBuyer && d[7] === 0 && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleConfirmDelivery(d[0])}
                    className="w-full h-10 rounded-full bg-[var(--cta-bg)] text-[var(--cta-ink)] text-xs font-semibold cursor-pointer"
                  >
                    Confirm Delivery &amp; Release
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
