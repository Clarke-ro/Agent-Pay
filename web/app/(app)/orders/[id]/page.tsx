"use client";
import { use } from "react";
import { OrderView } from "../../../components/OrderView";

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <OrderView id={id} compact />;
}
