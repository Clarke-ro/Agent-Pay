"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode } from "react";
import { useWalletApp } from "./WalletContext";
import { BackIcon, BagIcon, ChatIcon, HomeIcon, SparkleIcon, TrophyIcon } from "./WalletIcons";

export function WalletShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const router = useRouter();
  const { role, setRole, sellerId, sellers, setSelectedSeller, backHref } = useWalletApp();

  const isGuided = pathname === "/demo" && (sp.get("tab") === "guided" || sp.has("step"));
  const isHome = (pathname === "/demo" && !isGuided) || pathname === "/wallet";
  const isWhatsapp = pathname === "/onboard" || pathname.startsWith("/phone/");
  const isCatalog = pathname.startsWith("/sellers/");
  const isCredit = pathname.startsWith("/passport/");
  const isShop = pathname === "/shop";
  const isOrder = pathname.startsWith("/orders/");

  const title = isHome
    ? "Wallet"
    : isShop
      ? "AI Agent Shop"
      : isGuided
        ? "Guided Demo"
        : isWhatsapp
          ? "WhatsApp"
          : isCatalog
            ? "Store Catalog"
            : isCredit
              ? "Credit Passport"
              : isOrder
                ? "Order Escrow"
                : "Wallet";

  const activeToggle: "seller" | "agent" =
    isShop || ((isOrder || isGuided) && role === "buyer") ? "agent" : "seller";

  function switchToSeller() {
    setRole("seller");
    if (isShop || isOrder || isGuided || isHome) {
      router.push("/demo");
    }
  }

  function switchToAgent() {
    setRole("buyer");
    if (!isShop) {
      router.push("/shop");
    }
  }

  return (
    <div data-landing data-wallet-app className="wallet-theme min-h-[calc(100dvh-3.5rem)] bg-[#f5f4f0] pb-28 text-[#111111]">
      <div className="mx-auto max-w-[460px] px-4 pt-3.5 sm:pt-4">
        {/* Compact Mobile-First Header */}
        <header className="mb-4 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {!isHome && (
              <Link
                href={backHref}
                aria-label="Back"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-[#111] bg-white shadow-[0_2px_0_#111] transition active:translate-y-0.5"
              >
                <BackIcon />
              </Link>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-[20px] font-extrabold leading-tight tracking-tight">{title}</h1>
              {isHome && sellers && sellers.length > 1 && (
                <select
                  aria-label="Switch seller"
                  value={sellerId}
                  onChange={(e) => setSelectedSeller(e.target.value)}
                  className="mt-0.5 max-w-[175px] truncate bg-transparent text-[11.5px] font-bold text-[#57534e] underline underline-offset-2 outline-none"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.town})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="inline-flex shrink-0 rounded-full border-2 border-[#111] bg-white p-0.5 shadow-[0_2px_0_#111]" role="group" aria-label="Switch role">
            <button
              type="button"
              onClick={switchToSeller}
              aria-pressed={activeToggle === "seller"}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${activeToggle === "seller" ? "bg-[#f4741c] text-[#111]" : "text-[#57534e]"}`}
            >
              Seller
            </button>
            <button
              type="button"
              onClick={switchToAgent}
              aria-pressed={activeToggle === "agent"}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${activeToggle === "agent" ? "bg-[#f4741c] text-[#111]" : "text-[#57534e]"}`}
            >
              Agent
            </button>
          </div>
        </header>

        {children}
      </div>

      {/* Pinned Bottom Floating Pill Bar */}
      <div className="fixed inset-x-0 bottom-3.5 z-40 mx-auto flex max-w-[460px] items-center gap-2 px-4">
        <nav aria-label="App navigation" className="flex flex-1 items-center justify-between rounded-full border-2 border-[#111] bg-white p-1.5 shadow-[0_4px_0_#111]">
          <Link
            href="/demo"
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[12px] font-extrabold transition ${
              isHome ? "border-2 border-[#111] bg-[#f4741c] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <HomeIcon />
            {isHome && <span>Wallet</span>}
          </Link>
          <Link
            href="/onboard"
            aria-label="WhatsApp"
            title="WhatsApp"
            className={`grid h-9 w-9 place-items-center rounded-full transition ${
              isWhatsapp ? "border-2 border-[#111] bg-[#d9fdd3] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <ChatIcon />
          </Link>
          <Link
            href={`/sellers/${sellerId}`}
            aria-label="Store Catalog"
            title="Catalog"
            className={`grid h-9 w-9 place-items-center rounded-full transition ${
              isCatalog ? "border-2 border-[#111] bg-[#5eead4] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <BagIcon />
          </Link>
          <Link
            href={`/passport/${sellerId}`}
            aria-label="Credit Passport"
            title="Credit Passport"
            className={`grid h-9 w-9 place-items-center rounded-full transition ${
              isCredit ? "border-2 border-[#111] bg-[#d8b4fe] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <TrophyIcon />
          </Link>
          <Link
            href="/demo?tab=guided"
            aria-label="Guided Demo"
            title="Guided Demo"
            className={`rounded-full px-2.5 py-1.5 text-[11.5px] font-extrabold transition ${
              isGuided ? "border-2 border-[#111] bg-[#ffcb05] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            Demo
          </Link>
        </nav>

        <Link
          href="/shop"
          aria-label="AI Agent Shop"
          title="AI Agent Shop"
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-[#111] text-[#111] shadow-[0_4px_0_#111] transition active:translate-y-0.5 ${
            isShop ? "bg-[#2dd4bf]" : "bg-gradient-to-br from-[#ff9843] to-[#f46812]"
          }`}
        >
          <SparkleIcon />
        </Link>
      </div>
    </div>
  );
}
