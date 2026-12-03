"use client";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE } from "../lib/api";

/** Types a string in, one character at a time, with a caret that fades once done. */
export function Typewriter({ text, speed = 22, className = "" }: { text: string; speed?: number; className?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const t = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(t), v) : v + 1)), speed);
    return () => clearInterval(t);
  }, [text, speed]);
  return <span className={className}>{text.slice(0, n)}<motion.span animate={{ opacity: n >= text.length ? 0 : [1, 0, 1] }} transition={{ duration: 0.8, repeat: n >= text.length ? 0 : Infinity }} className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] bg-accent" /></span>;
}

/** Odometer-style digit roll from one number to another. */
export function Roll({ value, className = "" }: { value: number; className?: string }) {
  const digits = String(Math.round(value)).split("");
  return (
    <span className={`inline-flex overflow-hidden tabular-nums ${className}`} style={{ height: "1.05em", lineHeight: "1.05em" }}>
      {digits.map((d, i) => (
        <span key={i} className="relative inline-block w-[0.62em] overflow-hidden text-center">
          <motion.span className="flex flex-col" initial={{ y: 0 }} animate={{ y: `${-Number(d) * 10}%` }} transition={{ duration: 1.4 + i * 0.18, ease: EASE }}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} style={{ height: "1.05em" }}>{n}</span>)}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Credit score jump: rolling number, ring fill and a one-off glow burst. */
export function ScoreJump({ from, to, orders, href }: { from: number; to: number; orders: number; href: string }) {
  const [shown, setShown] = useState(from);
  const mv = useMotionValue(0);
  const R = 54, C = 2 * Math.PI * R;
  const dash = useTransform(mv, (p) => `${C * p * 0.75} ${C}`);
  useEffect(() => {
    const t = setTimeout(() => setShown(to), 450);
    const a = animate(mv, Math.max(0, Math.min(1, (to - 300) / 550)), { duration: 1.8, delay: 0.3, ease: EASE });
    return () => { clearTimeout(t); a.stop(); };
  }, [to, mv]);
  return (
    <motion.div initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
      className="relative mt-6 overflow-hidden rounded-2xl border border-accent/30 bg-accent-soft p-5">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="pointer-events-none absolute right-16 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full border border-accent/60"
          initial={{ scale: 0.3, opacity: 0.8 }} animate={{ scale: 5, opacity: 0 }} transition={{ duration: 1.8, delay: 0.5 + i * 0.25, ease: "easeOut" }} />
      ))}
      <motion.span className="pointer-events-none absolute -right-10 top-1/2 h-48 w-48 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(63,207,142,.55),transparent_65%)]"
        initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.35] }} transition={{ duration: 2.2, delay: 0.4 }} />
      <div className="relative flex items-center justify-between gap-4">
        <div>
          <div className="text-[13px] text-accent">Credit passport updated</div>
          <div className="mt-1 text-[14px]">{orders} verified order{orders === 1 ? "" : "s"} on Stellar</div>
          <div className="mt-3 text-[12px] text-muted">{from} to {to} <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.6, type: "spring" }} className="ml-1 inline-block rounded-full bg-accent px-2 py-0.5 font-medium text-[#04130b]">{to - from >= 0 ? "+" : "−"}{Math.abs(to - from)}</motion.span></div>
        </div>
        <div className="flex items-center gap-5">
          <div className="relative grid h-[120px] w-[120px] place-items-center">
            <svg viewBox="0 0 130 130" className="absolute inset-0 h-full w-full rotate-[135deg]">
              <circle cx="65" cy="65" r={R} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${C * 0.75} ${C}`} />
              <motion.circle cx="65" cy="65" r={R} fill="none" stroke="#3fcf8e" strokeWidth="7" strokeLinecap="round" style={{ strokeDasharray: dash, filter: "drop-shadow(0 0 6px rgba(63,207,142,.8))" }} />
            </svg>
            <Roll value={shown} className="text-[34px] font-semibold text-accent" />
          </div>
          <a href={href} className="btn-quiet">View</a>
        </div>
      </div>
    </motion.div>
  );
}

/** Phone-style MoMo notification with a spring entrance and an amount that counts up. */
export function MomoNotification({ amount, onClose, className = "" }: { amount: number; onClose?: () => void; className?: string }) {
  const mv = useMotionValue(0);
  const txt = useTransform(mv, (v) => Math.round(v).toLocaleString("en-US"));
  useEffect(() => { const a = animate(mv, amount, { duration: 1.5, delay: 0.35, ease: EASE }); return () => a.stop(); }, [amount, mv]);
  return (
    <motion.div initial={{ y: -90, opacity: 0, scale: 0.9, rotate: -2 }} animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }} exit={{ y: -60, opacity: 0, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 420, damping: 20, mass: 0.9 }} onClick={onClose}
      className={`relative w-full max-w-sm cursor-pointer overflow-hidden rounded-[22px] bg-white/95 p-4 text-[#111b21] shadow-[0_30px_70px_-20px_rgba(0,0,0,.8),0_0_0_1px_rgba(255,255,255,.2)] backdrop-blur-xl ${className}`}>
      <motion.span className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-momo/50 to-transparent" initial={{ x: "-100%" }} animate={{ x: "400%" }} transition={{ duration: 1.1, delay: 0.5 }} />
      <div className="relative flex items-center gap-2 text-[11px] font-medium text-[#54656f]"><span className="rounded-[5px] bg-momo px-1.5 py-0.5 text-[9px] font-bold text-black">MoMo</span>MobileMoney<span className="ml-auto">now</span></div>
      <div className="relative mt-2 text-[12px] text-[#54656f]">You have received</div>
      <div className="relative text-[34px] font-semibold leading-none tracking-tight tabular-nums">GH₵ <motion.span>{txt}</motion.span></div>
      <div className="relative mt-2 text-[12px] text-[#54656f]">from AGENTPAY. Your new balance is available.</div>
    </motion.div>
  );
}

/** Escrow vault: value flows from the buyer agent into the contract, and out to the seller on release. */
export function EscrowVault({ status, amount, payHash, releaseHash, payHref, releaseHref }: { status: string; amount: number; payHash?: string; releaseHash?: string; payHref?: string; releaseHref?: string }) {
  const locked = status === "paid" || status === "shipped";
  const out = ["released", "payout_pending", "paid_out"].includes(status);
  const prev = useRef<string | null>(null);
  const [flow, setFlow] = useState<"in" | "out" | null>(null);
  useEffect(() => {
    if (prev.current !== null && prev.current !== status) {
      if (locked) setFlow("in"); else if (out) setFlow("out");
      const t = setTimeout(() => setFlow(null), 2600);
      prev.current = status; return () => clearTimeout(t);
    }
    prev.current = status;
  }, [status, locked, out]);
  const Lane = ({ active, dir }: { active: boolean; dir: "in" | "out" }) => (
    <div className="relative mx-2 h-px flex-1 bg-line-strong">
      <AnimatePresence>
        {active && [0, 1, 2, 3, 4].map((i) => (
          <motion.span key={i} className="absolute -top-[3px] h-[7px] w-[7px] rounded-full bg-accent shadow-[0_0_12px_rgba(63,207,142,.9)]"
            initial={{ left: "0%", opacity: 0 }} animate={{ left: "100%", opacity: [0, 1, 1, 0] }} exit={{ opacity: 0 }}
            transition={{ duration: 1.1, delay: i * 0.22, ease: "easeInOut", repeat: 1 }} />
        ))}
      </AnimatePresence>
      <motion.div className="absolute inset-y-0 left-0 h-px bg-accent" initial={false} animate={{ width: (dir === "in" ? locked || out : out) ? "100%" : "0%" }} transition={{ duration: 0.9 }} />
    </div>
  );
  const Node = ({ label, sub, glow }: { label: string; sub: string; glow?: boolean }) => (
    <motion.div animate={{ boxShadow: glow ? "0 0 0 1px rgba(63,207,142,.5), 0 0 40px -6px rgba(63,207,142,.5)" : "0 0 0 1px rgba(255,255,255,.09)" }} className="w-[5.25rem] shrink-0 rounded-xl bg-soft px-1.5 py-3 text-center sm:w-32 sm:px-3">
      <div className="text-[12px] font-medium">{label}</div><div className="mt-0.5 text-[11px] text-muted">{sub}</div>
    </motion.div>
  );
  return (
    <div className="mb-8 overflow-hidden rounded-2xl border border-line bg-black/30 p-3 sm:p-5">
      <div className="flex items-center">
        <Node label="Buyer agent" sub="USDC wallet" glow={flow === "in"} />
        <Lane active={flow === "in"} dir="in" />
        <motion.div animate={{ boxShadow: locked ? "0 0 0 1px rgba(63,207,142,.55), 0 0 60px -10px rgba(63,207,142,.55)" : "0 0 0 1px rgba(255,255,255,.14)" }}
          className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-32 sm:w-32">
          <motion.div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-accent/70 to-accent/20" initial={false} animate={{ height: locked ? "78%" : "0%" }} transition={{ duration: 1.4, ease: EASE }}>
            <motion.div className="absolute inset-x-0 -top-1 h-2 bg-accent/60 blur-[3px]" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2.2, repeat: Infinity }} />
          </motion.div>
          <div className="relative flex h-full flex-col items-center justify-center text-center">
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted">Escrow</div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums leading-none">{locked ? amount.toFixed(2) : out ? "0.00" : "—"}</div>
            <div className="mt-1 text-[10px] text-muted">{locked ? "USDC locked" : out ? "released" : "awaiting"}</div>
          </div>
        </motion.div>
        <Lane active={flow === "out"} dir="out" />
        <Node label="Seller payout" sub={out ? `+${amount.toFixed(2)} USDC` : "pending"} glow={flow === "out"} />
      </div>
      <div className="mt-5 space-y-1.5 font-mono text-[11.5px]">
        {payHash && <div className="flex gap-3"><span className="w-24 shrink-0 text-muted">pay_order</span><a href={payHref} target="_blank" rel="noreferrer" className="break-all text-accent"><Typewriter text={`${payHash.slice(0, 20)}…${payHash.slice(-10)}`} speed={28} /></a></div>}
        {releaseHash && <div className="flex gap-3"><span className="w-24 shrink-0 text-muted">release</span><a href={releaseHref} target="_blank" rel="noreferrer" className="break-all text-accent"><Typewriter text={`${releaseHash.slice(0, 20)}…${releaseHash.slice(-10)}`} speed={28} /></a></div>}
      </div>
    </div>
  );
}
