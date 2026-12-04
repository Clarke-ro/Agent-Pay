"use client";
import { AnimatePresence } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { post } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { Bubble, Typing } from "./Phone";
import { MomoNotification } from "./Moments";
import { Swatch } from "./Swatch";
import { SendIcon } from "./WalletIcons";

type OnboardMsg = { out: boolean; text: string; photo?: string; time: string };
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
  onLive,
  onOpenStore,
  onOpenShop,
}: {
  sellerId: string;
  initialTab?: "onboard" | "alerts";
  onLive?: (sellerId: string) => void;
  onOpenStore?: (sellerId: string) => void;
  onOpenShop?: () => void;
}) {
  const [tab, setTab] = useState<"onboard" | "alerts">(initialTab);
  const inputId = useId();

  // Onboarding chat state
  const [chatId, setChatId] = useState(() => `wa-demo-${Math.random().toString(36).slice(2, 8)}`);
  const [msgs, setMsgs] = useState<OnboardMsg[]>([]);
  const [step, setStep] = useState(0);
  const [input, setInput] = useState("");
  const [attachPhoto, setAttachPhoto] = useState(false);
  const [typing, setTyping] = useState(false);
  const [listing, setListing] = useState<string | null>(null);
  const [products, setProducts] = useState<any[]>([]);

  // Seller order alerts & MoMo state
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
  }, [msgs, typing, tab]);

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

  async function sendOnboard(raw: string, photo?: string, advanceScript = false) {
    const text = raw.trim();
    if (!text || typing) return;
    const usedPhoto = photo ?? (attachPhoto ? `photo-${msgs.length + 1}` : undefined);
    setMsgs((m) => [...m, { out: true, text, photo: usedPhoto, time: now() }]);
    setInput("");
    setAttachPhoto(false);
    setTyping(true);
    try {
      const r = await post("/api/onboard/message", { chatId, text });
      await new Promise((res) => setTimeout(res, 350));
      setMsgs((m) => [...m, ...r.replies.map((t: string) => ({ out: false, text: t, time: now() }))]);
      const prods = r.state?.data?.products ?? [];
      setProducts(prods);
      const sid = r.state?.data?.sellerId ?? null;
      if (!sid) setListing(null);
      else if (sid !== listing) { setListing(sid); onLive?.(sid); }
      const srvState = r.state?.state;
      const syncedStep =
        srvState === "name" ? 1
        : srvState === "town" ? 2
        : srvState === "momo" ? 3
        : srvState === "products" ? Math.min(7, 4 + prods.length)
        : srvState === "confirm" ? 8
        : srvState === "live" ? 9
        : advanceScript ? step + 1 : step;
      setStep(syncedStep);
    } catch (e: any) {
      setMsgs((m) => [...m, { out: false, text: `Couldn't reach server: ${e.message}. Try sending again.`, time: now() }]);
    } finally {
      setTyping(false);
    }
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
    } catch (e: any) {
      setAlertErr(e.message);
    } finally {
      setSendingAlert(false);
    }
  }

  function resetOnboard() {
    setChatId(`wa-demo-${Math.random().toString(36).slice(2, 8)}`);
    setMsgs([]);
    setStep(0);
    setProducts([]);
    setListing(null);
    setInput("");
  }

  const nextScript = SCRIPT[step];
  const waAlerts = (serverMsgs ?? []).filter((m) => m.kind === "whatsapp");
  const momoAlerts = (serverMsgs ?? []).filter((m) => m.kind === "momo");
  const paidOrder = (orders ?? []).find((o) => o.status === "paid");
  const shippedOrder = (orders ?? []).find((o) => o.status === "shipped");

  return (
    <div className="space-y-3">
      {/* Authentic WhatsApp Window */}
      <div className="relative flex h-[calc(100dvh-14.5rem)] min-h-[430px] max-h-[580px] flex-col overflow-hidden rounded-[28px] border-2 border-[#111] bg-wa-bg shadow-[0_5px_0_#111]">
        {/* MoMo SMS Overlay */}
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

        {/* WhatsApp Green Header */}
        <div className="flex items-center gap-2.5 bg-wa-head px-3.5 py-3 text-white">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 text-[12px] font-bold">AP</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14.5px] font-bold leading-tight">AgentPay</div>
            <div className="text-[11px] text-white/75">Business account · online</div>
          </div>
          <div className="flex rounded-full bg-black/20 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setTab("onboard")}
              className={`rounded-full px-2.5 py-1 transition ${tab === "onboard" ? "bg-white text-[#0b5c4f]" : "text-white/80 hover:text-white"}`}
            >
              Onboard
            </button>
            <button
              type="button"
              onClick={() => setTab("alerts")}
              className={`rounded-full px-2.5 py-1 transition ${tab === "alerts" ? "bg-white text-[#0b5c4f]" : "text-white/80 hover:text-white"}`}
            >
              Alerts
            </button>
          </div>
        </div>

        {/* WhatsApp Chat Wallpaper Area */}
        <div className="grain flex-1 space-y-2 overflow-y-auto px-3 py-3">
          <div className="mx-auto w-fit rounded-md bg-[#fdf4c5] px-2.5 py-1 text-center text-[11px] text-[#54656f] shadow-sm">
            Messages are end-to-end encrypted
          </div>

          {tab === "onboard" ? (
            <>
              {msgs.length === 0 && (
                <div className="mx-auto mt-6 max-w-[260px] rounded-xl bg-white/90 px-3.5 py-2.5 text-center text-[12.5px] text-[#54656f] shadow-sm">
                  Send <strong>Hi</strong> (or tap the demo button below) to start onboarding a seller on WhatsApp.
                </div>
              )}
              {msgs.map((m, i) => (
                <Bubble key={i} out={m.out}>
                  {m.photo && <Swatch seed={m.photo} className="-mx-1 -mt-0.5 mb-1.5 h-32 w-52 rounded-[10px]" />}
                  <div>{m.text}</div>
                  <div className="mt-0.5 flex items-center justify-end text-[10px] text-[#667781]">
                    {m.time}
                    {m.out && <CheckTicks />}
                  </div>
                </Bubble>
              ))}
              {typing && <Typing />}
            </>
          ) : (
            <>
              {waAlerts.length === 0 && (
                <div className="mx-auto mt-10 w-fit rounded-md bg-white px-3 py-2 text-[12px] text-[#54656f]">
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

        {/* Live Banner inside Onboard when shop goes live */}
        {tab === "onboard" && listing && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 bg-[#d9fdd3] px-3 py-2 text-[12px] text-[#111b21]">
            <span className="font-bold">Shop live ({products.length} items)!</span>
            <div className="flex gap-1.5">
              {onOpenStore && (
                <button type="button" onClick={() => onOpenStore(listing)} className="rounded-full border border-[#111] bg-white px-2.5 py-0.5 text-[11px] font-bold">
                  View Catalog
                </button>
              )}
              {onOpenShop && (
                <button type="button" onClick={onOpenShop} className="rounded-full border border-[#111] bg-[#f4741c] px-2.5 py-0.5 text-[11px] font-bold">
                  AI Shop →
                </button>
              )}
            </div>
          </div>
        )}

        {/* WhatsApp Bottom Demo Action Strip + Composer */}
        <div className="space-y-2 bg-[#f0f2f5] p-2.5">
          {tab === "onboard" ? (
            <>
              <div className="flex items-center gap-1.5">
                {nextScript ? (
                  <button
                    type="button"
                    disabled={typing}
                    onClick={() => sendOnboard(nextScript.text, nextScript.photo, true)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[#111]/20 bg-white px-3 py-1.5 text-left text-[12.5px] text-[#111b21] shadow-sm ring-2 ring-[#f4741c] disabled:opacity-50"
                  >
                    <span className="shrink-0 rounded bg-[#f4741c] px-1.5 py-0.5 text-[10.5px] font-extrabold text-[#111]">Tap to send</span>
                    <span className="truncate font-medium">{nextScript.photo ? `Photo: ${nextScript.text}` : nextScript.text}</span>
                  </button>
                ) : (
                  <div className="flex-1 text-[12px] font-semibold text-[#0b5c4f]">Onboarding script complete.</div>
                )}
                <button
                  type="button"
                  onClick={resetOnboard}
                  className="shrink-0 rounded-full border border-[#111]/20 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#54656f]"
                >
                  Restart
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = input.trim();
                  if (val) sendOnboard(val);
                  else if (nextScript) sendOnboard(nextScript.text, nextScript.photo, true);
                }}
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  title="Attach sample product photo"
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
                  className="flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] text-[#111b21] placeholder:text-[#667781] outline-none"
                />
                <button
                  type="submit"
                  disabled={typing || (!input.trim() && !nextScript)}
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
                      Demo: Reply SHIPPED
                    </button>
                  )}
                  {shippedOrder && (
                    <button
                      type="button"
                      disabled={sendingAlert}
                      onClick={() => confirmLatestShipped(shippedOrder.id)}
                      className="rounded-full border border-[#111] bg-[#2dd4bf] px-3 py-1 text-[11.5px] font-extrabold text-[#111]"
                    >
                      Demo: Buyer Confirm Delivery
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
                  className="flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] text-[#111b21] placeholder:text-[#667781] outline-none"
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

      {/* Compact MoMo SMS Inbox Card when in Alerts tab */}
      {tab === "alerts" && (
        <div className="overflow-hidden rounded-2xl border-2 border-[#111] bg-white shadow-[0_4px_0_#111]">
          <div className="flex items-center justify-between border-b-2 border-[#111] bg-momo px-4 py-2.5 text-[#111]">
            <span className="text-[13.5px] font-extrabold">MTN MoMo SMS</span>
            <span className="text-[11.5px] font-bold">Simulated</span>
          </div>
          <div className="divide-y divide-[#111]/10">
            {momoAlerts.length === 0 ? (
              <div className="p-4 text-[12.5px] text-[#57534e]">No payouts yet. Confirm delivery on a shipped order to trigger MoMo payout.</div>
            ) : (
              [...momoAlerts].reverse().slice(0, 3).map((m) => (
                <div key={m.id} className="p-3.5 text-[12.5px] leading-snug">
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
