"use client";
import type { RiskFlag } from "@/lib/types";
import { RISK_TEXT, type Lang } from "@/lib/i18n";

export default function RiskBadges({ risks, lang, verbose = false }: { risks: RiskFlag[]; lang: Lang; verbose?: boolean }) {
  if (!risks.length) return null;
  return (
    <div className="badges">
      {risks.map((r) => {
        const t = RISK_TEXT[lang][r.code];
        return (
          <span key={r.code} className={`badge badge-${r.level}`} title={t.help}>
            {r.level === "high" ? "⚠ " : r.level === "medium" ? "! " : ""}
            {t.label}
            {verbose && <span className="badge-help"> — {t.help}</span>}
          </span>
        );
      })}
    </div>
  );
}
