"use client";

import * as React from "react";
import { Check, ExternalLink, RefreshCw, Shield, X } from "lucide-react";
import { buildSelfUniversalLink } from "@/lib/selfStore";

export function SelfVerifyModal({
  open,
  address,
  verified,
  onClose,
  onRefreshStatus,
}: {
  open: boolean;
  address: string;
  verified: boolean;
  onClose: () => void;
  onRefreshStatus: () => Promise<void>;
}) {
  const [checking, setChecking] = React.useState(false);

  if (!open) return null;

  const universalLink = buildSelfUniversalLink(address);
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
    universalLink
  )}`;

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await onRefreshStatus();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verify human identity with Self"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
    >
      <div className="w-full max-w-[400px] kp-card rounded-[28px] p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[var(--surface-2)] inline-flex items-center justify-center text-[var(--ink)]">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
                Self Proof-of-Human
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                ZK passport / ID check · Zero personal data stored
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full bg-[var(--surface-2)] text-[var(--ink)] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {verified ? (
          <div className="rounded-2xl p-4 bg-[var(--surface-2)] flex items-center gap-3 text-sm font-medium text-[var(--ink)]">
            <Check className="h-5 w-5 shrink-0" />
            <span>Your Celo wallet is verified as a unique human via Self.</span>
          </div>
        ) : (
          <>
            <div className="rounded-2xl p-4 bg-[#FFFFFF] border border-[#E5E5EA] flex flex-col items-center gap-3">
              <img
                src={qrImageUrl}
                alt="Scan with Self app"
                width={184}
                height={184}
                className="rounded-xl"
              />
              <span className="text-[11px] font-medium text-[#6E6E73] text-center">
                Scan with the Self mobile app, or tap below on your phone
              </span>
            </div>

            <div className="space-y-2.5">
              <a
                href={universalLink}
                target="_blank"
                rel="noreferrer"
                className="w-full kp-btn-primary rounded-full px-5 text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <span>Open Self App</span>
                <ExternalLink className="h-4 w-4" />
              </a>

              <button
                type="button"
                disabled={checking}
                onClick={handleRecheck}
                className="w-full kp-btn-secondary rounded-full px-5 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
                <span>{checking ? "Checking status..." : "I've verified — refresh status"}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
