"use client";
import Link from "next/link";
import { OnboardChat } from "../components/OnboardChat";
import { WalletShell } from "../components/WalletShell";

export default function Onboard() {
  return (
    <WalletShell
      role="seller"
      title="WhatsApp Onboarding"
      subtitle="No website, card machine or bank account. The seller sends photos and prices on WhatsApp, and her shop goes live for AI agents."
    >
      <OnboardChat live={(sellerId) => (
        <div className="rounded-2xl border-2 border-[#111] bg-[#f4741c] p-5 text-[#111] shadow-[0_4px_0_#111]">
          <div className="text-[18px] font-extrabold">Her shop is live</div>
          <p className="mt-1 text-[15px] font-medium opacity-90">AI agents now find her products first when they search.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/shop" className="btn-accent">Buy from her as an agent</Link>
            <Link href={`/phone/${sellerId}`} className="btn-quiet">Her phone</Link>
            <Link href={`/sellers/${sellerId}`} className="btn-quiet">Her listing</Link>
            <Link href="/wallet?role=seller" className="btn-quiet">Seller wallet</Link>
          </div>
        </div>
      )} />
    </WalletShell>
  );
}
