"use client";

import * as React from "react";
import { ArrowRight, Check, Lock } from "lucide-react";
import type { SocialProfile } from "@/components/app/VerifyPanel";
import { type CurrencyCode, formatLocalCurrency } from "@/styles/tokens";

export function PaySafePanel({
  profile,
  currency,
}: {
  profile: SocialProfile;
  currency: CurrencyCode;
}) {
  const [dealUsd, setDealUsd] = React.useState(35);
  const [note, setNote] = React.useState("");
  const [locked, setLocked] = React.useState(false);

  return (
    <section className="space-y-4">
      <p className="text-xs leading-relaxed text-[var(--ink-muted)] px-0.5">
        Funds stay locked on Celo until you confirm delivery. Zero risk of paying and getting ghosted.
      </p>

      <div className="kp-card rounded-[24px] p-5 space-y-5">
        {/* Step 1: Who you are paying */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--ink-muted)]">1. Paying vendor</div>
            <div className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)] mt-0.5">
              {profile.handle}
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[var(--surface-2)] text-xs font-semibold tabular-nums text-[var(--ink)]">
            Score {profile.score}
          </span>
        </div>

        {/* Step 2: How much */}
        <div className="rounded-2xl p-4 bg-[var(--surface-2)] space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>2. Escrow amount</span>
            <span className="tabular-nums">${dealUsd}.00 USDC</span>
          </div>
          <div className="text-3xl font-semibold tracking-[-0.035em] tabular-nums text-[var(--ink)]">
            {formatLocalCurrency(dealUsd, currency)}
          </div>
          <div className="grid grid-cols-4 gap-1.5 pt-2">
            {[15, 35, 75, 150].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  setDealUsd(amt);
                  setLocked(false);
                }}
                className={`h-9 rounded-xl text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                  dealUsd === amt
                    ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                ${amt}
              </button>
            ))}
          </div>
        </div>

        {/* Optional item note */}
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="3. What are you buying? (e.g. Nike Air Force size 43)"
          aria-label="Order description"
          className="w-full h-11 rounded-xl px-3.5 text-xs bg-[var(--surface-2)] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none"
        />

        {/* Clear Terms */}
        <div className="space-y-2 text-xs pt-1 border-t border-[var(--border)]">
          <div className="flex items-center justify-between pt-2">
            <span className="text-[var(--ink-muted)]">Release rule</span>
            <span className="font-medium text-[var(--ink)]">You confirm · 72h auto</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-muted)]">Network fee</span>
            <span className="font-medium text-[var(--ink)]">Paid in USDC</span>
          </div>
        </div>
      </div>

      {locked ? (
        <div className="kp-card rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--ink)]">
            <Check className="h-4 w-4 shrink-0" />
            <span>
              Preview escrow ready for {formatLocalCurrency(dealUsd, currency)}. Live Celo contract wires in Phase 2.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLocked(false)}
            className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] shrink-0 cursor-pointer"
          >
            Reset
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setLocked(true)}
          className="w-full kp-btn-primary rounded-full px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Lock className="h-4 w-4" />
          <span>Lock {formatLocalCurrency(dealUsd, currency)}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </section>
  );
}
