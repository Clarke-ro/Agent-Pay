"use client";
import { use } from "react";
import { AgentPayApp } from "../../components/AgentPayApp";

export default function SellerPhone({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  return <AgentPayApp initialView="whatsapp" initialWaTab="alerts" initialRole="seller" initialSellerId={sellerId} />;
}
