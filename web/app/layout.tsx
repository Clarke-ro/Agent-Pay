import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Nav } from "./components/Nav";
import { Providers } from "./components/Providers";

export const metadata: Metadata = { title: "AgentPay · agent-ready sellers on Stellar", description: "WhatsApp sellers, payable by AI agents in USDC on Stellar, paid out to mobile money, with an on-chain credit record." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#08090a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-x-clip">
        <Providers>
          <Nav />
          <main className="mx-auto max-w-6xl px-5 py-10 sm:py-14 [&:has([data-landing])]:max-w-none [&:has([data-landing])]:p-0">{children}</main>
          <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-8 text-[13px] text-muted">
            <span>Runs on Stellar testnet. WhatsApp and MTN MoMo are simulated, so no real money moves.</span>
            <span className="font-semibold text-ink [font-stretch:125%]">AgentPay</span>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
