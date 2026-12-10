import { NextRequest, NextResponse } from "next/server";
import { getSolBalance, getTokenBalances, isValidAddress } from "@/lib/solana";
import { getSolanaTokenMarkets, getSolSimplePrice, priceSourceLabel, WSOL } from "@/lib/coingecko";
import { getFx } from "@/lib/fx";
import { assessRisk } from "@/lib/risk";
import { FIATS, type Fiat, type Holding, type PortfolioResponse, type TokenMarket } from "@/lib/types";

export const dynamic = "force-dynamic";
const MAX_PRICED = 120; // mints priced per request (public API friendly)
const MAX_ROWS = 300; // rows returned to the client

export async function GET(req: NextRequest) {
  const address = (req.nextUrl.searchParams.get("address") || "").trim();
  const cur = (req.nextUrl.searchParams.get("currency") || "MZN").toUpperCase() as Fiat;
  const currency: Fiat = FIATS.includes(cur) ? cur : "MZN";
  if (!isValidAddress(address)) return NextResponse.json({ error: "invalid_address" }, { status: 400 });

  try {
    const [sol, tokens, fx] = await Promise.all([getSolBalance(address), getTokenBalances(address), getFx()]);

    const nfts = tokens.filter((t) => t.decimals === 0);
    const fungibles = tokens.filter((t) => t.decimals > 0);
    const toPrice = [WSOL, ...fungibles.map((t) => t.mint)].slice(0, MAX_PRICED);
    const priced = new Set(toPrice);
    let pricesUnavailable = false;
    const [markets, solSimple] = await Promise.all([
      getSolanaTokenMarkets(toPrice).catch((e) => {
        // Degrade gracefully: still show balances, flag prices as temporarily unavailable.
        console.warn("[portfolio] prices unavailable:", e);
        pricesUnavailable = true;
        return new Map<string, TokenMarket>();
      }),
      sol > 0 ? getSolSimplePrice() : Promise.resolve(null),
    ]);
    const empty = (mint: string): TokenMarket => ({ mint, priceUsd: null, change24h: null, volume24hUsd: null, liquidityUsd: null, marketCapUsd: null });
    const rate = fx[currency];

    const holdings: Holding[] = [];
    if (sol > 0) {
      const m = { ...(markets.get(WSOL) ?? empty(WSOL)), name: "Solana", symbol: "SOL" };
      if (solSimple?.usd) m.priceUsd = solSimple.usd;
      if (solSimple?.usd_24h_change !== undefined) m.change24h = solSimple.usd_24h_change;
      const valueUsd = m.priceUsd !== null ? sol * m.priceUsd : null;
      holdings.push({ ...m, amount: sol, decimals: 9, valueUsd, value: valueUsd !== null ? valueUsd * rate : null, risks: [], program: "native" });
    }
    for (const t of fungibles) {
      const m = markets.get(t.mint) ?? { ...empty(t.mint), unavailable: !priced.has(t.mint) ? undefined : true };
      const valueUsd = m.priceUsd !== null ? t.amount * m.priceUsd : null;
      const name = t.mint === WSOL ? "Wrapped SOL" : m.name;
      holdings.push({
        ...m,
        name,
        amount: t.amount,
        decimals: t.decimals,
        valueUsd,
        value: valueUsd !== null ? valueUsd * rate : null,
        risks: pricesUnavailable ? [] : assessRisk(m, valueUsd),
        program: t.program,
      });
    }
    holdings.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));
    const notChecked = fungibles.filter((f) => !priced.has(f.mint)).length;

    const totalUsd = holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0);
    // value-weighted 24h change of the priced portfolio
    let prevUsd = 0;
    let hasChange = false;
    for (const h of holdings) {
      if (h.valueUsd === null) continue;
      if (h.change24h !== null) {
        prevUsd += h.valueUsd / (1 + h.change24h / 100);
        hasChange = true;
      } else prevUsd += h.valueUsd;
    }
    const body: PortfolioResponse = {
      address,
      currency,
      fx,
      totalUsd,
      total: totalUsd * rate,
      totalChange24hPct: hasChange && prevUsd > 0 ? (totalUsd / prevUsd - 1) * 100 : null,
      holdings: holdings.slice(0, MAX_ROWS),
      notChecked,
      hiddenNfts: nfts.length,
      hiddenDust: holdings.filter((h) => h.valueUsd !== null && h.valueUsd < 0.01).length,
      unpricedCount: holdings.filter((h) => h.priceUsd === null && !h.unavailable).length - notChecked,
      unavailableCount: holdings.filter((h) => h.unavailable).length,
      priceSource: priceSourceLabel(),
      pricesUnavailable,
      asOf: new Date().toISOString(),
    };
    return NextResponse.json(body, { headers: { "cache-control": "s-maxage=30, stale-while-revalidate=60" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: "upstream", message: msg }, { status: 502 });
  }
}
