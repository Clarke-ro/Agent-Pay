"use client";
import { usePathname } from "next/navigation";

export function Footer() {
  if (usePathname() !== "/") return null;
  return (
    <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-8 text-[13px] text-muted">
      <span>Runs on Stellar testnet. WhatsApp and MTN MoMo are simulated, so no real money moves.</span>
      <span className="font-semibold text-ink [font-stretch:125%]">AgentPay</span>
    </footer>
  );
}
