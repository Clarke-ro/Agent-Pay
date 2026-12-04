"use client";
import Link from "next/link";
import { AgentConsole } from "../components/AgentConsole";
import { useFeatured } from "../lib/useFeatured";

export default function ShopPage() {
  const featured = useFeatured();
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="headline text-[40px] sm:text-[56px]">Shop with an AI agent</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">
            Tell the buyer agent what you need and your budget. It searches WhatsApp-onboarded sellers, checks the 100 USDC guardrail, and pays real testnet USDC into the Soroban escrow contract.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/sellers/${featured.sellerId}`} className="btn-quiet">See {featured.name}&apos;s catalog</Link>
          <Link href="/wallet" className="btn-quiet">Open wallet</Link>
        </div>
      </div>

      <AgentConsole after={(o) => (
        <div className="flex flex-wrap gap-2">
          <Link href={`/orders/${o.id}`} className="btn-primary">Track escrow order</Link>
          <Link href={`/phone/${o.sellerId}`} className="btn-quiet">See seller&apos;s phone</Link>
          <Link href="/wallet" className="btn-quiet">View in wallet</Link>
        </div>
      )} />
    </div>
  );
}
