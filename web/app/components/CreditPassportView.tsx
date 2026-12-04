"use client";
import Link from "next/link";
import { useEffect } from "react";
import { short } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { CreditRing } from "./CreditRing";
import { CountUp } from "./Motion";
import { useWalletApp } from "./WalletContext";

export function CreditPassportView({ sellerIdProp }: { sellerIdProp?: string }) {
  const { sellerId: ctxSellerId, setSelectedSeller, activeSeller } = useWalletApp();
  const sid = sellerIdProp ?? ctxSellerId;

  useEffect(() => {
    if (sellerIdProp && sellerIdProp !== ctxSellerId) {
      setSelectedSeller(sellerIdProp);
    }
  }, [sellerIdProp, ctxSellerId, setSelectedSeller]);

  const { data: credit } = usePoll<any>(`/api/sellers/${sid}/credit`, 4000);

  if (!credit) return <div className="h-64 rounded-2xl shimmer" />;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      {/* Distinct Flat Royal Violet Credit Passport Card */}
      <div className="lg:col-span-6">
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#6d28d9] via-[#5b21b6] to-[#312e81] p-6 text-white">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">Credit Passport</div>
              <div className="mt-0.5 truncate text-[15px] font-bold">{activeSeller.name}</div>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
              {credit.tier?.name && (
                <span className="whitespace-nowrap rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold text-white sm:px-3 sm:py-1 sm:text-[11px]">
                  {credit.tier.name}
                </span>
              )}
              <span className="whitespace-nowrap rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#5eead4] sm:px-3 sm:py-1 sm:text-[11px]">
                On-chain
              </span>
            </div>
          </div>

          <CreditRing score={credit.score} tierLabel={credit.tier?.name} className="w-48 sm:w-52" darkCard />

          <div className="mt-5 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4 text-center">
            <div className="px-1.5">
              <div className="text-[17px] font-extrabold tabular-nums text-white sm:text-[20px]">
                <CountUp value={credit.ordersCompleted} />
              </div>
              <div className="text-[11px] text-white/70 sm:text-[11.5px]">orders</div>
            </div>
            <div className="px-1.5">
              <div className="text-[17px] font-extrabold tabular-nums text-white sm:text-[20px]">
                <CountUp value={Number(credit.volumeUsdc)} decimals={2} />
              </div>
              <div className="text-[11px] text-white/70 sm:text-[11.5px]">USDC vol</div>
            </div>
            <div className="px-1.5">
              <div className="text-[17px] font-extrabold tabular-nums text-[#5eead4] sm:text-[20px]">
                <CountUp value={credit.creditLimitUsdc} />
              </div>
              <div className="text-[11px] text-white/70 sm:text-[11.5px]">USDC limit</div>
            </div>
          </div>

          <div className="mt-3.5 rounded-xl bg-white/10 px-3.5 py-2 text-center text-[11.5px] font-medium text-white/85">
            {credit.score >= 850
              ? `Max 850/850 score reached · On-chain volume & credit limit continue growing (${Math.round((credit.completionRate ?? 1) * 100)}% dispute-free)`
              : credit.nextTier
                ? `Next tier: ${credit.nextTier.name} (${credit.nextTier.minScore}+) · ${Math.round((credit.completionRate ?? 1) * 100)}% dispute-free`
                : `${Math.round((credit.completionRate ?? 1) * 100)}% dispute-free fulfillment`}
          </div>

          <p className="mt-4 text-center text-[11.5px] text-white/70">
            Source: {String(credit.source).startsWith("soroban") ? "Escrow contract seller_stats" : "Order records"}
            {credit.contractId && (
              <>
                {" "}
                ·{" "}
                <a
                  className="text-[#5eead4] underline decoration-[#5eead4]/50 underline-offset-2"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://stellar.expert/explorer/testnet/contract/${credit.contractId}`}
                >
                  {short(credit.contractId, 5)}
                </a>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Verified Orders History Card */}
      <div className="lg:col-span-6">
        <div className="rounded-[24px] border border-[#111]/12 bg-white p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-extrabold">Verified Orders</h2>
            <Link href={`/phone/${sid}`} className="text-[12.5px] font-bold text-[#0f766e] underline underline-offset-2">
              WhatsApp &amp; MoMo
            </Link>
          </div>
          {credit.history.length === 0 ? (
            credit.ordersCompleted > 0 ? (
              <div className="rounded-xl border border-[#111]/10 bg-[#f5f4f0] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[14px] font-extrabold text-[#111]">On-chain Soroban record</div>
                    <div className="mt-0.5 text-[12.5px] text-[#57534e]">
                      {credit.ordersCompleted} verified orders · {credit.volumeUsdc} USDC released on Stellar
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#ede9fe] px-2.5 py-1 text-[12px] font-extrabold text-[#5b21b6]">
                    {credit.score}
                  </span>
                </div>
                {credit.contractId && (
                  <a
                    className="mt-2.5 inline-block text-[12px] font-bold text-[#0f766e] underline underline-offset-2"
                    target="_blank"
                    rel="noreferrer"
                    href={`https://stellar.expert/explorer/testnet/contract/${credit.contractId}`}
                  >
                    Inspect seller_stats on stellar.expert →
                  </a>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-[#57534e]">No verified releases yet. Complete delivery on an order to grow this score.</p>
            )
          ) : (
            <div className="space-y-2">
              {[...credit.history].reverse().map((h: any, i: number, arr: any[]) => {
                const prev = arr[i + 1]?.score ?? 300;
                const delta = h.score - prev;
                return (
                  <Link
                    key={h.id}
                    href={`/orders/${h.orderId}`}
                    className="flex w-full items-center gap-3 rounded-xl border border-[#111]/10 bg-[#f5f4f0] p-3 text-left transition hover:border-[#111]/30"
                  >
                    <div className="shrink-0 text-[20px] font-extrabold tabular-nums text-[#5b21b6]">{h.score}</div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-bold text-[#111]">{h.orderId}</div>
                      <div className="mono truncate text-[11px] text-[#57534e]">
                        {short(h.attestation, 10)} · {h.volumeUsdc} USDC
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#ccfbf1] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#0f766e]">
                      {delta > 0 ? `+${delta} pts` : `#${h.ordersCompleted} verified`}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
