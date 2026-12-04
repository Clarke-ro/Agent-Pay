import "@fontsource-variable/inter";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Footer } from "./components/Footer";
import { Nav } from "./components/Nav";
import { Providers } from "./components/Providers";

export const metadata: Metadata = {
  title: "AgentPay: everyday sellers, payable by AI agents",
  description: "WhatsApp sellers, payable by AI agents in USDC on Stellar, paid out to mobile money, with an on-chain credit record.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f5f5f7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-x-clip">
        <Providers>
          <Nav />
          <main className="mx-auto max-w-6xl px-5 py-10 sm:py-14 [&:has([data-landing])]:max-w-none [&:has([data-landing])]:p-0">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
