"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ghs } from "../lib/api";
import { ProductVisual } from "./ProductVisual";
import { StatusPill } from "./StatusPill";
import { useWalletApp } from "./WalletContext";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Seller Incoming Orders Cart: view AI purchases awaiting approval/shipment and jump into WhatsApp to ship. */
export function IncomingOrdersView() {
  const { sellerId, activeSeller, orders, incomingOrders, incomingCount } = useWalletApp();
  const [tab, setTab] = useState<"pending" | "history">("pending");

  const shippedOrDone = useMemo(
    () => (orders ?? []).filter((o) => ["shipped", "released", "payout_pending", "paid_out", "refunded"].includes(o.status)),
    [orders],
  );

  const list = tab === "pending" ? incomingOrders : shippedOrDone;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#111]/12 bg-white p-3.5">
        <div>
          <div className="text-[14px] font-extrabold">{activeSeller.name} Inbox</div>
          <div className="text-[12px] text-[#57534e]">
            {incomingCount > 0
              ? `${incomingCount} incoming AI order${incomingCount === 1 ? "" : "s"} awaiting approval on WhatsApp`
              : "No incoming orders waiting to ship right now"}
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("pending")}
            className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${
              tab === "pending" ? "bg-[#f4741c] text-[#111]" : "bg-[#f5f4f0] text-[#57534e]"
            }`}
          >
            To Ship ({incomingCount})
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${
              tab === "history" ? "bg-[#111] text-white" : "bg-[#f5f4f0] text-[#57534e]"
            }`}
          >
            Shipped &amp; Paid ({shippedOrDone.length})
          </button>
        </div>
      </div>

      {!orders ? (
        <div className="space-y-3">
          <div className="h-28 rounded-2xl shimmer" />
          <div className="h-28 rounded-2xl shimmer" />
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-[#111]/12 bg-white p-6 text-center">
          <p className="text-[14.5px] font-bold">
            {tab === "pending" ? "No incoming orders to ship" : "No shipped orders yet"}
          </p>
          <p className="mt-1 text-[12.5px] text-[#57534e]">
            {tab === "pending"
              ? "When an AI agent buys from your Store Catalog, the order appears here for you to approve and ship on WhatsApp."
              : "Approved orders move here once you reply SHIPPED."}
          </p>
          <Link href={`/sellers/${sellerId}`} className="btn-quiet mt-4 inline-flex !px-4 !py-1.5 !text-[12.5px]">
            Back to Store Catalog
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((o) => (
            <div
              key={o.id}
              className="rounded-2xl border border-[#111]/12 bg-white p-4 transition hover:border-[#111]/30"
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
                    {ghs(o.amountGhs)} · {Number(o.amountUsdc).toFixed(2)} USDC
                  </div>
                  {o.deliverTo && (
                    <div className="mt-1 text-[12px] text-[#57534e]">Deliver to: {o.deliverTo}</div>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#111]/10 pt-3">
                {o.status === "paid" ? (
                  <>
                    <span className="text-[12px] font-semibold text-[#b45309]">Locked in escrow · Approve on WhatsApp</span>
                    <Link
                      href={`/phone/${o.sellerId}?order=${o.id}`}
                      className="inline-flex items-center justify-center rounded-full bg-[#0b5c4f] px-4 py-1.5 text-[12.5px] font-bold text-white transition hover:brightness-110"
                    >
                      Approve &amp; Ship on WhatsApp →
                    </Link>
                  </>
                ) : o.status === "shipped" ? (
                  <>
                    <span className="text-[12px] font-semibold text-[#5b21b6]">Shipped · Waiting on buyer confirmation</span>
                    <Link
                      href={`/phone/${o.sellerId}?order=${o.id}`}
                      className="btn-quiet !px-3.5 !py-1.5 !text-[12px]"
                    >
                      View WhatsApp Thread
                    </Link>
                  </>
                ) : (
                  <>
                    <span className="text-[12px] font-semibold text-[#0f766e]">Escrow completed</span>
                    <Link
                      href={`/phone/${o.sellerId}`}
                      className="btn-quiet !px-3.5 !py-1.5 !text-[12px]"
                    >
                      MoMo Alerts
                    </Link>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
