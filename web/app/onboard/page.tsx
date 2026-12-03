"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { post } from "../lib/api";
import { Bubble, Phone, Typing } from "../components/Phone";
import { Item, Press, Stagger } from "../components/Motion";
import { Swatch } from "../components/Swatch";

type Msg = { out: boolean; text: string; photo?: string; time: string };
const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// BUILD.md §7.7 onboarding script, one tap per message.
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

export default function Onboard() {
  const [chatId] = useState(() => `wa-demo-${Math.random().toString(36).slice(2, 8)}`);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState(0);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listing, setListing] = useState<string | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { { const el = scroller.current?.parentElement; el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }; }, [msgs, typing]);

  async function send(text: string, photo?: string) {
    if (!text.trim() || typing) return;
    setMsgs((m) => [...m, { out: true, text, photo, time: now() }]);
    setInput(""); setTyping(true);
    try {
      const r = await post("/api/onboard/message", { chatId, text });
      await new Promise((res) => setTimeout(res, 650));
      setMsgs((m) => [...m, ...r.replies.map((t: string) => ({ out: false, text: t, time: now() }))]);
      setProducts(r.state?.data?.products ?? []);
      if (r.state?.data?.sellerId) setListing(r.state.data.sellerId);
    } catch (e: any) {
      setMsgs((m) => [...m, { out: false, text: `Something went wrong: ${e.message}`, time: now() }]);
    } finally { setTyping(false); }
  }
  const next = SCRIPT[step];
  const stage = listing ? 3 : stageOf(step);

  return (
    <div className="grid items-start gap-14 lg:grid-cols-[1fr_400px]">
      <Stagger className="space-y-8 lg:pt-6">
        <Item><div className="eyebrow">Seller onboarding</div></Item>
        <Item><h1 className="headline text-gradient text-[44px] sm:text-[64px]">Agent-ready in two minutes, on WhatsApp.</h1></Item>
        <Item><p className="max-w-lg text-[16px] leading-relaxed text-muted">No website, card machine or bank account. The seller chats with the AgentPay number, sends a photo and a price for each product, and her shop goes live for AI shopping agents.</p></Item>

        <Item>
          <div className="flex gap-2">
            {STAGES.map((s, i) => (
              <div key={s} className="flex-1">
                <div className="h-1 overflow-hidden rounded-full bg-line">
                  <motion.div className="h-full bg-accent" initial={false} animate={{ width: i < stage || stage === 3 ? "100%" : i === stage ? "45%" : "0%" }} transition={{ duration: 0.7 }} />
                </div>
                <div className={`mt-2 text-[12px] transition-colors ${i <= stage ? "text-ink" : "text-muted"}`}>{s}</div>
              </div>
            ))}
          </div>
        </Item>

        <Item>
          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-medium">Catalog draft</span>
              <span className="text-[12px] tabular-nums text-muted">{products.length} item{products.length === 1 ? "" : "s"}</span>
            </div>
            {products.length === 0 && <p className="text-[13px] text-muted">Products appear here as the seller sends them.</p>}
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {products.map((p, i) => (
                  <motion.li key={p.name + i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 rounded-xl bg-soft p-2.5">
                    <Swatch seed={`efua-${i + 1}`} className="h-10 w-10 rounded-lg" />
                    <span className="text-[14px] font-medium">{p.name}</span>
                    <span className="ml-auto text-right text-[13px] tabular-nums"><span className="font-medium">GH₵ {p.priceGhs}</span><span className="block text-[11px] text-muted">{p.priceUsdc} USDC</span></span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        </Item>

        <AnimatePresence>
          {listing && (
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="space-y-4 rounded-2xl bg-ink p-5 text-paper">
              <div><div className="text-[15px] font-semibold">The shop is live</div><div className="text-[13px] text-paper/60">Agents now find her first with search_products. Next, buy from her as an agent.</div></div>
              <div className="flex flex-wrap gap-2">
                <Link href="/#demo" className="btn bg-accent text-[#04130b] hover:brightness-110">Buy from her as an agent</Link>
                <Link href={`/phone/${listing}`} className="btn bg-paper text-ink hover:bg-black">Her phone</Link>
                <Link href={`/sellers/${listing}`} className="btn border border-paper/20 text-paper hover:bg-white/10">Listing</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <p className="text-[12px] text-muted">WhatsApp is simulated here; the same bot logic serves the Twilio webhook.</p>
      </Stagger>

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15 }}>
        <Phone title="AgentPay" subtitle="Business account" footer={
          <div className="space-y-2">
            <AnimatePresence mode="wait">
              {next && (
                <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  <Press onClick={() => { send(next.text, next.photo); setStep(step + 1); }} disabled={typing}
                    className="flex w-full items-center gap-2 rounded-full bg-white px-3.5 py-2 text-left text-[13px] text-[#111b21] shadow-sm disabled:opacity-50">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-wa-head">Send</span>
                    <span className="truncate">{next.photo ? `Photo · ${next.text}` : next.text}</span>
                  </Press>
                </motion.div>
              )}
            </AnimatePresence>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Message" className="flex-1 rounded-full bg-white px-4 py-2 text-[13.5px] outline-none" />
              <button className="rounded-full bg-wa-head px-4 text-[12px] font-medium text-white transition active:scale-95">Send</button>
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
      </motion.div>
    </div>
  );
}
