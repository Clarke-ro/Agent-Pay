"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";

export function Bubble({ out, children, time }: { out?: boolean; children: ReactNode; time?: string }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={`flex ${out ? "justify-end" : "justify-start"}`}
      style={{ transformOrigin: out ? "right bottom" : "left bottom" }}
    >
      <div
        className={`max-w-[82%] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-[14px] px-3 py-2 text-[13.5px] leading-[1.35] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,.13)] ${
          out ? "rounded-tr-[4px] bg-wa-out" : "rounded-tl-[4px] bg-white"
        }`}
      >
        {children}
        {time && <div className="mt-0.5 text-right text-[10px] text-[#667781]">{time}</div>}
      </div>
    </motion.div>
  );
}

export function Typing() {
  return (
    <Bubble>
      <span className="typing inline-flex py-1">
        <span />
        <span />
        <span />
      </span>
    </Bubble>
  );
}
