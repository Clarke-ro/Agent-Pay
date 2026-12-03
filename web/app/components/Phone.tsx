"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";

export function Phone({ title, subtitle, children, footer, overlay }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; overlay?: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[370px]">
      <div className="absolute -inset-6 -z-10 rounded-[3.5rem] bg-gradient-to-b from-accent/10 via-transparent to-gold/10 blur-2xl" />
      <div className="rounded-[2.75rem] bg-[#111] p-[10px] shadow-[0_40px_80px_-30px_rgba(0,0,0,.45),0_0_0_1px_rgba(255,255,255,.06)_inset]">
        <div className="relative flex h-[660px] flex-col overflow-hidden rounded-[2.2rem] bg-wa-bg">
          <div className="absolute left-1/2 top-2 z-20 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
          {overlay}
          <div className="flex items-center gap-3 bg-wa-head px-4 pb-3 pt-9 text-white">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-[11px] font-semibold tracking-wide">AP</div>
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold">{title}</div>
              {subtitle && <div className="truncate text-[11px] text-white/70">{subtitle}</div>}
            </div>
          </div>
          <div className="grain flex-1 space-y-1.5 overflow-y-auto px-3 py-3">{children}</div>
          {footer && <div className="bg-[#f0f2f5] p-2">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function Bubble({ out, children, time }: { out?: boolean; children: ReactNode; time?: string }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={`flex ${out ? "justify-end" : "justify-start"}`} style={{ transformOrigin: out ? "right bottom" : "left bottom" }}>
      <div className={`max-w-[82%] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-[14px] px-3 py-2 text-[13.5px] leading-[1.35] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,.13)] ${out ? "rounded-tr-[4px] bg-wa-out" : "rounded-tl-[4px] bg-white"}`}>
        {children}
        {time && <div className="mt-0.5 text-right text-[10px] text-[#667781]">{time}</div>}
      </div>
    </motion.div>
  );
}

export function Typing() {
  return <Bubble><span className="typing inline-flex py-1"><span /><span /><span /></span></Bubble>;
}
