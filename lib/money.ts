import type { SplitType } from "./types";

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(cents: number): string {
  return brlFormatter.format(cents / 100);
}

/**
 * Parses a Brazilian or standard decimal currency string into integer cents.
 * Accepts formats like "150", "150,50", "1.250,90", "150.50", "R$ 42,00".
 */
export function parseBRLToCents(raw: string): number {
  const cleaned = raw.replace(/[R$\s]/g, "").trim();
  if (!cleaned) return NaN;

  // If contains comma, treat dots as thousand separators and comma as decimal separator
  let normalized: string;
  if (cleaned.includes(",")) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else {
    normalized = cleaned;
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return NaN;
  return Math.round(value * 100);
}

export function centsToInputString(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/**
 * Deterministic rounding rule for splits:
 * - split_50_50: Math.round(totalCents / 2)
 * - full_other: totalCents
 * - full_payer: 0 (100% paid and borne by the payer; does not affect debt balance)
 */
export function computeOwedCents(totalCents: number, splitType: SplitType): number {
  if (splitType === "full_payer") {
    return 0;
  }
  if (splitType === "full_other") {
    return totalCents;
  }
  return Math.round(totalCents / 2);
}
