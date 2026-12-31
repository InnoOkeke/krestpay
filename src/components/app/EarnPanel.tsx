"use client";

import * as React from "react";
import { encodeFunctionData, formatUnits, parseUnits } from "viem";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useReadContracts,
  useWalletClient,
} from "wagmi";
import { celo } from "wagmi/chains";
import { Check, ChevronRight, Link2, Loader2, Plus } from "lucide-react";
import { appendAttribution } from "@/lib/attribution";
import { sendCeloTransaction } from "@/lib/sendCeloTx";
import {
  CELO_TOKENS,
  ERC20_ABI,
  KRESTPAY_ESCROW_ABI,
  KRESTPAY_ESCROW_ADDRESS,
} from "@/lib/celo";
import { type CurrencyCode, formatLiveCurrency } from "@/styles/tokens";

interface OnchainCampaign {
  id: number;
  sponsor: string;
  token: string;
  totalBudget: number;
  remainingBudget: number;
  rewardPerCreator: number;
  minViews: number;
  paidCount: number;
  expiresAt: number;
  active: boolean;
  sponsorName: string;
  title: string;
  platform: string;
  requiredTag: string;
}

export function EarnPanel({
  currency,
  fxRates,
}: {
  currency: CurrencyCode;
  fxRates: Record<string, number> | null;
}) {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient({ chainId: celo.id });
  const { data: walletClient } = useWalletClient({ chainId: celo.id });

  const [showCreate, setShowCreate] = React.useState(false);
  const [activeId, setActiveId] = React.useState<number | null>(null);
  const [postUrl, setPostUrl] = React.useState("");
  const [verifying, setVerifying] = React.useState(false);
  const [verifyMsg, setVerifyMsg] = React.useState<Record<number, string>>({});

  // Create campaign form state
  const [sponsorName, setSponsorName] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [platform, setPlatform] = React.useState("TikTok / Instagram");
  const [requiredTag, setRequiredTag] = React.useState("#Celo");
  const [budgetUsd, setBudgetUsd] = React.useState("25");
  const [rewardUsd, setRewardUsd] = React.useState("5");
  const [minViews, setMinViews] = React.useState("500");
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  const contractConfigured = Boolean(KRESTPAY_ESCROW_ADDRESS);

  const { data: countBig, refetch: refetchCount } = useReadContract({
    address: KRESTPAY_ESCROW_ADDRESS || undefined,
    abi: KRESTPAY_ESCROW_ABI,
    functionName: "campaignCount",
    chainId: celo.id,
    query: { enabled: contractConfigured },
  });

  const count = countBig ? Number(countBig) : 0;
  const ids = React.useMemo(
    () => Array.from({ length: Math.min(count, 20) }, (_, i) => BigInt(count - i)),
    [count]
  );

  const { data: rawCampaigns, refetch: refetchCampaigns } = useReadContracts({
    contracts: ids.map((id) => ({
      address: KRESTPAY_ESCROW_ADDRESS as `0x${string}`,
      abi: KRESTPAY_ESCROW_ABI,
      functionName: "campaigns" as const,
      args: [id],
      chainId: celo.id,
    })),
    query: { enabled: contractConfigured && ids.length > 0 },
  });

  const campaigns: OnchainCampaign[] = React.useMemo(() => {
    if (!rawCampaigns) return [];
    const list: OnchainCampaign[] = [];
    for (const item of rawCampaigns) {
      if (item.status !== "success" || !item.result) continue;
      const r = item.result as readonly [
        bigint,
        string,
        string,
        bigint,
        bigint,
        bigint,
        number,
        number,
        bigint,
        bigint,
        boolean,
        string,
        string,
        string,
        string,
      ];
      const dec =
        r[2].toLowerCase() === CELO_TOKENS.USDm.address.toLowerCase() ? 18 : 6;
      list.push({
        id: Number(r[0]),
        sponsor: r[1],
        token: r[2],
        totalBudget: Number(formatUnits(r[3], dec)),
        remainingBudget: Number(formatUnits(r[4], dec)),
        rewardPerCreator: Number(formatUnits(r[5], dec)),
        minViews: Number(r[6]),
        paidCount: Number(r[7]),
        expiresAt: Number(r[9]),
        active: r[10],
        sponsorName: r[11],
        title: r[12],
        platform: r[13],
        requiredTag: r[14],
      });
    }
    return list;
  }, [rawCampaigns]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!KRESTPAY_ESCROW_ADDRESS || !address || !publicClient || !walletClient) return;
    setCreating(true);
    setCreateError(null);
    try {
      const token = CELO_TOKENS.USDC;
      const totalAmt = parseUnits(budgetUsd, token.decimals);
      const rewardAmt = parseUnits(rewardUsd, token.decimals);

      // 1. Approve USDC spending on Celo Mainnet (ERC-8021 attribution + MiniPay CIP-64 feeCurrency)
      const approveData = appendAttribution(
        encodeFunctionData({
          abi: ERC20_ABI,
          functionName: "approve",
          args: [KRESTPAY_ESCROW_ADDRESS, totalAmt],
        })
      );
      const approveHash = await sendCeloTransaction(walletClient, {
        account: address,
        to: token.address,
        data: approveData,
        feeCurrency: token.feeCurrency,
      });
      await publicClient.waitForTransactionReceipt({ hash: approveHash });

      // 2. Create onchain campaign
      const createData = appendAttribution(
        encodeFunctionData({
          abi: KRESTPAY_ESCROW_ABI,
          functionName: "createCampaign",
          args: [
            token.address,
            totalAmt,
            rewardAmt,
            Number(minViews),
            BigInt(30 * 24 * 60 * 60),
            sponsorName.trim() || "Sponsor",
            title.trim(),
            platform.trim(),
            requiredTag.trim(),
          ],
        })
      );
      const txHash = await sendCeloTransaction(walletClient, {
        account: address,
        to: KRESTPAY_ESCROW_ADDRESS,
        data: createData,
        feeCurrency: token.feeCurrency,
      });
      await publicClient.waitForTransactionReceipt({ hash: txHash });

      setShowCreate(false);
      setTitle("");
      await refetchCount();
      await refetchCampaigns();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Unable to fund campaign on Celo Mainnet."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleVerifyPost = async (e: React.FormEvent, cmp: OnchainCampaign) => {
    e.preventDefault();
    if (!postUrl.trim()) return;
    setVerifying(true);
    try {
      const res = await fetch("/api/verify-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: cmp.id,
          postUrl: postUrl.trim(),
          creatorAddress: address,
          requiredTag: cmp.requiredTag,
          minViews: cmp.minViews,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      if (data.payoutTxHash) {
        setVerifyMsg((prev) => ({
          ...prev,
          [cmp.id]: `Paid on Celo Mainnet! Tx: ${String(data.payoutTxHash).slice(0, 12)}...`,
        }));
        await refetchCampaigns();
      } else if (data.eligible) {
        setVerifyMsg((prev) => ({
          ...prev,
          [cmp.id]: `Verified ${data.verifiedViews.toLocaleString()} views & tag match. Ready for verifier payout.`,
        }));
      } else {
        setVerifyMsg((prev) => ({
          ...prev,
          [cmp.id]: `Checked live: ${data.verifiedViews.toLocaleString()} views (need ${cmp.minViews.toLocaleString()}) · Tag ${data.tagMatched ? "matched" : "missing"}.`,
        }));
      }
    } catch (err) {
      setVerifyMsg((prev) => ({
        ...prev,
        [cmp.id]: err instanceof Error ? err.message : "Unable to verify post URL.",
      }));
    } finally {
      setVerifying(false);
    }
  };

  const totalPool = campaigns.reduce((acc, c) => acc + (c.active ? c.remainingBudget : 0), 0);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
          Live Celo Mainnet creator bounties verified via <span className="font-mono">usebuy.ai</span>.
        </p>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="h-8 px-3 rounded-full bg-[var(--surface-2)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer hover:bg-[var(--surface-3)]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{showCreate ? "Close" : "Fund"}</span>
        </button>
      </div>

      {/* Real Onchain Sponsor Form */}
      {showCreate && (
        <form onSubmit={handleCreateCampaign} className="kp-card rounded-[24px] p-5 space-y-3">
          <div className="text-sm font-semibold text-[var(--ink)]">
            Fund Campaign on Celo Mainnet (USDC)
          </div>
          <input
            type="text"
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="Your brand or project name"
            className="w-full h-11 rounded-xl px-3.5 text-xs bg-[var(--surface-2)] text-[var(--ink)] placeholder:text-[var(--ink-subtle)]"
          />
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Campaign brief (e.g. 15s MiniPay transfer demo)"
            className="w-full h-11 rounded-xl px-3.5 text-xs bg-[var(--surface-2)] text-[var(--ink)] placeholder:text-[var(--ink-subtle)]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="Platform"
              className="h-11 rounded-xl px-3.5 text-xs bg-[var(--surface-2)] text-[var(--ink)]"
            />
            <input
              type="text"
              value={requiredTag}
              onChange={(e) => setRequiredTag(e.target.value)}
              placeholder="#RequiredTag"
              className="h-11 rounded-xl px-3.5 text-xs bg-[var(--surface-2)] text-[var(--ink)] font-mono"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min="1"
              step="1"
              value={budgetUsd}
              onChange={(e) => setBudgetUsd(e.target.value)}
              placeholder="Budget USDC"
              className="h-11 rounded-xl px-3 text-xs bg-[var(--surface-2)] text-[var(--ink)] tabular-nums"
            />
            <input
              type="number"
              min="1"
              step="1"
              value={rewardUsd}
              onChange={(e) => setRewardUsd(e.target.value)}
              placeholder="Per Creator"
              className="h-11 rounded-xl px-3 text-xs bg-[var(--surface-2)] text-[var(--ink)] tabular-nums"
            />
            <input
              type="number"
              min="0"
              step="100"
              value={minViews}
              onChange={(e) => setMinViews(e.target.value)}
              placeholder="Min Views"
              className="h-11 rounded-xl px-3 text-xs bg-[var(--surface-2)] text-[var(--ink)] tabular-nums"
            />
          </div>

          {createError && <p className="text-xs text-[var(--status-risk)]">{createError}</p>}

          <button
            type="submit"
            disabled={creating || !isConnected || !contractConfigured}
            className="w-full kp-btn-primary rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {creating
              ? "Confirming on Celo Mainnet..."
              : !contractConfigured
                ? "Deploy KrestPayEscrow first"
                : !isConnected
                  ? "Connect Wallet to Fund"
                  : `Lock $${budgetUsd} USDC on Celo Mainnet`}
          </button>
        </form>
      )}

      {!contractConfigured ? (
        <div className="kp-card rounded-[24px] p-5 space-y-2">
          <div className="text-sm font-semibold text-[var(--ink)]">
            Contract not deployed yet
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Deploy <span className="font-mono">contracts/KrestPayEscrow.sol</span> to Celo Mainnet with{" "}
            <span className="font-mono">node scripts/deploy-mainnet.mjs</span> and set{" "}
            <span className="font-mono">NEXT_PUBLIC_KRESTPAY_ESCROW_ADDRESS</span> in{" "}
            <span className="font-mono">.env.local</span> to load live onchain campaigns.
          </p>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="kp-card rounded-[24px] p-5 space-y-2">
          <div className="text-sm font-semibold text-[var(--ink)]">
            No live campaigns yet
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Contract is live on Celo Mainnet. Tap <strong>Fund</strong> above to publish the first real USDC creator bounty.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
            <span>{campaigns.length} onchain campaign(s)</span>
            <span className="font-semibold tabular-nums text-[var(--ink)]">
              {formatLiveCurrency(totalPool, currency, fxRates)} remaining
            </span>
          </div>

          {campaigns.map((cmp) => {
            const slots = Math.max(1, Math.floor(cmp.totalBudget / cmp.rewardPerCreator));
            const pct = Math.min(100, Math.round((cmp.paidCount / slots) * 100));
            const isOpen = activeId === cmp.id;

            return (
              <div key={cmp.id} className="kp-card rounded-[22px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(isOpen ? null : cmp.id);
                    setPostUrl("");
                  }}
                  aria-expanded={isOpen}
                  className="w-full p-4 text-left space-y-3 cursor-pointer hover:bg-[var(--surface-2)]/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-[var(--ink-muted)]">
                        {cmp.sponsorName} · {cmp.platform}
                      </div>
                      <div className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--ink)] mt-1 leading-snug">
                        {cmp.title}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                        {formatLiveCurrency(cmp.rewardPerCreator, currency, fxRates)}
                      </div>
                      <div className="text-[11px] tabular-nums text-[var(--ink-subtle)]">
                        ${cmp.rewardPerCreator.toFixed(2)} USDC
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                      <span>Goal: {cmp.minViews.toLocaleString()} views</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <span>
                          {cmp.paidCount}/{slots} paid
                        </span>
                        <ChevronRight
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isOpen ? "rotate-90" : ""
                          }`}
                        />
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-[var(--surface-2)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--ink)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-[var(--border)] bg-[var(--bg)]/50 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--ink-muted)]">Required tag</span>
                      <span className="font-mono font-medium text-[var(--ink)]">
                        {cmp.requiredTag || "None"}
                      </span>
                    </div>

                    <form
                      onSubmit={(e) => handleVerifyPost(e, cmp)}
                      className="flex items-center gap-2"
                    >
                      <div className="flex-1 flex items-center gap-2 rounded-xl px-3 h-10 bg-[var(--surface)] border border-[var(--border)]">
                        <Link2 className="h-3.5 w-3.5 text-[var(--ink-subtle)] shrink-0" />
                        <input
                          type="url"
                          value={postUrl}
                          onChange={(e) => setPostUrl(e.target.value)}
                          placeholder="Paste your live TikTok, IG, or YouTube URL"
                          required
                          className="w-full bg-transparent text-xs text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={verifying}
                        className="h-10 px-4 rounded-xl bg-[var(--cta-bg)] text-[var(--cta-ink)] text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        {verifying ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <span>Verify</span>
                        )}
                      </button>
                    </form>

                    {verifyMsg[cmp.id] && (
                      <div className="rounded-xl p-3 bg-[var(--surface)] border border-[var(--border)] flex items-center gap-2 text-xs text-[var(--ink)]">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        <span>{verifyMsg[cmp.id]}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
