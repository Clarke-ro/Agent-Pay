"use client";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { post } from "../lib/api";
import { type Featured, useFeatured } from "../lib/useFeatured";
import { usePoll } from "../lib/usePoll";

export type WaMsg = { out: boolean; text: string; photo?: string; time: string };
export type ShopHit = {
  id: string;
  name: string;
  priceGhs: number;
  priceUsdc: string;
  imageUrl?: string;
  sellerId: string;
  sellerName: string;
  sellerTown: string;
};
export type ShopChatEntry =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "agent"; text: string; hits?: ShopHit[]; order?: any; error?: boolean };

const INITIAL_SHOP_MSG: ShopChatEntry = {
  id: "welcome",
  role: "agent",
  text: "Hi! Tell me what you want to buy and your budget — I'll find WhatsApp sellers and lock USDC in escrow after you tap Buy.",
};

const nowTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

type WalletContextValue = {
  role: "seller" | "buyer";
  setRole: (role: "seller" | "buyer") => void;
  sellerId: string;
  setSelectedSeller: (id: string) => void;
  activeSeller: { id: string; name: string; town: string };
  featured: Featured;
  sellers: any[] | null;
  health: any;
  orders: any[] | null;
  credit: any;
  messages: any[] | null;
  reloadAll: () => void;
  lastOrderId: string | null;
  setLastOrderId: (id: string | null) => void;
  backHref: string;
  // Shared WhatsApp onboarding state
  waChatId: string;
  waMsgs: WaMsg[];
  waStep: number;
  waTyping: boolean;
  waListing: string | null;
  waProducts: any[];
  sendWaOnboard: (raw: string, photo?: string, advanceScript?: boolean) => Promise<void>;
  resetWaOnboard: () => void;
  // Shared AI Agent Shop chat state
  shopMessages: ShopChatEntry[];
  setShopMessages: React.Dispatch<React.SetStateAction<ShopChatEntry[]>>;
  resetShopChat: () => void;
};

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletAppProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const featured = useFeatured();

  const [selectedSeller, setSelectedSellerState] = useState<string | null>(null);
  const sellerId = selectedSeller ?? featured.sellerId;

  const [role, setRole] = useState<"seller" | "buyer">("seller");
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<string[]>([]);

  const { data: sellers } = usePoll<any[]>("/api/sellers", 15000);
  const { data: health, reload: reloadHealth } = usePoll<any>("/api/health", 10000);
  const { data: orders, reload: reloadOrders } = usePoll<any[]>(`/api/sellers/${sellerId}/orders`, 2500);
  const { data: credit, reload: reloadCredit } = usePoll<any>(`/api/sellers/${sellerId}/credit`, 4000);
  const { data: messages, reload: reloadMessages } = usePoll<any[]>(`/api/sellers/${sellerId}/messages`, 4000);

  // WhatsApp onboarding state preserved across route transitions
  const [waChatId, setWaChatId] = useState(() => `wa-demo-${Math.random().toString(36).slice(2, 8)}`);
  const [waMsgs, setWaMsgs] = useState<WaMsg[]>([]);
  const [waStep, setWaStep] = useState(0);
  const [waTyping, setWaTyping] = useState(false);
  const [waListing, setWaListing] = useState<string | null>(null);
  const [waProducts, setWaProducts] = useState<any[]>([]);

  // AI Shop state preserved across route transitions
  const [shopMessages, setShopMessages] = useState<ShopChatEntry[]>([INITIAL_SHOP_MSG]);

  useEffect(() => {
    setHistoryStack((prev) => {
      if (prev[prev.length - 1] === pathname) return prev;
      return [...prev.slice(-8), pathname];
    });
    if (pathname === "/shop" || pathname.startsWith("/orders/")) setRole("buyer");
    else if (pathname === "/onboard" || pathname.startsWith("/phone/") || pathname.startsWith("/sellers/") || pathname.startsWith("/passport/")) {
      setRole("seller");
    }
  }, [pathname]);

  const setSelectedSeller = useCallback((id: string) => {
    setSelectedSellerState(id);
  }, []);

  const reloadAll = useCallback(() => {
    reloadHealth();
    reloadOrders();
    reloadCredit();
    reloadMessages();
  }, [reloadHealth, reloadOrders, reloadCredit, reloadMessages]);

  const sendWaOnboard = useCallback(
    async (raw: string, photo?: string, advanceScript = false) => {
      const text = raw.trim();
      if (!text || waTyping) return;
      const usedPhoto = photo;
      setWaMsgs((m) => [...m, { out: true, text, photo: usedPhoto, time: nowTime() }]);
      setWaTyping(true);
      try {
        const r = await post("/api/onboard/message", { chatId: waChatId, text });
        await new Promise((res) => setTimeout(res, 300));
        setWaMsgs((m) => [...m, ...r.replies.map((t: string) => ({ out: false, text: t, time: nowTime() }))]);
        const prods = r.state?.data?.products ?? [];
        setWaProducts(prods);
        const sid = r.state?.data?.sellerId ?? null;
        if (!sid) setWaListing(null);
        else if (sid !== waListing) {
          setWaListing(sid);
          setSelectedSellerState(sid);
        }
        const srvState = r.state?.state;
        const syncedStep =
          srvState === "name" ? 1
          : srvState === "town" ? 2
          : srvState === "momo" ? 3
          : srvState === "products" ? Math.min(7, 4 + prods.length)
          : srvState === "confirm" ? 8
          : srvState === "live" ? 9
          : advanceScript ? waStep + 1 : waStep;
        setWaStep(syncedStep);
      } catch (e: any) {
        setWaMsgs((m) => [...m, { out: false, text: `Couldn't reach server: ${e.message}. Try again.`, time: nowTime() }]);
      } finally {
        setWaTyping(false);
      }
    },
    [waChatId, waListing, waStep, waTyping],
  );

  const resetWaOnboard = useCallback(() => {
    setWaChatId(`wa-demo-${Math.random().toString(36).slice(2, 8)}`);
    setWaMsgs([]);
    setWaStep(0);
    setWaListing(null);
    setWaProducts([]);
  }, []);

  const resetShopChat = useCallback(() => {
    setShopMessages([INITIAL_SHOP_MSG]);
  }, []);

  const activeSeller = sellers?.find((s) => s.id === sellerId) ?? {
    id: sellerId,
    name: featured.name,
    town: featured.town,
  };

  // Previous route within the app shell (fallback to Wallet home)
  const prevRoute = historyStack.length >= 2 ? historyStack[historyStack.length - 2] : null;
  const backHref = pathname.startsWith("/orders/") && prevRoute && prevRoute !== pathname ? prevRoute : "/demo";

  return (
    <WalletContext.Provider
      value={{
        role,
        setRole,
        sellerId,
        setSelectedSeller,
        activeSeller,
        featured,
        sellers,
        health,
        orders,
        credit,
        messages,
        reloadAll,
        lastOrderId,
        setLastOrderId,
        backHref,
        waChatId,
        waMsgs,
        waStep,
        waTyping,
        waListing,
        waProducts,
        sendWaOnboard,
        resetWaOnboard,
        shopMessages,
        setShopMessages,
        resetShopChat,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWalletApp() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWalletApp must be used inside WalletAppProvider");
  return ctx;
}
