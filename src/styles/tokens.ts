export const BRAND = {
  name: "KrestPay",
  tagline: "Verify any social account. Earn verified payouts or pay safely in MiniPay.",
  domain: "krestpay.xyz",
} as const;

/* Pure Solid Titanium Monochrome — zero gradients */
export const COLOR_PALETTE = {
  light: [
    { token: "--bg", name: "Porcelain Gray", hex: "#F5F5F7", role: "Canvas" },
    { token: "--surface", name: "Pure White", hex: "#FFFFFF", role: "Cards & Sheets" },
    { token: "--surface-2", name: "Soft Silver", hex: "#EBEBF0", role: "Inputs & Segments" },
    { token: "--silver", name: "Titanium Silver", hex: "#D8D9DD", role: "Signature Crest Tile" },
    { token: "--border", name: "Hairline", hex: "#E5E5EA", role: "1px Dividers" },
    { token: "--ink", name: "Obsidian", hex: "#111113", role: "Primary Ink & CTA" },
    { token: "--ink-muted", name: "Graphite", hex: "#6E6E73", role: "Secondary Copy" },
    { token: "--ink-subtle", name: "Muted Silver", hex: "#8E8E93", role: "Tertiary Labels" },
  ],
  dark: [
    { token: "--bg", name: "True Black", hex: "#000000", role: "OLED Canvas" },
    { token: "--surface", name: "Matte Titanium", hex: "#161618", role: "Cards & Sheets" },
    { token: "--surface-2", name: "Dark Graphite", hex: "#242426", role: "Inputs & Segments" },
    { token: "--silver", name: "Titanium Silver", hex: "#D8D9DD", role: "Signature Crest Tile" },
    { token: "--border", name: "Dark Hairline", hex: "#2C2C2E", role: "1px Dividers" },
    { token: "--ink", name: "Off White", hex: "#F5F5F7", role: "Primary Ink & CTA" },
    { token: "--ink-muted", name: "Cool Silver", hex: "#98989D", role: "Secondary Copy" },
    { token: "--ink-subtle", name: "Steel Gray", hex: "#636366", role: "Tertiary Labels" },
  ],
} as const;

export const CURRENCY_RATES = {
  NGN: { symbol: "₦", code: "NGN", rate: 1580, label: "Nigerian Naira" },
  USD: { symbol: "$", code: "USD", rate: 1, label: "US Dollar" },
  KES: { symbol: "KSh ", code: "KES", rate: 129, label: "Kenyan Shilling" },
  ARS: { symbol: "ARS ", code: "ARS", rate: 1185, label: "Argentine Peso" },
  BRL: { symbol: "R$", code: "BRL", rate: 5.85, label: "Brazilian Real" },
} as const;

export type CurrencyCode = keyof typeof CURRENCY_RATES;

export function formatLiveCurrency(
  usdAmount: number,
  currency: CurrencyCode,
  liveRates: Record<string, number> | null
): string {
  const meta = CURRENCY_RATES[currency];
  const rate = liveRates?.[currency] ?? meta.rate;
  const converted = usdAmount * rate;
  if (currency === "USD") {
    return `${meta.symbol}${converted.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `${meta.symbol}${Math.round(converted).toLocaleString("en-US")}`;
}

export function formatLocalCurrency(usdAmount: number, currency: CurrencyCode): string {
  return formatLiveCurrency(usdAmount, currency, null);
}
