"use client";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { post } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { Bubble, Typing } from "./Phone";
import { MomoNotification } from "./Moments";
import { Swatch } from "./Swatch";
import { useWalletApp } from "./WalletContext";
import { SendIcon } from "./WalletIcons";

type ServerMsg = { id: number; kind: "whatsapp" | "momo"; direction: "in" | "out"; text: string; createdAt: string };

const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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

function CheckTicks() {
  return (
    <svg width="15" height="9" viewBox="0 0 16 10" className="ml-1 inline-block translate-y-[1px]" aria-hidden>
      <path d="M1.2 5.2 3.5 7.5 8.2 1.5" fill="none" stroke="#53bdeb" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.2 5.2 8.5 7.5 13.2 1.5" fill="none" stroke="#53bdeb" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Authentic WhatsApp mobile interface handling both:
 * 1) Seller Onboarding chat (/api/onboard/message)
 * 2) Seller Order Alerts & MoMo SMS (/api/sellers/:id/messages & /reply)
 */
export function WhatsAppView({
  sellerId,
  initialTab = "onboard",
  embedded = false,
  onOpenShop,
}: {
  sellerId: string;
  initialTab?: "onboard" | "alerts";
  embedded?: boolean;
  onOpenShop?: () => void;
}) {
  const router = useRouter();
  const inputId = useId();
  const [tab, setTab] = useState<"onboard" | "alerts">(initialTab);
  const { waMsgs, waStep, waTyping, waListing, waProducts, sendWaOnboard, resetWaOnboard, reloadAll } = useWalletApp();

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
  }, [waMsgs, waTyping, tab]);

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

  async function sendAlertReply(raw: string) {
    const text = raw.trim();
    if (!text || sendingAlert) return;
    setSendingAlert(true);
    setAlertErr(null);
    try {
      await post(`/api/sellers/${sellerId}/reply`, { text });
      setReplyText("");
      await Promise.all([reloadAlerts(), reloadOrders()]);
      reloadAll();
    } catch (e: any) {
      setAlertErr(e.message);
    } finally {
      setSendingAlert(false);
    }
  }

  async function confirmLatestShipped(orderId: string) {
    if (sendingAlert) return;
    setSendingAlert(true);
    setAlertErr(null);
    try {
      await post(`/api/orders/${orderId}/confirm`);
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
    if (!embedded) {
      router.push(next === "onboard" ? "/onboard" : `/phone/${sellerId}`);
    }
  }

  const nextScript = SCRIPT[waStep];
  const waAlerts = (serverMsgs ?? []).filter((m) => m.kind === "whatsapp");
  const momoAlerts = (serverMsgs ?? []).filter((m) => m.kind === "momo");
  const paidOrder = (orders ?? []).find((o) => o.status === "paid");
  const shippedOrder = (orders ?? []).find((o) => o.status === "shipped");

  const heightCls = embedded
    ? "h-[calc(100dvh-22rem)] min-h-[300px] max-h-[430px]"
    : tab === "alerts"
      ? "h-[calc(100dvh-20.5rem)] min-h-[310px] max-h-[430px]"
      : "h-[calc(100dvh-13.5rem)] min-h-[390px] max-h-[560px]";

  return (
    <div className="space-y-3">
      {/* Authentic WhatsApp Window */}
      <div className={`relative flex ${heightCls} flex-col overflow-hidden rounded-[28px] border-2 border-[#111] bg-wa-bg shadow-[0_5px_0_#111]`}>
        <AnimatePresence>
          {toast && (
            <div className="absolute inset-x-3 top-14 z-30">
              <MomoNotification
                amount={Number(toast.text.match(/GH₵\s?([\d,]+)/)?.[1]?.replace(/,/g, "") ?? 0)}
                onClose={() => setToast(null)}
              />
            </div>
          )}
        </AnimatePresence>

        {/* WhatsApp Header */}
        <div className="flex items-center gap-2.5 bg-wa-head px-3.5 py-3 text-white">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 text-[12px] font-bold">AP</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14.5px] font-bold leading-tight">AgentPay</div>
            <div className="truncate text-[11px] text-white/75">Business · online</div>
          </div>
          <div className="flex rounded-full bg-black/20 p-0.5 text-[11px] font-semibold">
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

        {/* Chat Area */}
        <div className="grain flex-1 space-y-2 overflow-y-auto px-3 py-3">
          <div className="mx-auto w-fit rounded-md bg-[#fdf4c5] px-2.5 py-1 text-center text-[11px] text-[#54656f] shadow-sm">
            Messages are end-to-end encrypted
          </div>

          {tab === "onboard" ? (
            <>
              {waMsgs.length === 0 && (
                <div className="mx-auto mt-5 max-w-[260px] rounded-xl bg-white/95 px-3.5 py-2.5 text-center text-[12.5px] text-[#54656f] shadow-sm">
                  Send <strong>Hi</strong> below to onboard your shop on WhatsApp.
                </div>
              )}
              {waMsgs.map((m, i) => (
                <Bubble key={i} out={m.out}>
                  {m.photo && <Swatch seed={m.photo} className="-mx-1 -mt-0.5 mb-1.5 h-28 w-48 rounded-[10px]" />}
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
                <div className="mx-auto mt-8 w-fit rounded-md bg-white px-3 py-2 text-[12px] text-[#54656f]">
                  No order alerts yet for this seller.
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

        {/* Live Banner */}
        {tab === "onboard" && waListing && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 bg-[#d9fdd3] px-3 py-2 text-[12px] text-[#111b21]">
            <span className="font-bold">Shop live ({waProducts.length} items)</span>
            <div className="flex gap-1.5">
              <Link href={`/sellers/${waListing}`} className="rounded-full border border-[#111] bg-white px-2.5 py-0.5 text-[11px] font-bold">
                View Catalog
              </Link>
              {onOpenShop ? (
                <button type="button" onClick={onOpenShop} className="rounded-full border border-[#111] bg-[#f4741c] px-2.5 py-0.5 text-[11px] font-bold">
                  AI Shop →
                </button>
              ) : (
                <Link href="/shop" className="rounded-full border border-[#111] bg-[#f4741c] px-2.5 py-0.5 text-[11px] font-bold">
                  AI Shop →
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Composer */}
        <div className="space-y-2 bg-[#f0f2f5] p-2.5">
          {tab === "onboard" ? (
            <>
              <div className="flex items-center gap-1.5">
                {nextScript ? (
                  <button
                    type="button"
                    disabled={waTyping}
                    onClick={() => handleSendOnboard(nextScript.text, nextScript.photo, true)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[#111]/20 bg-white px-3 py-1.5 text-left text-[12.5px] text-[#111b21] shadow-sm ring-2 ring-[#f4741c] disabled:opacity-50"
                  >
                    <span className="shrink-0 rounded bg-[#f4741c] px-1.5 py-0.5 text-[10.5px] font-extrabold text-[#111]">Quick send</span>
                    <span className="truncate font-medium">{nextScript.photo ? `Photo: ${nextScript.text}` : nextScript.text}</span>
                  </button>
                ) : (
                  <div className="flex-1 px-1 text-[12px] font-semibold text-[#0b5c4f]">Shop is live and ready for orders.</div>
                )}
                <button
                  type="button"
                  onClick={resetWaOnboard}
                  className="shrink-0 rounded-full border border-[#111]/20 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#54656f]"
                >
                  Restart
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
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border text-[16px] font-bold ${attachPhoto ? "border-[#0b5c4f] bg-[#d9fdd3] text-[#0b5c4f]" : "border-black/15 bg-white text-[#54656f]"}`}
                >
                  +
                </button>
                <label className="sr-only" htmlFor={inputId}>WhatsApp message</label>
                <input
                  id={inputId}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={attachPhoto ? "Caption + price (e.g. Kente, 900 cedis)" : "Type a message"}
                  className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] text-[#111b21] placeholder:text-[#667781] outline-none"
                />
                <button
                  type="submit"
                  disabled={waTyping || (!input.trim() && !nextScript)}
                  aria-label="Send"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-wa-head text-white shadow-sm transition active:scale-95 disabled:opacity-45"
                >
                  <SendIcon />
                </button>
              </form>
            </>
          ) : (
            <>
              {(paidOrder || shippedOrder) && (
                <div className="flex flex-wrap gap-1.5">
                  {paidOrder && (
                    <button
                      type="button"
                      disabled={sendingAlert}
                      onClick={() => sendAlertReply("SHIPPED")}
                      className="rounded-full border border-[#111] bg-[#ffcb05] px-3 py-1 text-[11.5px] font-extrabold text-[#111]"
                    >
                      Reply SHIPPED
                    </button>
                  )}
                  {shippedOrder && (
                    <button
                      type="button"
                      disabled={sendingAlert}
                      onClick={() => confirmLatestShipped(shippedOrder.id)}
                      className="rounded-full border border-[#111] bg-[#2dd4bf] px-3 py-1 text-[11.5px] font-extrabold text-[#111]"
                    >
                      Confirm Delivery
                    </button>
                  )}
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
                  placeholder="Reply as seller, e.g. SHIPPED"
                  className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] text-[#111b21] placeholder:text-[#667781] outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingAlert || !replyText.trim()}
                  aria-label="Send"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-wa-head text-white shadow-sm transition active:scale-95 disabled:opacity-45"
                >
                  <SendIcon />
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Compact MoMo SMS Card */}
      {tab === "alerts" && (
        <div className="overflow-hidden rounded-2xl border-2 border-[#111] bg-white shadow-[0_4px_0_#111]">
          <div className="flex items-center justify-between border-b-2 border-[#111] bg-momo px-4 py-2 text-[#111]">
            <span className="text-[13px] font-extrabold">MTN MoMo</span>
            <span className="text-[11px] font-bold">MobileMoney</span>
          </div>
          <div className="divide-y divide-[#111]/10">
            {momoAlerts.length === 0 ? (
              <div className="p-3.5 text-[12.5px] text-[#57534e]">No payouts yet. Confirm delivery on a shipped order to receive MoMo credit.</div>
            ) : (
              [...momoAlerts].reverse().slice(0, 3).map((m) => (
                <div key={m.id} className="p-3 text-[12.5px] leading-snug">
                  <div className="mb-0.5 text-[11px] font-semibold text-[#57534e]">MobileMoney · {fmtTime(m.createdAt)}</div>
                  {m.text}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
