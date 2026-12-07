"use client";
import { usePathname } from "next/navigation";

export function Footer() {
  if (usePathname() !== "/") return null;
  return (
    <footer className="hairline-t">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-3 px-5 py-8 text-[12.5px] text-muted">
        <span>Beta on Stellar testnet. WhatsApp and mobile money payouts are simulated, so no real money moves.</span>
        <span className="wordmark text-[14px]">AgentPay</span>
      </div>
    </footer>
  );
}
