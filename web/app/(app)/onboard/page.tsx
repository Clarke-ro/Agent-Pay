"use client";
import { useWalletApp } from "../../components/WalletContext";
import { WhatsAppView } from "../../components/WhatsAppView";

export default function OnboardPage() {
  const { sellerId } = useWalletApp();
  return <WhatsAppView sellerId={sellerId} initialTab="onboard" />;
}
