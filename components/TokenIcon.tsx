"use client";
import { useState } from "react";

export default function TokenIcon({ src, symbol }: { src?: string | null; symbol?: string }) {
  const [err, setErr] = useState(false);
  if (src && !err)
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="ticon" src={src} alt={symbol ?? ""} width={36} height={36} onError={() => setErr(true)} loading="lazy" />;
  return <div className="ticon ticon-fallback">{(symbol || "?").slice(0, 3).toUpperCase()}</div>;
}
