"use client";
import { useEffect, useState } from "react";
import { FIATS, type Fiat } from "@/lib/types";
import { DICTS, type Lang } from "@/lib/i18n";
import WalletView from "./WalletView";
import Converter from "./Converter";

export default function App() {
  const [lang, setLang] = useState<Lang>("pt");
  const [currency, setCurrency] = useState<Fiat>("MZN");
  const [tab, setTab] = useState<"wallet" | "convert">("wallet");
  const t = DICTS[lang];

  useEffect(() => {
    const l = localStorage.getItem("lang") as Lang | null;
    const c = localStorage.getItem("currency") as Fiat | null;
    if (l === "pt" || l === "en") setLang(l);
    if (c && FIATS.includes(c)) setCurrency(c);
  }, []);
  useEffect(() => {
    localStorage.setItem("lang", lang);
    localStorage.setItem("currency", currency);
    document.documentElement.lang = lang === "pt" ? "pt-MZ" : "en";
  }, [lang, currency]);

  return (
    <main className="wrap">
      <header className="header">
        <div>
          <h1>🇲🇿 {t.appName}</h1>
          <p className="muted small">{t.tagline}</p>
        </div>
        <div className="controls">
          <select value={currency} onChange={(e) => setCurrency(e.target.value as Fiat)} aria-label="currency">
            {FIATS.map((f) => (<option key={f} value={f}>{f}</option>))}
          </select>
          <button className="btn ghost lang" onClick={() => setLang(lang === "pt" ? "en" : "pt")}>{lang === "pt" ? "EN" : "PT"}</button>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === "wallet" ? "on" : ""} onClick={() => setTab("wallet")}>{t.tabWallet}</button>
        <button className={tab === "convert" ? "on" : ""} onClick={() => setTab("convert")}>{t.tabConvert}</button>
      </nav>

      <div hidden={tab !== "wallet"}><WalletView lang={lang} currency={currency} /></div>
      <div hidden={tab !== "convert"}><Converter lang={lang} currency={currency} /></div>

      <footer className="footer">
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="cg">
          🦎 {t.dataBy}
        </a>
        <span className="muted tiny">Solana · GeckoTerminal · {t.disclaimer}</span>
      </footer>
    </main>
  );
}
