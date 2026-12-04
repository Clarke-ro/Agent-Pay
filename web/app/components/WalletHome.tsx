"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ghs } from "../lib/api";
import { useWalletApp } from "./WalletContext";
import { BagIcon, BellIcon, ChatIcon, SparkleIcon, TrophyIcon, TxStatusIcon } from "./WalletIcons";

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

const statusLabel: Record<string, string> = {
  created: "Awaiting payment",
  paid: "In escrow",
  shipped: "Shipped",
  released: "Released",
  payout_pending: "Paying out",
  paid_out: "Paid out",
  refunded: "Refunded",
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "AP";

export function WalletHome() {
  const { sellerId, activeSeller, orders, credit, messages } = useWalletApp();

  const [showAlerts, setShowAlerts] = useState(false);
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

  const visibleOrders = showAll ? filteredOrders : filteredOrders.slice(0, 4);
  const latestAlerts = [...(messages ?? [])].reverse().slice(0, 4);

  const cards = [
    { href: "/shop", tag: "Agent", title: "AI Agent Shop", sub: "Chat & pay USDC", bg: "bg-[#ff9843]", icon: <SparkleIcon /> },
    { href: "/demo?tab=guided", tag: "Demo", title: "Guided Demo", sub: "4-step walkthrough", bg: "bg-[#d8b4fe]", icon: <ChatIcon /> },
    { href: `/sellers/${sellerId}`, tag: "Store", title: "Store & WhatsApp", sub: "Catalog & chat", bg: "bg-[#5eead4]", icon: <BagIcon /> },
    { href: `/passport/${sellerId}`, tag: "Credit", title: "Credit Passport", sub: "Score & MoMo alerts", bg: "bg-[#ffcb05]", icon: <TrophyIcon /> },
  ];

  const filters: ("all" | "escrow" | "settled" | "refunded")[] = stats.hasRefunded
    ? ["all", "escrow", "settled", "refunded"]
    : ["all", "escrow", "settled"];

  return (
    <div className="space-y-4">
      {/* Orange Seller Wallet Hero Card */}
      <section className="relative overflow-hidden rounded-[28px] border-2 border-[#111] bg-gradient-to-br from-[#ff862e] via-[#f47019] to-[#e95d0c] p-5 shadow-[0_5px_0_#111]">
        <svg className="pointer-events-none absolute -right-6 top-16 h-40 w-40 opacity-15" viewBox="0 0 160 160" fill="none" aria-hidden>
          <ellipse cx="75" cy="58" rx="44" ry="20" stroke="#111" strokeWidth="6" />
          <path d="M31 58v20c0 11 20 20 44 20s44-9 44-20V58" stroke="#111" strokeWidth="6" />
          <circle cx="118" cy="112" r="32" stroke="#111" strokeWidth="6" />
        </svg>

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-[#111] bg-[#fde68a] text-[14px] font-extrabold shadow-[0_2px_0_#111]">
              {initialsOf(activeSeller.name)}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#111]/75">Seller wallet</div>
              <div className="truncate text-[16px] font-bold leading-tight text-[#111]">{activeSeller.name}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Toggle notifications"
            onClick={() => setShowAlerts((v) => !v)}
            className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-[#111] bg-white text-[#111] shadow-[0_3px_0_#111] transition active:translate-y-0.5"
          >
            <BellIcon />
            {latestAlerts.length > 0 && (
              <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border border-white bg-[#f47019]" />
            )}
          </button>
        </div>

        {showAlerts && (
          <div className="relative mt-4 rounded-2xl border-2 border-[#111] bg-white p-3.5 text-[13px] shadow-[0_3px_0_#111]">
            <div className="mb-2 flex items-center justify-between font-bold">
              <span>Phone &amp; MoMo alerts</span>
              <Link href={`/phone/${sellerId}`} className="text-[12px] underline underline-offset-2">
                Open WhatsApp
              </Link>
            </div>
            {latestAlerts.length === 0 ? (
              <p className="text-[#57534e]">No WhatsApp or MoMo messages yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {latestAlerts.map((m: any) => (
                  <li key={m.id} className="rounded-lg bg-[#f5f4f0] px-2.5 py-1.5 text-[12px]">
                    <span className="mr-1.5 font-bold uppercase text-[#b45309]">{m.kind}</span>
                    <span>{m.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="relative mt-5">
          <div className="text-[13px] font-semibold text-[#111]/80">Total Settled Earnings</div>
          <div className="mt-1 text-[36px] font-extrabold leading-none tracking-tight text-[#111] sm:text-[38px]">
            {ghs(stats.settledGhs)}
          </div>
          <div className="mt-1.5 text-[12.5px] font-semibold text-[#111]/75">
            {stats.settledUsdc.toFixed(2)} USDC settled · {activeSeller.town}, Ghana
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 divide-x-2 divide-[#111]/10 rounded-[20px] border-2 border-[#111] bg-white p-3.5 shadow-[0_3px_0_#111]">
          <div className="pr-3">
            <div className="text-[11.5px] font-semibold text-[#57534e]">Settled Income</div>
            <div className="mt-1 text-[16px] font-extrabold text-[#0f766e] sm:text-[17px]">
              +{stats.settledUsdc.toFixed(2)} USDC
            </div>
          </div>
          <div className="pl-4">
            <div className="text-[11.5px] font-semibold text-[#57534e]">Locked in Escrow</div>
            <div className="mt-1 text-[16px] font-extrabold text-[#111] sm:text-[17px]">
              {stats.escrowUsdc.toFixed(2)} USDC
            </div>
          </div>
        </div>
      </section>

      {/* 3 Colored Metric Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <Link
          href={`/passport/${sellerId}`}
          className="flex flex-col justify-between rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#ff9843] to-[#f46812] p-3 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
        >
          <div className="flex justify-end">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]"><BagIcon /></span>
          </div>
          <div className="mt-2">
            <div className="text-[22px] font-extrabold leading-none">{credit?.ordersCompleted ?? 0}</div>
            <div className="mt-1 whitespace-nowrap text-[10.5px] font-bold text-[#111]/85 sm:text-[11px]">Verified Orders</div>
          </div>
        </Link>

        <Link
          href={`/passport/${sellerId}`}
          className="flex flex-col justify-between rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#d8b4fe] to-[#a855f7] p-3 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
        >
          <div className="flex justify-end">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]"><TrophyIcon /></span>
          </div>
          <div className="mt-2">
            <div className="text-[22px] font-extrabold leading-none">{credit?.score ?? 300}</div>
            <div className="mt-1 whitespace-nowrap text-[10.5px] font-bold text-[#111]/85 sm:text-[11px]">Credit Score</div>
          </div>
        </Link>

        <Link
          href={`/passport/${sellerId}`}
          className="flex flex-col justify-between rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#5eead4] to-[#14b8a6] p-3 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
        >
          <div className="flex justify-end">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]"><SparkleIcon /></span>
          </div>
          <div className="mt-2">
            <div className="text-[22px] font-extrabold leading-none">{credit?.creditLimitUsdc ?? 0}</div>
            <div className="mt-1 whitespace-nowrap text-[10.5px] font-bold text-[#111]/85 sm:text-[11px]">USDC Credit</div>
          </div>
        </Link>
      </div>

      {/* 2x2 Feature Cards Grid */}
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <Link
            key={c.title}
            href={c.href}
            className="flex flex-col rounded-2xl border-2 border-[#111] bg-white p-3.5 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className={`grid h-9 w-9 place-items-center rounded-xl border-2 border-[#111] ${c.bg}`}>{c.icon}</span>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#57534e]">{c.tag}</span>
            </div>
            <div className="mt-2.5 text-[14.5px] font-extrabold leading-snug">{c.title}</div>
            <div className="mt-0.5 text-[12px] text-[#57534e]">{c.sub}</div>
          </Link>
        ))}
      </div>

      {/* Transactions */}
      <section className="pt-1">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-extrabold tracking-tight">Transaction</h2>
          {filteredOrders.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="text-[12.5px] font-semibold text-[#57534e] underline underline-offset-4 hover:text-[#111]"
            >
              {showAll ? "Less" : "Full list"}
            </button>
          )}
        </div>

        {(orders?.length ?? 0) > 0 && (
          <div className="mb-2.5 flex gap-1.5">
            {filters.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold capitalize transition ${
                  filter === k ? "border-[#111] bg-[#111] text-white" : "border-[#111]/20 bg-white text-[#57534e] hover:border-[#111]"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        )}

        {visibleOrders.length === 0 ? (
          <div className="rounded-2xl border-2 border-[#111] bg-white p-5 text-center shadow-[0_4px_0_#111]">
            <p className="text-[14px] font-bold">No matching transactions</p>
            <p className="mt-1 text-[12.5px] text-[#57534e]">Switch to Agent to chat and place the first order.</p>
            <Link
              href="/shop"
              className="mt-3 inline-block rounded-full border-2 border-[#111] bg-[#f4741c] px-4 py-1.5 text-[13px] font-bold shadow-[0_3px_0_#111]"
            >
              Open AI Agent Shop
            </Link>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {visibleOrders.map((o) => {
              const settled = ["released", "payout_pending", "paid_out"].includes(o.status);
              const refunded = o.status === "refunded";
              const iconBg = refunded ? "bg-[#fb7185]" : settled ? "bg-[#2dd4bf]" : "bg-[#fbbf24]";
              const sign = settled ? "+" : refunded ? "−" : "";
              const primaryAmt = `${sign}${ghs(o.amountGhs)}`;

              return (
                <li key={o.id}>
                  <Link
                    href={`/orders/${o.id}`}
                    className="flex w-full items-center gap-3 rounded-2xl border-2 border-[#111] bg-white p-3 text-left shadow-[0_3px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
                  >
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#111] text-[#111] ${iconBg}`}>
                      <TxStatusIcon status={o.status} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-bold text-[#111]">{o.product?.name ?? o.id}</div>
                      <div className="mt-0.5 text-[11.5px] text-[#57534e]">
                        {fmtDate(o.createdAt)} · <span className="font-semibold text-[#111]/80">{statusLabel[o.status] ?? o.status}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className={`text-[14.5px] font-extrabold tabular-nums ${refunded ? "text-[#b91c1c]" : settled ? "text-[#0f766e]" : "text-[#111]"}`}>
                        {primaryAmt}
                      </div>
                      <div className="text-[11px] font-semibold tabular-nums text-[#57534e]">
                        {Number(o.amountUsdc).toFixed(2)} USDC
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
