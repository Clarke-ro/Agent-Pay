"use client";
import Link from "next/link";
import { useEffect } from "react";
import { short } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { CreditRing } from "./CreditRing";
import { CountUp } from "./Motion";
import { useWalletApp } from "./WalletContext";

export function CreditPassportView({ sellerIdProp }: { sellerIdProp?: string }) {
  const { sellerId: ctxSellerId, setSelectedSeller } = useWalletApp();
  const sid = sellerIdProp ?? ctxSellerId;

  useEffect(() => {
    if (sellerIdProp && sellerIdProp !== ctxSellerId) {
      setSelectedSeller(sellerIdProp);
    }
  }, [sellerIdProp, ctxSellerId, setSelectedSeller]);

  const { data: credit } = usePoll<any>(`/api/sellers/${sid}/credit`, 4000);

  if (!credit) return <div className="h-64 rounded-2xl shimmer" />;

  return (
    <div className="space-y-4">
      <div className="panel p-6">
        <CreditRing score={credit.score} className="w-48 sm:w-52" />
        <div className="mt-6 grid grid-cols-3 divide-x divide-line border-t border-line pt-4 text-center">
          <div>
            <div className="text-[20px] font-extrabold">
              <CountUp value={credit.ordersCompleted} />
            </div>
            <div className="text-[11.5px] text-[#57534e]">orders</div>
          </div>
          <div>
            <div className="text-[20px] font-extrabold">
              <CountUp value={Number(credit.volumeUsdc)} decimals={2} />
            </div>
            <div className="text-[11.5px] text-[#57534e]">USDC vol</div>
          </div>
          <div>
            <div className="text-[20px] font-extrabold text-[#0f766e]">
              <CountUp value={credit.creditLimitUsdc} />
            </div>
            <div className="text-[11.5px] text-[#57534e]">USDC limit</div>
          </div>
        </div>
        <p className="mt-4 text-center text-[11.5px] text-[#57534e]">
          Source: {String(credit.source).startsWith("soroban") ? "Escrow contract seller_stats" : "Order records"}
          {credit.contractId && (
            <>
              {" "}
              ·{" "}
              <a
                className="link"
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

      <div className="panel p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-extrabold">Verified Orders</h2>
          <Link href={`/phone/${sid}`} className="text-[12px] font-bold text-[#0f766e] underline underline-offset-2">
            WhatsApp &amp; MoMo
          </Link>
        </div>
        {credit.history.length === 0 ? (
          <p className="text-[13px] text-[#57534e]">No verified releases yet. Complete delivery on an order to grow this score.</p>
        ) : (
          <div className="space-y-2">
            {[...credit.history].reverse().map((h: any, i: number, arr: any[]) => {
              const prev = arr[i + 1]?.score ?? 300;
              return (
                <Link
                  key={h.id}
                  href={`/orders/${h.orderId}`}
                  className="flex w-full items-center gap-3 rounded-xl border-2 border-[#111]/15 bg-[#f5f4f0] p-3 text-left transition hover:border-[#111]"
                >
                  <div className="shrink-0 text-[20px] font-extrabold tabular-nums">{h.score}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-bold">{h.orderId}</div>
                    <div className="mono truncate text-[11px] text-[#57534e]">{short(h.attestation, 10)}</div>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#111] bg-[#2dd4bf] px-2 py-0.5 text-[11.5px] font-extrabold">
                    +{Math.max(0, h.score - prev)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
