"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { KrestPayLogo } from "@/components/brand/KrestPayLogo";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { COLOR_PALETTE } from "@/styles/tokens";

function Swatch({
  name,
  token,
  hex,
  role,
}: {
  name: string;
  token: string;
  hex: string;
  role: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      className="kp-card rounded-2xl p-3 text-left group hover:border-[var(--border-strong)] cursor-pointer"
    >
      <div
        className="h-12 w-full rounded-xl border border-black/10 dark:border-white/10 mb-2.5 flex items-end justify-end p-2"
        style={{ backgroundColor: hex }}
      >
        <span className="h-6 w-6 rounded-full bg-black/30 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--ink)]">{name}</span>
        <span className="text-[11px] font-mono text-[var(--ink-muted)]">
          {copied ? "Copied" : hex}
        </span>
      </div>
      <div className="text-[11px] text-[var(--ink-subtle)] mt-0.5 flex items-center justify-between">
        <span>{role}</span>
        <code className="font-mono text-[10px]">{token}</code>
      </div>
    </button>
  );
}

export default function BrandPage() {
  return (
    <div className="min-h-dvh bg-[var(--bg)]">
      <header className="sticky top-0 z-30 bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--border)]">
        <div className="mx-auto max-w-4xl px-5 h-15 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="h-9 w-9 rounded-full bg-[var(--surface-2)] text-[var(--ink)] inline-flex items-center justify-center hover:bg-[var(--surface-3)] transition-colors"
              aria-label="Back to KrestPay"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <KrestPayLogo size={24} />
          </div>
          <ThemeSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12 space-y-14">
        {/* Clean Brand Header — No eyebrow pills */}
        <section className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em] text-[var(--ink)]">
            KrestPay Identity
          </h1>
          <p className="text-sm sm:text-base text-[var(--ink-muted)] max-w-lg">
            Solid Titanium Monochrome. Flat silver, obsidian black, and porcelain white — zero gradients.
          </p>
        </section>

        {/* Solid Silver Crest Icons */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-3xl p-8 bg-[#FFFFFF] border border-[#E5E5EA] flex flex-col items-center gap-6">
            <img
              src="/brand/krestpay-icon-512.png"
              alt="KrestPay Solid Silver Icon"
              width={112}
              height={112}
            />
            <div className="text-center">
              <div className="text-sm font-semibold text-[#111113]">
                Primary — Solid Silver (`#D8D9DD`)
              </div>
              <div className="text-xs text-[#6E6E73] mt-1">
                MiniPay Discover `512×512` · Obsidian Mark (`#111113`)
              </div>
            </div>
          </div>

          <div className="rounded-3xl p-8 bg-[#000000] border border-[#2C2C2E] flex flex-col items-center gap-6">
            <img
              src="/brand/krestpay-icon-dark-512.png"
              alt="KrestPay Solid Obsidian Icon"
              width={112}
              height={112}
            />
            <div className="text-center">
              <div className="text-sm font-semibold text-[#F5F5F7]">
                Inverted — Solid Obsidian (`#111113`)
              </div>
              <div className="text-xs text-[#98989D] mt-1">
                Dark Surface Variant · Silver Mark (`#D8D9DD`)
              </div>
            </div>
          </div>
        </section>

        {/* Solid Monochrome Swatches */}
        <section className="space-y-6">
          <h2 className="text-xl font-bold tracking-[-0.03em] text-[var(--ink)]">
            Solid Color System
          </h2>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink-subtle)]">
              Light Mode
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {COLOR_PALETTE.light.map((s) => (
                <Swatch key={`l-${s.token}`} {...s} />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink-subtle)]">
              Dark Mode
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {COLOR_PALETTE.dark.map((s) => (
                <Swatch key={`d-${s.token}`} {...s} />
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
