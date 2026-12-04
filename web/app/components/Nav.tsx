"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav() {
  const path = usePathname();
  const isHome = path === "/";
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5">
        <div className="flex items-baseline gap-3">
          <Link href="/" className="text-[19px] font-bold text-white [font-stretch:125%]">AgentPay</Link>
          <span className="hidden text-[13px] text-muted sm:inline">on Stellar testnet</span>
        </div>
        <nav className="flex shrink-0 items-center gap-2 text-[14px]" aria-label="Main">
          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={`whitespace-nowrap rounded-md px-2.5 py-1.5 ${isHome ? "bg-white/10 text-ink" : "text-muted hover:text-ink"}`}
          >
            Overview
          </Link>
          <Link
            href="/demo"
            aria-current={!isHome ? "page" : undefined}
            className="btn-primary shrink-0 whitespace-nowrap !px-3.5 !py-1.5 !text-[13.5px]"
          >
            Run the demo
          </Link>
        </nav>
      </div>
    </header>
  );
}
