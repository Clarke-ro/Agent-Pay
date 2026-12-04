"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ghs } from "../lib/api";
import { ProductVisual } from "./ProductVisual";
import { StatusPill } from "./StatusPill";
import { useWalletApp } from "./WalletContext";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Buyer Purchases List: inspect individual AI agent orders and confirm delivery once shipped by the seller. */
export function PurchasesView() {
  const { buyerOrders, shippedBuyerCount } = useWalletApp();
  const [filter, setFilter] = useState<"all" | "shipped" | "paid" | "done">("all");

  const filtered = useMemo(() => {
    if (filter === "shipped") return buyerOrders.filter((o) => o.status === "shipped");
    if (filter === "paid") return buyerOrders.filter((o) => o.status === "paid");
    if (filter === "done") return buyerOrders.filter((o) => ["released", "payout_pending", "paid_out", "refunded"].includes(o.status));
    return buyerOrders;
  }, [buyerOrders, filter]);

  const paidCount = buyerOrders.filter((o) => o.status === "paid").length;

  return (
    <div className="space-y-4">
      {shippedBuyerCount > 0 && (
        <div className="rounded-2xl border border-[#14b8a6]/35 bg-[#ccfbf1] p-3.5 text-[#0f766e]">
          <div className="text-[13.5px] font-extrabold">
            {shippedBuyerCount} order{shippedBuyerCount === 1 ? " has" : "s have"} shipped!
          </div>
          <p className="mt-0.5 text-[12px] font-medium">
            Select a shipped purchase below to confirm delivery and release USDC from escrow.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {[
          ["all", `All (${buyerOrders.length})`],
          ["shipped", `Shipped · Confirm (${shippedBuyerCount})`],
          ["paid", `Awaiting Seller (${paidCount})`],
          ["done", "Completed"],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k as any)}
            className={`rounded-full border px-3 py-1 text-[12px] font-bold transition ${
              filter === k ? "border-[#111] bg-[#111] text-white" : "border-[#111]/15 bg-white text-[#57534e]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#111]/12 bg-white p-6 text-center">
          <p className="text-[14.5px] font-bold">No purchases in this filter</p>
          <p className="mt-1 text-[12.5px] text-[#57534e]">Ask the Shopping Agent to search and buy an item.</p>
          <Link href="/shop" className="btn-primary mt-4 inline-flex !px-4 !py-1.5 !text-[12.5px]">
            Open Shopping Agent
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <Link
              key={o.id}
              href={`/orders/${o.id}`}
              className="block rounded-2xl border border-[#111]/12 bg-white p-4 transition hover:border-[#111]/35"
            >
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#111]/10 bg-[#f5f4f0]">
                  <ProductVisual src={o.product?.imageUrl} seed={o.productId} alt={o.product?.name ?? o.id} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-[#57534e]">{o.id} · {fmtDate(o.createdAt)}</span>
                    <StatusPill status={o.status} />
                  </div>
                  <div className="mt-0.5 truncate text-[15px] font-extrabold text-[#111]">{o.product?.name ?? o.id}</div>
                  <div className="mt-0.5 text-[12.5px] font-bold text-[#0f766e]">
                    {Number(o.amountUsdc).toFixed(2)} USDC · {ghs(o.amountGhs)}
                  </div>
                  {o.seller?.name && (
                    <div className="mt-0.5 text-[11.5px] text-[#57534e]">From {o.seller.name}, {o.seller.town}</div>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#111]/10 pt-2.5 text-[12px] font-bold">
                <span className={o.status === "shipped" ? "text-[#0f766e]" : o.status === "paid" ? "text-[#b45309]" : "text-[#57534e]"}>
                  {o.status === "shipped"
                    ? "Seller shipped · Tap to confirm delivery"
                    : o.status === "paid"
                      ? "Waiting for seller to ship on WhatsApp"
                      : "View escrow details"}
                </span>
                <span>→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
