"use client";
import { AnimatePresence, motion } from "motion/react";

/** One status vocabulary for every escrow order, everywhere in the app. */
export const STATUS_LABEL: Record<string, string> = {
  created: "Awaiting payment",
  paid: "In escrow",
  shipped: "Shipped",
  released: "Released",
  payout_pending: "Paying out",
  paid_out: "Paid out",
  refunded: "Refunded",
};

const TONE: Record<string, string> = {
  created: "bg-soft text-muted",
  paid: "bg-info-soft text-info",
  shipped: "bg-warning-soft text-warning",
  released: "bg-accent-soft text-accent",
  payout_pending: "bg-accent-soft text-accent",
  paid_out: "bg-accent text-on-accent",
  refunded: "bg-negative-soft text-negative",
};

export function statusTone(status: string) {
  return TONE[status] ?? "bg-soft text-muted";
}

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={status}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className={`pill ${statusTone(status)}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full bg-current ${status === "payout_pending" ? "animate-pulse" : ""}`} />
        {label ?? STATUS_LABEL[status] ?? status}
      </motion.span>
    </AnimatePresence>
  );
}
