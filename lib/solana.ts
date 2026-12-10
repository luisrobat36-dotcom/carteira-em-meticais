import bs58 from "bs58";
import { getJson } from "./http";

export const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export function rpcUrl(): string {
  return process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
}

export function isValidAddress(a: string): boolean {
  // base58 that decodes to 32 bytes (same rule as web3.js PublicKey), without
  // importing web3.js on the server (its rpc-websockets/uuid ESM require crashes on Vercel).
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) return false;
  try {
    return bs58.decode(a).length === 32;
  } catch {
    return false;
  }
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const r = await getJson<{ result?: T; error?: { message: string } }>(rpcUrl(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    ttlMs: 20_000,
    timeoutMs: 20000,
  });
  if (r.error) throw new Error(`RPC ${method}: ${r.error.message}`);
  return r.result as T;
}

export async function getSolBalance(owner: string): Promise<number> {
  const r = await rpc<{ value: number }>("getBalance", [owner, { commitment: "confirmed" }]);
  return r.value / 1e9;
}

export interface RawTokenAccount {
  mint: string;
  amount: number;
  decimals: number;
  program: "spl" | "token2022";
}

interface ParsedAccounts {
  value: Array<{
    account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null; uiAmountString: string; decimals: number } } } } };
  }>;
}

/** All SPL + Token-2022 balances for an owner, aggregated by mint (jsonParsed). */
export async function getTokenBalances(owner: string): Promise<RawTokenAccount[]> {
  const progs: Array<[string, "spl" | "token2022"]> = [
    [TOKEN_PROGRAM, "spl"],
    [TOKEN_2022_PROGRAM, "token2022"],
  ];
  const results = await Promise.all(
    progs.map(([pid]) =>
      rpc<ParsedAccounts>("getTokenAccountsByOwner", [owner, { programId: pid }, { encoding: "jsonParsed", commitment: "confirmed" }])
    )
  );
  const byMint = new Map<string, RawTokenAccount>();
  results.forEach((res, i) => {
    for (const acc of res.value) {
      const info = acc.account.data.parsed.info;
      const amt = parseFloat(info.tokenAmount.uiAmountString ?? "0");
      if (!amt) continue;
      const prev = byMint.get(info.mint);
      if (prev) prev.amount += amt;
      else byMint.set(info.mint, { mint: info.mint, amount: amt, decimals: info.tokenAmount.decimals, program: progs[i][1] });
    }
  });
  return Array.from(byMint.values());
}
