"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { usePoll } from "../lib/usePoll";
import { useFeatured } from "../lib/useFeatured";
import { ghs, short } from "../lib/api";
import { BagIcon, BellIcon, ChatIcon, PhoneIcon, SparkleIcon, TrophyIcon, WalletShell } from "../components/WalletShell";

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
  links?: Record<string, string>;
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

function WalletTxIcon({ status }: { status: string }) {
  if (status === "refunded") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
      </svg>
    );
  }
  if (status === "paid" || status === "shipped") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M16 12.5h5" />
      <circle cx="16.5" cy="12.5" r="0.75" fill="currentColor" />
    </svg>
  );
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "AP";

export default function WalletPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f4f0]" />}>
      <WalletInner />
    </Suspense>
  );
}

function WalletInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const featured = useFeatured();
  const [selectedSeller, setSelectedSeller] = useState<string | null>(null);
  const sellerId = selectedSeller ?? featured.sellerId;

  const mode: "seller" | "buyer" = sp.get("role") === "buyer" ? "buyer" : "seller";
  const setMode = (next: "seller" | "buyer") => {
    router.replace(`/wallet?role=${next}`, { scroll: false });
  };

  const [showAlerts, setShowAlerts] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<"all" | "escrow" | "settled" | "refunded">("all");

  const { data: sellers } = usePoll<any[]>("/api/sellers", 15000);
  const { data: health } = usePoll<any>("/api/health", 10000);
  const { data: orders } = usePoll<OrderItem[]>(`/api/sellers/${sellerId}/orders`, 2500);
  const { data: credit } = usePoll<any>(`/api/sellers/${sellerId}/credit`, 4000);
  const { data: msgs } = usePoll<any[]>(`/api/sellers/${sellerId}/messages`, 4000);

  const activeSeller = useMemo(
    () => sellers?.find((s) => s.id === sellerId) ?? { id: sellerId, name: featured.name, town: featured.town },
    [sellers, sellerId, featured],
  );

  const stats = useMemo(() => {
    const list = orders ?? [];
    let settledGhs = 0;
    let settledUsdc = 0;
    let escrowUsdc = 0;
    let refundedUsdc = 0;

    for (const o of list) {
      const usdc = Number(o.amountUsdc) || 0;
      const ghsAmt = Number(o.amountGhs) || 0;
      if (["released", "payout_pending", "paid_out"].includes(o.status)) {
        settledGhs += ghsAmt;
        settledUsdc += usdc;
      } else if (o.status === "paid" || o.status === "shipped") {
        escrowUsdc += usdc;
      } else if (o.status === "refunded") {
        refundedUsdc += usdc;
      }
    }
    return { settledGhs, settledUsdc, escrowUsdc, refundedUsdc };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const list = orders ?? [];
    if (filter === "escrow") return list.filter((o) => o.status === "paid" || o.status === "shipped");
    if (filter === "settled") return list.filter((o) => ["released", "payout_pending", "paid_out"].includes(o.status));
    if (filter === "refunded") return list.filter((o) => o.status === "refunded");
    return list;
  }, [orders, filter]);

  const visibleOrders = showAll ? filteredOrders : filteredOrders.slice(0, 5);
  const buyerUsdc = Number(health?.balances?.buyerUsdc ?? 0);
  const payoutUsdc = Number(health?.balances?.payoutUsdc ?? 0);
  const latestAlerts = [...(msgs ?? [])].reverse().slice(0, 4);

  const actionCards =
    mode === "buyer"
      ? [
          { href: "/shop", tag: "Agent", title: "AI Agent Shop", sub: "Pay USDC into escrow", bg: "bg-[#ff9843]", icon: <SparkleIcon /> },
          { href: "/demo", tag: "Demo", title: "Guided 4-Step Demo", sub: "End-to-end walkthrough", bg: "bg-[#d8b4fe]", icon: <ChatIcon /> },
          { href: `/sellers/${sellerId}`, tag: "Store", title: "Public Catalog", sub: "Agent-readable feed", bg: "bg-[#5eead4]", icon: <BagIcon /> },
          { href: `/passport/${sellerId}`, tag: "Credit", title: "Credit Passport", sub: "On-chain seller score", bg: "bg-[#ffcb05]", icon: <TrophyIcon /> },
        ]
      : [
          { href: "/onboard", tag: "WhatsApp", title: "Onboard Seller", sub: "Turn chat into a catalog", bg: "bg-[#d8b4fe]", icon: <ChatIcon /> },
          { href: `/phone/${sellerId}`, tag: "MoMo", title: "Seller Phone", sub: "Alerts & MoMo payouts", bg: "bg-[#ffcb05]", icon: <PhoneIcon /> },
          { href: `/sellers/${sellerId}`, tag: "Store", title: "Public Catalog", sub: "Agent-readable feed", bg: "bg-[#5eead4]", icon: <BagIcon /> },
          { href: "/shop", tag: "Agent", title: "AI Agent Shop", sub: "Buy from this shop", bg: "bg-[#ff9843]", icon: <SparkleIcon /> },
        ];

  return (
    <WalletShell
      role={mode}
      onRoleChange={setMode}
      sellerId={sellerId}
      onSellerChange={setSelectedSeller}
      title="Wallet"
      subtitle="Live Stellar testnet balances, onboarding, AI agent shopping, and mobile money payouts."
    >
      <div className="mx-auto max-w-md space-y-5 lg:grid lg:max-w-none lg:grid-cols-12 lg:items-start lg:gap-7 lg:space-y-0">
        {/* Left column: Hero wallet card + 3 stat tiles + 2x2 quick action cards */}
        <div className="space-y-5 lg:col-span-5">
          {/* Hero Orange Balance Card */}
          <section className="relative overflow-hidden rounded-[28px] border-2 border-[#111] bg-gradient-to-br from-[#ff862e] via-[#f47019] to-[#e95d0c] p-5 shadow-[0_5px_0_#111]">
            <svg className="pointer-events-none absolute -right-6 top-16 h-40 w-40 opacity-15" viewBox="0 0 160 160" fill="none" aria-hidden>
              <ellipse cx="75" cy="58" rx="44" ry="20" stroke="#111" strokeWidth="6" />
              <path d="M31 58v20c0 11 20 20 44 20s44-9 44-20V58" stroke="#111" strokeWidth="6" />
              <circle cx="118" cy="112" r="32" stroke="#111" strokeWidth="6" />
            </svg>

            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-[#111] bg-[#fde68a] text-[14px] font-extrabold shadow-[0_2px_0_#111]">
                  {mode === "seller" ? initialsOf(activeSeller.name) : "AI"}
                </div>
                <div>
                  <div className="text-[12px] font-medium text-[#111]/75">{mode === "seller" ? "Seller wallet" : "Buyer agent wallet"}</div>
                  <div className="text-[16px] font-bold leading-tight text-[#111]">
                    {mode === "seller" ? activeSeller.name : "AgentPay Buyer"}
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
                  <span>Recent phone alerts</span>
                  <Link href={`/phone/${sellerId}`} className="text-[12px] underline underline-offset-2">Open phone</Link>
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

            <div className="relative mt-6">
              <div className="text-[13px] font-semibold text-[#111]/80">
                {mode === "seller" ? "Total Settled Earnings" : "Available Testnet Balance"}
              </div>
              <div className="mt-1 text-[38px] font-extrabold leading-none tracking-tight text-[#111] sm:text-[42px]">
                {mode === "seller"
                  ? ghs(stats.settledGhs)
                  : `${Number.isFinite(buyerUsdc) ? buyerUsdc.toFixed(2) : "0.00"} USDC`}
              </div>
              <div className="mt-1.5 text-[12.5px] font-semibold text-[#111]/75">
                {mode === "seller"
                  ? `${stats.settledUsdc.toFixed(2)} USDC settled · ${activeSeller.town}, Ghana`
                  : `${Number.isFinite(buyerUsdc) ? ghs(buyerUsdc * 12.5) : "GH₵ 0"} · 100 USDC max/order`}
              </div>
            </div>

            <div className="relative mt-5 grid grid-cols-2 divide-x-2 divide-[#111]/10 rounded-[20px] border-2 border-[#111] bg-white p-4 shadow-[0_3px_0_#111]">
              <div className="pr-3">
                <div className="text-[11.5px] font-semibold text-[#57534e]">
                  {mode === "seller" ? "Settled Income" : "Buyer USDC"}
                </div>
                <div className="mt-1 text-[17px] font-extrabold text-[#0f766e] sm:text-[18px]">
                  +{mode === "seller" ? `${stats.settledUsdc.toFixed(2)} USDC` : `${Number.isFinite(buyerUsdc) ? buyerUsdc.toFixed(2) : "0.00"}`}
                </div>
              </div>
              <div className="pl-4">
                <div className="text-[11.5px] font-semibold text-[#57534e]">
                  {mode === "seller" ? "Locked in Escrow" : "In Active Escrow"}
                </div>
                <div className="mt-1 text-[17px] font-extrabold text-[#111] sm:text-[18px]">
                  {stats.escrowUsdc.toFixed(2)} USDC
                </div>
              </div>
            </div>
          </section>

          {/* 3 Tactile Colored Metric Cards */}
          <div className="grid grid-cols-3 gap-3">
            <Link
              href={`/passport/${sellerId}`}
              className="group relative overflow-hidden rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#ff9843] to-[#f46812] p-3.5 shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <div className="flex justify-end">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]">
                  <BagIcon />
                </span>
              </div>
              <div className="mt-2 text-[24px] font-extrabold leading-none">{credit?.ordersCompleted ?? 0}</div>
              <div className="mt-1 text-[11.5px] font-bold text-[#111]/85">Verified Orders</div>
            </Link>

            <Link
              href={`/passport/${sellerId}`}
              className="group relative overflow-hidden rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#d8b4fe] to-[#a855f7] p-3.5 shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <div className="flex justify-end">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]">
                  <TrophyIcon />
                </span>
              </div>
              <div className="mt-2 text-[24px] font-extrabold leading-none">{credit?.score ?? 300}</div>
              <div className="mt-1 text-[11.5px] font-bold text-[#111]/85">Credit Score</div>
            </Link>

            <Link
              href={`/passport/${sellerId}`}
              className="group relative overflow-hidden rounded-2xl border-2 border-[#111] bg-gradient-to-br from-[#5eead4] to-[#14b8a6] p-3.5 shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <div className="flex justify-end">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#111]/20 bg-white/35 text-[#111]">
                  <SparkleIcon />
                </span>
              </div>
              <div className="mt-2 text-[24px] font-extrabold leading-none">{credit?.creditLimitUsdc ?? 0}</div>
              <div className="mt-1 text-[11.5px] font-bold text-[#111]/85">USDC Credit</div>
            </Link>
          </div>

          {/* Desktop Quick Action Cards (role-aware) */}
          <div className="hidden grid-cols-2 gap-3 lg:grid">
            {actionCards.map((c) => (
              <Link key={c.href} href={c.href} className="rounded-2xl border-2 border-[#111] bg-white p-4 shadow-[0_4px_0_#111] transition hover:-translate-y-0.5">
                <div className="flex items-center justify-between">
                  <span className={`grid h-9 w-9 place-items-center rounded-xl border-2 border-[#111] ${c.bg}`}>{c.icon}</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#57534e]">{c.tag}</span>
                </div>
                <div className="mt-3 text-[15px] font-bold">{c.title}</div>
                <div className="mt-0.5 text-[12.5px] text-[#57534e]">{c.sub}</div>
              </Link>
            ))}
          </div>
        </div>

        {/* Right column: Transactions Card + Stellar Rails Card */}
        <div className="space-y-5 lg:col-span-7">
          <section className="lg:rounded-[26px] lg:border-2 lg:border-[#111] lg:bg-white lg:p-6 lg:shadow-[0_5px_0_#111]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[20px] font-bold tracking-tight">Transaction</h2>
              <div className="flex items-center gap-2">
                <div className="hidden gap-1 sm:flex">
                  {(["all", "escrow", "settled", "refunded"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilter(k)}
                      className={`rounded-full border border-[#111]/20 px-2.5 py-0.5 text-[12px] font-semibold capitalize transition ${filter === k ? "border-[#111] bg-[#111] text-white" : "bg-white text-[#57534e] hover:text-[#111]"}`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="text-[13.5px] font-semibold text-[#57534e] underline underline-offset-4 hover:text-[#111]"
                >
                  {showAll ? "Show less" : "Full list"}
                </button>
              </div>
            </div>

            {visibleOrders.length === 0 ? (
              <div className="rounded-2xl border-2 border-[#111] bg-white p-6 text-center shadow-[0_4px_0_#111]">
                <p className="text-[14.5px] font-semibold">No matching transactions yet</p>
                <p className="mt-1 text-[13px] text-[#57534e]">Send the AI buyer agent to purchase from {activeSeller.name}.</p>
                <Link href="/shop" className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-[#111] bg-[#f4741c] px-4 py-2 text-[13.5px] font-bold shadow-[0_3px_0_#111]">
                  Shop with AI Agent
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {visibleOrders.map((o) => {
                  const settled = ["released", "payout_pending", "paid_out"].includes(o.status);
                  const refunded = o.status === "refunded";
                  const iconBg = refunded ? "bg-[#fb7185]" : settled ? "bg-[#2dd4bf]" : "bg-[#fbbf24]";
                  const sign =
                    mode === "seller"
                      ? settled ? "+" : refunded ? "−" : ""
                      : refunded ? "+" : "−";
                  const primaryAmt =
                    mode === "seller"
                      ? `${sign}${ghs(o.amountGhs)}`
                      : `${sign}${Number(o.amountUsdc).toFixed(2)} USDC`;

                  return (
                    <li key={o.id}>
                      <Link
                        href={`/orders/${o.id}`}
                        className="flex items-center gap-3.5 rounded-2xl border-2 border-[#111] bg-white p-3.5 shadow-[0_4px_0_#111] transition hover:-translate-y-0.5 active:translate-y-0.5"
                      >
                        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#111] text-[#111] ${iconBg}`}>
                          <WalletTxIcon status={o.status} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[15px] font-bold text-[#111]">{o.product?.name ?? o.id}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-[#57534e]">
                            <span>{fmtDate(o.createdAt)}</span>
                            <span>·</span>
                            <span className="font-semibold text-[#111]/80">{statusLabel[o.status] ?? o.status}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-[15px] font-extrabold tabular-nums ${refunded ? "text-[#b91c1c]" : settled ? "text-[#0f766e]" : "text-[#111]"}`}>
                            {primaryAmt}
                          </div>
                          <div className="text-[11.5px] font-semibold tabular-nums text-[#57534e]">
                            {mode === "seller" ? `${Number(o.amountUsdc).toFixed(2)} USDC` : ghs(o.amountGhs)}
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* On-chain Accounts & Contracts Card */}
          <section className="rounded-[24px] border-2 border-[#111] bg-white p-5 shadow-[0_5px_0_#111]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[17px] font-bold">Stellar testnet rails</h2>
              <span className="rounded-full border border-[#111] bg-[#5eead4]/50 px-2.5 py-0.5 text-[11.5px] font-bold">
                {health?.modes?.escrow ?? "soroban"} · {health?.modes?.payout ?? "mock"}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border-2 border-[#111]/15 bg-[#f5f4f0] p-3">
                <div className="text-[11.5px] font-semibold text-[#57534e]">Buyer agent wallet</div>
                <div className="mt-1 text-[16px] font-extrabold">{Number.isFinite(buyerUsdc) ? `${buyerUsdc.toFixed(2)} USDC` : "—"}</div>
                {health?.accounts?.buyer && (
                  <a href={`https://stellar.expert/explorer/testnet/account/${health.accounts.buyer}`} target="_blank" rel="noreferrer" className="mt-1 block font-mono text-[11px] text-[#0f766e] underline">
                    {short(health.accounts.buyer, 6)}
                  </a>
                )}
              </div>
              <div className="rounded-xl border-2 border-[#111]/15 bg-[#f5f4f0] p-3">
                <div className="text-[11.5px] font-semibold text-[#57534e]">Anchor payout account</div>
                <div className="mt-1 text-[16px] font-extrabold">{Number.isFinite(payoutUsdc) ? `${payoutUsdc.toFixed(2)} USDC` : "—"}</div>
                {health?.accounts?.payout && (
                  <a href={`https://stellar.expert/explorer/testnet/account/${health.accounts.payout}`} target="_blank" rel="noreferrer" className="mt-1 block font-mono text-[11px] text-[#0f766e] underline">
                    {short(health.accounts.payout, 6)}
                  </a>
                )}
              </div>
              <div className="rounded-xl border-2 border-[#111]/15 bg-[#f5f4f0] p-3">
                <div className="text-[11.5px] font-semibold text-[#57534e]">Escrow contract</div>
                <div className="mt-1 text-[16px] font-extrabold">Soroban</div>
                {health?.escrowContract ? (
                  <a href={health.escrowContract} target="_blank" rel="noreferrer" className="mt-1 block font-mono text-[11px] text-[#0f766e] underline">
                    {short(String(health.escrowContract).split("/").pop() ?? "", 6)}
                  </a>
                ) : (
                  <span className="mt-1 block text-[11.5px] text-[#57534e]">Run setup:testnet</span>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </WalletShell>
  );
}
