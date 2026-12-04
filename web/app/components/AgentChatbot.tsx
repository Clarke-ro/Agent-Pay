"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, ghs, parseBuyerPrompt, post, short } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { useVisualViewport } from "../lib/useVisualViewport";
import { ProductVisual } from "./ProductVisual";
import { type ShopHit, useWalletApp } from "./WalletContext";
import { BackIcon, CloseIcon, SendIcon } from "./WalletIcons";
import { STATUS_LABEL, StatusPill } from "./StatusPill";
import { AnimatePresence, motion } from "motion/react";

const SUGGESTIONS = [
  "What should I buy for Christmas?",
  "Kente, 6 yards, under $80",
  "A stole under $25",
  "Show all products",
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
  const vp = useVisualViewport();
  const {
    health,
    shopMessages,
    setShopMessages,
    resetShopChat,
    setLastOrderId,
    reloadAll,
    buyerOrders,
    shippedBuyerOrders,
    shippedBuyerCount,
    buyerNotice,
    clearBuyerNotice,
  } = useWalletApp();
  const { data: featuredHits } = usePoll<ShopHit[]>("/api/products/search?q=", 15000);
  const [chatModeLabel, setChatModeLabel] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const ranInitialRef = useRef<string | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [shopMessages, busy, vp.height]);

  async function handleQuery(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    setShopMessages((m) => [...m, { id: `u_${Date.now()}`, role: "user", text }]);
    setBusy(true);
    try {
      const chatRes = await post<{ reply: string; hits: ShopHit[]; mode?: string; provider?: string; model?: string; fallbackReason?: string }>("/api/agent/chat", { message: text }).catch(() => null);
      if (chatRes && typeof chatRes.reply === "string") {
        const isLlm = Boolean(chatRes.provider && chatRes.provider !== "rule");
        setChatModeLabel(isLlm ? prettyProvider(chatRes.provider!) : "Catalog search");
        const note =
          !isLlm && chatRes.fallbackReason && chatRes.fallbackReason !== "LLM_API_KEY not set"
            ? `Fallback reason: ${chatRes.fallbackReason}`
            : undefined;
        setShopMessages((m) => [
          ...m,
          {
            id: `a_${Date.now()}`,
            role: "agent",
            text: chatRes.reply,
            ...(note ? { note } : {}),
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

  const statusLine = busy
    ? "Searching sellers and preparing escrow"
    : chatModeLabel
      ? `${chatModeLabel} · 100 USDC limit`
      : health?.modes?.llm && health.modes.llm !== "rule"
        ? `${prettyProvider(String(health.modes.llm))} · 100 USDC limit`
        : "Verified escrow · 100 USDC limit";

  const buyerLabel = (st: string) =>
    st === "shipped" ? "Shipped, confirm delivery" : st === "paid" ? "Waiting for seller" : ["paid_out", "released", "payout_pending"].includes(st) ? "Settled" : st === "refunded" ? "Refunded" : STATUS_LABEL[st] ?? st;

  return (
    <div
      style={vp.height ? { height: `${vp.height}px`, transform: vp.offsetTop ? `translateY(${vp.offsetTop}px)` : undefined } : undefined}
      className="h-[100dvh] w-full overscroll-none lg:grid lg:h-full lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6"
    >
      {/* Chat pane */}
      <div className="flex h-full flex-col overflow-hidden bg-paper lg:card lg:bg-surface">
        {/* Header */}
        <header className="frosted hairline-b relative z-10 pt-[env(safe-area-inset-top)] lg:pt-0">
          <div className="flex h-14 items-center gap-1.5 px-2 sm:px-4">
            <Link href="/demo" aria-label="Back to wallet" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-accent transition-colors hover:bg-black/5 lg:hidden">
              <BackIcon />
            </Link>
            <div className="min-w-0 flex-1 pl-1">
              <div className="truncate text-[16px] font-semibold leading-tight">Shopping agent</div>
              <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${busy ? "animate-pulse bg-warning" : "bg-accent"}`} />
                <span className="truncate">{statusLine}</span>
              </div>
            </div>
            <Link
              href="/purchases"
              onClick={() => clearBuyerNotice()}
              aria-label={shippedBuyerCount > 0 ? `${shippedBuyerCount} shipped purchases ready for delivery confirmation` : "Purchases"}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[14px] font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              Orders
              <span className={`count ${shippedBuyerCount > 0 ? "" : "!bg-soft !text-ink-2"}`}>{shippedBuyerCount > 0 ? shippedBuyerCount : buyerOrders.length}</span>
            </Link>
            <button type="button" onClick={resetShopChat} className="shrink-0 rounded-full px-2.5 py-1.5 text-[14px] font-medium text-accent transition-colors hover:bg-accent-soft">
              Reset
            </button>
          </div>
        </header>

        {/* Shipped notice */}
        <AnimatePresence initial={false}>
          {(buyerNotice || shippedBuyerCount > 0) && (() => {
            const shippedTarget = buyerNotice?.orderId ?? shippedBuyerOrders[0]?.id;
            const shippedName = buyerNotice?.productName ?? shippedBuyerOrders[0]?.product?.name ?? "Your order";
            if (!shippedTarget) return null;
            return (
              <motion.div
                key="shipped"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden bg-accent-soft"
              >
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
                  <span className="min-w-0 truncate text-ink">
                    <span className="font-semibold">Shipped.</span> {shippedName} is on its way.
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href={shippedBuyerCount > 1 ? "/purchases" : `/orders/${shippedTarget}`}
                      onClick={() => clearBuyerNotice()}
                      className="btn-primary !px-3 !py-1.5 !text-[12.5px]"
                    >
                      {shippedBuyerCount > 1 ? `Confirm ${shippedBuyerCount}` : "Confirm delivery"}
                    </Link>
                    {buyerNotice && (
                      <button type="button" onClick={() => clearBuyerNotice()} aria-label="Dismiss" className="grid h-7 w-7 place-items-center rounded-full text-accent hover:bg-black/5">
                        <CloseIcon />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>

        {/* Conversation */}
        <div className="flex-1 overflow-y-auto bg-paper">
          <div className="mx-auto w-full max-w-[720px] space-y-3 px-3.5 py-5 sm:px-5">
            <div className="text-center text-[11.5px] font-medium text-faint">Agent spend limit 100 USDC per order · You approve every payment</div>

            {shopMessages.map((m) =>
              m.role === "user" ? (
                <motion.div key={m.id} {...MSG_IN} className="flex justify-end" style={{ transformOrigin: "right bottom" }}>
                  <div className="max-w-[80%] rounded-[20px] rounded-br-[6px] bg-accent px-4 py-2.5 text-[15px] leading-snug text-on-accent">{m.text}</div>
                </motion.div>
              ) : (
                <motion.div key={m.id} {...MSG_IN} className="flex justify-start" style={{ transformOrigin: "left bottom" }}>
                  <div className={`w-full max-w-[92%] space-y-3 rounded-[20px] rounded-bl-[6px] px-4 py-3 text-[15px] sm:max-w-[85%] ${m.error ? "bg-negative-soft text-negative" : "bg-surface text-ink shadow-[var(--shadow-card)]"}`}>
                    <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                    {m.note && <p className="text-[12px] text-muted">{m.note}</p>}

                    {m.hits && m.hits.length > 0 && (
                      <ul className="-mx-1 divide-y divide-line">
                        {m.hits.map((h) => (
                          <li key={h.id} className="flex items-center gap-3 px-1 py-2.5 first:pt-1 last:pb-0.5">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[10px] bg-soft">
                              <ProductVisual src={h.imageUrl} seed={h.id} alt={h.name} className="h-full w-full" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-[14px] font-medium leading-snug">{h.name}</div>
                              <div className="truncate text-[12px] text-muted">{h.sellerName} · {h.sellerTown}</div>
                              <div className="num text-[13px] font-semibold">{h.priceUsdc} USDC <span className="font-normal text-muted">· {ghs(h.priceGhs)}</span></div>
                            </div>
                            <button type="button" disabled={busy} onClick={() => handleBuy(h)} className="btn-primary !px-4 !py-2 !text-[13px]">
                              Buy
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {m.order && (() => {
                      const live = buyerOrders.find((o) => o.id === m.order.id) ?? m.order;
                      const st = live.status ?? m.order.status;
                      return (
                        <div className="well space-y-3 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="mono !break-normal text-muted">{m.order.id}</span>
                            <span className="num text-[15px] font-semibold">{m.order.amountUsdc} USDC</span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <StatusPill status={st} label={buyerLabel(st)} />
                            {m.order.links?.pay && (
                              <a href={m.order.links.pay} target="_blank" rel="noreferrer" className="mono link !break-normal !text-[11.5px]">
                                {short(m.order.tx?.pay ?? "", 8)}
                              </a>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => (onOpenOrder ? onOpenOrder(m.order.id) : router.push(`/orders/${m.order.id}`))}
                              className={`${st === "shipped" ? "btn-primary" : "btn-dark"} btn-sm flex-1`}
                            >
                              {st === "shipped" ? "Confirm delivery" : "Track order"}
                            </button>
                            <Link href="/purchases" className="btn-quiet btn-sm !bg-surface">
                              All orders
                            </Link>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </motion.div>
              ),
            )}

            <AnimatePresence>
              {busy && (
                <motion.div key="typing" {...MSG_IN} exit={{ opacity: 0 }} className="flex justify-start">
                  <div className="rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-3 shadow-[var(--shadow-card)]">
                    <span className="typing inline-flex"><span /><span /><span /></span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={endRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="frosted hairline-t px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 lg:pb-3.5">
          <div className="mx-auto w-full max-w-[720px] space-y-2.5">
            <div className="-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" disabled={busy} onClick={() => handleQuery(s)} className="chip">
                  {s}
                </button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleQuery(input); }} className="flex items-center gap-2">
              <label htmlFor="agent-input" className="sr-only">Message the shopping agent</label>
              <input
                id="agent-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onFocus={() => setTimeout(() => endRef.current?.scrollIntoView({ block: "end" }), 140)}
                placeholder="Ask for anything, like kente under $80"
                className="field !rounded-full !py-2.5"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send message"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-[background-color,transform,opacity] duration-150 hover:bg-accent-hover active:scale-95 disabled:opacity-30"
              >
                <SendIcon />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Desktop side panel */}
      <aside className="hidden lg:flex lg:flex-col lg:gap-5 lg:overflow-y-auto lg:pb-1">
        <section className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="title-3">Your purchases</h2>
            <Link href="/purchases" className="text-[13px] font-medium text-accent hover:underline">
              See all {buyerOrders.length}
            </Link>
          </div>
          {buyerOrders.length === 0 ? (
            <p className="mt-2 text-[13px] text-muted">Orders you approve in the chat appear here, so you can track them and confirm delivery.</p>
          ) : (
            <ul className="-mx-2 mt-2">
              {buyerOrders.slice(0, 4).map((o) => (
                <li key={o.id}>
                  <Link href={`/orders/${o.id}`} className="row-link !py-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium">{o.product?.name ?? o.id}</div>
                      <div className="num text-[12px] text-muted">{o.amountUsdc} USDC · {ghs(o.amountGhs)}</div>
                    </div>
                    <StatusPill status={o.status} label={buyerLabel(o.status)} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="title-3">Available now</h2>
          <p className="mt-1 text-[13px] text-muted">Pick an item and the agent prepares an escrow checkout.</p>
          <ul className="-mx-2 mt-3">
            {(featuredHits ?? []).slice(0, 5).map((h) => (
              <li key={h.id}>
                <button type="button" disabled={busy} onClick={() => handleQuery(h.name)} className="row-link w-full !py-2 text-left disabled:opacity-50">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-soft">
                    <ProductVisual src={h.imageUrl} seed={h.id} alt={h.name} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">{h.name}</div>
                    <div className="num truncate text-[12px] text-muted">{h.priceUsdc} USDC · {h.sellerName}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="title-3">Escrow guardrails</h2>
          <dl className="mt-3 space-y-2.5 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-muted">Spend limit</dt><dd className="num font-medium">100 USDC per order</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Payment</dt><dd className="font-medium">Only after you approve</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Release</dt><dd className="font-medium">After delivery is confirmed</dd></div>
          </dl>
        </section>
      </aside>
    </div>
  );
}

const MSG_IN = {
  initial: { opacity: 0, y: 8, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: "spring" as const, stiffness: 420, damping: 34 },
};

function prettyProvider(p: string) {
  const v = p.toLowerCase();
  if (v.includes("gemini")) return "Gemini";
  if (v.includes("openai") || v.includes("gpt")) return "OpenAI";
  if (v.includes("grok") || v.includes("xai")) return "Grok";
  if (v.includes("claude") || v.includes("anthropic")) return "Claude";
  return p.charAt(0).toUpperCase() + p.slice(1);
}
