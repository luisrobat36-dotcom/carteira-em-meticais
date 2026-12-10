import { getJson } from "./http";
import { getCgExchangeRates, getSolSimplePrice } from "./coingecko";
import type { FxRates } from "./types";

/**
 * Fiat rates (units per 1 USD).
 * BRL/EUR: CoinGecko /exchange_rates -> fallback ratio from /simple/price (SOL in brl/eur vs usd) -> open.er-api.com.
 * MZN: CoinGecko does not support MZN as a vs_currency, so: open.er-api.com (ExchangeRate-API, free, no key)
 *      -> env MZN_PER_USD_FALLBACK (default 63.9, the long-standing Banco de Moçambique rate).
 */
let memo: { exp: number; val: FxRates } | null = null;

async function openEr(): Promise<Record<string, number> | null> {
  try {
    const r = await getJson<{ result: string; rates: Record<string, number> }>("https://open.er-api.com/v6/latest/USD", {
      ttlMs: 6 * 60 * 60_000,
    });
    return r.result === "success" ? r.rates : null;
  } catch {
    return null;
  }
}

export async function getFx(): Promise<FxRates> {
  if (memo && memo.exp > Date.now()) return memo.val;
  const fallbackMzn = parseFloat(process.env.MZN_PER_USD_FALLBACK || "63.9") || 63.9;

  let BRL: number | undefined, EUR: number | undefined;
  let src = "CoinGecko /exchange_rates";
  try {
    const cg = await getCgExchangeRates();
    BRL = cg.BRL;
    EUR = cg.EUR;
  } catch {
    const sol = await getSolSimplePrice();
    if (sol?.usd && sol.brl && sol.eur) {
      BRL = sol.brl / sol.usd;
      EUR = sol.eur / sol.usd;
      src = "CoinGecko /simple/price (SOL cross-rate)";
    }
  }
  const er = await openEr();
  if (!BRL || !EUR) {
    BRL = er?.BRL ?? 5.4;
    EUR = er?.EUR ?? 0.92;
    src = er ? "open.er-api.com (fallback)" : "static fallback";
  }
  const MZN = er?.MZN ?? fallbackMzn;
  const val: FxRates = {
    USD: 1,
    BRL,
    EUR,
    MZN,
    sources: { BRL: src, EUR: src, MZN: er?.MZN ? "open.er-api.com (USD→MZN; MZN not on CoinGecko)" : "MZN_PER_USD_FALLBACK" },
    asOf: new Date().toISOString(),
  };
  memo = { exp: Date.now() + 30 * 60_000, val };
  return val;
}
