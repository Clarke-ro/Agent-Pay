"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ghs, usd } from "../lib/api";
import { ProductVisual } from "./ProductVisual";
import { StatusPill } from "./StatusPill";
import { useWalletApp } from "./WalletContext";
import { Item, Stagger } from "./Motion";
import { ChevronIcon } from "./WalletIcons";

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

  const tabs: [typeof filter, string, number | null][] = [
    ["all", "All", buyerOrders.length],
    ["shipped", "To confirm", shippedBuyerCount],
    ["paid", "Waiting for seller", paidCount],
    ["done", "Completed", null],
  ];

  return (
    <div className="space-y-5">
      {shippedBuyerCount > 0 && (
        <div className="rounded-[16px] bg-accent-soft px-4 py-3.5">
          <div className="text-[14.5px] font-semibold text-accent-ink">{shippedBuyerCount} shipped, ready to confirm</div>
        </div>
      )}

      <div className="seg max-w-full overflow-x-auto [scrollbar-width:none]">
        {tabs.map(([k, label, n]) => (
          <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className="seg-item">
            {label}{n !== null && <span className="num ml-1 text-muted">{n}</span>}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="title-3">Nothing here yet</p>
          <Link href="/shop" className="btn-primary btn-sm mt-5">Open shopping agent</Link>
        </div>
      ) : (
        <Stagger className="space-y-3" gap={0.04}>
          {filtered.map((o) => (
            <Item key={o.id}>
              <Link href={`/orders/${o.id}`} className="card-interactive block p-4 sm:p-5">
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
                    {o.seller?.name && <div className="mt-0.5 truncate text-[13px] text-muted">{o.seller.name}</div>}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5 text-[13px]">
                  <span className={o.status === "shipped" ? "font-medium text-accent-ink" : "text-muted"}>
                    {o.status === "shipped" ? "Confirm delivery" : "View order"}
                  </span>
                  <span className="text-faint"><ChevronIcon /></span>
                </div>
              </Link>
            </Item>
          ))}
        </Stagger>
      )}
    </div>
  );
}
