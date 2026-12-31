"use client";

import * as React from "react";
import { Search, ShieldCheck } from "lucide-react";

export interface SocialProfile {
  handle: string;
  platform: string;
  score: number;
  status: string;
  risk: boolean;
  realEngagement: string;
  accountAge: string;
  completedDeals: number;
  summary: string;
}

export const SAMPLE_PROFILES: SocialProfile[] = [
  {
    handle: "@lagos.sneakervault",
    platform: "Instagram",
    score: 94,
    status: "Trusted",
    risk: false,
    realEngagement: "4.8%",
    accountAge: "3.4 yrs",
    completedDeals: 128,
    summary: "Authentic audience, verified storefront, zero escrow disputes.",
  },
  {
    handle: "@amara.creates",
    platform: "TikTok",
    score: 91,
    status: "Self Verified",
    risk: false,
    realEngagement: "6.2%",
    accountAge: "2.1 yrs",
    completedDeals: 19,
    summary: "Verified human creator with organic Lagos & Nairobi reach.",
  },
  {
    handle: "@flash.gadgets99",
    platform: "Instagram",
    score: 34,
    status: "High Risk",
    risk: true,
    realEngagement: "0.3%",
    accountAge: "26 days",
    completedDeals: 0,
    summary: "Unusual follower spike detected. Always lock payment in escrow.",
  },
];

export function VerifyPanel({
  profile,
  onSelectProfile,
  onStartEscrow,
}: {
  profile: SocialProfile;
  onSelectProfile: (profile: SocialProfile) => void;
  onStartEscrow: () => void;
}) {
  const [input, setInput] = React.useState(profile.handle);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned) return;
    const normalized = cleaned.startsWith("@") ? cleaned : `@${cleaned}`;
    const existing = SAMPLE_PROFILES.find(
      (p) => p.handle.toLowerCase() === normalized.toLowerCase()
    );
    if (existing) {
      onSelectProfile(existing);
      return;
    }
    onSelectProfile({
      handle: normalized,
      platform: "Instagram / TikTok",
      score: 78,
      status: "Checked",
      risk: false,
      realEngagement: "3.4%",
      accountAge: "1.2 yrs",
      completedDeals: 4,
      summary: "Preview result. Live buy/x402 social verification connects in Phase 2.",
    });
  };

  return (
    <section className="space-y-4">
      <p className="text-xs leading-relaxed text-[var(--ink-muted)] px-0.5">
        Check any Instagram, TikTok, or YouTube vendor before you send money.
      </p>

      {/* Search Form with Clear Submit Action */}
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex items-center gap-2 rounded-2xl pl-4 pr-1.5 h-12 bg-[var(--surface)] border border-[var(--border)] focus-within:border-[var(--border-strong)] transition-colors">
          <Search className="h-4 w-4 text-[var(--ink-subtle)] shrink-0" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter @handle or profile link"
            aria-label="Social handle"
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none"
          />
          <button
            type="submit"
            className="h-9 px-3.5 rounded-xl bg-[var(--cta-bg)] text-[var(--cta-ink)] text-xs font-semibold shrink-0 cursor-pointer hover:bg-[var(--cta-hover)] transition-colors"
          >
            Check
          </button>
        </div>

        {/* Quick Examples */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="text-[11px] text-[var(--ink-subtle)] shrink-0 pr-1">Try:</span>
          {SAMPLE_PROFILES.map((item) => {
            const active = item.handle === profile.handle;
            return (
              <button
                key={item.handle}
                type="button"
                onClick={() => {
                  setInput(item.handle);
                  onSelectProfile(item);
                }}
                className={`h-7 px-2.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "bg-[var(--surface-2)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item.handle}
              </button>
            );
          })}
        </div>
      </form>

      {/* Clean Trust Report Card */}
      <div className="kp-card rounded-[24px] p-5 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs text-[var(--ink-muted)]">{profile.platform}</div>
            <div className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink)] truncate">
              {profile.handle}
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)] pt-1">
              {profile.summary}
            </p>
          </div>

          <div className="text-right shrink-0">
            <div
              className="text-3xl font-semibold tracking-[-0.035em] tabular-nums leading-none"
              style={{ color: profile.risk ? "var(--status-risk)" : "var(--ink)" }}
            >
              {profile.score}
            </div>
            <div
              className="text-[11px] font-medium mt-1"
              style={{ color: profile.risk ? "var(--status-risk)" : "var(--ink-muted)" }}
            >
              {profile.status}
            </div>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${profile.score}%`,
              backgroundColor: profile.risk ? "var(--status-risk)" : "var(--ink)",
            }}
          />
        </div>

        <div className="grid grid-cols-3 gap-3 pt-1 border-t border-[var(--border)]">
          <div className="pt-3">
            <div className="text-[11px] text-[var(--ink-subtle)]">Real Eng.</div>
            <div className="text-sm font-semibold tabular-nums text-[var(--ink)] mt-0.5">
              {profile.realEngagement}
            </div>
          </div>
          <div className="pt-3">
            <div className="text-[11px] text-[var(--ink-subtle)]">Account Age</div>
            <div className="text-sm font-semibold tabular-nums text-[var(--ink)] mt-0.5">
              {profile.accountAge}
            </div>
          </div>
          <div className="pt-3">
            <div className="text-[11px] text-[var(--ink-subtle)]">Escrows</div>
            <div className="text-sm font-semibold tabular-nums text-[var(--ink)] mt-0.5">
              {profile.completedDeals}
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onStartEscrow}
        className="w-full kp-btn-primary rounded-full px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <ShieldCheck className="h-4 w-4" />
        <span>Pay {profile.handle} with Escrow</span>
      </button>
    </section>
  );
}
