"use client";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { post } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { useVisualViewport } from "../lib/useVisualViewport";
import { Bubble, Typing } from "./Phone";
import { MomoNotification } from "./Moments";
import { Swatch } from "./Swatch";
import { useWalletApp } from "./WalletContext";
import {
  BackIcon,
  CameraIcon,
  PhoneCallIcon,
  SendIcon,
  VideoCallIcon,
} from "./WalletIcons";

type ServerMsg = { id: number; kind: "whatsapp" | "momo"; direction: "in" | "out"; text: string; createdAt: string };

const fmtTime = (s: string) => new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const SCRIPT: { text: string; photo?: string }[] = [
  { text: "Hi" },
  { text: "Efua's Kente House" },
  { text: "Bonwire" },
  { text: "024 555 0199" },
  { text: "Kente, 6 yards, 900 cedis", photo: "efua-1" },
  { text: "Kente stole, 220 cedis", photo: "efua-2" },
  { text: "Kente bag, 160 cedis", photo: "efua-3" },
  { text: "DONE" },
  { text: "OK" },
];

const ONBOARD_MILESTONES = [
  { label: "Start chat (Hi)", doneAt: 1 },
  { label: "Shop name & town", doneAt: 3 },
  { label: "MTN MoMo number", doneAt: 4 },
  { label: "Product photos & prices", doneAt: 8 },
  { label: "Publish live store", doneAt: 9 },
];

function CheckTicks() {
  return (
    <svg width="15" height="9" viewBox="0 0 16 10" className="ml-1 inline-block translate-y-[1px]" aria-hidden>
      <path d="M1.2 5.2 3.5 7.5 8.2 1.5" fill="none" stroke="#53bdeb" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.2 5.2 8.5 7.5 13.2 1.5" fill="none" stroke="#53bdeb" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Full-viewport mobile WhatsApp interface + 2-pane desktop workspace:
 * 1) Seller Onboarding chat (/api/onboard/message)
 * 2) Seller Order Alerts & MoMo SMS (/api/sellers/:id/messages & /reply)
 */
export function WhatsAppView({
  sellerId,
  initialTab = "onboard",
}: {
  sellerId: string;
  initialTab?: "onboard" | "alerts";
}) {
  const router = useRouter();
  const inputId = useId();
  const vp = useVisualViewport();
  const [tab, setTab] = useState<"onboard" | "alerts">(initialTab);
  const { activeSeller, waMsgs, waStep, waTyping, waListing, waProducts, sendWaOnboard, resetWaOnboard, reloadAll } = useWalletApp();

  const [input, setInput] = useState("");
  const [attachPhoto, setAttachPhoto] = useState(false);

  const { data: serverMsgs, reload: reloadAlerts } = usePoll<ServerMsg[]>(
    tab === "alerts" ? `/api/sellers/${sellerId}/messages` : null,
    1200,
  );
  const { data: orders, reload: reloadOrders } = usePoll<any[]>(
    tab === "alerts" ? `/api/sellers/${sellerId}/orders` : null,
    1500,
  );
  const [replyText, setReplyText] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [alertErr, setAlertErr] = useState<string | null>(null);
  const [toast, setToast] = useState<ServerMsg | null>(null);
  const seenMomo = useRef<number | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevWaLen = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const requested = new URLSearchParams(window.location.search).get("order");
    if (requested) setSelectedOrderId(requested);
  }, [sellerId, initialTab]);

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  useEffect(() => {
    seenMomo.current = null;
    prevWaLen.current = 0;
    setToast(null);
  }, [sellerId]);

  useEffect(() => {
    if (tab !== "onboard") return;
    const el = scroller.current?.parentElement;
    el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [waMsgs, waTyping, tab, vp.height]);

  useEffect(() => {
    if (tab !== "alerts" || !serverMsgs) return;
    const lastMomo = [...serverMsgs].reverse().find((m) => m.kind === "momo");
    if (seenMomo.current === null) seenMomo.current = lastMomo?.id ?? 0;
    else if (lastMomo && lastMomo.id > seenMomo.current) {
      seenMomo.current = lastMomo.id;
      setToast(lastMomo);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 7000);
    }
    const waCount = serverMsgs.filter((m) => m.kind === "whatsapp").length;
    if (waCount > prevWaLen.current) {
      prevWaLen.current = waCount;
      const el = scroller.current?.parentElement;
      el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [serverMsgs, tab]);

  async function handleSendOnboard(raw: string, photo?: string, advanceScript = false) {
    const usedPhoto = photo ?? (attachPhoto ? `photo-${waMsgs.length + 1}` : undefined);
    setInput("");
    setAttachPhoto(false);
    await sendWaOnboard(raw, usedPhoto, advanceScript);
  }

  const paidOrders = (orders ?? []).filter((o) => o.status === "paid");
  const selectedPaidOrder = (selectedOrderId ? paidOrders.find((o) => o.id === selectedOrderId) : null) ?? paidOrders[0] ?? null;
  const awaitingBuyerDeliveryCount = (orders ?? []).filter((o) => o.status === "shipped").length;

  async function sendAlertReply(raw: string, explicitOrderId?: string) {
    const text = raw.trim();
    if (!text || sendingAlert) return;
    setSendingAlert(true);
    setAlertErr(null);
    const targetOrderId = explicitOrderId ?? selectedPaidOrder?.id;
    try {
      await post(`/api/sellers/${sellerId}/reply`, {
        text,
        ...(targetOrderId ? { orderId: targetOrderId } : {}),
      });
      setReplyText("");
      await Promise.all([reloadAlerts(), reloadOrders()]);
      reloadAll();
    } catch (e: any) {
      setAlertErr(e.message);
    } finally {
      setSendingAlert(false);
    }
  }

  function switchTab(next: "onboard" | "alerts") {
    setTab(next);
    router.push(next === "onboard" ? "/onboard" : `/phone/${sellerId}`);
  }

  const nextScript = SCRIPT[waStep];
  const waAlerts = (serverMsgs ?? []).filter((m) => m.kind === "whatsapp");
  const momoAlerts = (serverMsgs ?? []).filter((m) => m.kind === "momo");
  const latestMomo = momoAlerts[momoAlerts.length - 1] ?? null;

  return (
    <div
      style={vp.height ? { height: `${vp.height}px`, transform: vp.offsetTop ? `translateY(${vp.offsetTop}px)` : undefined } : undefined}
      className="h-[100dvh] w-full overscroll-none lg:grid lg:h-full lg:grid-cols-[1fr_330px] lg:gap-5"
    >
      {/* Main Full-Viewport Phone / Desktop Chat Pane */}
      <div className="relative flex h-full flex-col overflow-hidden bg-wa-bg lg:rounded-[24px] lg:border lg:border-[#111]/12">
        {/* MoMo SMS Notification Toast Overlay */}
        <AnimatePresence>
          {toast && (
            <div className="absolute inset-x-3 top-20 z-30 lg:top-16">
              <MomoNotification
                amount={Number(toast.text.match(/GH₵\s?([\d,]+)/)?.[1]?.replace(/,/g, "") ?? 0)}
                onClose={() => setToast(null)}
              />
            </div>
          )}
        </AnimatePresence>

        {/* WhatsApp Top Bar */}
        <div className="flex items-center gap-2.5 bg-wa-head px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] text-white sm:px-4 lg:pt-2.5">
          <Link
            href={tab === "alerts" ? "/incoming" : "/demo"}
            aria-label={tab === "alerts" ? "Back to incoming orders" : "Back to wallet"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white transition hover:bg-white/15 lg:hidden"
          >
            <BackIcon />
          </Link>
          <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 text-[12px] font-bold">
            AP
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-wa-head bg-[#3fcf8e]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14.5px] font-bold leading-tight">AgentPay</div>
            <div className="truncate text-[11px] text-white/80">
              {waTyping ? "typing…" : "Business · online"}
            </div>
          </div>

          <div className="hidden items-center gap-1 text-white/80 sm:flex" aria-hidden>
            <span className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><VideoCallIcon /></span>
            <span className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><PhoneCallIcon /></span>
          </div>

          <div className="flex shrink-0 rounded-full bg-black/20 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => switchTab("onboard")}
              className={`rounded-full px-2.5 py-1 transition ${tab === "onboard" ? "bg-white text-[#0b5c4f]" : "text-white/80 hover:text-white"}`}
            >
              Onboard
            </button>
            <button
              type="button"
              onClick={() => switchTab("alerts")}
              className={`rounded-full px-2.5 py-1 transition ${tab === "alerts" ? "bg-white text-[#0b5c4f]" : "text-white/80 hover:text-white"}`}
            >
              Alerts
            </button>
          </div>
        </div>

        {/* Mobile inline MoMo SMS Banner when in Alerts tab */}
        {tab === "alerts" && latestMomo && (
          <div className="flex items-center gap-2.5 border-b border-black/10 bg-[#fffae0] px-3.5 py-2 text-[12px] text-[#111] lg:hidden">
            <span className="shrink-0 rounded bg-momo px-1.5 py-0.5 text-[10px] font-extrabold">MoMo</span>
            <span className="min-w-0 flex-1 truncate font-medium">{latestMomo.text}</span>
            <span className="shrink-0 text-[10.5px] text-[#57534e]">{fmtTime(latestMomo.createdAt)}</span>
          </div>
        )}

        {/* Chat Thread Wallpaper Area */}
        <div className="grain flex-1 space-y-2.5 overflow-y-auto px-3 py-3 sm:px-4">
          <div className="mx-auto w-fit rounded-full bg-white/85 px-3 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#54656f]">
            Today
          </div>
          <div className="mx-auto w-fit rounded-lg bg-[#fdf4c5] px-3 py-1 text-center text-[11px] text-[#54656f]">
            Simulated WhatsApp channel · Demo sandbox
          </div>

          {tab === "onboard" ? (
            <>
              {waMsgs.length === 0 && (
                <div className="mx-auto mt-6 max-w-[280px] rounded-xl bg-white/95 px-4 py-3 text-center text-[13px] text-[#54656f]">
                  Send <strong>Hi</strong> below to onboard your shop on WhatsApp.
                </div>
              )}
              {waMsgs.map((m, i) => (
                <Bubble key={i} out={m.out}>
                  {m.photo && <Swatch seed={m.photo} className="-mx-1 -mt-0.5 mb-1.5 h-32 w-52 rounded-[10px]" />}
                  <div>{m.text}</div>
                  <div className="mt-0.5 flex items-center justify-end text-[10px] text-[#667781]">
                    {m.time}
                    {m.out && <CheckTicks />}
                  </div>
                </Bubble>
              ))}
              {waTyping && <Typing />}
            </>
          ) : (
            <>
              {waAlerts.length === 0 && (
                <div className="mx-auto mt-8 w-fit rounded-xl bg-white px-4 py-2.5 text-[12.5px] text-[#54656f]">
                  No order alerts yet for {activeSeller.name}.
                </div>
              )}
              {waAlerts.map((m) => (
                <Bubble key={m.id} out={m.direction === "in"}>
                  <div>{m.text}</div>
                  <div className="mt-0.5 flex items-center justify-end text-[10px] text-[#667781]">
                    {fmtTime(m.createdAt)}
                    {m.direction === "in" && <CheckTicks />}
                  </div>
                </Bubble>
              ))}
            </>
          )}
          <div ref={scroller} />
        </div>

        {/* Live Store Banner inside Onboard */}
        {tab === "onboard" && waListing && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 bg-[#d9fdd3] px-3.5 py-2 text-[12px] text-[#111b21]">
            <span className="font-bold">Shop live ({waProducts.length} items)</span>
            <div className="flex flex-wrap gap-1.5">
              <Link href="/demo" className="rounded-full bg-[#0b5c4f] px-3 py-1 text-[11px] font-bold text-white">
                Open Wallet →
              </Link>
              <Link href={`/sellers/${waListing}`} className="rounded-full border border-[#111]/20 bg-white px-2.5 py-1 text-[11px] font-bold">
                Catalog
              </Link>
              <Link href="/shop" className="rounded-full bg-[#f4741c] px-2.5 py-1 text-[11px] font-bold text-[#111]">
                AI Shop
              </Link>
            </div>
          </div>
        )}

        {/* Composer Strip */}
        <div className="space-y-2 border-t border-black/5 bg-[#f0f2f5] px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 lg:pb-2.5">
          {tab === "onboard" ? (
            <>
              {attachPhoto && (
                <div className="flex items-center justify-between rounded-xl border border-[#0b5c4f]/25 bg-[#d9fdd3] px-3 py-1.5 text-[11.5px] font-semibold text-[#0b5c4f]">
                  <span>Sample product photo attached</span>
                  <button type="button" onClick={() => setAttachPhoto(false)} className="underline">Remove</button>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                {nextScript ? (
                  <button
                    type="button"
                    disabled={waTyping}
                    onClick={() => handleSendOnboard(nextScript.text, nextScript.photo, true)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[#f4741c] bg-white px-3 py-1.5 text-left text-[12.5px] text-[#111b21] disabled:opacity-50"
                  >
                    <span className="shrink-0 rounded-full bg-[#f4741c] px-2 py-0.5 text-[10.5px] font-extrabold text-[#111]">Quick send</span>
                    <span className="truncate font-medium">{nextScript.photo ? `Photo: ${nextScript.text}` : nextScript.text}</span>
                  </button>
                ) : (
                  <div className="flex-1 px-1 text-[12px] font-semibold text-[#0b5c4f]">Shop is live and searchable by AI agents.</div>
                )}
                <button
                  type="button"
                  onClick={resetWaOnboard}
                  className="shrink-0 rounded-full border border-black/15 bg-white px-3 py-1.5 text-[11px] font-bold text-[#54656f] hover:text-[#111]"
                >
                  {waListing ? "Onboard another" : "Restart"}
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = input.trim();
                  if (val) handleSendOnboard(val);
                  else if (nextScript) handleSendOnboard(nextScript.text, nextScript.photo, true);
                }}
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  title="Attach product photo"
                  onClick={() => setAttachPhoto((v) => !v)}
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition ${
                    attachPhoto ? "border-[#0b5c4f] bg-[#d9fdd3] text-[#0b5c4f]" : "border-black/10 bg-white text-[#54656f]"
                  }`}
                >
                  <CameraIcon />
                </button>
                <label className="sr-only" htmlFor={inputId}>WhatsApp message</label>
                <input
                  id={inputId}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setTimeout(() => scroller.current?.scrollIntoView({ block: "end" }), 140)}
                  placeholder={attachPhoto ? "Caption + price (e.g. Kente, 900 cedis)" : "Type a message"}
                  className="min-w-0 flex-1 rounded-full bg-white px-4 py-2.5 text-[16px] text-[#111b21] placeholder:text-[#667781] outline-none ring-1 ring-black/10 transition focus:ring-2 focus:ring-[#0b5c4f]/35 lg:text-[13.5px]"
                />
                <button
                  type="submit"
                  disabled={waTyping || (!input.trim() && !nextScript)}
                  aria-label="Send"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-wa-head text-white transition active:scale-95 disabled:opacity-45"
                >
                  <SendIcon />
                </button>
              </form>
            </>
          ) : (
            <>
              {selectedPaidOrder && (
                <div className="space-y-2 rounded-2xl border border-[#111]/12 bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#0b5c4f]">
                        Incoming Agent Purchase · Ready to Ship
                      </div>
                      <div className="text-[13px] font-extrabold text-[#111]">
                        {selectedPaidOrder.product?.name ?? "Escrow Order"} · GH₵ {Number(selectedPaidOrder.amountGhs).toLocaleString()}
                      </div>
                      <div className="text-[11px] text-[#54656f]">
                        Order {selectedPaidOrder.id} · {selectedPaidOrder.amountUsdc} USDC locked
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={sendingAlert}
                      onClick={() => sendAlertReply("SHIPPED", selectedPaidOrder.id)}
                      className="rounded-full bg-[#ffcb05] px-3.5 py-2 text-[12px] font-extrabold text-[#111] transition hover:brightness-95 disabled:opacity-50"
                    >
                      {sendingAlert ? "Shipping…" : "Approve & Ship (SHIPPED)"}
                    </button>
                  </div>
                  {paidOrders.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 border-t border-black/10 pt-2">
                      {paidOrders.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setSelectedOrderId(o.id)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            o.id === selectedPaidOrder.id
                              ? "bg-[#0b5c4f] text-white"
                              : "bg-[#f0f2f5] text-[#54656f] hover:text-[#111]"
                          }`}
                        >
                          {o.product?.name ?? o.id}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {!selectedPaidOrder && awaitingBuyerDeliveryCount > 0 && (
                <div className="rounded-xl border border-[#0b5c4f]/20 bg-[#d9fdd3] px-3 py-2 text-[11.5px] font-semibold text-[#0b5c4f]">
                  {awaitingBuyerDeliveryCount} shipped order{awaitingBuyerDeliveryCount === 1 ? "" : "s"} · waiting for buyer to confirm delivery.
                </div>
              )}
              {alertErr && <div className="px-2 text-[11.5px] font-semibold text-[#b91c1c]">{alertErr}</div>}
              <form
                onSubmit={(e) => { e.preventDefault(); sendAlertReply(replyText); }}
                className="flex items-center gap-1.5"
              >
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onFocus={() => setTimeout(() => scroller.current?.scrollIntoView({ block: "end" }), 140)}
                  placeholder="Reply as seller, e.g. SHIPPED"
                  className="min-w-0 flex-1 rounded-full bg-white px-4 py-2.5 text-[16px] text-[#111b21] placeholder:text-[#667781] outline-none ring-1 ring-black/10 transition focus:ring-2 focus:ring-[#0b5c4f]/35 lg:text-[13.5px]"
                />
                <button
                  type="submit"
                  disabled={sendingAlert || !replyText.trim()}
                  aria-label="Send"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-wa-head text-white transition active:scale-95 disabled:opacity-45"
                >
                  <SendIcon />
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Desktop Companion Right Panel */}
      <aside className="hidden lg:flex lg:flex-col lg:gap-4 lg:overflow-y-auto">
        {tab === "onboard" ? (
          <>
            <div className="rounded-[24px] border border-[#111]/12 bg-white p-5">
              <div className="text-[15px] font-extrabold">Onboarding Steps</div>
              <p className="mt-1 text-[12.5px] text-[#57534e]">Reply on WhatsApp to publish a searchable shop on Stellar.</p>
              <ol className="mt-4 space-y-2.5">
                {ONBOARD_MILESTONES.map((m, idx) => {
                  const done = waStep >= m.doneAt;
                  return (
                    <li key={m.label} className="flex items-center gap-2.5 text-[13px]">
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${
                        done ? "bg-[#d9fdd3] text-[#0b5c4f]" : "bg-[#f5f4f0] text-[#57534e]"
                      }`}>
                        {done ? "✓" : idx + 1}
                      </span>
                      <span className={done ? "font-bold text-[#111]" : "text-[#57534e]"}>{m.label}</span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="rounded-[24px] border border-[#111]/12 bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="text-[15px] font-extrabold">Listed Products</div>
                <span className="text-[12px] font-bold text-[#0f766e]">{waProducts.length}</span>
              </div>
              {waProducts.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-[#57534e]">Products sent during onboarding appear here live.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {waProducts.map((p: any, idx: number) => (
                    <li key={idx} className="rounded-xl bg-[#f5f4f0] px-3 py-2 text-[12.5px] font-semibold">
                      {p.name} · GH₵ {p.priceGhs}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <div className="overflow-hidden rounded-[24px] border border-[#111]/12 bg-white">
            <div className="flex items-center justify-between bg-momo px-5 py-3 text-[#111]">
              <span className="text-[14px] font-extrabold">MTN MoMo</span>
              <span className="text-[11.5px] font-bold">MobileMoney</span>
            </div>
            <div className="divide-y divide-[#111]/10">
              {momoAlerts.length === 0 ? (
                <div className="p-5 text-[13px] text-[#57534e]">No payouts yet. Escrow settles to MoMo once the buyer confirms delivery.</div>
              ) : (
                [...momoAlerts].reverse().slice(0, 5).map((m) => (
                  <div key={m.id} className="p-4 text-[13px] leading-snug">
                    <div className="mb-1 text-[11px] font-semibold text-[#57534e]">MobileMoney · {fmtTime(m.createdAt)}</div>
                    {m.text}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
