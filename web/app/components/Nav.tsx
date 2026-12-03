"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useFeatured } from "../lib/useFeatured";

export function Nav() {
  const path = usePathname();
  const { sellerId } = useFeatured();
  const links = [
    ["Shop", "/"],
    ["Onboard", "/onboard"],
    ["Seller phone|Phone", `/phone/${sellerId}`],
    ["Credit passport|Passport", `/passport/${sellerId}`],
  ] as const;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.split("/").slice(0, 2).join("/")));
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/75 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-[18px] font-semibold leading-none tracking-tight">AgentPay</span>
        </Link>
        <span className="hidden items-center gap-1.5 text-[11px] font-medium text-muted sm:flex">
          <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" /></span>
          Stellar testnet
        </span>
        <nav className="ml-auto flex gap-1 overflow-x-auto text-[13px]">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className={`relative whitespace-nowrap rounded-full px-3 py-1.5 transition-colors ${active(href) ? "text-ink" : "text-muted hover:text-ink"}`}>
              {active(href) && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-soft ring-1 ring-line" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              <span className="relative"><span className="hidden sm:inline">{label.split("|")[0]}</span><span className="sm:hidden">{label.split("|").pop()}</span></span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
