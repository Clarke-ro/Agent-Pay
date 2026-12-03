"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Press } from "./Motion";

/**
 * Homepage hero: a CSS phone, playing a WhatsApp-style order loop.
 * No icon fonts or emoji. Status ticks are two small CSS strokes.
 */
const PHOTO = "/photos/kente-6yd-card.jpg";
const LOOP_AT = 13200;

type Scene = "idle" | "typing" | "order" | "escrow" | "shipped" | "delivered" | "momo" | "credit";

const EASE = [0.16, 1, 0.3, 1] as const;

function Tick() {
  // Geometric double-check, drawn inline — not an icon font or emoji.
  return (
    <svg width="16" height="10" viewBox="0 0 16 10" className="ml-1 inline-block translate-y-[1px]" aria-hidden>
      <path d="M1.2 5.2 3.5 7.5 8.2 1.5" fill="none" stroke="#53bdeb" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.2 5.2 8.5 7.5 13.2 1.5" fill="none" stroke="#53bdeb" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function InBubble({ children, time }: { children: React.ReactNode; time: string }) {
  return (
    <motion.div
      layout={false}
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="flex justify-start"
      style={{ transformOrigin: "left bottom" }}
    >
      <div className="max-w-[86%] overflow-hidden rounded-[16px] rounded-tl-[4px] bg-white text-[13.5px] leading-[1.35] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,.13)]">
        {children}
        <div className="px-3 pb-1.5 text-right text-[10px] leading-none text-[#667781]">{time}</div>
      </div>
    </motion.div>
  );
}

function OutBubble({ children, time }: { children: React.ReactNode; time: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="flex justify-end"
      style={{ transformOrigin: "right bottom" }}
    >
      <div className="max-w-[78%] rounded-[16px] rounded-tr-[4px] bg-[#d9fdd3] px-3 pb-1.5 pt-2 text-[13.5px] leading-[1.35] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,.13)]">
        {children}
        <div className="mt-1 flex items-center justify-end text-[10px] leading-none text-[#667781]">
          {time}
          <Tick />
        </div>
      </div>
    </motion.div>
  );
}

function Typing({ side = "in" }: { side?: "in" | "out" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      className={`flex ${side === "out" ? "justify-end" : "justify-start"}`}
    >
      <div className={`rounded-[16px] px-3.5 py-2.5 shadow-[0_1px_0.5px_rgba(11,20,26,.13)] ${side === "out" ? "rounded-tr-[4px] bg-[#d9fdd3]" : "rounded-tl-[4px] bg-white"}`}>
        <span className="typing inline-flex py-0.5"><span /><span /><span /></span>
      </div>
    </motion.div>
  );
}

export function HeroPhone() {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  const [scene, setScene] = useState<Scene>(reduce ? "credit" : "idle");
  const [shown, setShown] = useState<string[]>(reduce ? ["order", "escrow", "shipped", "delivered", "credit"] : []);
  const [typing, setTyping] = useState<"in" | "out" | null>(null);
  const [momo, setMomo] = useState(!!reduce);
  const scroller = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };

  const play = useCallback(() => {
    clear();
    setShown([]);
    setTyping(null);
    setMomo(false);
    setScene("idle");
    if (reduce) {
      setShown(["order", "escrow", "shipped", "delivered", "credit"]);
      setMomo(true);
      setScene("credit");
      return;
    }
    later(480, () => { setTyping("in"); setScene("typing"); });
    later(1500, () => { setTyping(null); setShown(["order"]); setScene("order"); });
    later(3000, () => setTyping("in"));
    later(3900, () => { setTyping(null); setShown(["order", "escrow"]); setScene("escrow"); });
    later(5300, () => setTyping("out"));
    later(6100, () => { setTyping(null); setShown(["order", "escrow", "shipped"]); setScene("shipped"); });
    later(7400, () => setTyping("in"));
    later(8300, () => { setTyping(null); setShown(["order", "escrow", "shipped", "delivered"]); setScene("delivered"); });
    later(9100, () => { setMomo(true); setScene("momo"); });
    later(10400, () => { setShown(["order", "escrow", "shipped", "delivered", "credit"]); setScene("credit"); });
    later(LOOP_AT, () => setRun((n) => n + 1));
  }, [reduce]);

  useEffect(() => { play(); return clear; }, [play, run]);
  useEffect(() => { { const el = scroller.current?.parentElement; el?.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" }); }; }, [shown, typing, momo, reduce]);

  const replay = () => { clear(); setRun((n) => n + 1); };

  const has = (id: string) => shown.includes(id);

  return (
    <div className="relative mx-auto w-full max-w-[380px]">
      <div className="absolute -inset-10 -z-10 rounded-[4rem] bg-[radial-gradient(ellipse_at_center,rgba(63,207,142,0.28),transparent_68%)] blur-2xl" />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -7, 0] }}
        transition={reduce ? { duration: 0.7, ease: EASE } : { opacity: { duration: 0.8, ease: EASE }, y: { duration: 6.5, repeat: Infinity, ease: "easeInOut" } }}
        data-scene={scene}
        className="relative"
      >
        {/* Hardware buttons */}
        <span className="absolute -left-[3px] top-[112px] h-[22px] w-[3px] rounded-l-sm bg-[#2a2a2c]" />
        <span className="absolute -left-[3px] top-[148px] h-[48px] w-[3px] rounded-l-sm bg-[#2a2a2c]" />
        <span className="absolute -left-[3px] top-[206px] h-[48px] w-[3px] rounded-l-sm bg-[#2a2a2c]" />
        <span className="absolute -right-[3px] top-[168px] h-[72px] w-[3px] rounded-r-sm bg-[#2a2a2c]" />

        {/* Device chassis */}
        <div className="rounded-[3rem] bg-gradient-to-b from-[#3a3a3e] via-[#1a1a1c] to-[#0c0c0e] p-[11px] shadow-[0_60px_120px_-30px_rgba(0,0,0,.9),0_0_80px_-20px_rgba(63,207,142,.25),0_0_0_1px_rgba(255,255,255,.14)_inset,0_2px_0_rgba(255,255,255,.22)_inset]">
          <div className="relative flex h-[680px] flex-col overflow-hidden rounded-[2.35rem] bg-[#efeae2]">
            {/* Dynamic Island */}
            <div className="pointer-events-none absolute left-1/2 top-[10px] z-30 h-[26px] w-[108px] -translate-x-1/2 rounded-full bg-black shadow-[0_0_0_1px_rgba(255,255,255,.06)_inset]">
              <span className="absolute right-[22px] top-1/2 h-[10px] w-[10px] -translate-y-1/2 rounded-full bg-[#1a1a22] shadow-[inset_0_0_0_1.5px_#0b0b10]" />
            </div>

            {/* iOS-style MoMo banner */}
            <AnimatePresence>
              {momo && (
                <motion.div
                  initial={{ y: -120, opacity: 0, scale: 0.96 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: -120, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  className="absolute inset-x-3 top-11 z-20 rounded-[20px] bg-white/92 p-3 shadow-[0_18px_40px_-16px_rgba(0,0,0,.4)] ring-1 ring-black/5 backdrop-blur-xl"
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] font-medium text-[#54656f]">
                    <span className="rounded-[5px] bg-[#ffcb05] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-black">MoMo</span>
                    MobileMoney
                    <span className="ml-auto">now</span>
                  </div>
                  <div className="text-[13px] leading-snug text-[#111b21]">You have received GH₵ 950 from AGENTPAY.</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* WhatsApp header */}
            <div className="flex items-center gap-3 bg-[#0b5c4f] px-4 pb-3 pt-11 text-white">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-[11px] font-semibold tracking-wide">AP</div>
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold leading-tight">AgentPay</div>
                <div className="truncate text-[11px] text-white/70">Business account</div>
              </div>
            </div>

            {/* Chat */}
            <div className="grain relative flex-1 space-y-2 overflow-y-auto px-3 py-3">
              <div className="mx-auto w-fit rounded-md bg-[#ffffffcc] px-2.5 py-1 text-center text-[11px] text-[#54656f] shadow-sm">Today</div>

              {has("order") && (
                <InBubble time="12:01">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={PHOTO} alt="Ewe kente stripes, Ghana. Photograph by ZSM, CC BY-SA 3.0, via Wikimedia Commons." className="mb-0 block h-[148px] w-full object-cover" />
                  <div className="px-3 pt-2.5">
                    <div className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#0b5c4f]">New order from an AI agent</div>
                    <div className="mt-1 text-[14px] font-semibold">Kente cloth, 6 yards</div>
                    <div className="mt-0.5 text-[13px] tabular-nums text-[#54656f]">GH₵ 950 · 76.00 USDC</div>
                    <div className="mt-1.5 text-[12.5px] text-[#54656f]">Deliver to Mum, Adum, Kumasi</div>
                  </div>
                </InBubble>
              )}

              {has("escrow") && (
                <InBubble time="12:01">
                  <div className="px-3 pt-2">
                    <div className="font-medium">Payment held in escrow on Stellar</div>
                    <div className="mt-0.5 text-[12.5px] text-[#54656f]">76.00 USDC is locked in the contract until delivery is confirmed.</div>
                  </div>
                </InBubble>
              )}

              {has("shipped") && (
                <OutBubble time="12:02">Shipped</OutBubble>
              )}

              {has("delivered") && (
                <InBubble time="12:03">
                  <div className="px-3 pt-2">
                    <div className="font-medium">Delivered, confirmed by buyer</div>
                    <div className="mt-0.5 text-[12.5px] text-[#54656f]">The escrow contract has released the funds.</div>
                  </div>
                </InBubble>
              )}

              {has("credit") && (
                <InBubble time="12:03">
                  <div className="px-3 pt-2">
                    <div className="font-medium">Credit passport updated</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-[22px] font-semibold tabular-nums leading-none text-[#0b5c4f]">+70</span>
                      <span className="text-[12.5px] text-[#54656f]">one verified sale on Stellar</span>
                    </div>
                  </div>
                </InBubble>
              )}

              <AnimatePresence>{typing && <Typing key={typing} side={typing} />}</AnimatePresence>
              <div ref={scroller} />
            </div>

            {/* Composer (static — this is a playback, not a form) */}
            <div className="flex items-center gap-2 bg-[#f0f2f5] px-3 py-2.5">
              <div className="flex-1 rounded-full bg-white px-4 py-2 text-[13px] text-[#667781]">Message</div>
              <div className="rounded-full bg-[#0b5c4f] px-3.5 py-2 text-[11px] font-medium text-white">Send</div>
            </div>

            {/* Home indicator */}
            <div className="flex justify-center bg-[#f0f2f5] pb-2 pt-0.5">
              <div className="h-[5px] w-[118px] rounded-full bg-black/80" />
            </div>
          </div>
        </div>
      </motion.div>

      <div className="mt-5 flex items-center justify-center">
        <Press onClick={replay} className="btn-quiet text-[13px]">Replay</Press>
      </div>
    </div>
  );
}
