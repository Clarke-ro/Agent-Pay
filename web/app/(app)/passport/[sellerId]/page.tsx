"use client";
import { use } from "react";
import { CreditPassportView } from "../../../components/CreditPassportView";

export default function PassportPage({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  return <CreditPassportView sellerIdProp={sellerId} />;
}
