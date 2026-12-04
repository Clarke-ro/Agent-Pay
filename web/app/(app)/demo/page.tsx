"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { GuidedDemoView } from "../../components/GuidedDemoView";
import { WalletHome } from "../../components/WalletHome";

export default function DemoPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const isGuided = sp.get("tab") === "guided" || sp.has("step");
  const isAgentRole = sp.get("role") === "buyer";

  useEffect(() => {
    if (isAgentRole) router.replace("/shop");
  }, [isAgentRole, router]);

  if (isGuided) {
    const step = Math.min(4, Math.max(1, Number(sp.get("step") ?? 1) || 1));
    return <GuidedDemoView initialStep={step} initialOrderId={sp.get("order")} />;
  }

  if (isAgentRole) return null;
  return <WalletHome />;
}
