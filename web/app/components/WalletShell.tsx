"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useWalletApp } from "./WalletContext";
import { BackIcon, BagIcon, CartIcon, ChatIcon, HomeIcon, SparkleIcon, TrophyIcon } from "./WalletIcons";

export function WalletShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { sellerId, activeSeller, sellers, setSelectedSeller, backHref, incomingCount, shippedBuyerCount } = useWalletApp();

  const isWelcome = pathname === "/welcome";
  const isHome = pathname === "/demo" || pathname === "/wallet";
  const isWhatsapp = pathname === "/onboard" || pathname.startsWith("/phone/");
  const isCatalog = pathname.startsWith("/sellers/");
  const isCredit = pathname.startsWith("/passport/");
  const isShop = pathname === "/shop";
  const isOrder = pathname.startsWith("/orders/");
  const isIncoming = pathname === "/incoming";
  const isPurchases = pathname === "/purchases";
  const isFullscreenChat = isWhatsapp || isShop;

  useEffect(() => {
    const m = pathname.match(/^\/(?:sellers|passport|phone)\/([^/]+)/);
    if (m?.[1] && m[1] !== sellerId) setSelectedSeller(m[1]);
  }, [pathname, sellerId, setSelectedSeller]);

  useEffect(() => {
    const color = isWelcome ? "#08090a" : isWhatsapp ? "#0b5c4f" : isShop ? "#f4741c" : "#f5f4f0";
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", color);
    return () => {
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#08090a");
    };
  }, [isWelcome, isWhatsapp, isShop]);

  if (isWelcome) {
    return <>{children}</>;
  }

  const title = isHome
    ? "Wallet"
    : isIncoming
      ? "Incoming Orders"
      : isPurchases
        ? "My Purchases"
        : isShop
          ? "AI Agent Shop"
          : isWhatsapp
            ? "WhatsApp"
            : isCatalog
              ? "Store Catalog"
              : isCredit
                ? "Credit Passport"
                : isOrder
                  ? "Order Escrow"
                  : "Wallet";

  const navItems = [
    { href: "/demo", label: "Wallet", active: isHome, icon: <HomeIcon />, accent: "bg-[#f4741c] text-[#111]", badge: 0 },
    { href: "/onboard", label: "WhatsApp", active: isWhatsapp, icon: <ChatIcon />, accent: "bg-[#d9fdd3] text-[#0b5c4f]", badge: 0 },
    { href: `/sellers/${sellerId}`, label: "Store Catalog", active: isCatalog || isIncoming, icon: <BagIcon />, accent: "bg-[#ccfbf1] text-[#0f766e]", badge: incomingCount },
    { href: `/passport/${sellerId}`, label: "Credit Passport", active: isCredit, icon: <TrophyIcon />, accent: "bg-[#ede9fe] text-[#5b21b6]", badge: 0 },
  ];

  return (
    <div data-landing data-wallet-app className="wallet-theme min-h-[100dvh] overflow-x-clip overscroll-x-none bg-[#f5f4f0] text-[#111111] lg:flex">
      {/* Desktop Left Side Panel */}
      <aside className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[#111]/10 lg:bg-white lg:p-5">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-1">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f4741c] text-[14px] font-extrabold text-[#111]">
              AP
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-extrabold leading-tight tracking-tight">AgentPay</div>
              <div className="truncate text-[11.5px] font-medium text-[#57534e]">Stellar Seller Workspace</div>
            </div>
          </div>

          <nav aria-label="Sidebar navigation" className="space-y-1.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-bold transition ${
                  item.active
                    ? `${item.accent} border border-[#111]/15`
                    : "text-[#57534e] hover:bg-[#f5f4f0] hover:text-[#111]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-[#e95d0c] px-1.5 text-[10.5px] font-extrabold text-white">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                )}
              </Link>
            ))}

            <div className="space-y-1.5 pt-2">
              <Link
                href="/shop"
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-[14px] font-extrabold transition ${
                  isShop
                    ? "bg-[#14b8a6] text-white"
                    : "bg-[#f4741c] text-[#111] hover:bg-[#ff862e]"
                }`}
              >
                <SparkleIcon />
                <span>AI Agent Shop</span>
              </Link>
              <Link
                href="/purchases"
                className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold transition ${
                  isPurchases || isOrder
                    ? "bg-[#ccfbf1] text-[#0f766e] border border-[#111]/15"
                    : "text-[#57534e] hover:bg-[#f5f4f0] hover:text-[#111]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <BagIcon />
                  <span>My Purchases</span>
                </span>
                {shippedBuyerCount > 0 && (
                  <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-[#0f766e] px-1.5 text-[10.5px] font-extrabold text-white">
                    {shippedBuyerCount > 9 ? "9+" : shippedBuyerCount}
                  </span>
                )}
              </Link>
            </div>
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#111]/10 pt-4">
          {sellers && sellers.length > 1 ? (
            <div>
              <label htmlFor="desktop-seller-select" className="mb-1 block px-1 text-[11px] font-bold uppercase tracking-wider text-[#57534e]">
                Active shop
              </label>
              <select
                id="desktop-seller-select"
                value={sellerId}
                onChange={(e) => setSelectedSeller(e.target.value)}
                className="w-full rounded-xl border border-[#111]/15 bg-[#f5f4f0] px-3 py-2 text-[12.5px] font-bold text-[#111] outline-none focus:border-[#111]/40"
              >
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.town})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="rounded-xl bg-[#f5f4f0] px-3 py-2.5">
              <div className="truncate text-[13px] font-bold">{activeSeller.name}</div>
              <div className="truncate text-[11.5px] text-[#57534e]">{activeSeller.town}, Ghana</div>
            </div>
          )}

          <Link
            href="/"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-semibold text-[#57534e] transition hover:bg-[#f5f4f0] hover:text-[#111]"
          >
            <span>Marketing Overview</span>
            <span>↗</span>
          </Link>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div
        className={
          isFullscreenChat
            ? "fixed inset-0 z-20 overflow-hidden overscroll-none bg-[#f5f4f0] lg:static lg:z-auto lg:flex-1 lg:min-w-0 lg:h-[100dvh] lg:p-6 lg:overflow-hidden"
            : "flex-1 min-w-0 px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-24 lg:mx-auto lg:max-w-[1060px] lg:px-8 lg:py-7 lg:pb-10"
        }
      >
        {/* Mobile Header (shown on Wallet, Catalog, Credit, Order; hidden on full-viewport WhatsApp/Shop) */}
        {!isFullscreenChat && (
          <header className="mb-4 flex items-center justify-between gap-2 lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              {!isHome && (
                <Link
                  href={backHref}
                  aria-label="Back"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#111]/15 bg-white transition hover:bg-black/5"
                >
                  <BackIcon />
                </Link>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-[21px] font-extrabold leading-tight tracking-tight">{title}</h1>
                {isHome && sellers && sellers.length > 1 && (
                  <select
                    aria-label="Switch seller"
                    value={sellerId}
                    onChange={(e) => setSelectedSeller(e.target.value)}
                    className="mt-0.5 max-w-[200px] truncate bg-transparent text-[16px] font-bold leading-tight text-[#57534e] underline underline-offset-2 outline-none lg:text-[11.5px]"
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

            {/* Seller | Agent switcher shown ONLY on Wallet Home */}
            {isHome && (
              <div className="inline-flex shrink-0 rounded-full border border-[#111]/15 bg-white p-0.5" role="group" aria-label="Switch mode">
                <button
                  type="button"
                  aria-pressed="true"
                  className="rounded-full bg-[#f4741c] px-3 py-1 text-[12px] font-bold text-[#111]"
                >
                  Seller
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/shop")}
                  aria-pressed="false"
                  className="rounded-full px-3 py-1 text-[12px] font-bold text-[#57534e] transition hover:text-[#111]"
                >
                  Agent
                </button>
              </div>
            )}

            {/* Incoming Agent Orders Cart button shown on Store Catalog */}
            {isCatalog && (
              <Link
                href="/incoming"
                aria-label={incomingCount > 0 ? `${incomingCount} incoming agent orders` : "Incoming agent orders"}
                title="Incoming Orders"
                className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#111]/15 bg-white text-[#111] transition hover:bg-[#ffedd5]"
              >
                <CartIcon />
                {incomingCount > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#e95d0c] px-1 text-[10px] font-extrabold leading-none text-white">
                    {incomingCount > 9 ? "9+" : incomingCount}
                  </span>
                )}
              </Link>
            )}
          </header>
        )}

        {/* Desktop Workspace Header (for Wallet, Catalog, Credit, Order) */}
        {!isFullscreenChat && (
          <header className="mb-6 hidden lg:flex lg:items-center lg:justify-between lg:gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {!isHome && (
                <Link
                  href={backHref}
                  aria-label="Back"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#111]/15 bg-white transition hover:bg-black/5"
                >
                  <BackIcon />
                </Link>
              )}
              <div>
                <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{title}</h1>
                <p className="text-[13px] font-medium text-[#57534e]">
                  {isHome
                    ? `${activeSeller.name} · ${activeSeller.town}, Ghana`
                    : isCatalog
                      ? `${activeSeller.name} · Active inventory ready for AI checkout`
                      : isCredit
                        ? `${activeSeller.name} · Verifiable on-chain sales & working capital`
                        : "Live Soroban escrow & cedi settlement"}
                </p>
              </div>
            </div>

            {isHome && (
              <div className="inline-flex shrink-0 rounded-full border border-[#111]/15 bg-white p-1" role="group" aria-label="Switch mode">
                <button
                  type="button"
                  aria-pressed="true"
                  className="rounded-full bg-[#f4741c] px-4 py-1.5 text-[12.5px] font-bold text-[#111]"
                >
                  Seller
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/shop")}
                  aria-pressed="false"
                  className="rounded-full px-4 py-1.5 text-[12.5px] font-bold text-[#57534e] transition hover:text-[#111]"
                >
                  Agent
                </button>
              </div>
            )}

            {isCatalog && (
              <Link
                href="/incoming"
                aria-label={incomingCount > 0 ? `${incomingCount} incoming agent orders` : "Incoming agent orders"}
                title="Incoming Orders"
                className="relative inline-flex shrink-0 items-center gap-2 rounded-full border border-[#111]/15 bg-white px-3.5 py-2 text-[12.5px] font-bold text-[#111] transition hover:bg-[#ffedd5]"
              >
                <CartIcon />
                <span>Incoming</span>
                {incomingCount > 0 && (
                  <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-[#e95d0c] px-1.5 text-[10.5px] font-extrabold leading-none text-white">
                    {incomingCount > 9 ? "9+" : incomingCount}
                  </span>
                )}
              </Link>
            )}
          </header>
        )}

        {children}
      </div>

      {/* Mobile Floating Bottom Pill Bar (hidden on desktop and full-viewport WhatsApp/Shop) */}
      {!isFullscreenChat && (
        <div className="fixed inset-x-0 bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[440px] touch-pan-y select-none items-center gap-2 px-4 lg:hidden">
          <nav aria-label="App navigation" className="flex flex-1 items-center justify-between rounded-full border border-[#111]/15 bg-white/95 p-1.5 backdrop-blur-md">
            <Link
              href="/demo"
              className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-extrabold transition ${
                isHome ? "bg-[#f4741c] text-[#111]" : "text-[#57534e] hover:bg-[#f5f4f0] hover:text-[#111]"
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
                isWhatsapp ? "bg-[#d9fdd3] text-[#0b5c4f]" : "text-[#57534e] hover:bg-[#f5f4f0] hover:text-[#111]"
              }`}
            >
              <ChatIcon />
            </Link>
            <Link
              href={`/sellers/${sellerId}`}
              aria-label="Store Catalog"
              title="Store Catalog"
              className={`relative grid h-9 w-9 place-items-center rounded-full transition ${
                isCatalog || isIncoming ? "bg-[#ccfbf1] text-[#0f766e]" : "text-[#57534e] hover:bg-[#f5f4f0] hover:text-[#111]"
              }`}
            >
              <BagIcon />
              {incomingCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-[#e95d0c] px-1 text-[9.5px] font-extrabold leading-none text-white">
                  {incomingCount > 9 ? "9+" : incomingCount}
                </span>
              )}
            </Link>
            <Link
              href={`/passport/${sellerId}`}
              aria-label="Credit Passport"
              title="Credit Passport"
              className={`grid h-9 w-9 place-items-center rounded-full transition ${
                isCredit ? "bg-[#ede9fe] text-[#5b21b6]" : "text-[#57534e] hover:bg-[#f5f4f0] hover:text-[#111]"
              }`}
            >
              <TrophyIcon />
            </Link>
          </nav>

          <Link
            href="/shop"
            aria-label="AI Agent Shop"
            title="AI Agent Shop"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-[#111]/15 bg-[#f4741c] text-[#111] transition hover:bg-[#ff862e]"
          >
            <SparkleIcon />
          </Link>
        </div>
      )}
    </div>
  );
}
