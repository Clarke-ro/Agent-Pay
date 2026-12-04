"use client";
import { use } from "react";
import { AgentPayApp } from "../../components/AgentPayApp";

export default function SellerListing({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AgentPayApp initialView="catalog" initialRole="seller" initialSellerId={id} />;
}
