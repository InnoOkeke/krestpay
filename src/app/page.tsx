"use client";

import * as React from "react";
import Link from "next/link";
import { KrestPayLogo } from "@/components/brand/KrestPayLogo";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { WalletCard } from "@/components/app/WalletCard";
import {
  SAMPLE_PROFILES,
  type SocialProfile,
  VerifyPanel,
} from "@/components/app/VerifyPanel";
import { EarnPanel } from "@/components/app/EarnPanel";
import { PaySafePanel } from "@/components/app/PaySafePanel";
import { CURRENCY_RATES, type CurrencyCode } from "@/styles/tokens";

type Tab = "verify" | "earn" | "paysafe";

export default function HomePage() {
  const [tab, setTab] = React.useState<Tab>("verify");
  const [currency, setCurrency] = React.useState<CurrencyCode>("NGN");
  const [profile, setProfile] = React.useState<SocialProfile>(SAMPLE_PROFILES[0]);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)]">
      {/* Minimal Sticky Header */}
      <header className="sticky top-0 z-30 bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--border)]">
        <div className="mx-auto w-full max-w-[440px] px-5 h-15 flex items-center justify-between">
          <KrestPayLogo size={26} />

          <div className="flex items-center gap-2">
            <select
              aria-label="Display currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="h-9 rounded-full px-3 text-xs font-semibold tabular-nums bg-[var(--surface-2)] text-[var(--ink)] border-0 cursor-pointer"
            >
              {(Object.keys(CURRENCY_RATES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      {/* Main Single-Column MiniPay Experience */}
      <main className="flex-1 mx-auto w-full max-w-[440px] px-5 pt-6 pb-12 space-y-6">
        <WalletCard balanceUsd={142.5} currency={currency} />

        {/* 3 Clear Core Actions */}
        <div
          role="tablist"
          aria-label="KrestPay sections"
          className="grid grid-cols-3 gap-1 p-1 rounded-[14px] bg-[var(--surface-2)]"
        >
          {(
            [
              { id: "verify", label: "Verify" },
              { id: "earn", label: "Earn" },
              { id: "paysafe", label: "Pay Safe" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`h-10 rounded-[11px] text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                  active
                    ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "verify" && (
          <VerifyPanel
            profile={profile}
            onSelectProfile={setProfile}
            onStartEscrow={() => setTab("paysafe")}
          />
        )}

        {tab === "earn" && <EarnPanel currency={currency} />}

        {tab === "paysafe" && (
          <PaySafePanel profile={profile} currency={currency} />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto w-full max-w-[440px] px-5 py-5 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>KrestPay</span>
          <div className="flex items-center gap-4">
            <Link href="/brand" className="hover:text-[var(--ink)] transition-colors">
              Brand
            </Link>
            <span>Terms</span>
            <span>Privacy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
