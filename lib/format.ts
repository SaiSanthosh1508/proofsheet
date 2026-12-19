import type { Currency, ValueFormat } from "./types";

export const CURRENCY_SYMBOL: Record<Currency, string> = { GBP: "£", USD: "$", EUR: "€" };

function fixedNumber(n: number, maxFrac: number): string {
  const abs = Math.abs(n);
  const hasFraction = Math.abs(abs - Math.round(abs)) > 1e-9;
  return abs.toLocaleString("en-US", { minimumFractionDigits: hasFraction ? Math.min(maxFrac, 2) : 0, maximumFractionDigits: Math.min(maxFrac, 2) });
}

export function formatValue(value: number | string, format: ValueFormat, currency: Currency = "USD"): string {
  if (typeof value === "string" || format === "text") return String(value);
  if (!Number.isFinite(value)) return "—";
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (format === "currency") {
    if (abs >= 1_000_000_000) return `${sign}${CURRENCY_SYMBOL[currency]}${(abs / 1_000_000_000).toLocaleString("en-US", { maximumFractionDigits: 2 })}B`;
    return `${sign}${CURRENCY_SYMBOL[currency]}${fixedNumber(abs, 2)}`;
  }
  if (format === "percent") return `${sign}${fixedNumber(abs, 2)}%`;
  if (abs > 0 && abs < 0.01) return `${sign}${abs.toExponential(2)}`;
  return `${sign}${fixedNumber(abs, 2)}`;
}

export function formatAxis(value: number, format: ValueFormat, currency: Currency = "USD"): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const sym = format === "currency" ? CURRENCY_SYMBOL[currency] : "";
  const suffix = format === "percent" ? "%" : "";
  if (abs >= 1_000_000_000) return `${sign}${sym}${(abs / 1_000_000_000).toFixed(1)}B${suffix}`;
  if (abs >= 1_000_000) return `${sign}${sym}${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M${suffix}`;
  if (abs >= 1_000) return `${sign}${sym}${(abs / 1_000).toFixed(abs >= 100_000 ? 0 : 1)}k${suffix}`;
  return `${sign}${sym}${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })}${suffix}`;
}

export function formatCost(usd: number): string {
  if (!Number.isFinite(usdSafe(usd))) return "—";
  if (usd === 0) return "$0.00";
  if (usd < 0.01) return `$${usd.toFixed(5)}`;
  return `$${usd.toFixed(4)}`;
}

function usdSafe(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)}s`;
}

export function formatModelName(model: string): string {
  const m = model.replace(/^accounts\/fireworks\/(models|routers)\//, "");
  return m;
}

export function rowNumberLabel(row: number): string {
  return `Row ${row + 2}`;
}
