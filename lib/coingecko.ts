import { getJson, chunk } from "./http";
import type { TokenMarket } from "./types";

/**
 * CoinGecko access layer.
 * - COINGECKO_API_KEY  -> Pro API  (pro-api.coingecko.com/api/v3, header x-cg-pro-api-key)
 * - COINGECKO_DEMO_API_KEY -> Demo API (api.coingecko.com/api/v3, header x-cg-demo-api-key)
 * - neither -> public GeckoTerminal API (api.geckoterminal.com/api/v2), CoinGecko's on-chain DEX data, no key.
 * On-chain endpoints are identical except that CoinGecko prefixes them with /onchain.
 */
export const WSOL = "So11111111111111111111111111111111111111112";

type Mode = "pro" | "demo" | "public";

function mode(): Mode {
  if (process.env.COINGECKO_API_KEY) return "pro";
  if (process.env.COINGECKO_DEMO_API_KEY) return "demo";
  return "public";
}

export function priceSourceLabel(): string {
  const m = mode();
  return m === "pro" ? "CoinGecko Pro API" : m === "demo" ? "CoinGecko Demo API" : "GeckoTerminal public API (CoinGecko)";
}

function cgHeaders(): Record<string, string> {
  const m = mode();
  if (m === "pro") return { "x-cg-pro-api-key": process.env.COINGECKO_API_KEY! };
  if (m === "demo") return { "x-cg-demo-api-key": process.env.COINGECKO_DEMO_API_KEY! };
  return {};
}

/** Base for the classic (non on-chain) CoinGecko API: /simple/price, /exchange_rates */
function cgBase(): string {
  return mode() === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
}

/** Base for on-chain (GeckoTerminal) endpoints */
function onchainBase(): string {
  const m = mode();
  if (m === "pro") return "https://pro-api.coingecko.com/api/v3/onchain";
  if (m === "demo") return "https://api.coingecko.com/api/v3/onchain";
  return "https://api.geckoterminal.com/api/v2";
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

interface SimpleTokenPriceResp {
  data?: {
    attributes?: {
      token_prices?: Record<string, string | null>;
      market_cap_usd?: Record<string, string | null>;
      h24_volume_usd?: Record<string, string | null>;
      h24_price_change_percentage?: Record<string, string | null>;
      total_reserve_in_usd?: Record<string, string | null>;
    };
  };
}

interface TokensMultiResp {
  data?: Array<{
    attributes: {
      address: string;
      name?: string;
      symbol?: string;
      image_url?: string | null;
      price_usd?: string | null;
      total_reserve_in_usd?: string | null;
      volume_usd?: { h24?: string | null };
      market_cap_usd?: string | null;
      fdv_usd?: string | null;
    };
  }>;
}

/** Look up a key case-insensitively (APIs sometimes lowercase addresses). */
function pick(map: Record<string, string | null> | undefined, mint: string) {
  if (!map) return undefined;
  if (mint in map) return map[mint];
  const lower = mint.toLowerCase();
  for (const k of Object.keys(map)) if (k.toLowerCase() === lower) return map[k];
  return undefined;
}

/**
 * Prices + 24h change + liquidity + volume + metadata for a list of Solana mints.
 * Endpoint 1: GET {onchain}/simple/networks/solana/token_price/{mints}  (price, 24h %, reserve, vol, mcap)
 * Endpoint 2: GET {onchain}/networks/solana/tokens/multi/{mints}        (name, symbol, logo)
 */
export async function getSolanaTokenMarkets(mints: string[]): Promise<Map<string, TokenMarket>> {
  const out = new Map<string, TokenMarket>();
  const uniq = Array.from(new Set(mints));
  for (const m of uniq)
    out.set(m, { mint: m, priceUsd: null, change24h: null, volume24hUsd: null, liquidityUsd: null, marketCapUsd: null });
  const size = mode() === "pro" ? 50 : 30;
  const base = onchainBase();
  const headers = cgHeaders();

  let failures = 0;
  const groups = chunk(uniq, size);
  for (const [gi, group] of groups.entries()) {
    if (gi > 0) await new Promise((r) => setTimeout(r, 250)); // be gentle with public rate limits
    const ids = group.join(",");
    const [priceRes, metaRes] = await Promise.allSettled([
      getJson<SimpleTokenPriceResp>(
        `${base}/simple/networks/solana/token_price/${ids}?include_market_cap=true&include_24hr_vol=true&include_24hr_price_change=true&include_total_reserve_in_usd=true`,
        { headers, ttlMs: 60_000 }
      ),
      getJson<TokensMultiResp>(`${base}/networks/solana/tokens/multi/${ids}`, { headers, ttlMs: 10 * 60_000 }),
    ]);
    if (priceRes.status === "fulfilled") {
      const a = priceRes.value.data?.attributes;
      for (const m of group) {
        const t = out.get(m)!;
        t.priceUsd = num(pick(a?.token_prices, m));
        t.change24h = num(pick(a?.h24_price_change_percentage, m));
        t.volume24hUsd = num(pick(a?.h24_volume_usd, m));
        t.liquidityUsd = num(pick(a?.total_reserve_in_usd, m));
        t.marketCapUsd = num(pick(a?.market_cap_usd, m));
      }
    } else {
      console.warn("[coingecko] token_price failed:", priceRes.reason);
    }
    if (metaRes.status === "fulfilled") {
      for (const d of metaRes.value.data ?? []) {
        const at = d.attributes;
        const key = group.find((g) => g.toLowerCase() === at.address.toLowerCase()) ?? at.address;
        const t = out.get(key);
        if (!t) continue;
        t.name = at.name;
        t.symbol = at.symbol;
        t.image = at.image_url && at.image_url !== "missing.png" ? at.image_url : null;
        if (t.priceUsd === null) t.priceUsd = num(at.price_usd);
        if (t.liquidityUsd === null) t.liquidityUsd = num(at.total_reserve_in_usd);
        if (t.volume24hUsd === null) t.volume24hUsd = num(at.volume_usd?.h24);
        if (t.marketCapUsd === null) t.marketCapUsd = num(at.market_cap_usd) ?? num(at.fdv_usd);
      }
    } else {
      console.warn("[coingecko] tokens/multi failed:", metaRes.reason);
    }
    if (priceRes.status === "rejected" && metaRes.status === "rejected") {
      failures++;
      for (const m of group) out.get(m)!.unavailable = true;
    } else if (priceRes.status === "rejected") {
      for (const m of group) if (out.get(m)!.priceUsd === null) out.get(m)!.unavailable = true;
    }
  }
  if (groups.length > 0 && failures === groups.length) {
    throw new Error("Price provider unavailable (rate limit?). Try again in a minute.");
  }
  return out;
}

/** CoinGecko /simple/price for SOL in USD/BRL/EUR (+24h change). Used for native SOL and as an FX cross-check. */
export async function getSolSimplePrice(): Promise<{ usd: number; brl?: number; eur?: number; usd_24h_change?: number } | null> {
  try {
    const r = await getJson<{ solana?: { usd: number; brl?: number; eur?: number; usd_24h_change?: number } }>(
      `${cgBase()}/simple/price?ids=solana&vs_currencies=usd,brl,eur&include_24hr_change=true`,
      { headers: cgHeaders(), ttlMs: 60_000 }
    );
    return r.solana ?? null;
  } catch (e) {
    console.warn("[coingecko] simple/price failed:", e);
    return null;
  }
}

/** CoinGecko /exchange_rates (BTC-denominated). Returns fiat-per-USD for the requested codes it supports. */
export async function getCgExchangeRates(): Promise<Partial<Record<string, number>>> {
  const r = await getJson<{ rates: Record<string, { value: number }> }>(`${cgBase()}/exchange_rates`, {
    headers: cgHeaders(),
    ttlMs: 60 * 60_000,
  });
  const usd = r.rates?.usd?.value;
  if (!usd) throw new Error("exchange_rates missing usd");
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(r.rates)) out[k.toUpperCase()] = v.value / usd;
  return out;
}

interface SearchPoolsResp {
  data?: Array<{ attributes: { name: string; reserve_in_usd?: string }; relationships: { base_token: { data: { id: string } } } }>;
}

/** Search Solana tokens by name/symbol via the on-chain pools search. Returns unique base-token mints. */
export async function searchSolanaTokens(q: string): Promise<Array<{ mint: string; pool: string; reserveUsd: number | null }>> {
  const r = await getJson<SearchPoolsResp>(
    `${onchainBase()}/search/pools?query=${encodeURIComponent(q)}&network=solana`,
    { headers: cgHeaders(), ttlMs: 5 * 60_000 }
  );
  const seen = new Set<string>();
  const out: Array<{ mint: string; pool: string; reserveUsd: number | null }> = [];
  for (const p of r.data ?? []) {
    const id = p.relationships?.base_token?.data?.id ?? "";
    const mint = id.startsWith("solana_") ? id.slice(7) : id;
    if (!mint || seen.has(mint)) continue;
    seen.add(mint);
    out.push({ mint, pool: p.attributes.name, reserveUsd: num(p.attributes.reserve_in_usd) });
    if (out.length >= 8) break;
  }
  return out;
}
