"use client";
import { use } from "react";
import { AgentPayApp } from "../../components/AgentPayApp";

export default function Passport({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  return <AgentPayApp initialView="credit" initialRole="seller" initialSellerId={sellerId} />;
}
