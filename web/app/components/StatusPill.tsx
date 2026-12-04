"use client";
import { AnimatePresence, motion } from "motion/react";

const tone: Record<string, string> = {
  created: "border border-[#111]/12 bg-soft text-muted",
  paid: "border border-[#f59e0b]/30 bg-[#fef3c7] text-[#92400e]",
  shipped: "border border-[#8b5cf6]/30 bg-[#ede9fe] text-[#5b21b6]",
  released: "border border-[#14b8a6]/30 bg-[#ccfbf1] text-[#0f766e]",
  payout_pending: "border border-[#f97316]/30 bg-[#ffedd5] text-[#9a3412]",
  paid_out: "border border-[#14b8a6]/35 bg-[#5eead4] text-[#111]",
  refunded: "border border-[#f43f5e]/30 bg-[#ffe4e6] text-[#9f1239]",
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
