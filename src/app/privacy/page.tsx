import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { KrestPayLogo } from "@/components/brand/KrestPayLogo";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">Effective December 31, 2026</p>
        </div>

        <div className="kp-card rounded-[24px] p-6 space-y-5 text-sm leading-relaxed text-[var(--ink-muted)]">
          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">1. Minimal Data Collection</h2>
            <p>
              KrestPay does not require email sign-ups, passwords, or custody of personal identity documents. Your public Celo wallet address is read locally through MiniPay or your connected Web3 wallet.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">2. Zero-Knowledge Human Verification</h2>
            <p>
              When you verify humanity with Self (`self.xyz`), passport or ID scanning happens strictly on your device inside the Self app. KrestPay receives only a zero-knowledge proof confirmation and anonymous nullifier — never your name, document number, or photo.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">3. Public Blockchain &amp; Social Data</h2>
            <p>
              Transactions executed on Celo Mainnet are permanently public on the blockchain. Public social handles submitted in Verify are queried transiently against Celo&apos;s `usebuy.ai` gateway and cached briefly in memory to prevent redundant lookups.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
