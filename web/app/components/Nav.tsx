"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFeatured } from "../lib/useFeatured";

export function Nav() {
  const path = usePathname();
  const { sellerId } = useFeatured();
  const links = [
    { label: "Overview", href: "/", match: (p: string) => p === "/" },
    { label: "Wallet", href: "/wallet", match: (p: string) => p.startsWith("/wallet") },
    { label: "Onboard", href: "/onboard", match: (p: string) => p.startsWith("/onboard") },
    { label: "AI Shop", href: "/shop", match: (p: string) => p.startsWith("/shop") },
    { label: "Catalog", href: `/sellers/${sellerId}`, match: (p: string) => p.startsWith("/sellers") },
    { label: "Phone", href: `/phone/${sellerId}`, match: (p: string) => p.startsWith("/phone") },
    { label: "Passport", href: `/passport/${sellerId}`, match: (p: string) => p.startsWith("/passport") },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-4 sm:px-5">
        <Link href="/" className="shrink-0 text-[19px] font-bold text-white [font-stretch:125%]">AgentPay</Link>
        <span className="hidden shrink-0 text-[13px] text-muted xl:inline">on Stellar testnet</span>
        <nav className="ml-auto flex min-w-0 items-center gap-1 overflow-x-auto text-[13px] [scrollbar-width:none] sm:text-[14px] [&::-webkit-scrollbar]:hidden" aria-label="Main">
          {links.map((l) => (
            <Link key={l.label} href={l.href} aria-current={l.match(path) ? "page" : undefined}
              className={`whitespace-nowrap rounded-md px-2 py-1.5 sm:px-2.5 ${l.match(path) ? "bg-white/10 text-ink" : "text-muted hover:text-ink"}`}>{l.label}</Link>
          ))}
          <Link href="/demo" aria-current={path.startsWith("/demo") ? "page" : undefined} className="btn-primary ml-1 shrink-0 !px-3 !py-1.5 !text-[13px] sm:ml-2 sm:!px-4 sm:!text-[14px]">Run the demo</Link>
        </nav>
      </div>
    </header>
  );
}
