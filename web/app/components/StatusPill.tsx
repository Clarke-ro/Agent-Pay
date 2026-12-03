"use client";
import { AnimatePresence, motion } from "motion/react";

const tone: Record<string, string> = {
  created: "bg-white/[0.06] text-muted", paid: "bg-[#4f8cff]/15 text-[#8db4ff]", shipped: "bg-[#9b7bff]/15 text-[#b9a4ff]",
  released: "bg-accent-soft text-accent", payout_pending: "bg-gold/15 text-gold", paid_out: "bg-accent text-[#04130b]", refunded: "bg-clay/10 text-clay",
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
