"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePoll } from "../lib/usePoll";
import { api, post } from "../lib/api";
import { Bubble, Phone } from "./Phone";
import { MomoNotification } from "./Moments";
import { Item, Stagger } from "./Motion";

type M = { id: number; kind: "whatsapp" | "momo"; direction: "in" | "out"; text: string; createdAt: string };
const t = (s: string) => new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** The seller's phone: WhatsApp order alerts on the left, MTN MoMo credits on the right. */
export function SellerPhoneView({ sellerId, heading = true, aside }: { sellerId: string; heading?: boolean; aside?: ReactNode }) {
  const { data: msgs, reload } = usePoll<M[]>(`/api/sellers/${sellerId}/messages`, 1000);
  const [seller, setSeller] = useState<any>(null);
  const [toast, setToast] = useState<M | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [replyErr, setReplyErr] = useState<string | null>(null);
  const seen = useRef<number | null>(null);
  const prevWaCount = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    seen.current = null;
    prevWaCount.current = 0;
    setToast(null);
    setSeller(null);
    api(`/api/sellers/${sellerId}`).then(setSeller).catch(() => {});
  }, [sellerId]);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);
  useEffect(() => {
    if (!msgs) return;
    const lastMomo = [...msgs].reverse().find((m) => m.kind === "momo");
    if (seen.current === null) seen.current = lastMomo?.id ?? 0;
    else if (lastMomo && lastMomo.id > seen.current) {
      seen.current = lastMomo.id;
      setToast(lastMomo);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 8000);
    }
    const waCount = msgs.filter((m) => m.kind === "whatsapp").length;
    if (waCount > prevWaCount.current) {
      prevWaCount.current = waCount;
      const el = end.current?.parentElement;
      el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [msgs]);

  const wa = (msgs ?? []).filter((m) => m.kind === "whatsapp");
  const momo = (msgs ?? []).filter((m) => m.kind === "momo");

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setReplyErr(null);
    try {
      await post(`/api/sellers/${sellerId}/reply`, { text });
      setInput("");
      await reload();
    } catch (err: any) {
      setReplyErr(err?.message ?? "Couldn't send reply");
    } finally {
      setSending(false);
    }
  }

  const overlay = (
    <AnimatePresence>
      {toast && (
        <div className="absolute inset-x-3 top-9 z-30"><MomoNotification amount={Number(toast.text.match(/GH₵\s?([\d,]+)/)?.[1]?.replace(/,/g, "") ?? 0)} onClose={() => setToast(null)} /></div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="grid items-start gap-14 lg:grid-cols-[400px_1fr]">
      <div>
        <Phone title="AgentPay" subtitle={seller ? `Chat with ${seller.name}` : "Business account"} overlay={overlay} footer={
          <div className="space-y-1.5">
            <form onSubmit={sendReply} className="flex gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Reply as the seller, e.g. SHIPPED" className="flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] text-[#111b21] placeholder:text-[#667781] outline-none" />
              <button disabled={sending} className="rounded-full bg-wa-head px-4 text-[12px] font-medium text-white transition active:scale-95 disabled:opacity-50">{sending ? "…" : "Send"}</button>
            </form>
            {replyErr && <div className="px-2 text-[11.5px] text-[#b42318]">{replyErr}</div>}
          </div>
        }>
          {wa.length === 0 && <div className="mx-auto mt-16 w-fit rounded-md bg-white px-3 py-2 text-[12px] text-[#54656f]">No orders yet</div>}
          {wa.map((m) => <Bubble key={m.id} out={m.direction === "in"} time={t(m.createdAt)}>{m.text}</Bubble>)}
          <div ref={end} />
        </Phone>
      </div>

      <Stagger className="space-y-8 lg:pt-6">
        {heading && <>
          <Item><h1 className="headline text-[40px] sm:text-[56px]">{seller?.name ?? "The seller"}</h1></Item>
          <Item><p className="max-w-lg text-[17px] leading-relaxed text-muted">Her phone, with nothing new to install. Orders arrive on WhatsApp, and the payout lands as an ordinary mobile money credit in cedis.</p></Item>
        </>}
        <Item>
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-momo px-5 py-3">
              <span className="text-[14px] font-semibold text-black">MTN MoMo messages</span>
              <span className="text-[12px] font-medium text-black/70">Simulated</span>
            </div>
            <div className="divide-y divide-line">
              {momo.length === 0 && <div className="p-5 text-[14px] text-muted">No payouts yet. The first one arrives a few seconds after the buyer confirms delivery.</div>}
              <AnimatePresence initial={false}>
                {[...momo].reverse().map((m) => (
                  <motion.div key={m.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                    <div className="p-5 text-[14px] leading-relaxed"><div className="mb-1 text-[12px] text-muted">MobileMoney, {t(m.createdAt)}</div>{m.text}</div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </Item>
        {aside}
      </Stagger>
    </div>
  );
}
