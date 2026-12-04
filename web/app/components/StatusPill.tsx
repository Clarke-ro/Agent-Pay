"use client";
import { AnimatePresence, motion } from "motion/react";

const tone: Record<string, string> = {
  created: "border border-[#111]/20 bg-soft text-muted",
  paid: "border border-[#111]/25 bg-[#fef3c7] text-[#92400e]",
  shipped: "border border-[#111]/25 bg-[#ede9fe] text-[#5b21b6]",
  released: "border border-[#111]/25 bg-[#ccfbf1] text-[#0f766e]",
  payout_pending: "border border-[#111]/25 bg-[#ffedd5] text-[#9a3412]",
  paid_out: "border border-[#111] bg-[#2dd4bf] text-[#111]",
  refunded: "border border-[#111]/25 bg-[#ffe4e6] text-[#9f1239]",
};
const label: Record<string, string> = { created: "Awaiting payment", paid: "In escrow", shipped: "Shipped", released: "Released", payout_pending: "Paying out", paid_out: "Paid out", refunded: "Refunded" };

export function StatusPill({ status }: { status: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={status} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold ${tone[status] ?? "bg-soft"}`}>
        <span className={`h-1.5 w-1.5 rounded-full bg-current ${status === "payout_pending" ? "animate-pulse" : ""}`} />
        {label[status] ?? status}
      </motion.span>
    </AnimatePresence>
  );
}
