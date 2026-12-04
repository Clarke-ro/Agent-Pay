"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { usePoll } from "../lib/usePoll";
import { useFeatured } from "../lib/useFeatured";

export function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
export function HomeIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 3.2 3 10.5V21a1 1 0 0 0 1 1h5.5v-6.5h5V22H20a1 1 0 0 0 1-1V10.5L12 3.2Z" />
    </svg>
  );
}
export function ChatIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-5.4A8.5 8.5 0 1 1 21 11.5Z" />
    </svg>
  );
}
export function BagIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 7h12l1 13H5L6 7Z" />
      <path d="M9 7V5a3 3 0 0 1 6 0v2" />
    </svg>
  );
}
export function TrophyIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
    </svg>
  );
}
export function PhoneIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="2" width="12" height="20" rx="3" />
      <path d="M11 18h2" />
    </svg>
  );
}
export function SparkleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M10.5 3 12.6 8.4 18 10.5l-5.4 2.1L10.5 18l-2.1-5.4L3 10.5l5.4-2.1L10.5 3Zm8 11 1 2.5L22 17.5l-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5Z" />
    </svg>
  );
}

type WalletShellProps = {
  role?: "seller" | "buyer";
  onRoleChange?: (role: "seller" | "buyer") => void;
  sellerId?: string;
  onSellerChange?: (sellerId: string) => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
};

/**
 * Shared mobile-first neo-brutalist Wallet shell used across every non-marketing page:
 * houses the Seller / Buyer Agent switcher, workspace sub-tabs, and mobile bottom pill bar.
 */
export function WalletShell({
  role = "seller",
  onRoleChange,
  sellerId: sellerIdProp,
  onSellerChange,
  title = "Wallet",
  subtitle,
  children,
}: WalletShellProps) {
  const path = usePathname();
  const router = useRouter();
  const featured = useFeatured();
  const sellerId = sellerIdProp ?? featured.sellerId;
  const { data: sellers } = usePoll<any[]>("/api/sellers", 15000);
  const activeSeller = sellers?.find((s) => s.id === sellerId) ?? { id: sellerId, name: featured.name, town: featured.town };

  const switchRole = (next: "seller" | "buyer") => {
    if (onRoleChange) {
      onRoleChange(next);
      return;
    }
    router.push(`/wallet?role=${next}`);
  };

  const sellerTabs = [
    { label: "Balance", href: "/wallet?role=seller", match: (p: string) => p === "/wallet" && role === "seller" },
    { label: "Onboard", href: "/onboard", match: (p: string) => p.startsWith("/onboard") },
    { label: "Phone", href: `/phone/${sellerId}`, match: (p: string) => p.startsWith("/phone") },
    { label: "Catalog", href: `/sellers/${sellerId}`, match: (p: string) => p.startsWith("/sellers") },
    { label: "Passport", href: `/passport/${sellerId}`, match: (p: string) => p.startsWith("/passport") },
  ];

  const buyerTabs = [
    { label: "Balance", href: "/wallet?role=buyer", match: (p: string) => p === "/wallet" && role === "buyer" },
    { label: "AI Shop", href: "/shop", match: (p: string) => p.startsWith("/shop") },
    { label: "Guided Demo", href: "/demo", match: (p: string) => p.startsWith("/demo") },
  ];

  const tabs = role === "buyer" ? buyerTabs : sellerTabs;
  const isWalletHome = path === "/wallet";

  return (
    <div data-landing className="wallet-theme min-h-[calc(100vh-3.5rem)] bg-[#f5f4f0] pb-28 text-[#111111] lg:pb-14">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-5 sm:py-8">
        {/* Unified Wallet Header + Seller / Buyer Agent Switcher */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[24px] font-extrabold tracking-tight sm:text-[30px]">{title}</h1>
              <span className="rounded-full border border-[#111]/25 bg-white px-2.5 py-0.5 text-[11.5px] font-bold text-[#57534e]">
                {role === "buyer" ? "Agent view" : activeSeller.name}
              </span>
            </div>
            <p className="text-[13.5px] text-[#57534e]">
              {subtitle ?? "Live Stellar testnet balances, onboarding, AI agent shopping, and MoMo payouts."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSellerChange && sellers && sellers.length > 1 && (
              <select
                aria-label="Select seller"
                value={sellerId}
                onChange={(e) => onSellerChange(e.target.value)}
                className="rounded-full border-2 border-[#111] bg-white px-3.5 py-1.5 text-[13px] font-semibold shadow-[0_2px_0_#111] outline-none"
              >
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.town})</option>
                ))}
              </select>
            )}

            <div className="inline-flex rounded-full border-2 border-[#111] bg-white p-0.5 shadow-[0_2px_0_#111]" role="group" aria-label="Switch wallet role">
              <button
                type="button"
                onClick={() => switchRole("seller")}
                aria-pressed={role === "seller"}
                className={`rounded-full px-3.5 py-1 text-[12.5px] font-bold transition ${role === "seller" ? "bg-[#f4741c] text-[#111]" : "text-[#57534e] hover:text-[#111]"}`}
              >
                Seller
              </button>
              <button
                type="button"
                onClick={() => switchRole("buyer")}
                aria-pressed={role === "buyer"}
                className={`rounded-full px-3.5 py-1 text-[12.5px] font-bold transition ${role === "buyer" ? "bg-[#f4741c] text-[#111]" : "text-[#57534e] hover:text-[#111]"}`}
              >
                Buyer Agent
              </button>
            </div>
          </div>
        </div>

        {/* Workspace sub-tabs inside the Wallet UI */}
        <nav
          aria-label="Wallet sections"
          className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((t) => {
            const active = t.match(path);
            return (
              <Link
                key={t.label}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-full border-2 border-[#111] px-4 py-1.5 text-[13px] font-bold transition ${
                  active
                    ? "bg-[#111] text-white shadow-[0_2px_0_#f4741c]"
                    : "bg-white text-[#111] shadow-[0_2px_0_#111] hover:-translate-y-0.5"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
          {path.startsWith("/orders/") && (
            <span className="shrink-0 rounded-full border-2 border-[#111] bg-[#2dd4bf] px-4 py-1.5 text-[13px] font-bold text-[#111] shadow-[0_2px_0_#111]">
              Order Escrow
            </span>
          )}
          <Link
            href={role === "seller" ? "/shop" : "/onboard"}
            className="ml-auto hidden shrink-0 rounded-full border border-[#111]/25 bg-white/70 px-3 py-1.5 text-[12px] font-semibold text-[#57534e] hover:border-[#111] hover:text-[#111] sm:inline-block"
          >
            {role === "seller" ? "Open AI Shop →" : "Onboard Seller →"}
          </Link>
        </nav>

        {children}
      </div>

      {/* Mobile Floating Bottom Navigation Bar */}
      <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex max-w-md items-center gap-2.5 px-4 lg:hidden">
        <nav aria-label="Wallet shortcuts" className="flex flex-1 items-center justify-between rounded-full border-2 border-[#111] bg-white p-1.5 shadow-[0_4px_0_#111]">
          <Link
            href={`/wallet?role=${role}`}
            className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-extrabold transition ${
              isWalletHome ? "border-2 border-[#111] bg-[#f4741c] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <HomeIcon />
            {isWalletHome && <span>Wallet</span>}
          </Link>
          <Link
            href="/onboard"
            aria-label="Onboard seller"
            title="Onboard"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              path.startsWith("/onboard") ? "border-2 border-[#111] bg-[#d8b4fe] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0] hover:text-[#111]"
            }`}
          >
            <ChatIcon />
          </Link>
          <Link
            href={`/sellers/${sellerId}`}
            aria-label="Seller catalog"
            title="Catalog"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              path.startsWith("/sellers") ? "border-2 border-[#111] bg-[#5eead4] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0] hover:text-[#111]"
            }`}
          >
            <BagIcon />
          </Link>
          <Link
            href={`/passport/${sellerId}`}
            aria-label="Credit passport"
            title="Passport"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              path.startsWith("/passport") ? "border-2 border-[#111] bg-[#d8b4fe] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0] hover:text-[#111]"
            }`}
          >
            <TrophyIcon />
          </Link>
          <Link
            href={`/phone/${sellerId}`}
            aria-label="Seller phone"
            title="Phone"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              path.startsWith("/phone") ? "border-2 border-[#111] bg-[#ffcb05] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0] hover:text-[#111]"
            }`}
          >
            <PhoneIcon />
          </Link>
        </nav>
        <Link
          href={path.startsWith("/shop") ? "/demo" : "/shop"}
          aria-label={path.startsWith("/shop") ? "Guided demo" : "AI Agent Shopping"}
          title={path.startsWith("/shop") ? "Guided Demo" : "AI Agent Shop"}
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-[#111] text-[#111] shadow-[0_4px_0_#111] transition active:translate-y-0.5 ${
            path.startsWith("/shop") || path.startsWith("/demo")
              ? "bg-[#2dd4bf]"
              : "bg-gradient-to-br from-[#ff9843] to-[#f46812]"
          }`}
        >
          <SparkleIcon />
        </Link>
      </div>
    </div>
  );
}
