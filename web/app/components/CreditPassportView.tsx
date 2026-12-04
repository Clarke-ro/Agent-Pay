"use client";
import Link from "next/link";
import { useEffect } from "react";
import { short, usd } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { CreditRing } from "./CreditRing";
import { CountUp, Fit, Rise } from "./Motion";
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

  if (!credit) return <div className="h-80 rounded-[20px] shimmer" />;

  const fulfilled = Math.round((credit.completionRate ?? 1) * 100);
  const contractHref = credit.contractId ? `https://stellar.expert/explorer/testnet/contract/${credit.contractId}` : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
      <Rise className="lg:col-span-6">
        <section className="card p-6 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[17px] font-semibold">{activeSeller.name}</div>
                          </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
              <span className="pill bg-accent-soft text-accent-ink">On-chain</span>
            </div>
          </div>

          <CreditRing score={credit.score} tierLabel={credit.tier?.name} className="mt-4 w-52 sm:w-56" />

          <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-[14px] bg-soft py-4 text-center [&>*]:min-w-0">
            <div className="px-2">
              <dd className="num"><Fit max={20} min={11} className="font-semibold"><CountUp value={credit.ordersCompleted} /></Fit></dd>
              <dt className="mt-0.5 text-[12px] text-muted">Orders</dt>
            </div>
            <div className="px-2">
              <dd className="num"><Fit max={20} min={11} className="font-semibold"><CountUp value={Number(credit.volumeUsdc)} decimals={2} /></Fit></dd>
              <dt className="mt-0.5 text-[12px] text-muted">Volume, USDC</dt>
            </div>
            <div className="px-2">
              <dd className="num"><Fit max={20} min={11} className="font-semibold text-accent-ink"><CountUp value={credit.creditLimitUsdc} /></Fit></dd>
              <dt className="mt-0.5 text-[12px] text-muted">Limit, USDC</dt>
            </div>
          </dl>

          {contractHref && (
            <p className="mt-4 text-center text-[12px]">
              <a className="link" target="_blank" rel="noreferrer" href={contractHref}>{short(credit.contractId, 5)}</a>
            </p>
          )}
        </section>
      </Rise>

      <Rise delay={0.06} className="lg:col-span-6">
        <section className="card p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="title-3">Verified orders</h2>
            <Link href={`/phone/${sid}`} className="text-[13px] font-medium text-accent-ink hover:underline">MoMo alerts</Link>
          </div>
          {credit.history.length === 0 ? (
            credit.ordersCompleted > 0 ? (
              <div className="well p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[14.5px] font-medium">On-chain record</div>
                    <div className="num mt-0.5 text-[13px] text-muted">{Number(credit.ordersCompleted).toLocaleString("en-US")} orders · {usd(credit.volumeUsdc)} USDC</div>
                  </div>
                  <span className="num shrink-0 text-[22px] font-semibold">{credit.score}</span>
                </div>
                {contractHref && (
                  <a className="link mt-3 inline-block text-[13px]" target="_blank" rel="noreferrer" href={contractHref}>
                    Inspect seller_stats on stellar.expert
                  </a>
                )}
              </div>
            ) : (
              <p className="text-[14px] text-muted">None yet</p>
            )
          ) : (
            <ul className="-mx-2 divide-y divide-line">
              {[...credit.history].reverse().map((h: any, i: number, arr: any[]) => {
                const prev = arr[i + 1]?.score ?? 300;
                const delta = h.score - prev;
                return (
                  <li key={h.id}>
                    <Link href={`/orders/${h.orderId}`} className="row-link">
                      <div className="num w-12 shrink-0 text-[20px] font-semibold">{h.score}</div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-medium">{h.orderId}</div>
                        <div className="mono truncate !break-normal text-muted">{short(h.attestation, 10)} · {h.volumeUsdc} USDC</div>
                      </div>
                      <span className="pill num bg-accent-soft text-accent-ink">{delta > 0 ? `+${delta}` : `#${h.ordersCompleted}`}</span>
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
