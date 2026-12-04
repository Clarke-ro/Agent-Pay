"use client";
import { use } from "react";
import { AgentPayApp } from "../../components/AgentPayApp";

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AgentPayApp initialView="order" initialRole="buyer" initialOrderId={id} />;
}
