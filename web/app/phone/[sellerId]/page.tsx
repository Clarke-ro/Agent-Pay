"use client";
import { use } from "react";
import { SellerPhoneView } from "../../components/SellerPhoneView";

export default function SellerPhone({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  return <SellerPhoneView sellerId={sellerId} />;
}
