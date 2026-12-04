"use client";
import { motion } from "motion/react";
import { use } from "react";
import { CreditRing } from "../../components/CreditRing";
import { usePoll } from "../../lib/usePoll";
import { short } from "../../lib/api";
import { CountUp, Item, Stagger } from "../../components/Motion";
import { WalletShell } from "../../components/WalletShell";

export default function Passport({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  const { data: c, error } = usePoll<any>(`/api/sellers/${sellerId}/credit`, 2500);
  const { data: s } = usePoll<any>(`/api/sellers/${sellerId}`, 60000);

  return (
    <WalletShell role="seller" sellerId={sellerId} title="Credit Passport" subtitle="On-chain order history and working capital score recomputed directly from Stellar.">
      {error && !c ? (
        <div className="panel p-6 text-clay">{error}</div>
      ) : !c ? (
        <div className="grid gap-6 lg:grid-cols-2"><div className="h-96 rounded-2xl shimmer" /><div className="h-96 rounded-2xl shimmer" /></div>
      ) : (
        <div className="space-y-8">
          <Stagger className="max-w-3xl space-y-2">
            <Item><h2 className="headline text-[34px] sm:text-[46px]">{s?.name ?? "Seller"}</h2></Item>
            <Item><p className="text-[16px] leading-relaxed text-muted">The escrow contract counts every order it releases. A lender can recompute this score from Stellar without trusting AgentPay&apos;s database.</p></Item>
          </Stagger>

          <div className="grid gap-6 lg:grid-cols-[1fr_1.25fr]">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="panel p-8">
              <CreditRing score={c.score} />
              <div className="mt-8 grid grid-cols-3 divide-x divide-line border-t border-line pt-6 text-center">
                <div><div className="text-[24px] font-bold"><CountUp value={c.ordersCompleted} /></div><div className="mt-1 text-[13px] text-muted">verified orders</div></div>
                <div><div className="text-[24px] font-bold"><CountUp value={Number(c.volumeUsdc)} decimals={2} /></div><div className="mt-1 text-[13px] text-muted">USDC volume</div></div>
                <div><div className="text-[24px] font-bold text-[#0f766e]"><CountUp value={c.creditLimitUsdc} /></div><div className="mt-1 text-[13px] text-muted">USDC working capital</div></div>
              </div>
              <p className="mt-6 text-center text-[12px] text-muted">Source: {String(c.source).startsWith("soroban") ? <>escrow contract <span className="mono">seller_stats</span></> : "AgentPay order records (contract not reachable)"}{c.contractId && <>, <a className="link" target="_blank" rel="noreferrer" href={`https://stellar.expert/explorer/testnet/contract/${c.contractId}`}>{short(c.contractId, 6)}</a></>}</p>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="panel p-8">
              <div className="mb-5 flex items-center justify-between"><h3 className="text-[16px] font-semibold">Verified orders</h3><span className="text-[13px] text-muted">{c.ordersCompleted} on Stellar</span></div>
              {[...c.history].reverse().length === 0 && (c.ordersCompleted > 0
                ? <p className="text-[14px] text-muted">{c.ordersCompleted} verified order{c.ordersCompleted === 1 ? " is" : "s are"} already recorded on-chain. New releases appear here as they happen.</p>
                : <p className="text-[14px] text-muted">No verified orders yet. The first confirmed delivery starts the record.</p>)}
              <Stagger className="space-y-2.5" gap={0.05}>
                {[...c.history].reverse().map((h: any, i: number, arr: any[]) => {
                  const prev = arr[i + 1]?.score ?? 300;
                  return (
                    <Item key={h.id}>
                      <div className="flex items-center gap-4 rounded-xl border-2 border-[#111]/15 bg-[#f5f4f0] p-4">
                        <div className="w-14 text-[22px] font-bold tabular-nums">{h.score}</div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-semibold">Order {h.orderId}</div>
                          <div className="mono truncate text-muted">Attestation {short(h.attestation, 14)}</div>
                        </div>
                        <div className="text-right">
                          <div className={`rounded-full border border-[#111]/20 px-2 py-0.5 text-[12px] font-bold tabular-nums ${h.score - prev >= 0 ? "bg-[#2dd4bf] text-[#111]" : "bg-[#ffe4e6] text-[#9f1239]"}`}>{h.score - prev >= 0 ? "+" : "−"}{Math.abs(h.score - prev)}</div>
                          <div className="mt-1 text-[11px] text-muted">{new Date(h.createdAt).toLocaleDateString([], { day: "numeric", month: "short" })}</div>
                        </div>
                      </div>
                    </Item>
                  );
                })}
              </Stagger>
              <p className="mt-6 border-t border-line pt-5 text-[13px] leading-relaxed text-muted">How the demo scores it: 300 + 30 per verified order (up to 300) + 5 per 10 USDC of released volume (up to 250). Working capital is 30% of verified volume plus 5 USDC per order. Not a lending decision.</p>
            </motion.div>
          </div>
        </div>
      )}
    </WalletShell>
  );
}
