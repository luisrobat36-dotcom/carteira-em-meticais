"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import type { Fiat, PortfolioResponse } from "@/lib/types";
import { DICTS, type Lang } from "@/lib/i18n";
import { fmtCompactUsd, fmtMoney, fmtNum, fmtPct, short } from "@/lib/format";
import RiskBadges from "./RiskBadges";
import TokenIcon from "./TokenIcon";

const WalletMultiButton = dynamic(async () => (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton, { ssr: false });

// Sample wallet for the demo button: the public example address used in the Solana docs.
// Small and readable (a little SOL, USDC and a few long-tail tokens that show the risk badges).
export const DEMO_WALLET = "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg";

export default function WalletView({ lang, currency }: { lang: Lang; currency: Fiat }) {
  const t = DICTS[lang];
  const { publicKey } = useWallet();
  const [input, setInput] = useState("");
  const [address, setAddress] = useState<string | null>(null);
  const [data, setData] = useState<PortfolioResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hideSmall, setHideSmall] = useState(true);
  const hide = hideSmall && !data?.pricesUnavailable;
  const [open, setOpen] = useState<string | null>(null);

  // read ?address= from URL on first load (shareable links)
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("address");
    if (a) {
      setInput(a);
      setAddress(a);
    }
  }, []);

  useEffect(() => {
    if (publicKey) {
      const a = publicKey.toBase58();
      setInput(a);
      setAddress(a);
    }
  }, [publicKey]);

  const load = useCallback(
    async (addr: string, cur: Fiat) => {
      setLoading(true);
      setError(null);
      try {
        const r = await fetch(`/api/portfolio?address=${encodeURIComponent(addr)}&currency=${cur}`);
        const j = await r.json();
        if (!r.ok) {
          setError(j.error === "invalid_address" ? t.invalidAddress : t.errorGeneric);
          setData(null);
        } else setData(j);
      } catch {
        setError(t.errorGeneric);
      } finally {
        setLoading(false);
      }
    },
    [t]
  );

  useEffect(() => {
    if (address) {
      load(address, currency);
      const u = new URL(window.location.href);
      u.searchParams.set("address", address);
      window.history.replaceState(null, "", u.toString());
    }
  }, [address, currency, load]);

  const rows = useMemo(() => {
    if (!data) return [];
    return hide ? data.holdings.filter((h) => h.valueUsd !== null && h.valueUsd >= 0.01) : data.holdings;
  }, [data, hide]);
  const highRisk = data ? data.holdings.filter((h) => h.risks.some((r) => r.level === "high")).length : 0;

  return (
    <section>
      <div className="card connect">
        <WalletMultiButton>{publicKey ? undefined : t.connect}</WalletMultiButton>
        <p className="muted small">{t.orPaste}</p>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) setAddress(input.trim());
          }}
        >
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.addressPh} spellCheck={false} autoCapitalize="off" />
          <button type="submit" className="btn">{t.view}</button>
        </form>
        <button className="link" onClick={() => { setInput(DEMO_WALLET); setAddress(DEMO_WALLET); }}>{t.demo}</button>
        <p className="muted tiny">🔒 {t.readOnly}</p>
      </div>

      {loading && <div className="card center muted">{t.loading}</div>}
      {error && <div className="card error">{error}</div>}

      {data && !loading && (
        <>
          <div className="card total">
            <div className="muted small">{t.total} · {short(data.address)}</div>
            <div className="big">{fmtMoney(data.total, data.currency, lang)}</div>
            <div className="row-between">
              <span className={data.totalChange24hPct === null ? "muted" : data.totalChange24hPct >= 0 ? "up" : "down"}>
                {t.change24h}: {fmtPct(data.totalChange24hPct)}
              </span>
              {data.currency !== "USD" && <span className="muted small">≈ {fmtMoney(data.totalUsd, "USD", lang)}</span>}
            </div>
            <div className="actions">
              <button className="btn ghost" onClick={() => address && load(address, currency)}>↻ {t.refresh}</button>
              <button
                className="btn ghost"
                onClick={async () => {
                  const url = window.location.href;
                  if (navigator.share) navigator.share({ title: t.appName, url }).catch(() => {});
                  else await navigator.clipboard.writeText(url);
                }}
              >↗ {t.share}</button>
            </div>
          </div>

          {data.pricesUnavailable && <div className="card warn">{t.pricesDown}</div>}
          {highRisk > 0 && (
            <div className="card warn">⚠ {t.riskSummary(highRisk)} — <span className="small">{t.disclaimer}</span></div>
          )}

          <div className="row-between list-head">
            <h2>{t.tokens} ({rows.length})</h2>
            <label className="small toggle">
              <input type="checkbox" checked={hideSmall} onChange={(e) => setHideSmall(e.target.checked)} /> {t.hideSmall}
            </label>
          </div>

          {rows.length === 0 && <div className="card muted center">{t.noTokens}</div>}
          <ul className="tokens">
            {rows.map((h) => (
              <li key={h.mint + h.program} className="card token" onClick={() => setOpen(open === h.mint + h.program ? null : h.mint + h.program)}>
                <div className="token-main">
                  <TokenIcon src={h.image} symbol={h.symbol} />
                  <div className="token-name">
                    <strong>{h.symbol || short(h.mint)}</strong>
                    <span className="muted small">{fmtNum(h.amount, lang)} · {h.name || short(h.mint)}</span>
                  </div>
                  <div className="token-val">
                    <strong>{fmtMoney(h.value, data.currency, lang)}</strong>
                    <span className={h.change24h === null ? "muted small" : h.change24h >= 0 ? "up small" : "down small"}>{fmtPct(h.change24h)}</span>
                  </div>
                </div>
                <RiskBadges risks={h.risks} lang={lang} verbose={open === h.mint + h.program} />
                {open === h.mint + h.program && (
                  <div className="details small">
                    <div>{t.price}: {fmtMoney(h.priceUsd !== null ? h.priceUsd * data.fx[data.currency] : null, data.currency, lang)} {t.perUnit}</div>
                    <div>{t.liquidity}: {fmtCompactUsd(h.liquidityUsd, lang)} · {t.volume}: {fmtCompactUsd(h.volume24hUsd, lang)}</div>
                    <div className="mono">{h.mint}</div>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="muted tiny center">
            {data.hiddenNfts > 0 && <>{t.nftsHidden(data.hiddenNfts)} · </>}
            {data.unpricedCount > 0 && <>{t.unpriced(data.unpricedCount)} · </>}
            {data.notChecked > 0 && <>{t.notChecked(data.notChecked)} · </>}
            {!data.pricesUnavailable && data.unavailableCount > 0 && <>{t.unavailable(data.unavailableCount)} · </>}
            {t.rate}: 1 USD = {fmtNum(data.fx[data.currency], lang)} {data.currency}
          </p>
        </>
      )}
    </section>
  );
}
