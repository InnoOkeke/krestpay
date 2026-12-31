"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { type CurrencyCode, formatLocalCurrency } from "@/styles/tokens";

export function WalletCard({
  balanceUsd,
  currency,
}: {
  balanceUsd: number;
  currency: CurrencyCode;
}) {
  return (
    <section
      aria-label="Wallet balance"
      className="rounded-[24px] p-5 bg-[var(--silver)] dark:bg-[var(--surface)] border border-[var(--border)] flex flex-col justify-between gap-5"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#4A4A4F] dark:text-[var(--ink-muted)]">
          MiniPay Balance
        </span>
        <span className="text-xs font-medium text-[#111113] dark:text-[var(--ink)] inline-flex items-center gap-1">
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
          <span>Self Verified</span>
        </span>
      </div>

      <div>
        <h1 className="text-[34px] font-semibold tracking-[-0.035em] leading-none tabular-nums text-[#111113] dark:text-[var(--ink)]">
          {formatLocalCurrency(balanceUsd, currency)}
        </h1>
        <p className="text-xs tabular-nums text-[#4A4A4F] dark:text-[var(--ink-muted)] mt-2">
          ${balanceUsd.toFixed(2)} USDC · Zero CELO gas needed
        </p>
      </div>
    </section>
  );
}
