import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { KrestPayLogo } from "@/components/brand/KrestPayLogo";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";

export default function SupportPage() {
  return (
    <div className="min-h-dvh bg-[var(--bg)]">
      <header className="sticky top-0 z-30 bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--border)]">
        <div className="mx-auto max-w-2xl px-5 h-15 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="h-9 w-9 rounded-full bg-[var(--surface-2)] text-[var(--ink)] inline-flex items-center justify-center"
              aria-label="Back to KrestPay"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <KrestPayLogo size={24} />
          </div>
          <ThemeSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-10 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-[var(--ink)]">
            Support &amp; Disputes
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">
            Help with MiniPay escrows, creator payouts, or x402 API integration
          </p>
        </div>

        <div className="kp-card rounded-[24px] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--ink)]">Onchain Contract &amp; Agent Links</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Inspect live transactions, escrow state, or agent reputation anytime:
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <a
              href="https://celoscan.io/address/0xb5136b92ba91e0a03ba2fa862f705e0b24b67fcc"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--surface-2)] text-[var(--ink)] font-medium hover:bg-[var(--surface-3)] transition-colors"
            >
              <span>KrestPayEscrow on Celoscan</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://www.8004scan.io/agents/celo/10377"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--surface-2)] text-[var(--ink)] font-medium hover:bg-[var(--surface-3)] transition-colors"
            >
              <span>ERC-8004 Agent #10377 on 8004scan</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://github.com/InnoOkeke/krestpay/issues"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--surface-2)] text-[var(--ink)] font-medium hover:bg-[var(--surface-3)] transition-colors"
            >
              <span>Open a Support or Dispute Ticket on GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
