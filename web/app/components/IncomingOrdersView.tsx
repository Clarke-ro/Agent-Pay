"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ghs, usd } from "../lib/api";
import { ProductVisual } from "./ProductVisual";
import { StatusPill } from "./StatusPill";
import { useWalletApp } from "./WalletContext";
import { Item, Stagger } from "./Motion";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Seller Incoming Orders Cart: view AI purchases awaiting approval/shipment and jump into WhatsApp to ship. */
export function IncomingOrdersView() {
  const { sellerId, orders, incomingOrders, incomingCount } = useWalletApp();
  const [tab, setTab] = useState<"pending" | "history">("pending");

  const shippedOrDone = useMemo(
    () => (orders ?? []).filter((o) => ["shipped", "released", "payout_pending", "paid_out", "refunded"].includes(o.status)),
    [orders],
  );

  const list = tab === "pending" ? incomingOrders : shippedOrDone;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="tablist" aria-label="Order list">
          <button type="button" role="tab" aria-selected={tab === "pending"} onClick={() => setTab("pending")} className="seg-item">
            To ship <span className="num text-muted">{incomingCount}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")} className="seg-item">
            Done <span className="num text-muted">{shippedOrDone.length}</span>
          </button>
        </div>
      </div>

      {!orders ? (
        <div className="space-y-3">
          <div className="h-32 rounded-[20px] shimmer" />
          <div className="h-32 rounded-[20px] shimmer" />
        </div>
      ) : list.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="title-3">{tab === "pending" ? "Nothing to ship" : "Nothing yet"}</p>
          <Link href={`/sellers/${sellerId}`} className="btn-quiet btn-sm mt-5">Back to catalog</Link>
        </div>
      ) : (
        <Stagger className="space-y-3" gap={0.04}>
          {list.map((o) => (
            <Item key={o.id}>
              <article className="card p-4 sm:p-5">
                <div className="flex items-start gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[12px] bg-soft">
                    <ProductVisual src={o.product?.imageUrl} seed={o.productId} alt={o.product?.name ?? o.id} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="mono !break-normal text-muted">{o.id} · {fmtDate(o.createdAt)}</span>
                      <StatusPill status={o.status} />
                    </div>
                    <div className="mt-1 truncate text-[16px] font-semibold">{o.product?.name ?? o.id}</div>
                    <div className="mt-0.5 flex min-w-0 flex-wrap items-baseline gap-x-2 num text-[14px] font-medium">
                      <span>{usd(o.amountUsdc)} USDC</span><span className="font-normal text-muted">{ghs(o.amountGhs)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  {o.status === "paid" ? (
                    <>
                      <span className="text-[13px] text-muted">In escrow</span>
                      <Link href={`/phone/${o.sellerId}?order=${o.id}`} className="btn-primary btn-sm">Approve and ship</Link>
                    </>
                  ) : o.status === "shipped" ? (
                    <>
                      <span className="text-[13px] text-muted">Awaiting buyer</span>
                      <Link href={`/phone/${o.sellerId}?order=${o.id}`} className="btn-quiet btn-sm">View WhatsApp thread</Link>
                    </>
                  ) : (
                    <>
                      <span className="text-[13px] text-muted">Complete</span>
                      <Link href={`/phone/${o.sellerId}`} className="btn-quiet btn-sm">MoMo alerts</Link>
                    </>
                  )}
                </div>
              </article>
            </Item>
          ))}
        </Stagger>
      )}
    </div>
  );
}
