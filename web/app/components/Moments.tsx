"use client";
import Link from "next/link";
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
export function ScoreJump({
  from,
  to,
  orders,
  href,
  creditLimitUsdc,
  tier,
}: {
  from: number;
  to: number;
  orders: number;
  href: string;
  creditLimitUsdc?: number;
  tier?: string;
}) {
  const [shown, setShown] = useState(from);
  const mv = useMotionValue(0);
  const R = 54, C = 2 * Math.PI * R;
  const dash = useTransform(mv, (p) => `${C * p * 0.75} ${C}`);
  useEffect(() => {
    const t = setTimeout(() => setShown(to), 450);
    const a = animate(mv, Math.max(0, Math.min(1, (to - 300) / 550)), { duration: 1.8, delay: 0.3, ease: EASE });
    return () => { clearTimeout(t); a.stop(); };
  }, [to, mv]);
  const delta = to - from;
  return (
    <motion.div initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
      className="relative mt-6 overflow-hidden rounded-lg border border-accent/30 bg-accent-soft p-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-accent-deep">
            Credit passport updated{tier ? ` · ${tier}` : ""}
          </div>
          <div className="mt-1 text-[14px]">
            {orders} verified order{orders === 1 ? "" : "s"} on Stellar
            {creditLimitUsdc !== undefined ? ` · ${creditLimitUsdc} USDC limit` : ""}
          </div>
          <div className="mt-2.5 text-[12px] text-muted">
            {delta > 0 ? `${from} to ${to}` : `Score ${to}/850`}
            <motion.span
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.6, type: "spring" }}
              className="ml-1.5 inline-block rounded-full bg-accent px-2 py-0.5 font-semibold text-[#04130b]"
            >
              {delta > 0 ? `+${delta}` : `#${orders} verified`}
            </motion.span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative grid h-24 w-24 shrink-0 place-items-center">
            <svg viewBox="0 0 130 130" className="absolute inset-0 h-full w-full rotate-[135deg]">
              <circle cx="65" cy="65" r={R} fill="none" stroke="rgba(17,17,17,.12)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${C * 0.75} ${C}`} />
              <motion.circle cx="65" cy="65" r={R} fill="none" stroke="#0f766e" strokeWidth="7" strokeLinecap="round" style={{ strokeDasharray: dash }} />
            </svg>
            <Roll value={shown} className="text-[28px] font-semibold text-accent-deep" />
          </div>
          <Link href={href} className="btn-quiet shrink-0 !px-3.5 !py-1.5 !text-[13px]">View</Link>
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
      className={`relative w-full max-w-sm cursor-pointer overflow-hidden rounded-[22px] bg-white p-4 text-[#111b21] shadow-[0_20px_40px_-16px_rgba(14,59,46,.45)] ring-1 ring-line ${className}`}>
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
  const refunded = status === "refunded";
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
    <div className="relative mx-1 min-w-[14px] flex-[0.4] bg-line-strong h-px sm:mx-2 sm:flex-1">
      <AnimatePresence>
        {active && [0, 1, 2, 3, 4].map((i) => (
          <motion.span key={i} className="absolute -top-[3px] h-[7px] w-[7px] rounded-full bg-gold-deep"
            initial={{ left: "0%", opacity: 0 }} animate={{ left: "100%", opacity: [0, 1, 1, 0] }} exit={{ opacity: 0 }}
            transition={{ duration: 1.1, delay: i * 0.22, ease: "easeInOut", repeat: 1 }} />
        ))}
      </AnimatePresence>
      <motion.div className="absolute inset-y-0 left-0 h-px bg-accent" initial={false} animate={{ width: (dir === "in" ? locked || out : out) ? "100%" : "0%" }} transition={{ duration: 0.9 }} />
    </div>
  );
  const Node = ({ label, sub, glow }: { label: string; sub: string; glow?: boolean }) => (
    <motion.div animate={{ boxShadow: glow ? "0 0 0 2px #f4741c" : "0 0 0 1px rgba(17,17,17,.12)" }} className="min-w-0 flex-1 rounded-xl bg-surface px-1 py-2 text-center sm:w-32 sm:flex-none sm:px-3 sm:py-3">
      <div className="text-[11px] font-semibold leading-tight sm:text-[12px]">{label}</div><div className="mt-0.5 text-[10px] leading-tight text-muted sm:text-[11px]">{sub}</div>
    </motion.div>
  );
  return (
    <div className="mb-8 overflow-hidden rounded-2xl border border-[#111]/12 bg-paper p-2.5 sm:p-5">
      <div className="flex items-center">
        <Node label="Buyer" sub="USDC wallet" glow={flow === "in"} />
        <Lane active={flow === "in"} dir="in" />
        <motion.div animate={{ boxShadow: locked ? "0 0 0 2px #f4741c" : refunded ? "0 0 0 2px #dc2626" : "0 0 0 1.5px rgba(17,17,17,.22)" }}
          className="relative h-22 w-[5.25rem] shrink-0 overflow-hidden rounded-xl bg-surface sm:h-32 sm:w-32">
          <motion.div className="absolute inset-x-0 bottom-0 bg-gold/45" initial={false} animate={{ height: locked ? "78%" : "0%" }} transition={{ duration: 1.4, ease: EASE }}>
            <motion.div className="absolute inset-x-0 -top-1 h-2 bg-gold blur-[2px]" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2.2, repeat: Infinity }} />
          </motion.div>
          <div className="relative flex h-full flex-col items-center justify-center px-1 text-center">
            <div className="text-[11px] font-semibold text-ink/80 sm:text-[12px]">In escrow</div>
            <div className="mt-1 text-[19px] font-semibold tabular-nums leading-none sm:text-[22px]">{locked ? amount.toFixed(2) : out || refunded ? "0.00" : "—"}</div>
            <div className={`mt-1 text-[10.5px] sm:text-[11px] ${refunded ? "text-clay" : "text-ink/75"}`}>{locked ? "locked" : out ? "released" : refunded ? "refunded" : "awaiting"}</div>
          </div>
        </motion.div>
        <Lane active={flow === "out"} dir="out" />
        <Node label="Seller" sub={out ? `+${amount.toFixed(2)} USDC` : "pending"} glow={flow === "out"} />
      </div>
      <div className="mt-5 space-y-1.5 font-mono text-[11.5px]">
        {payHash && <div className="flex gap-3"><span className="w-24 shrink-0 text-muted">pay_order</span><a href={payHref} target="_blank" rel="noreferrer" className="break-all text-accent"><Typewriter text={`${payHash.slice(0, 20)}…${payHash.slice(-10)}`} speed={28} /></a></div>}
        {releaseHash && <div className="flex gap-3"><span className="w-24 shrink-0 text-muted">release</span><a href={releaseHref} target="_blank" rel="noreferrer" className="break-all text-accent"><Typewriter text={`${releaseHash.slice(0, 20)}…${releaseHash.slice(-10)}`} speed={28} /></a></div>}
      </div>
    </div>
  );
}
