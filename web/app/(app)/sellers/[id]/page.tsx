"use client";
import { use } from "react";
import { CatalogView } from "../../../components/CatalogView";

export default function SellerListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <CatalogView sellerIdProp={id} />;
}
