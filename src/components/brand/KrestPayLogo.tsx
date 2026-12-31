import * as React from "react";

interface KrestPayLogoProps {
  variant?: "lockup" | "tile" | "mark";
  size?: number;
  className?: string;
}

export function KrestPayLogo({
  variant = "lockup",
  size = 28,
  className = "",
}: KrestPayLogoProps) {
  if (variant === "tile") {
    return (
      <img
        src="/brand/krestpay-icon-512.png"
        alt="KrestPay"
        width={size}
        height={size}
        className={`shrink-0 select-none ${className}`}
      />
    );
  }

  if (variant === "mark") {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src="/brand/krestpay-mark-light.png"
          alt="KrestPay"
          width={size}
          height={size}
          className="block dark:hidden object-contain"
        />
        <img
          src="/brand/krestpay-mark-dark.png"
          alt="KrestPay"
          width={size}
          height={size}
          className="hidden dark:block object-contain"
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/brand/krestpay-icon-192.png"
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        className="shrink-0 rounded-[7px]"
      />
      <span
        className="font-semibold tracking-[-0.03em] text-[var(--ink)] leading-none"
        style={{ fontSize: Math.round(size * 0.66) }}
      >
        Krest<span className="font-normal text-[var(--ink-muted)]">Pay</span>
      </span>
    </span>
  );
}
