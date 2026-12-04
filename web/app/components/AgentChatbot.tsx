"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, ghs, parseBuyerPrompt, post, short } from "../lib/api";
import { ProductVisual } from "./ProductVisual";
import { type ShopHit, useWalletApp } from "./WalletContext";
import { SendIcon, SparkleIcon } from "./WalletIcons";

const SUGGESTIONS = [
  "Kente 6 yards < $80",
  "Stole < $25",
  "Show all",
];

/** Mobile-first AI Shopping Chatbot: search WhatsApp sellers, approve, and pay USDC into escrow. */
export function AgentChatbot({
  embedded = false,
  initialQuery,
  onOrderCreated,
  onOpenOrder,
}: {
  embedded?: boolean;
  initialQuery?: string | null;
  onOrderCreated?: (order: any) => void;
  onOpenOrder?: (orderId: string) => void;
}) {
  const router = useRouter();
  const { shopMessages, setShopMessages, resetShopChat, setLastOrderId, reloadAll } = useWalletApp();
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

  const heightCls = embedded
    ? "h-[calc(100dvh-21rem)] min-h-[310px] max-h-[450px]"
    : "h-[calc(100dvh-13.5rem)] min-h-[380px] max-h-[560px]";

  return (
    <div className={`flex ${heightCls} flex-col overflow-hidden rounded-[28px] border-2 border-[#111] bg-white shadow-[0_5px_0_#111]`}>
      {/* Chatbot header */}
      <div className="flex items-center gap-3 border-b-2 border-[#111] bg-[#f4741c] px-4 py-3 text-[#111]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border-2 border-[#111] bg-[#fde68a]">
          <SparkleIcon />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-extrabold">Shopping Agent</div>
          <div className="truncate text-[11.5px] font-semibold text-[#111]/80">Max 100 USDC · Escrow</div>
        </div>
        <button
          type="button"
          onClick={resetShopChat}
          className="rounded-full border-2 border-[#111] bg-white px-2.5 py-1 text-[11.5px] font-bold"
        >
          Reset
        </button>
      </div>

      {/* Chat body */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#f5f4f0] p-3.5">
        {shopMessages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[82%] rounded-2xl rounded-tr-sm border-2 border-[#111] bg-[#111] px-3.5 py-2.5 text-[13.5px] font-medium text-white shadow-[0_2px_0_#f4741c]">
                {m.text}
              </div>
            </div>
          ) : (
            <div key={m.id} className="flex justify-start">
              <div className={`max-w-[96%] space-y-2.5 rounded-2xl rounded-tl-sm border-2 border-[#111] p-3 text-[13.5px] shadow-[0_3px_0_#111] ${m.error ? "bg-[#ffe4e6] text-[#9f1239]" : "bg-white text-[#111]"}`}>
                <p className="leading-snug">{m.text}</p>

                {m.hits && m.hits.length > 0 && (
                  <div className="space-y-2">
                    {m.hits.map((h) => (
                      <div key={h.id} className="flex items-center gap-2 rounded-xl border-2 border-[#111]/20 bg-[#f5f4f0] p-2">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#111]/20 sm:h-12 sm:w-12">
                          <ProductVisual src={h.imageUrl} seed={h.id} alt={h.name} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-bold leading-snug sm:text-[13px]">{h.name}</div>
                          <div className="truncate text-[11px] text-[#57534e]">{h.sellerName} · {h.sellerTown}</div>
                          <div className="text-[11px] font-extrabold text-[#0f766e]">{ghs(h.priceGhs)} · {h.priceUsdc} USDC</div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleBuy(h)}
                          className="shrink-0 rounded-full border-2 border-[#111] bg-[#f4741c] px-2.5 py-1 text-[11.5px] font-extrabold text-[#111] shadow-[0_2px_0_#111] disabled:opacity-50 sm:px-3 sm:py-1.5"
                        >
                          Buy
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {m.order && (
                  <div className="space-y-2 rounded-xl border-2 border-[#111] bg-[#ccfbf1] p-3 text-[12.5px]">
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
                      className="w-full rounded-full border-2 border-[#111] bg-white py-1.5 text-[12.5px] font-extrabold shadow-[0_2px_0_#111]"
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
            <div className="rounded-2xl rounded-tl-sm border-2 border-[#111] bg-white px-4 py-2.5 shadow-[0_2px_0_#111]">
              <span className="typing inline-flex"><span /><span /><span /></span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick prompt chips + Input composer */}
      <div className="space-y-2 border-t-2 border-[#111] bg-white p-3">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy}
              onClick={() => handleQuery(s)}
              className="shrink-0 rounded-full border border-[#111]/30 bg-[#f5f4f0] px-3 py-1 text-[11.5px] font-semibold text-[#111] hover:border-[#111] hover:bg-[#ffedd5]"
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
            className="min-w-0 flex-1 rounded-full border-2 border-[#111] bg-[#f5f4f0] px-4 py-2 text-[13.5px] text-[#111] placeholder:text-[#57534e] outline-none"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send message"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-[#111] bg-[#f4741c] text-[#111] shadow-[0_2px_0_#111] disabled:opacity-45"
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </div>
  );
}
