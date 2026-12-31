import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { KrestPayLogo } from "@/components/brand/KrestPayLogo";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";

export default function TermsPage() {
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
            Terms of Service
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">Effective December 31, 2026</p>
        </div>

        <div className="kp-card rounded-[24px] p-6 space-y-5 text-sm leading-relaxed text-[var(--ink-muted)]">
          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">1. Non-Custodial Protocol</h2>
            <p>
              KrestPay provides a non-custodial interface for social account verification, creator milestone bounties, and peer-to-peer escrow smart contracts deployed on Celo Mainnet (Chain ID 42220). KrestPay never takes custody of your private keys or wallet balances.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">2. Escrow &amp; Creator Milestones</h2>
            <p>
              Funds locked in KrestPayEscrow (`0xb5136b92ba91e0a03ba2fa862f705e0b24b67fcc`) are governed solely by onchain smart contract rules. Buyers may release funds upon delivery or raise a dispute prior to the release window. Creator campaign payouts release automatically once live public post metrics meet the campaign&apos;s published criteria.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">3. Verification Signals</h2>
            <p>
              Social Trust Scores are informational indicators derived from public profile metrics via Celo&apos;s `usebuy.ai` gateway. They are not financial guarantees; always verify counterparties and use escrow when transacting with new vendors.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">4. Prohibited Use</h2>
            <p>
              You agree not to use KrestPay for fraudulent transactions, view manipulation, Sybil abuse of creator pools, or activities restricted under applicable sanctions or local laws.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
