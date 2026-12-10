import type { Metadata, Viewport } from "next";
import Providers from "@/components/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Carteira em Meticais — Solana tokens in MZN",
  description: "Veja o valor dos seus tokens Solana em meticais (MZN), reais, dólares ou euros. Dados por CoinGecko.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1020" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-MZ">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
