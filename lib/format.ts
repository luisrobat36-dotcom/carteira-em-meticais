import type { Fiat } from "./types";

const LOCALE: Record<Fiat, string> = { MZN: "pt-MZ", USD: "en-US", BRL: "pt-BR", EUR: "pt-PT" };

export function fmtMoney(v: number | null | undefined, cur: Fiat, lang: "pt" | "en" = "pt"): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  const abs = Math.abs(v);
  const digits = abs === 0 ? 2 : abs < 0.01 ? 6 : abs < 1 ? 4 : 2;
  const loc = lang === "en" ? "en-US" : LOCALE[cur];
  try {
    const s = new Intl.NumberFormat(loc, { style: "currency", currency: cur, minimumFractionDigits: 2, maximumFractionDigits: digits }).format(v);
    return cur === "MZN" ? s.replace("MTn", "MT") : s;
  } catch {
    return `${v.toFixed(digits)} ${cur}`;
  }
}

export function fmtNum(v: number, lang: "pt" | "en" = "pt"): string {
  const abs = Math.abs(v);
  const max = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
  return new Intl.NumberFormat(lang === "en" ? "en-US" : "pt-PT", { maximumFractionDigits: max }).format(v);
}

export function fmtCompactUsd(v: number | null, lang: "pt" | "en" = "pt"): string {
  if (v === null) return "—";
  return new Intl.NumberFormat(lang === "en" ? "en-US" : "pt-PT", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(v);
}

export function fmtPct(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
}

export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
