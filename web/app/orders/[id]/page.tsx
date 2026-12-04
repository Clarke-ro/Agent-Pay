"use client";
import { use } from "react";
import { OrderView } from "../../components/OrderView";
import { WalletShell } from "../../components/WalletShell";

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <WalletShell role="buyer" title="Order Escrow" subtitle="Live Soroban escrow timeline, seller shipping confirmation, and testnet transaction proof.">
      <OrderView id={id} />
    </WalletShell>
  );
}
