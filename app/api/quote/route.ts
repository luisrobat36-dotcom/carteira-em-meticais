import { NextRequest, NextResponse } from "next/server";
import { isValidAddress } from "@/lib/solana";
import { getSolanaTokenMarkets, getSolSimplePrice, priceSourceLabel, WSOL } from "@/lib/coingecko";
import { getFx } from "@/lib/fx";
import { assessRisk } from "@/lib/risk";
import { FIATS, type Fiat, type QuoteResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let mint = (req.nextUrl.searchParams.get("mint") || "").trim();
  if (mint.toUpperCase() === "SOL") mint = WSOL;
  const amount = parseFloat(req.nextUrl.searchParams.get("amount") || "1");
  if (!isValidAddress(mint)) return NextResponse.json({ error: "invalid_mint" }, { status: 400 });
  if (!Number.isFinite(amount) || amount < 0) return NextResponse.json({ error: "invalid_amount" }, { status: 400 });
  try {
    const [markets, fx, sol] = await Promise.all([
      getSolanaTokenMarkets([mint]),
      getFx(),
      mint === WSOL ? getSolSimplePrice() : Promise.resolve(null),
    ]);
    const market = markets.get(mint)!;
    if (mint === WSOL) {
      market.name = "Solana";
      market.symbol = "SOL";
      if (sol?.usd) market.priceUsd = sol.usd;
      if (sol?.usd_24h_change !== undefined) market.change24h = sol.usd_24h_change;
    }
    const usd = market.priceUsd !== null ? market.priceUsd * amount : null;
    const values = Object.fromEntries(FIATS.map((f) => [f, usd !== null ? usd * fx[f] : null])) as Record<Fiat, number | null>;
    const body: QuoteResponse = {
      mint,
      amount,
      market,
      values,
      risks: assessRisk(market, usd, mint === WSOL),
      fx,
      priceSource: priceSourceLabel(),
    };
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: "upstream", message: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
