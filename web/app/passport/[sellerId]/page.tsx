"use client";
import { motion, useMotionValue, animate, useTransform } from "motion/react";
import { use, useEffect } from "react";
import { usePoll } from "../../lib/usePoll";
import { short } from "../../lib/api";
import { CountUp, Item, Stagger } from "../../components/Motion";

function Ring({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(1, (score - 300) / 550));
  const R = 92, C = 2 * Math.PI * R * 0.75;
  const mv = useMotionValue(0);
  const dash = useTransform(mv, (p) => `${C * p} ${2 * Math.PI * R}`);
  useEffect(() => { const c = animate(mv, pct, { duration: 1.6, ease: [0.16, 1, 0.3, 1] }); return () => c.stop(); }, [pct, mv]);
  const band = score >= 650 ? "Strong" : score >= 450 ? "Building" : "Early record";
  return (
    <div className="relative mx-auto aspect-square w-64">
      <svg viewBox="0 0 220 220" className="h-full w-full rotate-[135deg]">
        <circle cx="110" cy="110" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${C} ${2 * Math.PI * R}`} />
        <motion.circle cx="110" cy="110" r={R} fill="none" stroke="#3fcf8e" strokeWidth="10" strokeLinecap="round" style={{ strokeDasharray: dash, filter: "drop-shadow(0 0 8px rgba(63,207,142,.55))" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[64px] font-semibold leading-none tracking-tight tabular-nums"><CountUp value={score} duration={1.6} /></div>
        <div className="mt-2 text-[12px] text-muted">{band} · 300 to 850</div>
      </div>
    </div>
  );
}

export default function Passport({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  const { data: c, error } = usePoll<any>(`/api/sellers/${sellerId}/credit`, 2500);
  const { data: s } = usePoll<any>(`/api/sellers/${sellerId}`, 60000);
  if (error && !c) return <div className="panel p-6 text-clay">{error}</div>;
  if (!c) return <div className="grid gap-6 lg:grid-cols-2"><div className="h-96 rounded-2xl bg-soft shimmer" /><div className="h-96 rounded-2xl bg-soft shimmer" /></div>;
  const hist = [...c.history].reverse();

  return (
    <div className="space-y-10">
      <Stagger className="max-w-3xl space-y-4">
        <Item><div className="eyebrow">Credit passport</div></Item>
        <Item><h1 className="headline text-gradient text-[44px] sm:text-[64px]">{s?.name ?? "Seller"}</h1></Item>
        <Item><p className="text-[16px] leading-relaxed text-muted">Each order released by the escrow contract is counted on Stellar. A lender can recompute this score from the chain without trusting AgentPay&apos;s database.</p></Item>
      </Stagger>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.25fr]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="panel p-8">
          <Ring score={c.score} />
          <div className="mt-8 grid grid-cols-3 divide-x divide-line border-t border-line pt-6 text-center">
            <div><div className="text-[24px] font-semibold tabular-nums"><CountUp value={c.ordersCompleted} /></div><div className="mt-1 text-[11.5px] text-muted">verified orders</div></div>
            <div><div className="text-[24px] font-semibold tabular-nums"><CountUp value={Number(c.volumeUsdc)} decimals={2} /></div><div className="mt-1 text-[11.5px] text-muted">USDC volume</div></div>
            <div><div className="text-[24px] font-semibold tabular-nums text-accent"><CountUp value={c.creditLimitUsdc} /></div><div className="mt-1 text-[11.5px] text-muted">USDC working capital</div></div>
          </div>
          <p className="mt-6 text-center text-[12px] text-muted">Source: {String(c.source).startsWith("soroban") ? <>escrow contract <span className="mono">seller_stats</span></> : "AgentPay order records (contract not reachable)"}{c.contractId && <> · <a className="link" target="_blank" rel="noreferrer" href={`https://stellar.expert/explorer/testnet/contract/${c.contractId}`}>{short(c.contractId, 6)}</a></>}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="panel p-8">
          <div className="mb-5 flex items-center justify-between"><h2 className="text-[15px] font-semibold">Record</h2><span className="text-[12px] text-muted">{hist.length} release{hist.length === 1 ? "" : "s"}</span></div>
          {hist.length === 0 && (c.ordersCompleted > 0
            ? <p className="text-[14px] text-muted">{c.ordersCompleted} verified order{c.ordersCompleted === 1 ? " is" : "s are"} already recorded on-chain. New releases appear here as they happen.</p>
            : <p className="text-[14px] text-muted">No verified orders yet. The first confirmed delivery starts the record.</p>)}
          <Stagger className="space-y-2.5" gap={0.05}>
            {hist.map((h: any, i: number) => {
              const prev = hist[i + 1]?.score ?? 300;
              return (
                <Item key={h.id}>
                  <div className="flex items-center gap-4 rounded-xl border border-line p-4 transition hover:border-ink/20">
                    <div className="w-14 text-[22px] font-semibold tabular-nums">{h.score}</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-medium">Order {h.orderId}</div>
                      <div className="mono truncate text-muted">attestation {short(h.attestation, 14)}</div>
                    </div>
                    <div className="text-right">
                      <div className={`rounded-full px-2 py-0.5 text-[12px] font-medium tabular-nums ${h.score - prev >= 0 ? "bg-accent-soft text-accent" : "bg-clay/10 text-clay"}`}>{h.score - prev >= 0 ? "+" : "−"}{Math.abs(h.score - prev)}</div>
                      <div className="mt-1 text-[11px] text-muted">{new Date(h.createdAt).toLocaleDateString([], { day: "numeric", month: "short" })}</div>
                    </div>
                  </div>
                </Item>
              );
            })}
          </Stagger>
          <p className="mt-6 border-t border-line pt-5 text-[12px] leading-relaxed text-muted">Demo formula: 300 + 30 per verified order (up to 300) + 5 per 10 USDC of released volume (up to 250). Working capital is 30% of verified volume plus 5 USDC per order. Not a lending decision.</p>
        </motion.div>
      </div>
    </div>
  );
}
