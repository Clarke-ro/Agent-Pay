"use client";
import { useMemo, useState } from "react";
import { ghs, short } from "../lib/api";
import { BagIcon, BellIcon, ChatIcon, SparkleIcon, TrophyIcon, TxStatusIcon } from "./WalletIcons";

export type AppView = "home" | "shop" | "demo" | "whatsapp" | "catalog" | "credit" | "order";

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

export function WalletHome({
  mode,
  sellerId,
  sellerName,
  sellerTown,
  health,
  orders,
  credit,
  messages,
  onNavigate,
  onOpenOrder,
}: {
  mode: "seller" | "buyer";
  sellerId: string;
  sellerName: string;
  sellerTown: string;
  health: any;
  orders: OrderItem[] | null;
  credit: any;
  messages: any[] | null;
  onNavigate: (view: AppView, opts?: { waTab?: "onboard" | "alerts" }) => void;
  onOpenOrder: (orderId: string) => void;
}) {
  const [showAlerts, setShowAlerts] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<"all" | "escrow" | "settled" | "refunded">("all");

  const stats = useMemo(() => {
    const list = orders ?? [];
    let settledGhs = 0;
    let settledUsdc = 0;
    let escrowUsdc = 0;
    for (const o of list) {
      const usdc = Number(o.amountUsdc) || 0;
      const ghsAmt = Number(o.amountGhs) || 0;
      if (["released", "payout_pending", "paid_out"].includes(o.status)) {
        settledGhs += ghsAmt;
        settledUsdc += usdc;
      } else if (o.status === "paid" || o.status === "shipped") {
        escrowUsdc += usdc;
      }
    }
    return { settledGhs, settledUsdc, escrowUsdc };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const list = orders ?? [];
    if (filter === "escrow") return list.filter((o) => o.status === "paid" || o.status === "shipped");
    if (filter === "settled") return list.filter((o) => ["released", "payout_pending", "paid_out"].includes(o.status));
    if (filter === "refunded") return list.filter((o) => o.status === "refunded");
    return list;
  }, [orders, filter]);

  const visibleOrders = showAll ? filteredOrders : filteredOrders.slice(0, 4);
  const buyerUsdc = Number(health?.balances?.buyerUsdc ?? 0);
  const payoutUsdc = Number(health?.balances?.payoutUsdc ?? 0);
  const latestAlerts = [...(messages ?? [])].reverse().slice(0, 4);

  const cards: { view: AppView; tag: string; title: string; sub: string; bg: string; icon: React.ReactNode; waTab?: "onboard" | "alerts" }[] = [
    { view: "shop", tag: "Agent", title: "AI Agent Shop", sub: "Chat & pay USDC", bg: "bg-[#ff9843]", icon: <SparkleIcon /> },
    { view: "demo", tag: "Demo", title: "Guided 4-Step Demo", sub: "End-to-end walkthrough", bg: "bg-[#d8b4fe]", icon: <ChatIcon /> },
    { view: "catalog", tag: "Store", title: "Store & WhatsApp", sub: "Onboard & catalog", bg: "bg-[#5eead4]", icon: <BagIcon /> },
    { view: "credit", tag: "Credit", title: "Credit Passport", sub: "Score & MoMo alerts", bg: "bg-[#ffcb05]", icon: <TrophyIcon /> },
  ];

  return (
    <div className="space-y-4">
      {/* Orange Wallet Hero Card */}
      <section className="relative overflow-hidden rounded-[28px] border-2 border-[#111] bg-gradient-to-br from-[#ff862e] via-[#f47019] to-[#e95d0c] p-5 shadow-[0_5px_0_#111]">
        <svg className="pointer-events-none absolute -right-6 top-16 h-40 w-40 opacity-15" viewBox="0 0 160 160" fill="none" aria-hidden>
          <ellipse cx="75" cy="58" rx="44" ry="20" stroke="#111" strokeWidth="6" />
          <path d="M31 58v20c0 11 20 20 44 20s44-9 44-20V58" stroke="#111" strokeWidth="6" />
          <circle cx="118" cy="112" r="32" stroke="#111" strokeWidth="6" />
        </svg>

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-[#111] bg-[#fde68a] text-[14px] font-extrabold shadow-[0_2px_0_#111]">
              {mode === "seller" ? initialsOf(sellerName) : "AI"}
            </div>
            <div>
              <div className="text-[12px] font-medium text-[#111]/75">{mode === "seller" ? "Seller wallet" : "Buyer agent wallet"}</div>
              <div className="text-[16px] font-bold leading-tight text-[#111]">
                {mode === "seller" ? sellerName : "AgentPay Buyer"}
              </div>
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
              <button type="button" onClick={() => onNavigate("whatsapp", { waTab: "alerts" })} className="text-[12px] underline underline-offset-2">
                Open WhatsApp
              </button>
            </div>
            {latestAlerts.length === 0 ? (
              <p className="text-[#57534e]">No WhatsApp or MoMo messages yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {latestAlerts.map((m) => (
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
          <div className="text-[13px] font-semibold text-[#111]/80">
            {mode === "seller" ? "Total Settled Earnings" : "Available Testnet Balance"}
          </div>
          <div className="mt-1 text-[38px] font-extrabold leading-none tracking-tight text-[#111]">
            {mode === "seller"
              ? ghs(stats.settledGhs)
              : `${Number.isFinite(buyerUsdc) ? buyerUsdc.toFixed(2) : "0.00"} USDC`}
          </div>
          <div className="mt-1.5 text-[12.5px] font-semibold text-[#111]/75">
            {mode === "seller"
              ? `${stats.settledUsdc.toFixed(2)} USDC settled · ${sellerTown}, Ghana`
              : `${Number.isFinite(buyerUsdc) ? ghs(buyerUsdc * 12.5) : "GH₵ 0"} · 100 USDC max/order`}
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 divide-x-2 divide-[#111]/10 rounded-[20px] border-2 border-[#111] bg-white p-3.5 shadow-[0_3px_0_#111]">
          <div className="pr-3">
            <div className="text-[11.5px] font-semibold text-[#57534e]">
              {mode === "seller" ? "Settled Income" : "Buyer USDC"}
            </div>
            <div className="mt-1 text-[17px] font-extrabold text-[#0f766e]">
              +{mode === "seller" ? `${stats.settledUsdc.toFixed(2)} USDC` : `${Number.isFinite(buyerUsdc) ? buyerUsdc.toFixed(2) : "0.00"}`}
            </div>
          </div>
          <div className="pl-4">
            <div className="text-[11.5px] font-semibold text-[#57534e]">
              {mode === "seller" ? "Locked in Escrow" : "In Active Escrow"}
            </div>
            <div className="mt-1 text-[17px] font-extrabold text-[#111]">
              {stats.escrowUsdc.toFixed(2)} USDC
            </div>
          </div>
        </div>
      </section>

      {/* 3 Colored Metric Cards */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onNavigate("credit")}
          className="rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#ff9843] to-[#f46812] p-3 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
        >
          <div className="flex justify-end">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]"><BagIcon /></span>
          </div>
          <div className="mt-2 text-[23px] font-extrabold leading-none">{credit?.ordersCompleted ?? 0}</div>
          <div className="mt-1 text-[11px] font-bold text-[#111]/85">Verified Orders</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("credit")}
          className="rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#d8b4fe] to-[#a855f7] p-3 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
        >
          <div className="flex justify-end">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]"><TrophyIcon /></span>
          </div>
          <div className="mt-2 text-[23px] font-extrabold leading-none">{credit?.score ?? 300}</div>
          <div className="mt-1 text-[11px] font-bold text-[#111]/85">Credit Score</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("credit")}
          className="rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#5eead4] to-[#14b8a6] p-3 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
        >
          <div className="flex justify-end">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]"><SparkleIcon /></span>
          </div>
          <div className="mt-2 text-[23px] font-extrabold leading-none">{credit?.creditLimitUsdc ?? 0}</div>
          <div className="mt-1 text-[11px] font-bold text-[#111]/85">USDC Credit</div>
        </button>
      </div>

      {/* 2x2 Feature Cards Grid */}
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <button
            key={c.title}
            type="button"
            onClick={() => onNavigate(c.view, c.waTab ? { waTab: c.waTab } : undefined)}
            className="rounded-2xl border-2 border-[#111] bg-white p-3.5 text-left shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className={`grid h-9 w-9 place-items-center rounded-xl border-2 border-[#111] ${c.bg}`}>{c.icon}</span>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#57534e]">{c.tag}</span>
            </div>
            <div className="mt-2.5 text-[14.5px] font-extrabold leading-snug">{c.title}</div>
            <div className="mt-0.5 text-[12px] text-[#57534e]">{c.sub}</div>
          </button>
        ))}
      </div>

      {/* Transactions */}
      <section className="pt-1">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-extrabold tracking-tight">Transaction</h2>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {(["all", "escrow", "settled"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`rounded-full border border-[#111]/20 px-2 py-0.5 text-[11px] font-bold capitalize ${filter === k ? "border-[#111] bg-[#111] text-white" : "bg-white text-[#57534e]"}`}
                >
                  {k}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="text-[12.5px] font-semibold text-[#57534e] underline underline-offset-4 hover:text-[#111]"
            >
              {showAll ? "Less" : "Full list"}
            </button>
          </div>
        </div>

        {visibleOrders.length === 0 ? (
          <div className="rounded-2xl border-2 border-[#111] bg-white p-5 text-center shadow-[0_4px_0_#111]">
            <p className="text-[14px] font-bold">No transactions yet</p>
            <p className="mt-1 text-[12.5px] text-[#57534e]">Open AI Agent Shop to make the first purchase.</p>
            <button
              type="button"
              onClick={() => onNavigate("shop")}
              className="mt-3 rounded-full border-2 border-[#111] bg-[#f4741c] px-4 py-1.5 text-[13px] font-bold shadow-[0_3px_0_#111]"
            >
              Open AI Agent Shop
            </button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {visibleOrders.map((o) => {
              const settled = ["released", "payout_pending", "paid_out"].includes(o.status);
              const refunded = o.status === "refunded";
              const iconBg = refunded ? "bg-[#fb7185]" : settled ? "bg-[#2dd4bf]" : "bg-[#fbbf24]";
              const sign = mode === "seller" ? (settled ? "+" : refunded ? "−" : "") : refunded ? "+" : "−";
              const primaryAmt = mode === "seller" ? `${sign}${ghs(o.amountGhs)}` : `${sign}${Number(o.amountUsdc).toFixed(2)} USDC`;

              return (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => onOpenOrder(o.id)}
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
                    <div className="text-right">
                      <div className={`text-[14.5px] font-extrabold tabular-nums ${refunded ? "text-[#b91c1c]" : settled ? "text-[#0f766e]" : "text-[#111]"}`}>
                        {primaryAmt}
                      </div>
                      <div className="text-[11px] font-semibold tabular-nums text-[#57534e]">
                        {mode === "seller" ? `${Number(o.amountUsdc).toFixed(2)} USDC` : ghs(o.amountGhs)}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Compact Stellar Rails Footer Card */}
      <section className="rounded-2xl border-2 border-[#111] bg-white p-3.5 shadow-[0_3px_0_#111]">
        <div className="mb-2 flex items-center justify-between text-[12px] font-bold">
          <span>Stellar Testnet Rails</span>
          <span className="rounded-full border border-[#111] bg-[#5eead4]/60 px-2 py-0.5 text-[10.5px]">
            {health?.modes?.escrow ?? "soroban"} · {health?.modes?.payout ?? "mock"}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-[11.5px]">
          <div className="rounded-xl bg-[#f5f4f0] p-2">
            <div className="text-[#57534e]">Buyer</div>
            <div className="font-extrabold">{Number.isFinite(buyerUsdc) ? `${buyerUsdc.toFixed(0)} USDC` : "—"}</div>
          </div>
          <div className="rounded-xl bg-[#f5f4f0] p-2">
            <div className="text-[#57534e]">Payout</div>
            <div className="font-extrabold">{Number.isFinite(payoutUsdc) ? `${payoutUsdc.toFixed(0)} USDC` : "—"}</div>
          </div>
          <div className="rounded-xl bg-[#f5f4f0] p-2">
            <div className="text-[#57534e]">Contract</div>
            {health?.escrowContract ? (
              <a href={health.escrowContract} target="_blank" rel="noreferrer" className="font-mono font-bold text-[#0f766e] underline">
                {short(String(health.escrowContract).split("/").pop() ?? "", 4)}
              </a>
            ) : (
              <span className="font-bold">Testnet</span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
