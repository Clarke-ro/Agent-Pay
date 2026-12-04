"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, post } from "../lib/api";
import { useFeatured } from "../lib/useFeatured";
import { OnboardChat } from "../components/OnboardChat";
import { AgentConsole } from "../components/AgentConsole";
import { OrderView } from "../components/OrderView";
import { SellerPhoneView } from "../components/SellerPhoneView";
import { CreditRing } from "../components/CreditRing";
import { WalletShell } from "../components/WalletShell";

const STEPS = [
  { n: 1, short: "Onboard", title: "Onboard a seller on WhatsApp" },
  { n: 2, short: "Buy", title: "Buy from her as an AI agent" },
  { n: 3, short: "Deliver", title: "Ship it and confirm delivery" },
  { n: 4, short: "Get paid", title: "She gets paid and builds credit" },
] as const;

export default function DemoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f4f0] p-8"><div className="mx-auto h-96 max-w-6xl rounded-2xl border-2 border-[#111] bg-white" /></div>}>
      <Demo />
    </Suspense>
  );
}

function Demo() {
  const sp = useSearchParams();
  const router = useRouter();
  const step = Math.min(4, Math.max(1, Number(sp.get("step") ?? 1) || 1));
  const orderId = sp.get("order");
  const featured = useFeatured();
  const go = (n: number, extra: Record<string, string> = {}) => {
    const q = new URLSearchParams({ step: String(n), ...(orderId ? { order: orderId } : {}), ...extra });
    router.push(`/demo?${q}`, { scroll: false });
    document.getElementById("step")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const current = STEPS[step - 1];

  return (
    <WalletShell
      role={step === 1 ? "seller" : "buyer"}
      title="Guided Demo"
      subtitle="Four steps, about three minutes. A seller joins on WhatsApp, an AI agent pays her in USDC on Stellar, and she gets paid in cedis with a credit record."
    >
      <nav aria-label="Demo steps" className="panel mb-8 overflow-hidden">
        <ol className="grid grid-cols-4 divide-x divide-line">
          {STEPS.map((s) => {
            const state = s.n < step ? "done" : s.n === step ? "now" : "next";
            return (
              <li key={s.n}>
                <button
                  onClick={() => go(s.n)}
                  aria-current={state === "now" ? "step" : undefined}
                  className={`flex w-full items-center gap-2.5 border-b-[3px] px-3 py-3.5 text-left transition-colors sm:px-5 ${
                    state === "now" ? "border-[#f4741c] bg-[#ffedd5]/60" : "border-transparent hover:bg-[#f5f4f0]"
                  }`}
                >
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-[#111] text-[13px] font-extrabold ${
                      state === "done" ? "bg-[#2dd4bf] text-[#111]" : state === "now" ? "bg-[#f4741c] text-[#111]" : "bg-[#f5f4f0] text-[#57534e]"
                    }`}
                  >
                    {state === "done" ? "✓" : s.n}
                  </span>
                  <span className={`truncate text-[14px] sm:inline sm:text-[15px] ${state === "now" ? "font-bold text-[#111]" : "hidden font-medium text-[#57534e]"}`}>
                    {s.short}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section id="step" className="scroll-mt-24">
        <div className="mb-6 max-w-3xl">
          <div className="text-[13px] font-bold uppercase tracking-wider text-[#e95d0c]">Step {step} of 4</div>
          <h2 className="mt-1 text-[28px] font-extrabold leading-tight sm:text-[34px]">{current.title}</h2>
        </div>

        {step === 1 && <StepOnboard onNext={() => go(2)} />}
        {step === 2 && <StepBuy seller={featured.name} onPaid={(o) => go(3, { order: o.id })} />}
        {step === 3 && <StepDeliver orderId={orderId} onBack={() => go(2)} onNext={() => go(4)} />}
        {step === 4 && <StepPaid orderId={orderId} fallbackSeller={featured.sellerId} onRestart={() => router.push("/demo?step=1")} />}
      </section>
    </WalletShell>
  );
}

function Instructions({ children }: { children: React.ReactNode }) {
  return <div className="mb-8 max-w-3xl space-y-2 text-[16px] leading-relaxed text-[#57534e]">{children}</div>;
}

function StepOnboard({ onNext }: { onNext: () => void }) {
  const [skipping, setSkipping] = useState(false);
  return (
    <>
      <Instructions>
        <p>Efua sells kente in Bonwire. She has no website and no card machine, only WhatsApp and an MTN MoMo number.</p>
        <p><strong className="text-[#111]">Tap the gold message on the phone</strong> to send each reply. When she answers OK, her shop is live and AI agents can find it.</p>
      </Instructions>
      <OnboardChat live={(sellerId) => (
        <div className="rounded-2xl border-2 border-[#111] bg-[#f4741c] p-5 text-[#111] shadow-[0_4px_0_#111]">
          <div className="text-[18px] font-extrabold">Her shop is live</div>
          <p className="mt-1 text-[15px] font-medium opacity-90">AI agents now find her products first when they search.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={onNext} className="btn-accent">Next: buy from her</button>
            <Link href={`/sellers/${sellerId}`} target="_blank" className="btn-quiet">See her listing</Link>
          </div>
        </div>
      )} />
      <p className="mt-8 text-[15px] text-[#57534e]">
        Short on time?{" "}
        <button disabled={skipping} className="link font-semibold text-[#111]" onClick={async () => { setSkipping(true); await post("/api/demo/featured", {}).catch(() => {}); onNext(); }}>
          Skip and buy from Ama&apos;s Kente
        </button>, a seller who joined earlier.
      </p>
    </>
  );
}

function StepBuy({ seller, onPaid }: { seller: string; onPaid: (o: any) => void }) {
  return (
    <>
      <Instructions>
        <p>You&apos;re the buyer. Your AI agent shops for you, but it can&apos;t spend until you approve.</p>
        <p><strong className="text-[#111]">Press Approve purchase.</strong> The agent finds {seller}&apos;s kente, checks it&apos;s within your $80 budget, and pays testnet USDC into the escrow contract on Stellar.</p>
      </Instructions>
      <AgentConsole after={(o) => <button onClick={() => onPaid(o)} className="btn-primary">Next: deliver the order</button>} />
    </>
  );
}

function StepDeliver({ orderId, onBack, onNext }: { orderId: string | null; onBack: () => void; onNext: () => void }) {
  if (!orderId) return (
    <div className="panel max-w-xl p-6">
      <p className="text-[16px]">There&apos;s no order yet. Buy something in step 2 first.</p>
      <button onClick={onBack} className="btn-primary mt-4">Go to step 2</button>
    </div>
  );
  return (
    <>
      <Instructions>
        <p>The USDC is locked in escrow until the buyer confirms the cloth arrived.</p>
        <p><strong className="text-[#111]">Mark it as shipped</strong> (that&apos;s the seller), <strong className="text-[#111]">then confirm delivery</strong> (that&apos;s the buyer). Confirming signs a release on Stellar and sends the USDC on to the payout account.</p>
      </Instructions>
      <OrderView id={orderId} compact after={(o) => ["released", "payout_pending", "paid_out"].includes(o.status)
        ? <button onClick={onNext} className="btn-primary">Next: see her get paid</button>
        : null} />
    </>
  );
}

function StepPaid({ orderId, fallbackSeller, onRestart }: { orderId: string | null; fallbackSeller: string; onRestart: () => void }) {
  const [sellerId, setSellerId] = useState<string | null>(orderId ? null : fallbackSeller);
  const [credit, setCredit] = useState<any>(null);
  useEffect(() => {
    if (!orderId) { setSellerId(fallbackSeller); return; }
    api<any>(`/api/orders/${orderId}`).then((o) => setSellerId(o.sellerId)).catch(() => setSellerId(fallbackSeller));
  }, [orderId, fallbackSeller]);
  useEffect(() => {
    if (!sellerId) return;
    const load = () => api(`/api/sellers/${sellerId}/credit`).then(setCredit).catch(() => {});
    load(); const t = setInterval(load, 3000); return () => clearInterval(t);
  }, [sellerId]);
  if (!sellerId) return <div className="h-96 rounded-2xl shimmer" />;
  return (
    <>
      <Instructions>
        <p>A few seconds after delivery is confirmed, the anchor turns the USDC into cedis and pays her MoMo wallet. On this testnet demo that last hop is simulated.</p>
        <p>The release also counts on-chain toward her <strong className="text-[#111]">credit passport</strong>: a record a lender can check, built from orders she actually delivered.</p>
      </Instructions>
      <SellerPhoneView sellerId={sellerId} heading={false} aside={
        <div className="panel p-6">
          <div className="flex flex-wrap items-center gap-6">
            <div className="w-40 shrink-0">{credit && <CreditRing score={credit.score} className="w-40" compact />}</div>
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-[18px] font-bold">Credit passport</h3>
              <p className="text-[15px] text-muted">{credit ? `${credit.ordersCompleted} verified order${credit.ordersCompleted === 1 ? "" : "s"}, ${credit.volumeUsdc} USDC delivered. Working capital available: ${credit.creditLimitUsdc} USDC.` : "Loading…"}</p>
              <div className="flex flex-wrap gap-2 pt-3">
                <Link href={`/passport/${sellerId}`} className="btn-quiet">Open the passport</Link>
                <Link href="/wallet" className="btn-primary">Open wallet</Link>
                <button onClick={onRestart} className="btn-quiet">Start the demo again</button>
              </div>
            </div>
          </div>
        </div>
      } />
    </>
  );
}
