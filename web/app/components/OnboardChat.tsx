"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { post } from "../lib/api";
import { Bubble, Phone, Typing } from "./Phone";
import { Press } from "./Motion";
import { Swatch } from "./Swatch";

type Msg = { out: boolean; text: string; photo?: string; time: string };
const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// The onboarding script from BUILD.md §7.7, one tap per message.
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
const STAGES = ["Shop details", "Products", "Review", "Live"];
const stageOf = (i: number) => (i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3);

/** Simulated WhatsApp onboarding: tap to send each scripted message, or type your own. */
export function OnboardChat({ onLive, live }: { onLive?: (sellerId: string) => void; live?: (sellerId: string) => ReactNode }) {
  const [chatId] = useState(() => `wa-demo-${Math.random().toString(36).slice(2, 8)}`);
  const inputId = useId();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState(0);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listing, setListing] = useState<string | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = scroller.current?.parentElement; el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }, [msgs, typing]);

  async function send(text: string, photo?: string, advanceScript = false) {
    if (!text.trim() || typing) return;
    setMsgs((m) => [...m, { out: true, text, photo, time: now() }]);
    setInput(""); setTyping(true);
    try {
      const r = await post("/api/onboard/message", { chatId, text });
      await new Promise((res) => setTimeout(res, 500));
      setMsgs((m) => [...m, ...r.replies.map((t: string) => ({ out: false, text: t, time: now() }))]);
      setProducts(r.state?.data?.products ?? []);
      const sid = r.state?.data?.sellerId ?? null;
      if (!sid) setListing(null);
      else if (sid !== listing) { setListing(sid); onLive?.(sid); }
      if (advanceScript) setStep((s) => s + 1);
    } catch (e: any) {
      setMsgs((m) => [...m, { out: false, text: `Couldn't reach the AgentPay server: ${e.message}. Check that it's running, then send again.`, time: now() }]);
    } finally { setTyping(false); }
  }
  const next = SCRIPT[step];
  const stage = listing ? 3 : stageOf(step);

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <ol className="grid grid-cols-4 gap-2" aria-label="Onboarding progress">
          {STAGES.map((s, i) => (
            <li key={s}>
              <div className="h-1.5 overflow-hidden rounded-full bg-line">
                <motion.div className="h-full bg-accent" initial={false} animate={{ width: i < stage || stage === 3 ? "100%" : i === stage ? "45%" : "0%" }} transition={{ duration: 0.5 }} />
              </div>
              <div className={`mt-2 text-[13px] ${i <= stage ? "font-semibold text-ink" : "text-muted"}`}>{s}</div>
            </li>
          ))}
        </ol>

        <section className="panel p-5" aria-label="Catalog draft">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="text-[15px] font-semibold">Her catalog so far</h3>
            <span className="text-[13px] text-muted">{products.length} product{products.length === 1 ? "" : "s"}</span>
          </div>
          {products.length === 0 && <p className="text-[14px] text-muted">Each photo she sends becomes a product here, with a price in cedis and USDC.</p>}
          <ul className="divide-y divide-line">
            {products.map((p, i) => (
              <li key={p.name + i} className="flex items-center gap-3 py-2.5">
                <Swatch seed={`efua-${i + 1}`} className="h-10 w-10 rounded-md" />
                <span className="text-[15px] font-medium">{p.name}</span>
                <span className="ml-auto text-right text-[14px]"><span className="font-semibold">GH₵ {p.priceGhs}</span><span className="block text-[12px] text-muted">{p.priceUsdc} USDC</span></span>
              </li>
            ))}
          </ul>
        </section>

        {listing && live?.(listing)}
        <p className="text-[13px] text-muted">WhatsApp is simulated on this page. The same bot logic answers the real webhook.</p>
      </div>

      <Phone title="AgentPay" subtitle="Business account" footer={
        <div className="space-y-2">
          <AnimatePresence mode="wait">
            {next && (
              <motion.div key={step} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Press onClick={() => send(next.text, next.photo, true)} disabled={typing}
                  className="flex w-full items-center gap-2 rounded-full bg-white px-3.5 py-2 text-left text-[13.5px] text-[#111b21] shadow-sm ring-2 ring-gold disabled:opacity-50">
                  <span className="rounded bg-gold px-1.5 py-0.5 text-[11px] font-bold text-[#1a1406]">Tap to send</span>
                  <span className="truncate">{next.photo ? `Photo: ${next.text}` : next.text}</span>
                </Press>
              </motion.div>
            )}
          </AnimatePresence>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
            <label className="sr-only" htmlFor={inputId}>Message</label>
            <input id={inputId} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Or type a message" className="flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] text-[#111b21] outline-none" />
            <button className="rounded-full bg-wa-head px-4 text-[13px] font-medium text-white">Send</button>
          </form>
        </div>
      }>
        <div className="mx-auto mb-2 w-fit rounded-md bg-[#fdf4c5] px-2.5 py-1 text-center text-[11px] text-[#54656f]">Messages are end-to-end encrypted</div>
        {msgs.map((m, i) => (
          <Bubble key={i} out={m.out} time={m.time}>
            {m.photo && <Swatch seed={m.photo} className="-mx-1 -mt-0.5 mb-1.5 h-36 w-52 rounded-[10px]" />}
            {m.text}
          </Bubble>
        ))}
        {typing && <Typing />}
        <div ref={scroller} />
      </Phone>
    </div>
  );
}
