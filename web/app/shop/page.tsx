"use client";
import Link from "next/link";
import { AgentConsole } from "../components/AgentConsole";
import { WalletShell } from "../components/WalletShell";

export default function ShopPage() {
  return (
    <WalletShell
      role="buyer"
      title="AI Agent Shop"
      subtitle="Tell the buyer agent what you need and your budget. It searches WhatsApp-onboarded sellers, checks the 100 USDC guardrail, and pays testnet USDC into Soroban escrow."
    >
      <AgentConsole after={(o) => (
        <div className="flex flex-wrap gap-2">
          <Link href={`/orders/${o.id}`} className="btn-primary">Track escrow order</Link>
          <Link href={`/phone/${o.sellerId}`} className="btn-quiet">See seller&apos;s phone</Link>
          <Link href="/wallet?role=buyer" className="btn-quiet">View in wallet</Link>
        </div>
      )} />
    </WalletShell>
  );
}
