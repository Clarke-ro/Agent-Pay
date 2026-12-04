"use client";
import { use } from "react";
import { SellerPhoneView } from "../../components/SellerPhoneView";
import { WalletShell } from "../../components/WalletShell";

export default function SellerPhone({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  return (
    <WalletShell role="seller" sellerId={sellerId} title="Seller Phone" subtitle="WhatsApp order alerts and simulated MTN MoMo payouts for this seller.">
      <SellerPhoneView sellerId={sellerId} />
    </WalletShell>
  );
}
