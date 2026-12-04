"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AgentPayApp } from "../components/AgentPayApp";

export default function DemoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f4f0]" />}>
      <DemoInner />
    </Suspense>
  );
}

function DemoInner() {
  const sp = useSearchParams();
  const stepParam = sp.get("step");
  const orderParam = sp.get("order");
  const hasStep = stepParam !== null;
  const step = Math.min(4, Math.max(1, Number(stepParam ?? 1) || 1));
  return (
    <AgentPayApp
      initialView={hasStep ? "demo" : "home"}
      initialDemoStep={step}
      initialOrderId={orderParam}
      initialRole={hasStep && step > 1 ? "buyer" : "seller"}
    />
  );
}
