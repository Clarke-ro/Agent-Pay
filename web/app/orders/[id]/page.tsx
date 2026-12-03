"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { use, useEffect, useRef, useState } from "react";
import { usePoll } from "../../lib/usePoll";
import { api, post, ghs, short } from "../../lib/api";
import { StatusPill } from "../../components/StatusPill";
import { CountUp, Press } from "../../components/Motion";
import { ProductVisual } from "../../components/ProductVisual";
import { EscrowVault, MomoNotification, ScoreJump } from "../../components/Moments";

const STEPS = [
  { label: "Paid into escrow", sub: "USDC locked in the Soroban escrow contract" },
  { label: "Shipped", sub: "Seller replied SHIPPED on WhatsApp" },
  { label: "Delivery confirmed", sub: "Buyer signed; the contract released the funds" },
  { label: "Paid to mobile money", sub: "Cedis to the seller's MoMo wallet (simulated anchor)" },
];
const rank: Record<string, number> = { created: 0, paid: 1, shipped: 2, released: 3, payout_pending: 3, paid_out: 4, refunded: 0 };

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: o, error, reload } = usePoll<any>(`/api/orders/${id}`, 1200);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [credit, setCredit] = useState<any>(null);
  const [momoAmt, setMomoAmt] = useState<number | null>(null);
  const [before, setBefore] = useState<number | null>(null);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!o) return;
    if (last.current && last.current !== o.status && o.status === "paid_out") { setMomoAmt(Number(o.amountGhs)); setTimeout(() => setMomoAmt(null), 7000); }
    last.current = o.status;
  }, [o?.status]);

  async function act(action: "ship" | "confirm" | "refund") {
    setBusy(action); setErr(null);
    if (action === "confirm") api(`/api/sellers/${o.sellerId}/credit`).then((c: any) => setBefore(c.score)).catch(() => {});
    try { const r = await post(`/api/orders/${id}/${action}`); if (r.credit) setCredit(r.credit); await reload(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(null); }
  }

  if (error && !o) return <div className="panel p-6 text-clay">{error}</div>;
  if (!o) return <div className="space-y-4"><div className="h-28 rounded-2xl bg-soft shimmer" /><div className="h-72 rounded-2xl bg-soft shimmer" /></div>;
  const r = rank[o.status] ?? 0;
  const pending = busy === "confirm" ? 2 : busy === "ship" ? 1 : o.status === "payout_pending" ? 3 : -1;
  const proofs = [["Escrow payment", o.tx?.pay, o.links?.pay], ["Escrow release", o.tx?.release, o.links?.release], ["Refund", o.tx?.refund, o.links?.refund]].filter(([, v]) => v);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="eyebrow">Order {o.id}</div>
          <h1 className="headline text-gradient text-[44px] sm:text-[56px]">{o.product?.name}</h1>
          <div className="text-[14px] text-muted">{o.seller?.name}, {o.seller?.town}{o.deliverTo ? ` · deliver to ${o.deliverTo}` : ""}</div>
        </div>
        <div className="text-right">
          <div className="text-[40px] font-semibold leading-none tabular-nums"><CountUp value={Number(o.amountUsdc)} decimals={2} /> <span className="text-[15px] font-normal text-muted">USDC</span></div>
          <div className="mt-2 flex items-center justify-end gap-3 text-[13px] text-muted">{ghs(o.amountGhs)} <StatusPill status={o.status} /></div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] [&>*]:min-w-0">
        <div className="panel p-4 sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Escrow timeline</h2>
            <span className="text-[12px] text-muted">updates live</span>
          </div>
          <EscrowVault status={o.status} amount={Number(o.amountUsdc)} payHash={o.tx?.pay} payHref={o.links?.pay} releaseHash={o.tx?.release} releaseHref={o.links?.release} />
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
                      <motion.span initial={false} animate={{ scale: done ? 1 : 0.6, backgroundColor: done ? "#3fcf8e" : active ? "#e0b45a" : "rgba(255,255,255,0.14)" }}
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

          <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
            <Press onClick={() => act("ship")} disabled={o.status !== "paid" || !!busy} className="btn-quiet">{busy === "ship" ? "Marking shipped" : "Seller · mark shipped"}</Press>
            <Press onClick={() => act("confirm")} disabled={!["paid", "shipped"].includes(o.status) || !!busy} className="btn-accent">{busy === "confirm" ? "Releasing escrow" : "Buyer · confirm delivery"}</Press>
            {["paid", "shipped"].includes(o.status) && <Press onClick={() => act("refund")} disabled={!!busy} className="btn text-clay hover:bg-clay/10">Refund buyer</Press>}
          </div>
          {err && <p className="mt-4 rounded-lg bg-clay/10 p-3 text-[13px] text-clay">{err}</p>}

          {credit && <ScoreJump from={before ?? Math.max(300, credit.score - 65)} to={credit.score} orders={credit.ordersCompleted} href={`/passport/${o.sellerId}`} />}
        </div>

        <div className="space-y-6">
          <div className="panel overflow-hidden">
            <ProductVisual src={o.product?.imageUrl} seed={o.productId} alt={o.product?.name ?? ""} className="h-28 w-full" />
            <div className="p-6">
              <h2 className="mb-4 text-[15px] font-semibold">On-chain proof</h2>
              <dl className="space-y-4 text-[13px]">
                <AnimatePresence initial={false}>
                  {proofs.map(([k, v, href]) => (
                    <motion.div key={k as string} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
                      <dt className="text-[12px] text-muted">{k}</dt>
                      <dd><a href={href as string} target="_blank" rel="noreferrer" className="mono link text-accent">{short(v as string, 12)}</a></dd>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {o.links?.escrowContract && <div><dt className="text-[12px] text-muted">Escrow contract</dt><dd><a href={o.links.escrowContract} target="_blank" rel="noreferrer" className="mono link">{short(o.links.escrowContract.split("/").pop(), 12)}</a></dd></div>}
                <div><dt className="text-[12px] text-muted">Buyer agent wallet</dt><dd className="mono">{short(o.buyerAddress, 12)}</dd></div>
                {o.tx?.payout && <div><dt className="text-[12px] text-muted">Payout reference (simulated anchor)</dt><dd className="mono">{o.tx.payout}</dd></div>}
              </dl>
              <p className="mt-5 text-[12px] text-muted">Links open stellar.expert (testnet).</p>
            </div>
          </div>
          <Link href={`/phone/${o.sellerId}`} className="panel group flex items-center justify-between p-5 transition hover:border-ink/20">
            <div><div className="text-[14px] font-medium">Seller&apos;s phone</div><div className="text-[13px] text-muted">WhatsApp alert and MoMo credit, live</div></div>
            <span className="text-[13px] text-muted transition-transform group-hover:translate-x-1">Open</span>
          </Link>
        </div>
      </div>
      <div className="pointer-events-none fixed inset-x-0 top-16 z-50 mx-auto flex max-w-6xl justify-end px-5"><div className="pointer-events-auto w-full max-w-sm"><AnimatePresence>{momoAmt !== null && <MomoNotification amount={momoAmt} onClose={() => setMomoAmt(null)} />}</AnimatePresence></div></div>
    </div>
  );
}
