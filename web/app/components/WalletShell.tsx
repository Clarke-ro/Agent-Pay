"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useWalletApp } from "./WalletContext";
import { BackIcon, ChevronIcon } from "./WalletIcons";
import { FloatingNav } from "./FloatingNav";
import { useVisualViewport } from "../lib/useVisualViewport";

const PAGE_BG = "#f5f5f7";

/** App frame for every non-marketing page: one floating nav, a slim mobile header, then the page. */
export function WalletShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { sellerId, activeSeller, sellers, setSelectedSeller, backHref, incomingCount, shippedBuyerCount } = useWalletApp();
  const router = useRouter();
  const vp = useVisualViewport();
  const [typing, setTyping] = useState(false);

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

  // On phones the keyboard takes the nav's place while a chat input is focused.
  useEffect(() => {
    const on = (e: FocusEvent) => setTyping(["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName));
    const off = () => setTyping(false);
    document.addEventListener("focusin", on);
    document.addEventListener("focusout", off);
    return () => { document.removeEventListener("focusin", on); document.removeEventListener("focusout", off); };
  }, []);

  useEffect(() => {
    const color = isWhatsapp ? "#c44a08" : PAGE_BG;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
    return () => {
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", PAGE_BG);
    };
  }, [isWhatsapp]);

  if (isWelcome) return <>{children}</>;

  // Where an order was opened from decides which destination stays lit.
  const orderFrom = isOrder ? (backHref.startsWith("/passport") ? "passport" : backHref.startsWith("/incoming") || backHref.startsWith("/sellers") ? "catalog" : backHref === "/demo" ? "wallet" : "purchases") : null;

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

  // Five destinations: three for the seller, two for the buyer.
  const items = [
    { href: "/demo", label: "Wallet", active: isHome || pathname === "/onboard" || orderFrom === "wallet", badge: 0 },
    { href: `/sellers/${sellerId}`, label: "Catalog", active: isCatalog || isIncoming || pathname.startsWith("/phone/") || orderFrom === "catalog", badge: incomingCount },
    { href: `/passport/${sellerId}`, label: "Passport", active: isCredit || orderFrom === "passport", badge: 0 },
    { href: "/shop", label: "Agent", active: isShop, badge: 0 },
    { href: "/purchases", label: "Purchases", active: isPurchases || orderFrom === "purchases", badge: shippedBuyerCount },
  ];

  // Detail pages get a back button; the five destinations do not.
  const isDetail = isOrder || isIncoming || isWhatsapp;
  const isSellerPage = isHome || isCatalog || isCredit || isIncoming;

  const shopSwitch = isSellerPage ? (
    sellers && sellers.length > 1 ? (
      <div className="relative min-w-0 max-w-[220px] shrink">
        <select
          aria-label="Switch shop"
          value={sellerId}
          onChange={(e) => {
            const id = e.target.value;
            setSelectedSeller(id);
            // Seller-scoped URLs carry the shop id, so move to the same page for the new shop.
            if (isCatalog) router.replace(`/sellers/${id}`);
            else if (isCredit) router.replace(`/passport/${id}`);
          }}
          className="w-full appearance-none truncate rounded-full bg-surface py-2 pl-3.5 pr-8 text-[14px] font-medium text-ink shadow-[var(--shadow-card)] outline-none transition-shadow focus-visible:shadow-[var(--shadow-focus)]"
        >
          {sellers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-faint"><ChevronIcon /></span>
      </div>
    ) : (
      <span className="truncate rounded-full bg-surface px-3.5 py-2 text-[14px] font-medium shadow-[var(--shadow-card)]">{activeSeller.name}</span>
    )
  ) : null;

  const incomingLink = isCatalog ? (
    <Link
      href="/incoming"
      aria-label={incomingCount > 0 ? `${incomingCount} incoming agent orders` : "Incoming agent orders"}
      className="btn btn-sm bg-surface text-ink shadow-[var(--shadow-card)] hover:bg-soft"
    >
      Incoming
      {incomingCount > 0 && <span className="count">{incomingCount > 9 ? "9+" : incomingCount}</span>}
    </Link>
  ) : null;

  const chatStyle = {
    "--nav-space": typing ? "0px" : "calc(5rem + env(safe-area-inset-bottom))",
    "--chat-h": `calc(${vp.height ? `${vp.height}px` : "100dvh"} - var(--nav-space))`,
    transform: vp.offsetTop ? `translateY(${vp.offsetTop}px)` : undefined,
  } as React.CSSProperties;

  return (
    <div data-landing data-wallet-app className="min-h-[100dvh] overflow-x-clip overscroll-x-none bg-paper text-ink">
      <FloatingNav items={items} split={3} hidden={isFullscreenChat && typing} />

      {/* Mobile header: wordmark, or a back button on detail pages. Desktop uses the nav's wordmark. */}
      {!isFullscreenChat && (
        <header className="frosted hairline-b sticky top-0 z-30 pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="flex h-12 items-center gap-2 px-3">
            {isDetail && (
              <Link href={backHref} aria-label="Back" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-accent-ink transition-colors hover:bg-black/5">
                <BackIcon />
              </Link>
            )}
            <Link href="/" className={`wordmark text-[17px] ${isDetail ? "" : "pl-1.5"}`}>AgentPay</Link>
          </div>
        </header>
      )}

      <div
        style={isFullscreenChat ? chatStyle : undefined}
        className={
          isFullscreenChat
            ? "fixed inset-x-0 top-0 z-20 h-[var(--chat-h)] overflow-hidden overscroll-none bg-paper lg:h-[100dvh] lg:px-6 lg:pb-6 lg:pt-[5.5rem]"
            : "min-w-0 pb-28 lg:pb-14 lg:pt-[5.5rem]"
        }
      >
        <div className={isFullscreenChat ? "mx-auto h-full w-full lg:max-w-[1180px]" : "mx-auto w-full max-w-[1080px] px-4 pt-5 sm:px-6 lg:px-10 lg:pt-8"}>
          {!isFullscreenChat && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mb-8">
              <div className="flex min-w-0 items-center gap-3">
                {isDetail && (
                  <Link href={backHref} aria-label="Back" className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-accent-ink shadow-[var(--shadow-card)] transition hover:bg-soft lg:grid">
                    <BackIcon />
                  </Link>
                )}
                <h1 className="title-1 min-w-0 truncate lg:text-[32px]">{title}</h1>
              </div>
              <div className="flex min-w-0 items-center gap-2">
                {incomingLink}
                {shopSwitch}
              </div>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
