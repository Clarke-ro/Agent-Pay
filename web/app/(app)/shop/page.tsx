"use client";
import { useSearchParams } from "next/navigation";
import { AgentChatbot } from "../../components/AgentChatbot";

export default function ShopPage() {
  const sp = useSearchParams();
  return <AgentChatbot initialQuery={sp.get("q")} />;
}
