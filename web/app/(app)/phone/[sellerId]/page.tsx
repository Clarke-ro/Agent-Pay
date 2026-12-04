"use client";
import { use, useEffect } from "react";
import { useWalletApp } from "../../../components/WalletContext";
import { WhatsAppView } from "../../../components/WhatsAppView";

export default function SellerPhonePage({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  const { sellerId: ctxSellerId, setSelectedSeller } = useWalletApp();

  useEffect(() => {
    if (sellerId && sellerId !== ctxSellerId) setSelectedSeller(sellerId);
  }, [sellerId, ctxSellerId, setSelectedSeller]);

  return <WhatsAppView sellerId={sellerId} initialTab="alerts" />;
}
