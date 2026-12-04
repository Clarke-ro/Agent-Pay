"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AgentPayApp } from "../components/AgentPayApp";

export default function WalletPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f4f0]" />}>
      <WalletInner />
    </Suspense>
  );
}

function WalletInner() {
  const sp = useSearchParams();
  const role = sp.get("role") === "buyer" ? "buyer" : "seller";
  return <AgentPayApp initialView="home" initialRole={role} />;
}
