"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, ghs, parseBuyerPrompt, post, short } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { ProductVisual } from "./ProductVisual";
import { type ShopHit, useWalletApp } from "./WalletContext";
import { BackIcon, SendIcon, SparkleIcon } from "./WalletIcons";

const SUGGESTIONS = [
  "Kente 6 yards < $80",
  "Stole < $25",
  "Show all",
];

/** Full-viewport mobile AI Shopping Chatbot + 2-pane desktop interface. */
export function AgentChatbot({
  initialQuery,
  onOrderCreated,
  onOpenOrder,
}: {
  initialQuery?: string | null;
  onOrderCreated?: (order: any) => void;
  onOpenOrder?: (orderId: string) => void;
}) {
  const router = useRouter();
  const { health, shopMessages, setShopMessages, resetShopChat, setLastOrderId, reloadAll } = useWalletApp();
  const { data: featuredHits } = usePoll<ShopHit[]>("/api/products/search?q=", 15000);
  const [chatModeLabel, setChatModeLabel] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const ranInitialRef = useRef<string | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [shopMessages, busy]);

  async function handleQuery(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    setShopMessages((m) => [...m, { id: `u_${Date.now()}`, role: "user", text }]);
    setBusy(true);
    try {
      const chatRes = await post<{ reply: string; hits: ShopHit[]; mode?: string; provider?: string }>("/api/agent/chat", { message: text }).catch(() => null);
      if (chatRes && typeof chatRes.reply === "string") {
        if (chatRes.provider && chatRes.provider !== "rule") setChatModeLabel(`${chatRes.provider.toUpperCase()} AI`);
        setShopMessages((m) => [
          ...m,
          {
            id: `a_${Date.now()}`,
            role: "agent",
            text: chatRes.reply,
            hits: (chatRes.hits ?? []).slice(0, 4),
          },
        ]);
        return;
      }

      const showAll = /^(all|show all|browse|catalog|products|list)/i.test(text);
      const { query, maxUsdc } = showAll ? { query: "", maxUsdc: undefined } : parseBuyerPrompt(text);
      const params = new URLSearchParams({ q: query });
      if (maxUsdc !== undefined) params.set("maxUsdc", String(maxUsdc));
      let hits = await api<ShopHit[]>(`/api/products/search?${params}`);
      if (!hits.length && query) {
        hits = await api<ShopHit[]>(`/api/products/search?q=`);
        setShopMessages((m) => [
          ...m,
          {
            id: `a_${Date.now()}`,
            role: "agent",
            text: `No exact match for "${query}"${maxUsdc !== undefined ? ` under $${maxUsdc}` : ""}. Here is everything available right now:`,
            hits: hits.slice(0, 4),
          },
        ]);
      } else {
        setShopMessages((m) => [
          ...m,
          {
            id: `a_${Date.now()}`,
            role: "agent",
            text: `Found ${hits.length} product${hits.length === 1 ? "" : "s"}${maxUsdc !== undefined ? ` within $${maxUsdc}` : ""}. Tap Buy to lock USDC in escrow:`,
            hits: hits.slice(0, 4),
          },
        ]);
      }
    } catch (e: any) {
      setShopMessages((m) => [...m, { id: `e_${Date.now()}`, role: "agent", text: `Search failed: ${e.message}`, error: true }]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const q = initialQuery?.trim();
    if (q && ranInitialRef.current !== q) {
      ranInitialRef.current = q;
      handleQuery(q);
    }
  }, [initialQuery]);

  async function handleBuy(hit: ShopHit) {
    if (busy) return;
    setShopMessages((m) => [...m, { id: `u_buy_${Date.now()}`, role: "user", text: `Approve purchase: ${hit.name} (${hit.priceUsdc} USDC)` }]);
    setBusy(true);
    try {
      const r = await post("/api/agent/buy", { productId: hit.id, deliverTo: "Mum, Adum, Kumasi" });
      const o = r.order;
      setLastOrderId(o.id);
      reloadAll();
      setShopMessages((m) => [
        ...m,
        {
          id: `a_ord_${Date.now()}`,
          role: "agent",
          text: `Locked ${o.amountUsdc} USDC in escrow for ${hit.name} from ${hit.sellerName}.`,
          order: o,
        },
      ]);
      onOrderCreated?.(o);
    } catch (e: any) {
      setShopMessages((m) => [...m, { id: `e_buy_${Date.now()}`, role: "agent", text: e.message, error: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="h-[100dvh] w-full lg:grid lg:h-full lg:grid-cols-[1fr_320px] lg:gap-5">
      {/* Main Full-Viewport Mobile Chat / Desktop Chat Pane */}
      <div className="flex h-full flex-col overflow-hidden bg-[#f5f4f0] lg:rounded-[24px] lg:border lg:border-[#111]/12 lg:bg-white">
        {/* Chatbot Top Header */}
        <div className="flex items-center gap-2.5 bg-[#f4741c] px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-[#111] sm:px-4 lg:pt-3">
          <Link
            href="/demo"
            aria-label="Back to wallet"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#111] transition hover:bg-black/10 lg:hidden"
          >
            <BackIcon />
          </Link>
          <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#fde68a]">
            <SparkleIcon />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#f4741c] bg-[#14b8a6]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-extrabold leading-tight">Shopping Agent</div>
            <div className="truncate text-[11px] font-semibold text-[#111]/75">
              {busy
                ? "Searching & preparing escrow…"
                : chatModeLabel
                  ? `${chatModeLabel} · Max 100 USDC`
                  : health?.modes?.llm && health.modes.llm !== "rule"
                    ? `${String(health.modes.llm).toUpperCase()} AI · Max 100 USDC`
                    : "Max 100 USDC · Verified escrow"}
            </div>
          </div>
          <button
            type="button"
            onClick={resetShopChat}
            className="shrink-0 rounded-full bg-white/90 px-3 py-1 text-[11.5px] font-bold text-[#111] transition hover:bg-white"
          >
            Reset
          </button>
        </div>

        {/* Chat Body */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#f5f4f0] p-3.5 sm:p-4">
          <div className="mx-auto w-fit rounded-full bg-white px-3 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#57534e]">
            Escrow Limit · 100 USDC
          </div>

          {shopMessages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#111] px-3.5 py-2.5 text-[13.5px] font-medium text-white">
                  {m.text}
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex justify-start">
                <div className={`max-w-[96%] space-y-2.5 rounded-2xl rounded-tl-sm border border-[#111]/10 p-3.5 text-[13.5px] ${m.error ? "bg-[#ffe4e6] text-[#9f1239]" : "bg-white text-[#111]"}`}>
                  <p className="leading-snug">{m.text}</p>

                  {m.hits && m.hits.length > 0 && (
                    <div className="space-y-2">
                      {m.hits.map((h) => (
                        <div key={h.id} className="flex items-center gap-2.5 rounded-xl border border-[#111]/10 bg-[#f5f4f0] p-2">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                            <ProductVisual src={h.imageUrl} seed={h.id} alt={h.name} className="h-full w-full" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-bold leading-snug">{h.name}</div>
                            <div className="truncate text-[11px] text-[#57534e]">{h.sellerName} · {h.sellerTown}</div>
                            <div className="text-[11.5px] font-extrabold text-[#0f766e]">{ghs(h.priceGhs)} · {h.priceUsdc} USDC</div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleBuy(h)}
                            className="shrink-0 rounded-full bg-[#f4741c] px-3 py-1.5 text-[11.5px] font-extrabold text-[#111] transition hover:bg-[#ff862e] disabled:opacity-50"
                          >
                            Buy
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {m.order && (
                    <div className="space-y-2 rounded-xl bg-[#ccfbf1] p-3 text-[12.5px]">
                      <div className="flex items-center justify-between font-extrabold">
                        <span>Order {m.order.id}</span>
                        <span>{m.order.amountUsdc} USDC</span>
                      </div>
                      {m.order.links?.pay && (
                        <a href={m.order.links.pay} target="_blank" rel="noreferrer" className="block font-mono text-[11px] text-[#0f766e] underline">
                          tx: {short(m.order.tx?.pay ?? "", 10)}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => (onOpenOrder ? onOpenOrder(m.order.id) : router.push(`/orders/${m.order.id}`))}
                        className="w-full rounded-full bg-white py-1.5 text-[12.5px] font-extrabold text-[#111]"
                      >
                        Track &amp; Confirm Delivery →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ),
          )}

          {busy && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-tl-sm border border-[#111]/10 bg-white px-4 py-2.5">
                <span className="typing inline-flex"><span /><span /><span /></span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Quick prompt chips + Composer */}
        <div className="space-y-2 border-t border-[#111]/10 bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:pb-3">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={busy}
                onClick={() => handleQuery(s)}
                className="shrink-0 rounded-full border border-[#111]/15 bg-[#f5f4f0] px-3 py-1 text-[11.5px] font-semibold text-[#111] transition hover:border-[#f4741c] hover:bg-[#ffedd5]"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); handleQuery(input); }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AI to buy, e.g. kente under $80"
              className="min-w-0 flex-1 rounded-full border border-[#111]/15 bg-[#f5f4f0] px-4 py-2.5 text-[13.5px] text-[#111] placeholder:text-[#57534e] outline-none focus:border-[#f4741c]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f4741c] text-[#111] transition hover:bg-[#ff862e] disabled:opacity-45"
            >
              <SendIcon />
            </button>
          </form>
        </div>
      </div>

      {/* Desktop Companion Right Panel */}
      <aside className="hidden lg:flex lg:flex-col lg:gap-4 lg:overflow-y-auto">
        <div className="rounded-[24px] border border-[#111]/12 bg-white p-5">
          <div className="text-[15px] font-extrabold">Available Inventory</div>
          <p className="mt-1 text-[12px] text-[#57534e]">Click any item to ask the agent to prepare escrow checkout.</p>
          <div className="mt-3.5 space-y-2.5">
            {(featuredHits ?? []).slice(0, 4).map((h) => (
              <button
                key={h.id}
                type="button"
                disabled={busy}
                onClick={() => handleQuery(h.name)}
                className="flex w-full items-center gap-2.5 rounded-xl bg-[#f5f4f0] p-2.5 text-left transition hover:bg-[#ffedd5]"
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                  <ProductVisual src={h.imageUrl} seed={h.id} alt={h.name} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-bold">{h.name}</div>
                  <div className="text-[11px] font-semibold text-[#0f766e]">{ghs(h.priceGhs)} · {h.priceUsdc} USDC</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[24px] border border-[#111]/12 bg-white p-5">
          <div className="text-[14px] font-extrabold">Escrow Guardrails</div>
          <ul className="mt-2.5 space-y-2 text-[12.5px] text-[#57534e]">
            <li>· Spend limit: <strong className="text-[#111]">100 USDC</strong> per order</li>
            <li>· Buyer approval required before signing</li>
            <li>· Funds release only after delivery confirm</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
