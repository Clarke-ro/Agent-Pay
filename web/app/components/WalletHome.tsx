"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ghs, usd } from "../lib/api";
import { useWalletApp } from "./WalletContext";
import { ChevronIcon } from "./WalletIcons";
import { CountUp, Fit, Rise } from "./Motion";
import { StatusPill } from "./StatusPill";

type OrderItem = {
  id: string;
  productId: string;
  sellerId: string;
  amountUsdc: string;
  amountGhs: number;
  status: string;
  createdAt: string;
  releasedAt: string | null;
  product?: { name: string } | null;
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function WalletHome() {
  const { sellerId, orders, credit, incomingCount, clearSellerNotice } = useWalletApp();

  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<"all" | "escrow" | "settled" | "refunded">("all");

  const stats = useMemo(() => {
    const list: OrderItem[] = orders ?? [];
    let settledGhs = 0;
    let settledUsdc = 0;
    let escrowUsdc = 0;
    let hasRefunded = false;
    for (const o of list) {
      const usdc = Number(o.amountUsdc) || 0;
      const ghsAmt = Number(o.amountGhs) || 0;
      if (["released", "payout_pending", "paid_out"].includes(o.status)) {
        settledGhs += ghsAmt;
        settledUsdc += usdc;
      } else if (o.status === "paid" || o.status === "shipped") {
        escrowUsdc += usdc;
      } else if (o.status === "refunded") {
        hasRefunded = true;
      }
    }
    return { settledGhs, settledUsdc, escrowUsdc, hasRefunded };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const list: OrderItem[] = orders ?? [];
    if (filter === "escrow") return list.filter((o) => o.status === "paid" || o.status === "shipped");
    if (filter === "settled") return list.filter((o) => ["released", "payout_pending", "paid_out"].includes(o.status));
    if (filter === "refunded") return list.filter((o) => o.status === "refunded");
    return list;
  }, [orders, filter]);

  const visibleOrders = showAll ? filteredOrders : filteredOrders.slice(0, 5);
  const onchainOrders = Number(credit?.ordersCompleted ?? 0);
  const onchainVol = Number(credit?.volumeUsdc ?? 0);
  const hasOnchainFallback = stats.settledUsdc === 0 && onchainOrders > 0 && onchainVol > 0;
  const displaySettledUsdc = hasOnchainFallback ? onchainVol : stats.settledUsdc;
  const displaySettledGhs = hasOnchainFallback ? Math.round(onchainVol * 12.5) : stats.settledGhs;

  const links = [
    { href: "/shop", title: "Shopping agent" },
    { href: "/onboard", title: "WhatsApp" },
    { href: `/sellers/${sellerId}`, title: "Catalog" },
    { href: `/passport/${sellerId}`, title: "Credit passport" },
  ];

  const filters: ("all" | "escrow" | "settled" | "refunded")[] = stats.hasRefunded
    ? ["all", "escrow", "settled", "refunded"]
    : ["all", "escrow", "settled"];
  const filterLabel = { all: "All", escrow: "In escrow", settled: "Settled", refunded: "Refunded" } as const;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6 [&>*]:min-w-0">
      <div className="min-w-0 space-y-5 lg:col-span-7 lg:space-y-6">
        {/* Balance: the one orange surface in the app */}
        <Rise>
          <section className="min-w-0 rounded-[24px] bg-gradient-to-br from-[#ff862e] via-[#f4741c] to-[#e95d0c] p-6 text-[#1d1d1f] shadow-[var(--shadow-raised)] sm:p-7">
            <div className="text-[13px] font-medium text-[#1d1d1f]/70">Settled earnings</div>
            <Fit max={48} min={20} className="mt-2 font-display font-semibold tracking-[-0.03em] num">
              GH₵ <CountUp value={Math.round(displaySettledGhs)} />
            </Fit>
            <Fit max={15} min={11} className="mt-1.5 font-medium text-[#1d1d1f]/75 num">
              {usd(displaySettledUsdc)} USDC
            </Fit>

            <div className="mt-6 grid min-w-0 grid-cols-2 rounded-[16px] bg-white/90">
              <div className="min-w-0 p-4">
                <div className="text-[12px] text-muted">Settled, USDC</div>
                <Fit max={19} min={11} className="mt-1 font-semibold num">+{usd(displaySettledUsdc)}</Fit>
              </div>
              <div className="min-w-0 border-l border-line p-4">
                <div className="text-[12px] text-muted">In escrow, USDC</div>
                <Fit max={19} min={11} className="mt-1 font-semibold num">{usd(stats.escrowUsdc)}</Fit>
              </div>
            </div>

            {incomingCount > 0 && (
              <Link
                href="/incoming"
                onClick={() => clearSellerNotice()}
                className="mt-3 flex items-center justify-between gap-3 rounded-[14px] bg-[#1d1d1f] px-4 py-3 text-[14px] font-medium text-white transition-opacity hover:opacity-90"
              >
                <span>{incomingCount} to ship</span>
                <span className="flex shrink-0 items-center"><ChevronIcon /></span>
              </Link>
            )}
          </section>
        </Rise>

        {/* Credit metrics */}
        <Rise delay={0.05}>
          <div className="grid grid-cols-3 gap-3 [&>*]:min-w-0">
            {[
              { label: "Orders", value: Number(credit?.ordersCompleted ?? 0) },
              { label: "Score", value: Number(credit?.score ?? 300) },
              { label: "Limit", value: Number(credit?.creditLimitUsdc ?? 0) },
            ].map((m) => (
              <Link key={m.label} href={`/passport/${sellerId}`} className="card-interactive min-w-0 p-4">
                <Fit max={28} min={14} className="font-display font-semibold tracking-[-0.02em] num">
                  <CountUp value={m.value} />
                </Fit>
                <div className="mt-2 text-[12px] leading-tight text-muted">{m.label}</div>
              </Link>
            ))}
          </div>
        </Rise>

        {/* Shortcuts */}
        <Rise delay={0.1}>
          <div className="card divide-y divide-line overflow-hidden">
            {links.map((c) => (
              <Link key={c.title} href={c.href} className="flex items-center justify-between gap-3 px-5 py-4 text-[15px] font-medium transition-colors hover:bg-soft/60">
                {c.title}
                <span className="shrink-0 text-faint"><ChevronIcon /></span>
              </Link>
            ))}
          </div>
        </Rise>
      </div>

      {/* Transactions */}
      <Rise delay={0.08} className="lg:col-span-5">
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="title-3">Transactions</h2>
            {filteredOrders.length > 5 && (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="text-[13px] font-medium text-accent-ink hover:underline">
                {showAll ? "Show less" : "Show all"}
              </button>
            )}
          </div>

          {(orders?.length ?? 0) > 0 && (
            <div className="seg mb-4 max-w-full overflow-x-auto [scrollbar-width:none]">
              {filters.map((k) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className="seg-item !px-3 !text-[12.5px]">
                  {filterLabel[k]}
                </button>
              ))}
            </div>
          )}

          {visibleOrders.length === 0 ? (
            <div className="well p-5 text-center">
              <p className="text-[15px] font-medium">{onchainOrders > 0 ? `${onchainOrders} releases on-chain` : "No transactions yet"}</p>
              <Link href="/shop" className="btn-primary btn-sm mt-4">Open shopping agent</Link>
            </div>
          ) : (
            <ul className="-mx-2 divide-y divide-line">
              {visibleOrders.map((o) => {
                const settled = ["released", "payout_pending", "paid_out"].includes(o.status);
                const refunded = o.status === "refunded";
                const sign = settled ? "+" : refunded ? "−" : "";
                return (
                  <li key={o.id}>
                    <Link href={`/orders/${o.id}`} className="row-link">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14.5px] font-medium">{o.product?.name ?? o.id}</div>
                        <div className="mt-1 flex items-center gap-2 text-[12px] text-muted">
                          <StatusPill status={o.status} />
                          <span className="truncate">{fmtDate(o.createdAt)}</span>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className={`num text-[14.5px] font-semibold ${refunded ? "text-negative" : settled ? "text-accent-ink" : "text-ink"}`}>
                          {sign}{ghs(o.amountGhs)}
                        </div>
                        <div className="num mt-0.5 text-[12px] text-muted">{usd(o.amountUsdc)} USDC</div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </Rise>
    </div>
  );
}
