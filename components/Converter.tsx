"use client";
import { useEffect, useState } from "react";
import { FIATS, type Fiat, type QuoteResponse } from "@/lib/types";
import { DICTS, type Lang } from "@/lib/i18n";
import { fmtCompactUsd, fmtMoney, fmtNum, fmtPct } from "@/lib/format";
import RiskBadges from "./RiskBadges";
import TokenIcon from "./TokenIcon";

const POPULAR: Array<{ symbol: string; mint: string }> = [
  { symbol: "SOL", mint: "So11111111111111111111111111111111111111112" },
  { symbol: "USDC", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
  { symbol: "JUP", mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
  { symbol: "BONK", mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" },
  { symbol: "WIF", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" },
  { symbol: "PYTH", mint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3" },
  { symbol: "JTO", mint: "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL" },
  { symbol: "RAY", mint: "4k3Dyjzvzp8eMZWUXbBCjEvwSbkkk5Gm6zN3xnbqxkSb" },
];
const isMint = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

type Hit = { mint: string; name: string; symbol: string; image: string | null; liquidityUsd: number | null };

export default function Converter({ lang, currency }: { lang: Lang; currency: Fiat }) {
  const t = DICTS[lang];
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const [mint, setMint] = useState(POPULAR[0].mint);
  const [amount, setAmount] = useState("1");
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // debounced search by name/symbol
  useEffect(() => {
    const s = q.trim();
    if (s.length < 2 || isMint(s)) {
      setHits([]);
      if (isMint(s)) setMint(s);
      return;
    }
    const id = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(s)}`);
        const j = await r.json();
        setHits(j.results ?? []);
      } catch {
        setHits([]);
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    const amt = parseFloat(amount.replace(",", "."));
    if (!mint || !Number.isFinite(amt)) return;
    const id = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const r = await fetch(`/api/quote?mint=${mint}&amount=${amt}`);
        const j = await r.json();
        if (!r.ok) {
          setError(j.error === "invalid_mint" ? t.invalidAddress : t.errorGeneric);
          setQuote(null);
        } else setQuote(j);
      } catch {
        setError(t.errorGeneric);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [mint, amount, t]);

  const m = quote?.market;
  const others = FIATS.filter((f) => f !== currency);

  return (
    <section>
      <div className="card">
        <h2>{t.convertTitle}</h2>
        <p className="muted small">{t.convertHint}</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPh} spellCheck={false} autoCapitalize="off" />
        {searching && <p className="muted small">{t.loading}</p>}
        {hits.length > 0 && (
          <ul className="hits">
            {hits.map((h) => (
              <li key={h.mint}>
                <button className="hit" onClick={() => { setMint(h.mint); setHits([]); setQ(h.symbol || h.name); }}>
                  <TokenIcon src={h.image} symbol={h.symbol} />
                  <span><strong>{h.symbol}</strong> <span className="muted small">{h.name}</span></span>
                  <span className="muted tiny">{t.liquidity} {fmtCompactUsd(h.liquidityUsd, lang)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!searching && q.trim().length >= 2 && !isMint(q.trim()) && hits.length === 0 && <p className="muted small">{t.noResults}</p>}
        <div className="chips">
          <span className="muted small">{t.popular}:</span>
          {POPULAR.map((p) => (
            <button key={p.mint} className={`chip ${mint === p.mint ? "on" : ""}`} onClick={() => { setMint(p.mint); setQ(""); }}>{p.symbol}</button>
          ))}
        </div>
        <label className="small muted">{t.amountPh}</label>
        <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>

      {error && <div className="card error">{error}</div>}
      {quote && m && (
        <div className={`card total ${loading ? "dim" : ""}`}>
          <div className="row">
            <TokenIcon src={m.image} symbol={m.symbol} />
            <div className="muted small">{t.result(fmtNum(quote.amount, lang), m.symbol || "")}</div>
          </div>
          <div className="big">{fmtMoney(quote.values[currency], currency, lang)}</div>
          <div className={m.change24h === null ? "muted" : m.change24h >= 0 ? "up" : "down"}>{t.change24h}: {fmtPct(m.change24h)}</div>
          <div className="grid3">
            {others.map((f) => (
              <div key={f}><span className="muted tiny">{f}</span><br />{fmtMoney(quote.values[f], f, lang)}</div>
            ))}
          </div>
          <RiskBadges risks={quote.risks} lang={lang} verbose />
          <div className="details small muted">
            <div>{t.liquidity}: {fmtCompactUsd(m.liquidityUsd, lang)} · {t.volume}: {fmtCompactUsd(m.volume24hUsd, lang)}</div>
            <div>{t.rate}: 1 USD = {fmtNum(quote.fx[currency], lang)} {currency}</div>
            <div className="mono">{m.name} · {quote.mint}</div>
          </div>
        </div>
      )}
    </section>
  );
}
