"use client";

import * as React from "react";
import Link from "next/link";
import { KrestPayLogo } from "@/components/brand/KrestPayLogo";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { WalletCard } from "@/components/app/WalletCard";
import { VerifyPanel } from "@/components/app/VerifyPanel";
import { EarnPanel } from "@/components/app/EarnPanel";
import { PaySafePanel } from "@/components/app/PaySafePanel";
import type { ComputedTrustReport } from "@/lib/buyGateway";
import { CURRENCY_RATES, type CurrencyCode } from "@/styles/tokens";

type Tab = "verify" | "earn" | "paysafe";

export default function HomePage() {
  const [tab, setTab] = React.useState<Tab>("verify");
  const [currency, setCurrency] = React.useState<CurrencyCode>("NGN");
  const [report, setReport] = React.useState<ComputedTrustReport | null>(null);
  const [fxRates, setFxRates] = React.useState<Record<string, number> | null>(null);

  React.useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("tab");
    if (param === "verify" || param === "earn" || param === "paysafe") {
      setTab(param);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/fx")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.rates) {
          setFxRates(data.rates);
        }
      })
      .catch(() => {
        // Fallback rates in tokens.ts apply automatically
      });
    return () => {
      active = false;
    };
  }, []);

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
        <WalletCard currency={currency} fxRates={fxRates} />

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
            report={report}
            onReport={setReport}
            onStartEscrow={() => setTab("paysafe")}
          />
        )}

        {tab === "earn" && <EarnPanel currency={currency} fxRates={fxRates} />}

        {tab === "paysafe" && (
          <PaySafePanel report={report} currency={currency} fxRates={fxRates} />
        )}
      </main>

      {/* Quiet Footer with MiniPay Discover Required Links */}
      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto w-full max-w-[440px] px-5 py-5 flex items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
          <span>KrestPay</span>
          <div className="flex items-center gap-3.5">
            <Link href="/brand" className="hover:text-[var(--ink)] transition-colors">
              Brand
            </Link>
            <Link href="/support" className="hover:text-[var(--ink)] transition-colors">
              Support
            </Link>
            <Link href="/terms" className="hover:text-[var(--ink)] transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[var(--ink)] transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
