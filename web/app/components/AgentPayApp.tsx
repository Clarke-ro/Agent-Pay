"use client";
import Link from "next/link";
import { useState } from "react";
import { ghs, post, short } from "../lib/api";
import { useFeatured } from "../lib/useFeatured";
import { usePoll } from "../lib/usePoll";
import { AgentChatbot } from "./AgentChatbot";
import { CreditRing } from "./CreditRing";
import { CountUp } from "./Motion";
import { OrderView } from "./OrderView";
import { ProductVisual } from "./ProductVisual";
import { BackIcon, BagIcon, ChatIcon, HomeIcon, SparkleIcon, TrophyIcon } from "./WalletIcons";
import { type AppView, WalletHome } from "./WalletHome";
import { WhatsAppView } from "./WhatsAppView";

const DEMO_STEPS = [
  { n: 1, short: "Onboard" },
  { n: 2, short: "Buy" },
  { n: 3, short: "Deliver" },
  { n: 4, short: "Paid" },
] as const;

export function AgentPayApp({
  initialView = "home",
  initialRole = "seller",
  initialWaTab = "onboard",
  initialDemoStep = 1,
  initialSellerId,
  initialOrderId,
}: {
  initialView?: AppView;
  initialRole?: "seller" | "buyer";
  initialWaTab?: "onboard" | "alerts";
  initialDemoStep?: number;
  initialSellerId?: string;
  initialOrderId?: string | null;
}) {
  const featured = useFeatured();
  const [selectedSeller, setSelectedSeller] = useState<string | null>(initialSellerId ?? null);
  const sellerId = selectedSeller ?? featured.sellerId;

  const [view, setView] = useState<AppView>(initialView);
  const [role, setRole] = useState<"seller" | "buyer">(initialRole);
  const [waTab, setWaTab] = useState<"onboard" | "alerts">(initialWaTab);
  const [demoStep, setDemoStep] = useState<number>(Math.min(4, Math.max(1, initialDemoStep || 1)));
  const [orderId, setOrderId] = useState<string | null>(initialOrderId ?? null);
  const [skipping, setSkipping] = useState(false);

  const { data: sellers } = usePoll<any[]>("/api/sellers", 15000);
  const { data: health } = usePoll<any>("/api/health", 10000);
  const { data: orders } = usePoll<any[]>(`/api/sellers/${sellerId}/orders`, 2500);
  const { data: credit } = usePoll<any>(`/api/sellers/${sellerId}/credit`, 4000);
  const { data: messages } = usePoll<any[]>(`/api/sellers/${sellerId}/messages`, 4000);
  const { data: catalog } = usePoll<any>(view === "catalog" ? `/api/sellers/${sellerId}/catalog` : null, 8000);

  const activeSeller = sellers?.find((s) => s.id === sellerId) ?? { id: sellerId, name: featured.name, town: featured.town };

  function navigate(next: AppView, opts?: { waTab?: "onboard" | "alerts"; step?: number; orderId?: string; sellerId?: string }) {
    if (opts?.waTab) setWaTab(opts.waTab);
    if (opts?.step) setDemoStep(opts.step);
    if (opts?.orderId) setOrderId(opts.orderId);
    if (opts?.sellerId) setSelectedSeller(opts.sellerId);
    if (next === "shop" || next === "order") setRole("buyer");
    if (next === "whatsapp" || next === "catalog" || next === "credit") setRole("seller");
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openOrder(id: string) {
    setOrderId(id);
    setView("order");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const viewTitle: Record<AppView, string> = {
    home: "Wallet",
    shop: "AI Agent Shop",
    demo: "Guided 4-Step Demo",
    whatsapp: waTab === "alerts" ? "WhatsApp & MoMo" : "WhatsApp Onboard",
    catalog: "Store Catalog",
    credit: "Credit Passport",
    order: "Order Escrow",
  };

  return (
    <div data-landing className="wallet-theme min-h-[calc(100vh-3.5rem)] bg-[#f5f4f0] pb-28 text-[#111111]">
      <div className="mx-auto max-w-[460px] px-4 pt-4">
        {/* Compact Mobile-First Top Bar */}
        <header className="mb-4 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {view !== "home" ? (
              <button
                type="button"
                onClick={() => navigate("home")}
                aria-label="Back to wallet"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-[#111] bg-white shadow-[0_2px_0_#111] transition active:translate-y-0.5"
              >
                <BackIcon />
              </button>
            ) : null}
            <div className="min-w-0">
              <h1 className="truncate text-[20px] font-extrabold leading-tight tracking-tight">{viewTitle[view]}</h1>
              {view === "home" && sellers && sellers.length > 1 && (
                <select
                  aria-label="Switch seller"
                  value={sellerId}
                  onChange={(e) => setSelectedSeller(e.target.value)}
                  className="mt-0.5 max-w-[170px] truncate bg-transparent text-[11.5px] font-bold text-[#57534e] underline underline-offset-2 outline-none"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.town})</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Seller / Buyer Agent Switcher */}
          <div className="inline-flex shrink-0 rounded-full border-2 border-[#111] bg-white p-0.5 shadow-[0_2px_0_#111]" role="group" aria-label="Switch role">
            <button
              type="button"
              onClick={() => { setRole("seller"); if (view === "shop") setView("home"); }}
              aria-pressed={role === "seller"}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${role === "seller" ? "bg-[#f4741c] text-[#111]" : "text-[#57534e]"}`}
            >
              Seller
            </button>
            <button
              type="button"
              onClick={() => { setRole("buyer"); if (["whatsapp", "catalog", "credit"].includes(view)) setView("home"); }}
              aria-pressed={role === "buyer"}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${role === "buyer" ? "bg-[#f4741c] text-[#111]" : "text-[#57534e]"}`}
            >
              Agent
            </button>
          </div>
        </header>

        {/* Active View */}
        {view === "home" && (
          <WalletHome
            mode={role}
            sellerId={sellerId}
            sellerName={activeSeller.name}
            sellerTown={activeSeller.town}
            health={health}
            orders={orders}
            credit={credit}
            messages={messages}
            onNavigate={navigate}
            onOpenOrder={openOrder}
          />
        )}

        {view === "shop" && (
          <AgentChatbot
            onOrderCreated={(o) => setOrderId(o.id)}
            onOpenOrder={openOrder}
          />
        )}

        {view === "whatsapp" && (
          <WhatsAppView
            sellerId={sellerId}
            initialTab={waTab}
            onLive={(sid) => setSelectedSeller(sid)}
            onOpenStore={(sid) => navigate("catalog", { sellerId: sid })}
            onOpenShop={() => navigate("shop")}
          />
        )}

        {view === "demo" && (
          <div className="space-y-4">
            <div className="panel overflow-hidden">
              <ol className="grid grid-cols-4 divide-x divide-line">
                {DEMO_STEPS.map((s) => {
                  const state = s.n < demoStep ? "done" : s.n === demoStep ? "now" : "next";
                  return (
                    <li key={s.n}>
                      <button
                        type="button"
                        onClick={() => setDemoStep(s.n)}
                        className={`flex w-full flex-col items-center gap-1 border-b-[3px] px-1 py-2.5 text-center ${
                          state === "now" ? "border-[#f4741c] bg-[#ffedd5]/60" : "border-transparent"
                        }`}
                      >
                        <span className={`grid h-6 w-6 place-items-center rounded-full border-2 border-[#111] text-[11px] font-extrabold ${
                          state === "done" ? "bg-[#2dd4bf]" : state === "now" ? "bg-[#f4741c]" : "bg-[#f5f4f0] text-[#57534e]"
                        }`}>
                          {state === "done" ? "✓" : s.n}
                        </span>
                        <span className={`text-[11px] ${state === "now" ? "font-extrabold" : "font-semibold text-[#57534e]"}`}>{s.short}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {demoStep === 1 && (
              <div className="space-y-3">
                <div className="rounded-2xl border-2 border-[#111] bg-white p-3.5 text-[13px] shadow-[0_3px_0_#111]">
                  <div className="font-extrabold">Step 1 · Onboard a seller on WhatsApp</div>
                  <p className="mt-1 text-[#57534e]">Tap the orange demo prompt (or type and press Send) until she replies OK.</p>
                </div>
                <WhatsAppView
                  sellerId={sellerId}
                  initialTab="onboard"
                  onLive={(sid) => { setSelectedSeller(sid); }}
                  onOpenStore={(sid) => navigate("catalog", { sellerId: sid })}
                  onOpenShop={() => setDemoStep(2)}
                />
                <div className="flex items-center justify-between text-[12.5px] text-[#57534e]">
                  <button
                    type="button"
                    disabled={skipping}
                    onClick={async () => {
                      setSkipping(true);
                      await post("/api/demo/featured", {}).catch(() => {});
                      setSelectedSeller("sel_amaskente");
                      setSkipping(false);
                      setDemoStep(2);
                    }}
                    className="font-semibold underline underline-offset-4 hover:text-[#111]"
                  >
                    Skip &amp; use Ama&apos;s Kente
                  </button>
                  <button type="button" onClick={() => setDemoStep(2)} className="btn-primary !px-3.5 !py-1.5 !text-[12.5px]">
                    Next: AI Buy →
                  </button>
                </div>
              </div>
            )}

            {demoStep === 2 && (
              <div className="space-y-3">
                <div className="rounded-2xl border-2 border-[#111] bg-white p-3.5 text-[13px] shadow-[0_3px_0_#111]">
                  <div className="font-extrabold">Step 2 · AI Agent Shopping Chatbot</div>
                  <p className="mt-1 text-[#57534e]">Ask the agent for {activeSeller.name}&apos;s kente and tap Buy to lock USDC into escrow.</p>
                </div>
                <AgentChatbot
                  onOrderCreated={(o) => setOrderId(o.id)}
                  onOpenOrder={(id) => { setOrderId(id); setDemoStep(3); }}
                />
              </div>
            )}

            {demoStep === 3 && (
              orderId ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border-2 border-[#111] bg-white p-3.5 text-[13px] shadow-[0_3px_0_#111]">
                    <div className="font-extrabold">Step 3 · Ship &amp; Confirm Delivery</div>
                    <p className="mt-1 text-[#57534e]">Mark as shipped, then confirm delivery to release USDC from Soroban escrow.</p>
                  </div>
                  <OrderView
                    id={orderId}
                    compact
                    after={(o) => ["released", "payout_pending", "paid_out"].includes(o.status) ? (
                      <button type="button" onClick={() => setDemoStep(4)} className="btn-primary w-full">
                        Next: See MoMo Payout &amp; Credit →
                      </button>
                    ) : null}
                  />
                </div>
              ) : (
                <div className="panel p-5 text-center">
                  <p className="text-[14px] font-semibold">No order yet — complete Step 2 first.</p>
                  <button type="button" onClick={() => setDemoStep(2)} className="btn-primary mt-3">Go to Step 2</button>
                </div>
              )
            )}

            {demoStep === 4 && (
              <div className="space-y-3">
                <div className="rounded-2xl border-2 border-[#111] bg-white p-3.5 text-[13px] shadow-[0_3px_0_#111]">
                  <div className="font-extrabold">Step 4 · MoMo Payout &amp; Credit Passport</div>
                  <p className="mt-1 text-[#57534e]">MoMo payout lands in cedis and on-chain verified orders update the credit score.</p>
                </div>
                <WhatsAppView sellerId={sellerId} initialTab="alerts" />
                <div className="panel p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-28 shrink-0">{credit && <CreditRing score={credit.score} className="w-28" compact />}</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-extrabold">Credit Passport</div>
                      <p className="mt-0.5 text-[12.5px] text-[#57534e]">
                        {credit ? `${credit.ordersCompleted} verified orders · ${credit.volumeUsdc} USDC · ${credit.creditLimitUsdc} USDC limit` : "Loading…"}
                      </p>
                      <div className="mt-2.5 flex gap-2">
                        <button type="button" onClick={() => navigate("credit")} className="btn-quiet !px-3 !py-1 !text-[12px]">Passport</button>
                        <button type="button" onClick={() => setDemoStep(1)} className="btn-primary !px-3 !py-1 !text-[12px]">Restart</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {view === "catalog" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#111] bg-white p-4 shadow-[0_4px_0_#111]">
              <div>
                <div className="text-[16px] font-extrabold">{catalog?.seller?.name ?? activeSeller.name}</div>
                <div className="text-[12.5px] text-[#57534e]">{catalog?.seller?.town ?? activeSeller.town}, Ghana · MTN MoMo</div>
              </div>
              <button
                type="button"
                onClick={() => navigate("whatsapp", { waTab: "onboard" })}
                className="rounded-full border-2 border-[#111] bg-[#d8b4fe] px-3 py-1.5 text-[12px] font-bold"
              >
                + WhatsApp Onboard
              </button>
            </div>
            {!catalog ? (
              <div className="h-44 rounded-2xl shimmer" />
            ) : (
              <div className="space-y-3">
                {catalog.products.map((p: any) => (
                  <div key={p.id} className="panel overflow-hidden">
                    <div className="border-b-2 border-[#111]">
                      <ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="aspect-[16/9] w-full" />
                    </div>
                    <div className="flex items-center justify-between gap-3 p-4">
                      <div>
                        <div className="text-[15px] font-extrabold">{p.name}</div>
                        <div className="text-[13px] font-semibold text-[#57534e]">{ghs(p.priceGhs)} · {p.priceUsdc} USDC</div>
                      </div>
                      <button type="button" onClick={() => navigate("shop")} className="btn-primary !px-3.5 !py-1.5 !text-[12.5px]">
                        AI Buy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === "credit" && (
          !credit ? (
            <div className="h-64 rounded-2xl shimmer" />
          ) : (
            <div className="space-y-4">
              <div className="panel p-6">
                <CreditRing score={credit.score} className="w-52" />
                <div className="mt-6 grid grid-cols-3 divide-x divide-line border-t border-line pt-4 text-center">
                  <div><div className="text-[20px] font-extrabold"><CountUp value={credit.ordersCompleted} /></div><div className="text-[11.5px] text-[#57534e]">orders</div></div>
                  <div><div className="text-[20px] font-extrabold"><CountUp value={Number(credit.volumeUsdc)} decimals={2} /></div><div className="text-[11.5px] text-[#57534e]">USDC vol</div></div>
                  <div><div className="text-[20px] font-extrabold text-[#0f766e]"><CountUp value={credit.creditLimitUsdc} /></div><div className="text-[11.5px] text-[#57534e]">USDC limit</div></div>
                </div>
                <p className="mt-4 text-center text-[11.5px] text-[#57534e]">
                  Source: {String(credit.source).startsWith("soroban") ? "Escrow contract seller_stats" : "Order records"}
                  {credit.contractId && <> · <a className="link" target="_blank" rel="noreferrer" href={`https://stellar.expert/explorer/testnet/contract/${credit.contractId}`}>{short(credit.contractId, 5)}</a></>}
                </p>
              </div>

              <div className="panel p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-[15px] font-extrabold">Verified Orders</h2>
                  <button type="button" onClick={() => navigate("whatsapp", { waTab: "alerts" })} className="text-[12px] font-bold text-[#0f766e] underline">
                    WhatsApp &amp; MoMo
                  </button>
                </div>
                {credit.history.length === 0 ? (
                  <p className="text-[13px] text-[#57534e]">No verified releases yet. Complete delivery on an order to grow the score.</p>
                ) : (
                  <div className="space-y-2">
                    {[...credit.history].reverse().map((h: any, i: number, arr: any[]) => {
                      const prev = arr[i + 1]?.score ?? 300;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => openOrder(h.orderId)}
                          className="flex w-full items-center gap-3 rounded-xl border-2 border-[#111]/15 bg-[#f5f4f0] p-3 text-left hover:border-[#111]"
                        >
                          <div className="text-[20px] font-extrabold tabular-nums">{h.score}</div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-bold">{h.orderId}</div>
                            <div className="mono truncate text-[11px] text-[#57534e]">{short(h.attestation, 10)}</div>
                          </div>
                          <span className="rounded-full border border-[#111] bg-[#2dd4bf] px-2 py-0.5 text-[11.5px] font-extrabold">
                            +{Math.max(0, h.score - prev)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {view === "order" && (
          orderId ? (
            <OrderView id={orderId} compact />
          ) : (
            <div className="panel p-5 text-center">
              <p className="text-[14px] font-semibold">Select a transaction from the Wallet to inspect escrow.</p>
              <button type="button" onClick={() => navigate("home")} className="btn-primary mt-3">Back to Wallet</button>
            </div>
          )
        )}

        <div className="mt-6 text-center text-[11.5px] text-[#57534e]">
          <Link href="/" className="underline underline-offset-4 hover:text-[#111]">← Back to marketing overview</Link>
        </div>
      </div>

      {/* Pinned Mobile-First Floating Bottom Bar */}
      <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex max-w-[460px] items-center gap-2.5 px-4">
        <nav aria-label="App navigation" className="flex flex-1 items-center justify-between rounded-full border-2 border-[#111] bg-white p-1.5 shadow-[0_4px_0_#111]">
          <button
            type="button"
            onClick={() => navigate("home")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[12.5px] font-extrabold transition ${
              view === "home" ? "border-2 border-[#111] bg-[#f4741c] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <HomeIcon />
            {view === "home" && <span>Wallet</span>}
          </button>
          <button
            type="button"
            onClick={() => navigate("whatsapp", { waTab: "onboard" })}
            aria-label="WhatsApp"
            title="WhatsApp"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              view === "whatsapp" ? "border-2 border-[#111] bg-[#d9fdd3] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <ChatIcon />
          </button>
          <button
            type="button"
            onClick={() => navigate("catalog")}
            aria-label="Store Catalog"
            title="Catalog"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              view === "catalog" ? "border-2 border-[#111] bg-[#5eead4] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <BagIcon />
          </button>
          <button
            type="button"
            onClick={() => navigate("credit")}
            aria-label="Credit Passport"
            title="Credit Passport"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              view === "credit" ? "border-2 border-[#111] bg-[#d8b4fe] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            <TrophyIcon />
          </button>
          <button
            type="button"
            onClick={() => navigate("demo")}
            aria-label="Guided 4-Step Demo"
            title="4-Step Demo"
            className={`rounded-full px-2.5 py-1.5 text-[11.5px] font-extrabold transition ${
              view === "demo" ? "border-2 border-[#111] bg-[#ffcb05] text-[#111]" : "text-[#111]/75 hover:bg-[#f5f4f0]"
            }`}
          >
            Demo
          </button>
        </nav>

        <button
          type="button"
          onClick={() => navigate("shop")}
          aria-label="AI Agent Shop"
          title="AI Agent Shop"
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-[#111] text-[#111] shadow-[0_4px_0_#111] transition active:translate-y-0.5 ${
            view === "shop" ? "bg-[#2dd4bf]" : "bg-gradient-to-br from-[#ff9843] to-[#f46812]"
          }`}
        >
          <SparkleIcon />
        </button>
      </div>
    </div>
  );
}
