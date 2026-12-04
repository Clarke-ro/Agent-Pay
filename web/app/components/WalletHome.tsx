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

  const visibleOrders = showAll ? filteredOrders : filteredOrders.slice(0, 5);
  const onchainOrders = Number(credit?.ordersCompleted ?? 0);
  const onchainVol = Number(credit?.volumeUsdc ?? 0);
  const hasOnchainFallback = stats.settledUsdc === 0 && onchainOrders > 0 && onchainVol > 0;
  const displaySettledUsdc = hasOnchainFallback ? onchainVol : stats.settledUsdc;
  const displaySettledGhs = hasOnchainFallback ? Math.round(onchainVol * 12.5) : stats.settledGhs;
  const latestAlerts = [...(messages ?? [])].reverse().slice(0, 4);

  const cards = [
    { href: "/shop", tag: "Agent", title: "AI Agent Shop", sub: "Chat & pay USDC", bg: "bg-[#ffedd5] text-[#c2410c]", icon: <SparkleIcon /> },
    { href: "/onboard", tag: "Chat", title: "WhatsApp", sub: "Onboard & alerts", bg: "bg-[#d9fdd3] text-[#0b5c4f]", icon: <ChatIcon /> },
    { href: `/sellers/${sellerId}`, tag: "Store", title: "Store Catalog", sub: "Products & prices", bg: "bg-[#ccfbf1] text-[#0f766e]", icon: <BagIcon /> },
    { href: `/passport/${sellerId}`, tag: "Credit", title: "Credit Passport", sub: "Score & MoMo alerts", bg: "bg-[#ede9fe] text-[#5b21b6]", icon: <TrophyIcon /> },
  ];

  const filters: ("all" | "escrow" | "settled" | "refunded")[] = stats.hasRefunded
    ? ["all", "escrow", "settled", "refunded"]
    : ["all", "escrow", "settled"];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      {/* Left Column: Balance Card + Metrics + Quick Cards */}
      <div className="space-y-4 lg:col-span-7">
        {/* Flat Orange Seller Wallet Hero Card */}
        <section className="relative overflow-hidden rounded-[24px] border border-black/10 bg-gradient-to-br from-[#ff862e] via-[#f47019] to-[#e95d0c] p-5">
          <svg className="pointer-events-none absolute -right-5 top-14 h-36 w-36 opacity-10" viewBox="0 0 160 160" fill="none" aria-hidden>
            <ellipse cx="75" cy="58" rx="44" ry="20" stroke="#111" strokeWidth="6" />
            <path d="M31 58v20c0 11 20 20 44 20s44-9 44-20V58" stroke="#111" strokeWidth="6" />
            <circle cx="118" cy="112" r="32" stroke="#111" strokeWidth="6" />
          </svg>

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fde68a] text-[14px] font-extrabold text-[#111]">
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
              className="relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/90 text-[#111] transition hover:bg-white"
            >
              <BellIcon />
              {latestAlerts.length > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#e95d0c]" />
              )}
            </button>
          </div>

          {showAlerts && (
            <div className="relative mt-4 rounded-2xl border border-black/10 bg-white p-3.5 text-[13px]">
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
            <div className="mt-1 text-[36px] font-extrabold leading-none tracking-tight text-[#111] sm:text-[40px]">
              {ghs(displaySettledGhs)}
            </div>
            <div className="mt-1.5 text-[12.5px] font-semibold text-[#111]/75">
              {displaySettledUsdc.toFixed(2)} USDC settled · {activeSeller.town}, Ghana
            </div>
          </div>

          <div className="relative mt-5 grid grid-cols-2 divide-x divide-[#111]/10 rounded-2xl bg-white p-3.5">
            <div className="pr-3">
              <div className="text-[11.5px] font-semibold text-[#57534e]">Settled Income</div>
              <div className="mt-1 text-[16px] font-extrabold text-[#0f766e] sm:text-[17px]">
                +{displaySettledUsdc.toFixed(2)} USDC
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

        {/* 3 Flat Metric Cards */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <Link
            href={`/passport/${sellerId}`}
            className="flex flex-col justify-between rounded-2xl border border-black/10 bg-[#ff9843] p-3.5 text-left transition hover:brightness-95"
          >
            <div className="flex justify-end">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/35 text-[#111]"><BagIcon /></span>
            </div>
            <div className="mt-2">
              <div className="text-[22px] font-extrabold leading-none">{credit?.ordersCompleted ?? 0}</div>
              <div className="mt-1 whitespace-nowrap text-[10.5px] font-bold text-[#111]/85 sm:text-[11.5px]">Verified Orders</div>
            </div>
          </Link>

          <Link
            href={`/passport/${sellerId}`}
            className="flex flex-col justify-between rounded-2xl border border-black/10 bg-[#d8b4fe] p-3.5 text-left transition hover:brightness-95"
          >
            <div className="flex justify-end">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/40 text-[#111]"><TrophyIcon /></span>
            </div>
            <div className="mt-2">
              <div className="text-[22px] font-extrabold leading-none">{credit?.score ?? 300}</div>
              <div className="mt-1 whitespace-nowrap text-[10.5px] font-bold text-[#111]/85 sm:text-[11.5px]">Credit Score</div>
            </div>
          </Link>

          <Link
            href={`/passport/${sellerId}`}
            className="flex flex-col justify-between rounded-2xl border border-black/10 bg-[#5eead4] p-3.5 text-left transition hover:brightness-95"
          >
            <div className="flex justify-end">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/40 text-[#111]"><SparkleIcon /></span>
            </div>
            <div className="mt-2">
              <div className="text-[22px] font-extrabold leading-none">{credit?.creditLimitUsdc ?? 0}</div>
              <div className="mt-1 whitespace-nowrap text-[10.5px] font-bold text-[#111]/85 sm:text-[11.5px]">USDC Credit</div>
            </div>
          </Link>
        </div>

        {/* 2x2 Flat Action Cards */}
        <div className="grid grid-cols-2 gap-3">
          {cards.map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="flex flex-col rounded-2xl border border-[#111]/12 bg-white p-3.5 text-left transition hover:border-[#111]/35 hover:bg-white/90"
            >
              <div className="flex items-center justify-between">
                <span className={`grid h-9 w-9 place-items-center rounded-xl ${c.bg}`}>{c.icon}</span>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#57534e]">{c.tag}</span>
              </div>
              <div className="mt-2.5 text-[14.5px] font-extrabold leading-snug">{c.title}</div>
              <div className="mt-0.5 text-[12px] text-[#57534e]">{c.sub}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Right Column: Flat Transactions Feed */}
      <section className="pt-1 lg:col-span-5 lg:rounded-[24px] lg:border lg:border-[#111]/12 lg:bg-white lg:p-5 lg:pt-5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-extrabold tracking-tight">Transactions</h2>
          {filteredOrders.length > 5 && (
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
          <div className="mb-3 flex gap-1.5">
            {filters.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold capitalize transition ${
                  filter === k ? "border-[#111] bg-[#111] text-white" : "border-[#111]/15 bg-white text-[#57534e] hover:border-[#111]/35 lg:bg-[#f5f4f0]"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        )}

        {visibleOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#111]/12 bg-white p-5 text-center lg:bg-[#f5f4f0]/60">
            <p className="text-[14px] font-bold">
              {onchainOrders > 0 ? `${onchainOrders} verified releases on-chain` : "No matching transactions"}
            </p>
            <p className="mt-1 text-[12.5px] text-[#57534e]">
              {onchainOrders > 0
                ? `${onchainVol.toFixed(2)} USDC settled on Stellar. Place a new order in AI Agent Shop to track it live here.`
                : "Switch to Agent to chat and place the first order."}
            </p>
            <Link
              href="/shop"
              className="mt-3 inline-block rounded-full bg-[#f4741c] px-4 py-1.5 text-[13px] font-bold text-[#111]"
            >
              Open AI Agent Shop
            </Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {visibleOrders.map((o) => {
              const settled = ["released", "payout_pending", "paid_out"].includes(o.status);
              const refunded = o.status === "refunded";
              const iconBg = refunded ? "bg-[#ffe4e6] text-[#be123c]" : settled ? "bg-[#ccfbf1] text-[#0f766e]" : "bg-[#fef3c7] text-[#b45309]";
              const sign = settled ? "+" : refunded ? "−" : "";
              const primaryAmt = `${sign}${ghs(o.amountGhs)}`;

              return (
                <li key={o.id}>
                  <Link
                    href={`/orders/${o.id}`}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[#111]/12 bg-white p-3 text-left transition hover:border-[#111]/30 lg:bg-[#f5f4f0]/65"
                  >
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${iconBg}`}>
                      <TxStatusIcon status={o.status} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-bold text-[#111]">{o.product?.name ?? o.id}</div>
                      <div className="mt-0.5 text-[11.5px] text-[#57534e]">
                        {fmtDate(o.createdAt)} · <span className="font-semibold text-[#111]/80">{statusLabel[o.status] ?? o.status}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className={`text-[14px] font-extrabold tabular-nums ${refunded ? "text-[#b91c1c]" : settled ? "text-[#0f766e]" : "text-[#111]"}`}>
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
