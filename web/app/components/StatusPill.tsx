"use client";
import { AnimatePresence, motion } from "motion/react";

const tone: Record<string, string> = {
  created: "bg-soft text-muted", paid: "bg-[#eaf0fb] text-[#1d4a9e]", shipped: "bg-[#efeafb] text-[#4b2fa0]",
  released: "bg-accent-soft text-accent", payout_pending: "bg-[#fbf3df] text-[#8a6412]", paid_out: "bg-accent text-white", refunded: "bg-[#fbeae6] text-clay",
};
const label: Record<string, string> = { created: "Awaiting payment", paid: "In escrow", shipped: "Shipped", released: "Released", payout_pending: "Paying out", paid_out: "Paid out", refunded: "Refunded" };

export function StatusPill({ status }: { status: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={status} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${tone[status] ?? "bg-soft"}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${status === "paid_out" ? "bg-white" : "bg-current"} ${status === "payout_pending" ? "animate-pulse" : ""}`} />
        {label[status] ?? status}
      </motion.span>
    </AnimatePresence>
  );
}
