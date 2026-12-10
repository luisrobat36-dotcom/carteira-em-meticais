import type { RiskFlag, TokenMarket } from "./types";

export const STABLES = new Set([
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", // PYUSD
  "USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA", // USDS
]);

/**
 * Simple, explainable heuristics (not financial advice):
 * - unpriced: no DEX price found -> likely spam/airdrop or dead token
 * - low_liquidity: < $10k in pools  | thin_liquidity: < $100k
 * - low_volume: < $1k traded in 24h
 * - volatile: |24h change| > 25%
 * - cant_exit: position worth > 10% of all pool liquidity -> selling would move the price a lot
 */
export function assessRisk(m: TokenMarket, positionUsd: number | null, isNative = false): RiskFlag[] {
  const flags: RiskFlag[] = [];
  if (isNative || m.unavailable) return flags;
  if (STABLES.has(m.mint)) flags.push({ code: "stable", level: "info" });
  if (m.priceUsd === null) {
    flags.push({ code: "unpriced", level: "high" });
    return flags;
  }
  if (m.liquidityUsd !== null) {
    if (m.liquidityUsd < 10_000) flags.push({ code: "low_liquidity", level: "high" });
    else if (m.liquidityUsd < 100_000) flags.push({ code: "thin_liquidity", level: "medium" });
    if (positionUsd !== null && positionUsd > 50 && positionUsd > 0.1 * m.liquidityUsd)
      flags.push({ code: "cant_exit", level: "high" });
  }
  if (m.volume24hUsd !== null && m.volume24hUsd < 1_000) flags.push({ code: "low_volume", level: "medium" });
  if (m.change24h !== null && Math.abs(m.change24h) > 25 && !STABLES.has(m.mint))
    flags.push({ code: "volatile", level: "medium" });
  return flags;
}
