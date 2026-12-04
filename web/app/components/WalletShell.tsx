"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useWalletApp } from "./WalletContext";
import { BackIcon } from "./WalletIcons";

const PAGE_BG = "#f5f5f7";

/** App frame for every non-marketing page: sidebar on desktop, frosted header and tab bar on mobile. */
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
    const color = isWhatsapp ? "#0b5c4f" : PAGE_BG;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
    return () => {
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", PAGE_BG);
    };
  }, [isWhatsapp]);

  if (isWelcome) return <>{children}</>;

  const title = isHome
    ? "Wallet"
    : isIncoming
      ? "Incoming orders"
      : isPurchases
        ? "Purchases"
        : isShop
          ? "Shopping agent"
          : isWhatsapp
            ? "WhatsApp"
            : isCatalog
              ? "Catalog"
              : isCredit
                ? "Credit passport"
                : isOrder
                  ? "Order"
                  : "Wallet";

  const subtitle = isHome
    ? `${activeSeller.name} · ${activeSeller.town}, Ghana`
    : isCatalog
      ? `${activeSeller.name} · Listed for AI agent checkout`
      : isCredit
        ? `${activeSeller.name} · Verified on Stellar`
        : isIncoming
          ? `${activeSeller.name} · Orders waiting to ship`
          : isPurchases
            ? "Orders your agent placed into escrow"
            : "Soroban escrow on Stellar testnet";

  const sellerNav = [
    { href: "/demo", label: "Wallet", active: isHome, badge: 0 },
    { href: `/sellers/${sellerId}`, label: "Catalog", active: isCatalog || isIncoming, badge: incomingCount },
    { href: `/passport/${sellerId}`, label: "Credit passport", active: isCredit, badge: 0 },
    { href: "/onboard", label: "WhatsApp", active: isWhatsapp, badge: 0 },
  ];
  const buyerNav = [
    { href: "/shop", label: "Shopping agent", active: isShop, badge: 0 },
    { href: "/purchases", label: "Purchases", active: isPurchases || isOrder, badge: shippedBuyerCount },
  ];
  const tabs = [
    { href: "/demo", label: "Wallet", active: isHome, badge: 0 },
    { href: `/sellers/${sellerId}`, label: "Catalog", active: isCatalog || isIncoming, badge: incomingCount },
    { href: "/shop", label: "Agent", active: isShop, badge: 0 },
    { href: "/purchases", label: "Purchases", active: isPurchases || isOrder, badge: shippedBuyerCount },
    { href: `/passport/${sellerId}`, label: "Passport", active: isCredit, badge: 0 },
  ];

  const modeSwitch = (
    <div className="seg" role="group" aria-label="Switch view">
      <button type="button" aria-pressed="true" className="seg-item">Seller</button>
      <button type="button" aria-pressed="false" onClick={() => router.push("/shop")} className="seg-item">Buyer</button>
    </div>
  );

  const incomingLink = (
    <Link
      href="/incoming"
      aria-label={incomingCount > 0 ? `${incomingCount} incoming agent orders` : "Incoming agent orders"}
      className="btn btn-sm bg-surface text-ink shadow-[var(--shadow-card)] hover:bg-soft"
    >
      Incoming
      {incomingCount > 0 && <span className="count">{incomingCount > 9 ? "9+" : incomingCount}</span>}
    </Link>
  );

  return (
    <div data-landing data-wallet-app className="min-h-[100dvh] overflow-x-clip overscroll-x-none bg-paper text-ink lg:flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:block lg:w-[248px] lg:shrink-0 lg:border-r lg:border-line lg:bg-surface/70">
      <aside className="lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:flex-col lg:justify-between lg:px-4 lg:py-6">
        <div className="space-y-8">
          <Link href="/demo" className="block px-3">
            <div className="wordmark text-[21px] leading-none">AgentPay</div>
            <div className="mt-1.5 text-[12px] text-muted">Seller workspace · Stellar testnet</div>
          </Link>

          <nav aria-label="Sidebar" className="space-y-6">
            <NavGroup label="Seller" items={sellerNav} />
            <NavGroup label="Buyer" items={buyerNav} />
          </nav>
        </div>

        <div className="space-y-3">
          {sellers && sellers.length > 1 ? (
            <div className="px-1">
              <label htmlFor="desktop-seller-select" className="eyebrow mb-1.5 block px-2 !text-[11px]">
                Active shop
              </label>
              <select
                id="desktop-seller-select"
                value={sellerId}
                onChange={(e) => setSelectedSeller(e.target.value)}
                className="field !rounded-[10px] !px-3 !py-2 !text-[13px] font-medium"
              >
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.town})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="well px-3 py-2.5">
              <div className="truncate text-[13px] font-medium">{activeSeller.name}</div>
              <div className="truncate text-[12px] text-muted">{activeSeller.town}, Ghana</div>
            </div>
          )}
          <Link href="/" className="block rounded-[10px] px-3 py-2 text-[13px] text-muted transition-colors hover:bg-soft hover:text-ink">
            About AgentPay
          </Link>
        </div>
      </aside>
      </div>

      {/* Main area */}
      <div
        className={
          isFullscreenChat
            ? "fixed inset-0 z-20 overflow-hidden overscroll-none bg-paper lg:static lg:z-auto lg:h-[100dvh] lg:min-w-0 lg:flex-1 lg:overflow-hidden lg:p-6"
            : "min-w-0 flex-1 pb-28 lg:pb-12"
        }
      >
        {/* Mobile header: frosted, sticky, never truncates actions */}
        {!isFullscreenChat && (
          <header className="frosted hairline-b sticky top-0 z-30 pt-[env(safe-area-inset-top)] lg:hidden">
            <div className="flex h-12 items-center gap-2 px-3">
              {!isHome ? (
                <Link href={backHref} aria-label="Back" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-accent transition-colors hover:bg-black/5">
                  <BackIcon />
                </Link>
              ) : (
                <span className="wordmark shrink-0 pl-1.5 text-[17px]">AgentPay</span>
              )}
              <div className="min-w-0 flex-1 text-center">
                {!isHome && <span className="wordmark text-[16px]">AgentPay</span>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isHome && modeSwitch}
                {isCatalog && incomingLink}
                {!isHome && !isCatalog && <span className="w-9" aria-hidden />}
              </div>
            </div>
          </header>
        )}

        <div className={isFullscreenChat ? "h-full" : "mx-auto w-full max-w-[1080px] px-4 pt-5 sm:px-6 lg:px-10 lg:pt-10"}>
          {/* Page title */}
          {!isFullscreenChat && (
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
              <div className="flex min-w-0 items-center gap-3">
                {!isHome && (
                  <Link href={backHref} aria-label="Back" className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-accent shadow-[var(--shadow-card)] transition hover:bg-soft lg:grid">
                    <BackIcon />
                  </Link>
                )}
                <div className="min-w-0">
                  <h1 className="title-1 lg:text-[32px]">{isHome ? activeSeller.name : title}</h1>
                  <p className="mt-1 truncate text-[14px] text-muted">{isHome ? `Seller wallet · ${activeSeller.town}, Ghana` : subtitle}</p>
                  {isHome && sellers && sellers.length > 1 && (
                    <select
                      aria-label="Switch seller"
                      value={sellerId}
                      onChange={(e) => setSelectedSeller(e.target.value)}
                      className="mt-1 max-w-[240px] truncate bg-transparent text-[16px] font-medium text-accent outline-none lg:hidden"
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
              <div className="hidden shrink-0 lg:block">
                {isHome && modeSwitch}
                {isCatalog && incomingLink}
              </div>
            </div>
          )}
          {children}
        </div>
      </div>

      {/* Mobile tab bar */}
      {!isFullscreenChat && (
        <nav
          aria-label="App navigation"
          className="frosted hairline-t fixed inset-x-0 bottom-0 z-40 select-none pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <div className="mx-auto flex max-w-[520px] items-stretch justify-between px-2 pt-1.5">
            {tabs.map((t) => (
              <Link
                key={t.label}
                href={t.href}
                aria-current={t.active ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center gap-1 rounded-[10px] px-1 py-1.5 text-[11.5px] font-medium transition-colors ${
                  t.active ? "text-accent" : "text-muted hover:text-ink"
                }`}
              >
                <span className={`h-[3px] w-5 rounded-full transition-colors ${t.active ? "bg-accent" : "bg-transparent"}`} />
                <span className="flex items-center gap-1">
                  {t.label}
                  {t.badge > 0 && <span className="count !h-4 !min-w-4 !px-1 !text-[10px]">{t.badge > 9 ? "9+" : t.badge}</span>}
                </span>
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

function NavGroup({ label, items }: { label: string; items: { href: string; label: string; active: boolean; badge: number }[] }) {
  return (
    <div>
      <div className="eyebrow mb-1.5 px-3 !text-[11px]">{label}</div>
      <ul className="space-y-0.5">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-[14px] transition-colors duration-150 ${
                item.active ? "bg-soft font-semibold text-ink" : "text-ink-2 hover:bg-soft/70 hover:text-ink"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className={`h-1.5 w-1.5 rounded-full ${item.active ? "bg-accent" : "bg-transparent"}`} />
                {item.label}
              </span>
              {item.badge > 0 && <span className="count">{item.badge > 9 ? "9+" : item.badge}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
