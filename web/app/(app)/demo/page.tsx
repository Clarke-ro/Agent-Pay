"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { WalletHome } from "../../components/WalletHome";

export default function DemoPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const isAgentRole = sp.get("role") === "buyer";

  useEffect(() => {
    if (isAgentRole) router.replace("/shop");
  }, [isAgentRole, router]);

  if (isAgentRole) return null;
  return <WalletHome />;
}
