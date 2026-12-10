import { NextRequest, NextResponse } from "next/server";
import { searchSolanaTokens, getSolanaTokenMarkets } from "@/lib/coingecko";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2) return NextResponse.json({ results: [] });
  try {
    const hits = await searchSolanaTokens(q);
    const markets = await getSolanaTokenMarkets(hits.map((h) => h.mint));
    const results = hits.map((h) => {
      const m = markets.get(h.mint);
      return { mint: h.mint, name: m?.name ?? h.pool, symbol: m?.symbol ?? "", image: m?.image ?? null, liquidityUsd: m?.liquidityUsd ?? h.reserveUsd };
    });
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json({ error: "upstream", message: e instanceof Error ? e.message : String(e), results: [] }, { status: 502 });
  }
}
