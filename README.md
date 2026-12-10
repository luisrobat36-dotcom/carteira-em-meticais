# 💰 Carteira em Meticais

**See what your Solana tokens are worth in Mozambican meticais (MZN), plus USD, BRL and EUR, with plain-language warnings about tokens you might not be able to sell.**

Built for the **"Long Tail" Consumer track: Superteam × CoinGecko (Solana)**. The interface is in Portuguese first (Mozambique/Brazil/Portugal), with English available.

**Live demo:** https://carteira-em-meticais.vercel.app · API: https://carteira-em-meticais.vercel.app/api/portfolio?address=vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg&currency=MZN

---

## Why

In Mozambique people think in meticais, not dollars. Wallets show balances in USD at best, and long-tail tokens (airdrops, memecoins) often show a "value" that cannot be realised because nobody is trading them. Carteira em Meticais answers two questions: **how much is my wallet worth in MZN, and which of these tokens are risky to hold?**

## Features

- **Wallet tab:** connect a wallet (Phantom, Solflare, Backpack… via Solana Wallet Adapter) or paste any Solana address. The app is **read-only**: it never asks for a signature and never moves funds.
  - Total value in **MZN / USD / BRL / EUR**, with a value-weighted 24h change
  - Every SOL, SPL and Token-2022 balance, priced with CoinGecko on-chain data
  - **Risk badges** per token: no market price (likely spam or dead), low liquidity (< $10K), thin liquidity (< $100K), low 24h volume (< $1K), volatile (> 25% in 24h), **can't exit** (position > 10% of all pool liquidity), stablecoin
  - NFTs (0 decimals) and dust are hidden and counted. Large wallets are capped at 120 priced tokens per request so they stay within public-API limits.
  - **"Try with a sample wallet"** button: loads `vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg`, the public example address from the Solana docs. It is small (a little SOL, USDC and four long-tail tokens), so every type of badge appears in one screen.
- **"Quanto vale?" tab:** search any Solana token by name, symbol or mint and type an amount to see its value in all four currencies, with the same risk badges.
- Shows the exchange rate it used and where that rate came from.
- Degrades gracefully: if prices are rate-limited, balances still show and a clear "prices temporarily unavailable" message appears.
- "Dados por CoinGecko" attribution on every screen.

## JSON API

| Route | Example |
|---|---|
| `GET /api/portfolio?address=<wallet>&currency=MZN\|USD\|BRL\|EUR` | Holdings, values, risks, total, FX used |
| `GET /api/quote?mint=<mint\|SOL>&amount=<n>` | Value of an amount in all four currencies + risks |
| `GET /api/search?q=<name or symbol>` | Up to 8 Solana tokens with logo and liquidity |

---

## Setup

Requirements: Node.js ≥ 18.18 (tested on Node 22).

```bash
cd consumer
npm install
cp .env.example .env.local     # optional: works with no keys at all
npm run dev                    # http://localhost:3000
```

Production build and smoke test:

```bash
npm run build && npm start
BASE_URL=http://localhost:3000 npm run smoke   # checks /api/portfolio, /api/quote, /api/search
```

### Environment variables (`.env.example`)

| Var | Required | Purpose |
|---|---|---|
| `COINGECKO_API_KEY` | no | CoinGecko **Pro** key → `https://pro-api.coingecko.com/api/v3` (+ `/onchain`), header `x-cg-pro-api-key`. Server-side only. |
| `COINGECKO_DEMO_API_KEY` | no | CoinGecko **Demo** key, used only if there is no Pro key → `https://api.coingecko.com/api/v3`, header `x-cg-demo-api-key` |
| `SOLANA_RPC_URL` | no | Server RPC for `getBalance` / `getTokenAccountsByOwner`. Default public mainnet-beta (rate-limited). |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | no | RPC used by the browser wallet adapter (read-only) |
| `MZN_PER_USD_FALLBACK` | no | Fixed MZN per USD if the FX source is down (default `63.9`) |

With **no keys**, on-chain prices come from the public **GeckoTerminal API** (`https://api.geckoterminal.com/api/v2`, CoinGecko's on-chain DEX data), and SOL price and exchange rates come from CoinGecko's keyless public endpoints.

### Deploy to Vercel

1. Push the `consumer/` folder to GitHub (or run `vercel` from inside it).
2. Import it in Vercel. Next.js is auto-detected, so no build settings are needed.
3. Optionally add `COINGECKO_API_KEY` (recommended for rate limits) and `SOLANA_RPC_URL` (e.g. Helius).

---

## How Coingecko API is used

| Endpoint | Used for |
|---|---|
| `GET {onchain}/simple/networks/solana/token_price/{mints}?include_market_cap&include_24hr_vol&include_24hr_price_change&include_total_reserve_in_usd` | Batch price, 24h change, volume, liquidity and market cap for every token in the wallet (30 mints per call, or 50 with Pro) |
| `GET {onchain}/networks/solana/tokens/multi/{mints}` | Name, symbol and logo, plus price fallback |
| `GET {onchain}/search/pools?query=<q>&network=solana` | Token search in the "Quanto vale?" tab |
| `GET /simple/price?ids=solana&vs_currencies=usd,brl,eur&include_24hr_change=true` | Native SOL price, and a BRL/EUR cross-rate fallback |
| `GET /exchange_rates` | USD→BRL and USD→EUR rates |

`{onchain}` is `pro-api.coingecko.com/api/v3/onchain` (Pro), `api.coingecko.com/api/v3/onchain` (Demo) or `api.geckoterminal.com/api/v2` (no key).

**MZN:** CoinGecko does not offer MZN as a `vs_currency`, so the app converts USD → MZN with open.er-api.com (free, no key) and falls back to a fixed rate. The source is shown in the UI.

Rate-limit handling: in-memory caching (prices 60 s, metadata 10 min, FX up to 6 h), batched mints, a pause between batches, and partial results instead of errors. Keys stay on the server and never reach the browser.

**Attribution:** "Dados por CoinGecko / Data by CoinGecko" with a link to coingecko.com is in the footer of every screen and in the page description.

## How Solana is used

- **Wallet connection** with `@solana/wallet-adapter-react` (Wallet Standard: Phantom, Solflare, Backpack…). Only the public key is read, and no transaction is ever built or signed.
- **Solana mainnet JSON-RPC** on the server:
  - `getBalance` → native SOL
  - `getTokenAccountsByOwner` (jsonParsed) for both the **SPL Token** and **Token-2022** programs → every token balance, merged by mint
- Address validation with `@solana/web3.js` `PublicKey`. Tokens are identified by mint and priced on the `solana` network.

---

## Tested (11 Dec 2026, no API keys)

- `npm run build`: passes (Next.js 15.5).
- `/api/portfolio?address=vines1…&currency=MZN` → 200 in about 1 s: 6 holdings (USDC, SOL, SMOG, SI, FATCAT, one unpriced token) with the expected badges, total about 8,267 MZN at 63.85 MZN/USD.
- `/api/quote?mint=SOL&amount=1` → 200 (value in MZN/USD/BRL/EUR).
- `/api/search?q=bonk` → 200 (real BONK first). The first try returned 502 because the shared public GeckoTerminal limit had just been used by other tests. It passed after about 45 s, which is exactly the case the "try again in a minute" message covers.

## Project structure

```
app/page.tsx, components/App.tsx     shell, language switch, tabs
components/WalletView.tsx           wallet tab (connect / paste / sample wallet)
components/Converter.tsx            "Quanto vale?" tab
components/RiskBadges.tsx           badges
app/api/{portfolio,quote,search}    JSON routes
lib/coingecko.ts                    CoinGecko / GeckoTerminal client
lib/solana.ts                       RPC reads
lib/fx.ts                           MZN/BRL/EUR rates
lib/risk.ts                         badge heuristics
lib/i18n.ts                         PT / EN strings
scripts/smoke.mjs                   API smoke test
```

## Limitations

- Without a key, the public GeckoTerminal API allows about 30 calls/min **shared by all users of a deployment**. Busy moments can briefly show "prices temporarily unavailable".
- Very large wallets: only the first 120 fungible tokens are priced per request, and the rest are counted as "not checked".
- MZN comes from a third-party FX API because CoinGecko does not list MZN.
- NFTs are hidden, not valued. Staked SOL and DeFi positions (LP tokens, lending) are not unwrapped.
- Risk badges are simple heuristics, not financial advice.

## License

MIT © 2026 Luis Sérgio Robate. Market data © CoinGecko.
