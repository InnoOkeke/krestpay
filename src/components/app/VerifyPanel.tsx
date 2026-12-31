"use client";

import * as React from "react";
import { Loader2, Search, ShieldCheck } from "lucide-react";
import type { ComputedTrustReport } from "@/lib/buyGateway";

type Platform = "instagram" | "tiktok" | "youtube";

export function VerifyPanel({
  report,
  onReport,
  onStartEscrow,
}: {
  report: ComputedTrustReport | null;
  onReport: (r: ComputedTrustReport) => void;
  onStartEscrow: () => void;
}) {
  const [platform, setPlatform] = React.useState<Platform>("instagram");
  const [input, setInput] = React.useState(report?.handle ?? "");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, handle: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Verification request failed");
      }
      onReport(data as ComputedTrustReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to verify profile right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-4">
      <p className="text-xs leading-relaxed text-[var(--ink-muted)] px-0.5">
        Live profile check powered by Celo <span className="font-mono">usebuy.ai</span>. Enter any public handle before you pay.
      </p>

      {/* Platform Selector */}
      <div className="flex items-center gap-1.5">
        {(
          [
            { id: "instagram", label: "Instagram" },
            { id: "tiktok", label: "TikTok" },
            { id: "youtube", label: "YouTube" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPlatform(item.id)}
            className={`h-8 px-3 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              platform === item.id
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "bg-[var(--surface-2)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Live Search Form */}
      <form onSubmit={handleSubmit}>
        <div className="flex items-center gap-2 rounded-2xl pl-4 pr-1.5 h-12 bg-[var(--surface)] border border-[var(--border)] focus-within:border-[var(--border-strong)] transition-colors">
          <Search className="h-4 w-4 text-[var(--ink-subtle)] shrink-0" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Enter public ${platform} @handle`}
            aria-label="Social handle"
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="h-9 px-3.5 rounded-xl bg-[var(--cta-bg)] text-[var(--cta-ink)] text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Checking</span>
              </>
            ) : (
              <span>Check</span>
            )}
          </button>
        </div>
      </form>

      {error && (
        <div className="kp-card rounded-2xl p-4 text-xs text-[var(--status-risk)]">
          {error}
        </div>
      )}

      {/* Live Verification Result */}
      {report ? (
        <div className="space-y-4">
          <div className="kp-card rounded-[24px] p-5 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-[var(--ink-muted)] capitalize">
                  {report.platform} · Live via {report.source}
                  {report.cached ? " (cached)" : ""}
                </div>
                <div className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink)] truncate">
                  {report.handle}
                </div>
                {report.displayName && report.displayName !== report.handle && (
                  <div className="text-xs font-medium text-[var(--ink-muted)] truncate">
                    {report.displayName}
                  </div>
                )}
              </div>

              <div className="text-right shrink-0">
                <div
                  className="text-3xl font-semibold tracking-[-0.035em] tabular-nums leading-none"
                  style={{ color: report.risk ? "var(--status-risk)" : "var(--ink)" }}
                >
                  {report.score}
                </div>
                <div
                  className="text-[11px] font-medium mt-1"
                  style={{ color: report.risk ? "var(--status-risk)" : "var(--ink-muted)" }}
                >
                  {report.status}
                </div>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${report.score}%`,
                  backgroundColor: report.risk ? "var(--status-risk)" : "var(--ink)",
                }}
              />
            </div>

            {report.signals.length > 0 && (
              <ul className="space-y-1 text-xs text-[var(--ink-muted)]">
                {report.signals.map((sig) => (
                  <li key={sig}>· {sig}</li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-3 gap-3 pt-1 border-t border-[var(--border)]">
              <div className="pt-3">
                <div className="text-[11px] text-[var(--ink-subtle)]">Followers</div>
                <div className="text-sm font-semibold tabular-nums text-[var(--ink)] mt-0.5">
                  {report.followers.toLocaleString()}
                </div>
              </div>
              <div className="pt-3">
                <div className="text-[11px] text-[var(--ink-subtle)]">Posts</div>
                <div className="text-sm font-semibold tabular-nums text-[var(--ink)] mt-0.5">
                  {report.postCount.toLocaleString()}
                </div>
              </div>
              <div className="pt-3">
                <div className="text-[11px] text-[var(--ink-subtle)]">Engagement</div>
                <div className="text-sm font-semibold tabular-nums text-[var(--ink)] mt-0.5">
                  {report.realEngagementPct > 0 ? `${report.realEngagementPct}%` : "N/A"}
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
            <span>Pay {report.handle} with Escrow</span>
          </button>
        </div>
      ) : (
        <div className="kp-card rounded-[24px] p-5 space-y-2">
          <div className="text-sm font-semibold text-[var(--ink)]">
            No handle checked yet
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Enter a real public handle above (for example <span className="font-mono">celoorg</span>) to pull live follower count, posting footprint, and engagement health straight from <span className="font-mono">gateway.usebuy.ai</span>.
          </p>
        </div>
      )}
    </section>
  );
}
