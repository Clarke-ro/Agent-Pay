"use client";
import Link from "next/link";
import { OnboardChat } from "../components/OnboardChat";

export default function Onboard() {
  return (
    <div className="space-y-10">
      <div className="max-w-3xl">
        <h1 className="headline text-[40px] sm:text-[56px]">Join in two minutes, on WhatsApp</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">No website, card machine or bank account. The seller chats with the AgentPay number, sends a photo and a price for each product, and her shop is ready for AI shopping agents.</p>
      </div>
      <OnboardChat live={(sellerId) => (
        <div className="rounded-xl border border-accent/30 bg-forest p-5 text-bone-on-forest">
          <div className="text-[18px] font-bold text-white">Her shop is live</div>
          <p className="mt-1 text-[15px] opacity-85">AI agents now find her products first when they search.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/shop" className="btn-primary">Buy from her as an agent</Link>
            <Link href={`/phone/${sellerId}`} className="btn-on-forest">Her phone</Link>
            <Link href={`/sellers/${sellerId}`} className="btn-on-forest">Her listing</Link>
            <Link href="/wallet" className="btn-on-forest">Wallet</Link>
          </div>
        </div>
      )} />
    </div>
  );
}
