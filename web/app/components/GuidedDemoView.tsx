"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { post } from "../lib/api";
import { AgentChatbot } from "./AgentChatbot";
import { CreditRing } from "./CreditRing";
import { OrderView } from "./OrderView";
import { useWalletApp } from "./WalletContext";
import { WhatsAppView } from "./WhatsAppView";

const DEMO_STEPS = [
  { n: 1, short: "Onboard", hint: "Send Hi or tap Quick send on WhatsApp until live." },
  { n: 2, short: "Buy", hint: "Ask the AI bot for kente and tap Buy to lock escrow." },
  { n: 3, short: "Deliver", hint: "Ship the order and confirm delivery to release USDC." },
  { n: 4, short: "Paid", hint: "MoMo payout arrives and updates Credit Passport." },
] as const;

export function GuidedDemoView({
  initialStep = 1,
  initialOrderId,
}: {
  initialStep?: number;
  initialOrderId?: string | null;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const { sellerId, setSelectedSeller, credit, orders, lastOrderId, setLastOrderId, setRole } = useWalletApp();

  const [step, setStep] = useState<number>(Math.min(4, Math.max(1, initialStep || 1)));
  const [orderId, setOrderId] = useState<string | null>(initialOrderId ?? lastOrderId ?? null);
  const [skipping, setSkipping] = useState(false);

  useEffect(() => {
    const stepFromUrl = Number(sp.get("step") ?? initialStep ?? 1) || 1;
    setStep(Math.min(4, Math.max(1, stepFromUrl)));
    const orderFromUrl = sp.get("order");
    if (orderFromUrl) setOrderId(orderFromUrl);
  }, [sp, initialStep]);

  useEffect(() => {
    if (!orderId && lastOrderId) setOrderId(lastOrderId);
  }, [lastOrderId, orderId]);

  useEffect(() => {
    setRole(step === 2 || step === 3 ? "buyer" : "seller");
  }, [step, setRole]);

  function goStep(nextStep: number, nextOrderId?: string | null) {
    const clamped = Math.min(4, Math.max(1, nextStep));
    const oid = nextOrderId !== undefined ? nextOrderId : orderId;
    if (oid) {
      setOrderId(oid);
      setLastOrderId(oid);
    }
    setStep(clamped);
    const params = new URLSearchParams({ tab: "guided", step: String(clamped) });
    if (oid && clamped >= 3) params.set("order", oid);
    router.replace(`/demo?${params}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const activeStepMeta = DEMO_STEPS[step - 1] ?? DEMO_STEPS[0];
  const resolvedOrderId = orderId ?? orders?.[0]?.id ?? null;

  return (
    <div className="space-y-3">
      {/* Compact 4-Step Stepper Header */}
      <div className="panel overflow-hidden">
        <ol className="grid grid-cols-4 divide-x divide-line">
          {DEMO_STEPS.map((s) => {
            const state = s.n < step ? "done" : s.n === step ? "now" : "next";
            return (
              <li key={s.n}>
                <button
                  type="button"
                  onClick={() => goStep(s.n)}
                  className={`flex w-full flex-col items-center gap-1 border-b-[3px] px-1 py-2 text-center ${
                    state === "now" ? "border-[#f4741c] bg-[#ffedd5]/60" : "border-transparent"
                  }`}
                >
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full border-2 border-[#111] text-[11px] font-extrabold ${
                      state === "done" ? "bg-[#2dd4bf]" : state === "now" ? "bg-[#f4741c]" : "bg-[#f5f4f0] text-[#57534e]"
                    }`}
                  >
                    {state === "done" ? "✓" : s.n}
                  </span>
                  <span className={`text-[11px] ${state === "now" ? "font-extrabold" : "font-semibold text-[#57534e]"}`}>{s.short}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-line bg-[#f5f4f0]/75 px-3.5 py-2 text-[12px] font-medium text-[#57534e]">
          {activeStepMeta.hint}
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-2.5">
          <WhatsAppView sellerId={sellerId} initialTab="onboard" embedded onOpenShop={() => goStep(2)} />
          <div className="flex items-center justify-between gap-2 px-1 text-[12.5px] text-[#57534e]">
            <button
              type="button"
              disabled={skipping}
              onClick={async () => {
                setSkipping(true);
                await post("/api/demo/featured", {}).catch(() => {});
                setSelectedSeller("sel_amaskente");
                setSkipping(false);
                goStep(2);
              }}
              className="font-semibold underline underline-offset-4 hover:text-[#111]"
            >
              Use Ama&apos;s Kente
            </button>
            <button type="button" onClick={() => goStep(2)} className="btn-primary !px-3.5 !py-1.5 !text-[12.5px]">
              Next: AI Buy →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <AgentChatbot
          embedded
          onOrderCreated={(o) => {
            setOrderId(o.id);
            setLastOrderId(o.id);
          }}
          onOpenOrder={(id) => goStep(3, id)}
        />
      )}

      {step === 3 &&
        (resolvedOrderId ? (
          <OrderView
            id={resolvedOrderId}
            compact
            after={(o) =>
              ["released", "payout_pending", "paid_out"].includes(o.status) ? (
                <button type="button" onClick={() => goStep(4, o.id)} className="btn-primary w-full">
                  Next: MoMo Payout &amp; Credit →
                </button>
              ) : null
            }
          />
        ) : (
          <div className="panel p-5 text-center">
            <p className="text-[14px] font-semibold">No order selected yet — place one in Step 2 first.</p>
            <button type="button" onClick={() => goStep(2)} className="btn-primary mt-3">
              Go to Step 2
            </button>
          </div>
        ))}

      {step === 4 && (
        <div className="space-y-3">
          <WhatsAppView sellerId={sellerId} initialTab="alerts" embedded />
          <div className="panel p-4">
            <div className="flex items-center gap-4">
              <div className="w-24 shrink-0 sm:w-28">{credit && <CreditRing score={credit.score} className="w-24 sm:w-28" compact />}</div>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-extrabold">Credit Passport</div>
                <p className="mt-0.5 text-[12.5px] text-[#57534e]">
                  {credit ? `${credit.ordersCompleted} orders · ${credit.volumeUsdc} USDC · ${credit.creditLimitUsdc} USDC limit` : "Loading…"}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Link href={`/passport/${sellerId}`} className="btn-quiet !px-3 !py-1 !text-[12px]">
                    Passport
                  </Link>
                  <button type="button" onClick={() => goStep(1)} className="btn-primary !px-3 !py-1 !text-[12px]">
                    Restart
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
