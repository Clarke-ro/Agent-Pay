"use client";
import { AnimatePresence, motion } from "motion/react";
import { use, useEffect, useRef, useState } from "react";
import { usePoll } from "../../lib/usePoll";
import { api, post } from "../../lib/api";
import { Bubble, Phone } from "../../components/Phone";
import { MomoNotification } from "../../components/Moments";
import { Item, Stagger } from "../../components/Motion";

type M = { id: number; kind: "whatsapp" | "momo"; direction: "in" | "out"; text: string; createdAt: string };
const t = (s: string) => new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function SellerPhone({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  const { data: msgs } = usePoll<M[]>(`/api/sellers/${sellerId}/messages`, 1000);
  const [seller, setSeller] = useState<any>(null);
  const [toast, setToast] = useState<M | null>(null);
  const [input, setInput] = useState("");
  const seen = useRef<number | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { api(`/api/sellers/${sellerId}`).then(setSeller).catch(() => {}); }, [sellerId]);
  useEffect(() => {
    if (!msgs) return;
    const lastMomo = [...msgs].reverse().find((m) => m.kind === "momo");
    if (seen.current === null) seen.current = lastMomo?.id ?? 0;
    else if (lastMomo && lastMomo.id > seen.current) { seen.current = lastMomo.id; setToast(lastMomo); setTimeout(() => setToast(null), 8000); }
    { const el = end.current?.parentElement; el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); };
  }, [msgs]);

  const wa = (msgs ?? []).filter((m) => m.kind === "whatsapp");
  const momo = (msgs ?? []).filter((m) => m.kind === "momo");

  const overlay = (
    <AnimatePresence>
      {toast && (
        <div className="absolute inset-x-3 top-9 z-30"><MomoNotification amount={Number(toast.text.match(/GH₵\s?([\d,]+)/)?.[1]?.replace(/,/g, "") ?? 0)} onClose={() => setToast(null)} /></div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="grid items-start gap-14 lg:grid-cols-[400px_1fr]">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }}>
        <Phone title="AgentPay" subtitle={seller ? `Chat with ${seller.name}` : "Business account"} overlay={overlay} footer={
          <form onSubmit={async (e) => { e.preventDefault(); if (!input.trim()) return; await post(`/api/sellers/${sellerId}/reply`, { text: input }); setInput(""); }} className="flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Reply as the seller, e.g. SHIPPED" className="flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] outline-none" />
            <button className="rounded-full bg-wa-head px-4 text-[12px] font-medium text-white transition active:scale-95">Send</button>
          </form>
        }>
          {wa.length === 0 && <div className="mx-auto mt-16 w-fit rounded-md bg-white/80 px-3 py-2 text-[12px] text-[#54656f]">Waiting for the first order</div>}
          {wa.map((m) => <Bubble key={m.id} out={m.direction === "in"} time={t(m.createdAt)}>{m.text}</Bubble>)}
          <div ref={end} />
        </Phone>
      </motion.div>

      <Stagger className="space-y-8 lg:pt-6">
        <Item><div className="eyebrow">Seller view</div></Item>
        <Item><h1 className="headline text-gradient text-[44px] sm:text-[64px]">{seller?.name ?? "The seller"}&apos;s phone.</h1></Item>
        <Item><p className="max-w-lg text-[16px] leading-relaxed text-muted">Nothing new to install. Order alerts arrive on WhatsApp, and the payout lands as an ordinary mobile money credit in cedis.</p></Item>
        <Item>
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-momo px-5 py-3">
              <span className="text-[13px] font-semibold text-black">MTN MoMo · messages</span>
              <span className="text-[11px] font-medium text-black/60">simulated</span>
            </div>
            <div className="divide-y divide-line">
              {momo.length === 0 && <div className="p-5 text-[13px] text-muted">No payouts yet.</div>}
              <AnimatePresence initial={false}>
                {[...momo].reverse().map((m) => (
                  <motion.div key={m.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                    <div className="p-5 text-[14px] leading-relaxed"><div className="mb-1 text-[11px] text-muted">MobileMoney · {t(m.createdAt)}</div>{m.text}</div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </Item>
      </Stagger>
    </div>
  );
}
