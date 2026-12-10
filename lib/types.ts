export type Fiat = "MZN" | "USD" | "BRL" | "EUR";
export const FIATS: Fiat[] = ["MZN", "USD", "BRL", "EUR"];

export type RiskCode =
  | "unpriced"
  | "low_liquidity"
  | "thin_liquidity"
  | "low_volume"
  | "volatile"
  | "cant_exit"
  | "stable";

export type RiskLevel = "high" | "medium" | "info";

export interface RiskFlag {
  code: RiskCode;
  level: RiskLevel;
}

export interface TokenMarket {
  mint: string;
  name?: string;
  symbol?: string;
  image?: string | null;
  priceUsd: number | null;
  change24h: number | null; // percent
  volume24hUsd: number | null;
  liquidityUsd: number | null; // total reserve in pools
  marketCapUsd: number | null;
  unavailable?: boolean; // price lookup failed (e.g. rate limit) — unknown, not 'no market'
}

export interface Holding extends TokenMarket {
  amount: number;
  decimals: number;
  valueUsd: number | null;
  value: number | null; // in selected fiat
  risks: RiskFlag[];
  program: "spl" | "token2022" | "native";
}

export interface FxRates {
  // fiat units per 1 USD
  USD: number;
  BRL: number;
  EUR: number;
  MZN: number;
  sources: { BRL: string; EUR: string; MZN: string };
  asOf: string;
}

export interface PortfolioResponse {
  address: string;
  currency: Fiat;
  fx: FxRates;
  totalUsd: number;
  total: number;
  totalChange24hPct: number | null;
  holdings: Holding[];
  hiddenNfts: number;
  hiddenDust: number;
  unpricedCount: number;
  unavailableCount: number; // prices that failed to load this time (rate limit)
  priceSource: string;
  pricesUnavailable: boolean;
  notChecked: number; // fungible tokens beyond the pricing cap
  asOf: string;
}

export interface QuoteResponse {
  mint: string;
  amount: number;
  market: TokenMarket;
  values: Record<Fiat, number | null>;
  risks: RiskFlag[];
  fx: FxRates;
  priceSource: string;
}
