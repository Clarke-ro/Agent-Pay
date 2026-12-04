"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePoll } from "../lib/usePoll";
import { api, post, ghs, short } from "../lib/api";
import { StatusPill } from "./StatusPill";
import { CountUp, Press } from "./Motion";
import { ProductVisual } from "./ProductVisual";
import { ChevronIcon } from "./WalletIcons";
import { EscrowVault, MomoNotification, ScoreJump } from "./Moments";

const STEPS = [
  { label: "Paid into escrow", sub: "USDC locked in the Soroban escrow contract" },
  { label: "Shipped", sub: "Seller replied SHIPPED on WhatsApp" },
  { label: "Delivery confirmed", sub: "Buyer signed, releasing USDC from escrow" },
  { label: "Paid to mobile money", sub: "Cedis settled to MTN MoMo wallet" },
];
const rank: Record<string, number> = { created: 0, paid: 1, shipped: 2, released: 3, payout_pending: 3, paid_out: 4, refunded: 0 };

/** Live order: escrow timeline, seller and buyer actions, on-chain proof. */
export function OrderView({
  id,
  after,
  compact,
  allowSellerAction = false,
}: {
  id: string;
  after?: (order: any) => ReactNode;
  compact?: boolean;
  allowSellerAction?: boolean;
}) {
  const { data: o, error, reload } = usePoll<any>(`/api/orders/${id}`, 1200);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [credit, setCredit] = useState<any>(null);
  const [momoAmt, setMomoAmt] = useState<number | null>(null);
  const [before, setBefore] = useState<number | null>(null);
  const last = useRef<string | null>(null);
  const momoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (momoTimer.current) clearTimeout(momoTimer.current); }, []);
  useEffect(() => {
    if (!o) return;
    if (last.current && last.current !== o.status && o.status === "paid_out") {
      setMomoAmt(Number(o.amountGhs));
      if (momoTimer.current) clearTimeout(momoTimer.current);
      momoTimer.current = setTimeout(() => setMomoAmt(null), 7000);
    }
    last.current = o.status;
  }, [o?.status, o?.amountGhs]);

  async function act(action: "ship" | "confirm" | "refund") {
    setBusy(action); setErr(null);
    if (action === "confirm") {
      const c = await api(`/api/sellers/${o.sellerId}/credit`).catch(() => null);
      if (c?.score !== undefined) setBefore(c.score);
    }
    try { const r = await post(`/api/orders/${id}/${action}`); if (r.credit) setCredit(r.credit); await reload(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(null); }
  }

  if (error && !o)
    return (
      <div className="card p-8 text-center">
        <p className="title-3">We couldn&apos;t find this order</p>
        <p className="mt-1 text-[14px] text-muted">{String(error).toLowerCase().includes("not found") ? "It may belong to an earlier demo session." : error}</p>
        <Link href="/purchases" className="btn-quiet btn-sm mt-5">Back to purchases</Link>
      </div>
    );
  if (!o) return <div className="space-y-4"><div className="h-28 rounded-[20px] shimmer" /><div className="h-72 rounded-[20px] shimmer" /></div>;
  const r = rank[o.status] ?? 0;
  const pending = busy === "confirm" ? 2 : busy === "ship" ? 1 : o.status === "payout_pending" ? 3 : -1;
  const proofs = [["Escrow payment", o.tx?.pay, o.links?.pay], ["Escrow lock", o.tx?.lock, o.links?.lock], ["Escrow release", o.tx?.release, o.links?.release], ["Refund", o.tx?.refund, o.links?.refund]].filter(([, v]) => v);

  return (
    <div className="space-y-5">
      <div className="panel p-4 sm:p-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="mono !break-normal text-muted">Order {o.id}</span>
            <StatusPill status={o.status} />
          </div>
          <h3 className={compact ? "title-1" : "headline text-[30px] sm:text-[38px]"}>{o.product?.name}</h3>
          <div className="text-[13.5px] text-muted">From {o.seller?.name}, {o.seller?.town}{o.deliverTo ? ` · Deliver to ${o.deliverTo}` : ""}</div>
        </div>
        <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
          <div className="num text-[26px] font-semibold leading-none tracking-[-0.02em]">
            {Number(o.amountUsdc).toFixed(2)} <span className="text-[14px] font-semibold text-muted">USDC</span>
          </div>
          <div className="num text-[14px] text-muted">{ghs(o.amountGhs)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr] [&>*]:min-w-0">
        <div className="panel p-4 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="title-3">Where the money is</h2>
            <span className="flex items-center gap-1.5 text-[12.5px] text-muted"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />Live</span>
          </div>
          <EscrowVault status={o.status} amount={Number(o.amountUsdc)} payHash={o.tx?.pay} payHref={o.links?.pay} releaseHash={o.tx?.release} releaseHref={o.links?.release} />
          {o.status === "refunded" ? (
            <div className="rounded-[14px] bg-negative-soft p-4 text-[14px] text-negative">
              This order was refunded on-chain. The {Number(o.amountUsdc).toFixed(2)} USDC was returned from escrow to the buyer&apos;s wallet.
            </div>
          ) : (
          <div className="relative pl-9">
            <div className="absolute bottom-3 left-[11px] top-3 w-px bg-line" />
            <motion.div className="absolute left-[11px] top-3 w-px origin-top bg-accent" initial={false}
              animate={{ height: `calc(${(Math.max(0, r - 1) / (STEPS.length - 1)) * 100}% - ${r >= STEPS.length ? 24 : 0}px)` }} transition={{ duration: 0.9 }} />
            <ol className="space-y-7">
              {STEPS.map((s, i) => {
                const done = r >= i + 1, active = pending === i;
                return (
                  <li key={s.label} className="relative">
                    <span className="absolute -left-9 top-0.5 grid h-[23px] w-[23px] place-items-center">
                      <motion.span initial={false} animate={{ scale: done ? 1 : 0.6, backgroundColor: done ? "#0b7a53" : active ? "#c76e00" : "#d2d2d7" }}
                        className="h-[11px] w-[11px] rounded-full" />
                      {(active || (done && i === r - 1)) && <span className={`absolute inset-0 animate-ping rounded-full ${active ? "bg-gold/30" : "bg-accent/20"}`} style={{ animationIterationCount: active ? "infinite" : 2 }} />}
                    </span>
                    <div className={`text-[15px] font-medium transition-colors duration-500 ${done || active ? "text-ink" : "text-muted"}`}>{s.label}</div>
                    <div className="text-[13px] text-muted">{active ? (i === 2 ? "Signing release on Stellar…" : i === 3 ? "Anchor converting USDC to cedis…" : "Updating…") : s.sub}</div>
                  </li>
                );
              })}
            </ol>
          </div>
          )}

          <div className="mt-7 space-y-3 border-t border-line pt-5">
            {o.status === "paid" && !allowSellerAction && (
              <div className="rounded-[14px] bg-warning-soft px-4 py-3 text-[13px] text-ink-2">
                The seller has been asked to ship on WhatsApp. Delivery confirmation unlocks here once they do.
              </div>
            )}
            {o.status === "shipped" && (
              <div className="rounded-[14px] bg-accent-soft px-4 py-3 text-[13px] font-medium text-accent">
                The seller has shipped. Confirm delivery when your item arrives, and the escrow releases to their MTN MoMo.
              </div>
            )}
            <div className={compact ? "grid grid-cols-1 gap-2.5" : "flex flex-wrap gap-3"}>
              {allowSellerAction && (
                <Press onClick={() => act("ship")} disabled={o.status !== "paid" || !!busy} className={`btn-quiet ${compact ? "w-full" : ""}`}>
                  {busy === "ship" ? "Marking as shipped…" : "Seller: mark as shipped"}
                </Press>
              )}
              <Press
                onClick={() => act("confirm")}
                disabled={!(allowSellerAction ? ["paid", "shipped"].includes(o.status) : o.status === "shipped") || !!busy}
                className={`btn-accent ${compact ? "w-full" : ""}`}
              >
                {busy === "confirm"
                  ? "Releasing escrow…"
                  : o.status === "paid" && !allowSellerAction
                    ? "Waiting for the seller to ship"
                    : "Confirm delivery and release escrow"}
              </Press>
              {["paid", "shipped"].includes(o.status) && (
                <Press onClick={() => act("refund")} disabled={!!busy} className={`btn-quiet !text-negative ${compact ? "w-full" : ""}`}>
                  Refund the buyer
                </Press>
              )}
            </div>
          </div>
          {err && <p role="alert" className="mt-4 rounded-[14px] bg-negative-soft p-3 text-[14px] text-negative">{err}</p>}
          {after && <div className="mt-6">{after(o)}</div>}

          {credit && (
            <ScoreJump
              from={credit.previousScore ?? before ?? Math.max(300, credit.score - 25)}
              to={credit.score}
              orders={credit.ordersCompleted}
              creditLimitUsdc={credit.creditLimitUsdc}
              tier={credit.tier}
              href={`/passport/${o.sellerId}`}
            />
          )}
        </div>

        <div className="space-y-6">
          <div className="panel overflow-hidden">
            <ProductVisual src={o.product?.imageUrl} seed={o.productId} alt={o.product?.name ?? ""} className="h-28 w-full" />
            <div className="p-6">
              <h2 className="title-3 mb-4">Proof on Stellar</h2>
              <dl className="space-y-4 text-[13px]">
                <AnimatePresence initial={false}>
                  {proofs.map(([k, v, href]) => (
                    <motion.div key={k as string} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
                      <dt className="text-[13px] text-muted">{k}</dt>
                      <dd><a href={href as string} target="_blank" rel="noreferrer" className="mono link">{short(v as string, 12)}</a></dd>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {o.links?.escrowContract && <div><dt className="text-[13px] text-muted">Escrow contract</dt><dd><a href={o.links.escrowContract} target="_blank" rel="noreferrer" className="mono link">{short(o.links.escrowContract.split("/").pop(), 12)}</a></dd></div>}
                <div><dt className="text-[13px] text-muted">Buyer agent wallet</dt><dd className="mono">{short(o.buyerAddress, 12)}</dd></div>
                {o.tx?.payout && <div><dt className="text-[13px] text-muted">MoMo payout reference</dt><dd className="mono">{o.tx.payout}</dd></div>}
              </dl>
              <p className="mt-5 text-[12.5px] text-muted">Transactions verified on Stellar testnet.</p>
            </div>
          </div>
          <Link href="/purchases" className="card-interactive group flex items-center justify-between gap-3 p-4 sm:p-5">
            <div><div className="text-[15px] font-medium">All purchases</div><div className="text-[13px] text-muted">Track orders and confirm deliveries</div></div>
            <span className="shrink-0 text-faint"><ChevronIcon /></span>
          </Link>
        </div>
      </div>
      <div className="pointer-events-none fixed inset-x-0 top-16 z-50 mx-auto flex max-w-6xl justify-end px-5"><div className="pointer-events-auto w-full max-w-sm"><AnimatePresence>{momoAmt !== null && <MomoNotification amount={momoAmt} onClose={() => setMomoAmt(null)} />}</AnimatePresence></div></div>
    </div>
  );
}
