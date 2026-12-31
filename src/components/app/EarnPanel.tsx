"use client";

import * as React from "react";
import { Check, ChevronRight, Link2 } from "lucide-react";
import { type CurrencyCode, formatLocalCurrency } from "@/styles/tokens";

interface Campaign {
  id: string;
  sponsor: string;
  title: string;
  platform: string;
  rewardUsd: number;
  milestone: string;
  hashtag: string;
  claimed: number;
  slots: number;
}

const CAMPAIGNS: Campaign[] = [
  {
    id: "cmp-1",
    sponsor: "MiniPay Africa",
    title: "15-second gasless MiniPay transfer demo",
    platform: "TikTok · Reels",
    rewardUsd: 12,
    milestone: "2,500 verified views",
    hashtag: "#MiniPayOnCelo",
    claimed: 14,
    slots: 25,
  },
  {
    id: "cmp-2",
    sponsor: "AbaPay",
    title: "Live utility or airtime payment clip",
    platform: "Instagram Reels",
    rewardUsd: 8,
    milestone: "1,000 verified views",
    hashtag: "#AbaPay",
    claimed: 19,
    slots: 30,
  },
  {
    id: "cmp-3",
    sponsor: "Celo LATAM",
    title: "Everyday stablecoin savings walkthrough",
    platform: "YouTube Shorts",
    rewardUsd: 18,
    milestone: "5,000 verified views",
    hashtag: "#CeloStablecoins",
    claimed: 7,
    slots: 15,
  },
];

export function EarnPanel({ currency }: { currency: CurrencyCode }) {
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [postUrl, setPostUrl] = React.useState("");
  const [submittedIds, setSubmittedIds] = React.useState<Record<string, boolean>>({});

  const handleSubmitPost = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!postUrl.trim()) return;
    setSubmittedIds((prev) => ({ ...prev, [id]: true }));
    setPostUrl("");
  };

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3 px-0.5">
        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
          Post a short video, hit the view target, and get paid automatically in MiniPay.
        </p>
        <span className="text-xs font-semibold tabular-nums text-[var(--ink)] shrink-0">
          {formatLocalCurrency(485, currency)} pool
        </span>
      </div>

      <div className="space-y-3">
        {CAMPAIGNS.map((cmp) => {
          const pct = Math.round((cmp.claimed / cmp.slots) * 100);
          const isOpen = activeId === cmp.id;
          const isSubmitted = !!submittedIds[cmp.id];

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
                      {cmp.sponsor} · {cmp.platform}
                    </div>
                    <div className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--ink)] mt-1 leading-snug">
                      {cmp.title}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                      {formatLocalCurrency(cmp.rewardUsd, currency)}
                    </div>
                    <div className="text-[11px] tabular-nums text-[var(--ink-subtle)]">
                      ${cmp.rewardUsd} USDC
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                    <span>Goal: {cmp.milestone}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <span>
                        {cmp.claimed}/{cmp.slots} paid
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

              {/* Inline Step-by-Step Submission Drawer */}
              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-[var(--border)] bg-[var(--bg)]/50 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--ink-muted)]">Required tag</span>
                    <span className="font-mono font-medium text-[var(--ink)]">
                      {cmp.hashtag}
                    </span>
                  </div>

                  {isSubmitted ? (
                    <div className="rounded-2xl p-3 bg-[var(--surface)] border border-[var(--border)] flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                      <Check className="h-4 w-4 shrink-0" />
                      <span>Post queued for automated view verification.</span>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => handleSubmitPost(e, cmp.id)}
                      className="flex items-center gap-2"
                    >
                      <div className="flex-1 flex items-center gap-2 rounded-xl px-3 h-10 bg-[var(--surface)] border border-[var(--border)]">
                        <Link2 className="h-3.5 w-3.5 text-[var(--ink-subtle)] shrink-0" />
                        <input
                          type="url"
                          value={postUrl}
                          onChange={(e) => setPostUrl(e.target.value)}
                          placeholder="Paste your TikTok, IG, or YouTube URL"
                          aria-label="Post URL"
                          required
                          className="w-full bg-transparent text-xs text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="h-10 px-4 rounded-xl bg-[var(--cta-bg)] text-[var(--cta-ink)] text-xs font-semibold shrink-0 cursor-pointer hover:bg-[var(--cta-hover)] transition-colors"
                      >
                        Verify
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
