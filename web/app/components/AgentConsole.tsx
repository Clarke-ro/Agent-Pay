"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, post, ghs, short, parseBuyerPrompt } from "../lib/api";
import { Press } from "./Motion";
import { ProductVisual } from "./ProductVisual";

type Hit = { id: string; name: string; priceGhs: number; priceUsdc: string; imageUrl?: string; sellerId: string; sellerName: string; sellerTown: string };
type Step = { label: string; detail?: string; href?: string; state: "wait" | "run" | "done" | "fail" };

const PLAN = ["Search agent-ready sellers", "Check the price against your budget", "Create the order", "Pay USDC into escrow", "Check the escrow on Stellar"];
const DEFAULT_PROMPT = "Find six yards of kente cloth under $80 from a seller in Ghana. It's a gift for my mum in Kumasi.";

/**
 * The buyer's agent. You approve; it searches the catalog, checks the budget,
 * and pays real testnet USDC into the Soroban escrow contract (signed on the server).
 */
export function AgentConsole({ onPaid, after }: { onPaid?: (order: any) => void; after?: (order: any) => ReactNode }) {
  const [products, setProducts] = useState<Hit[]>([]);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [steps, setSteps] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<any>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  useEffect(() => {
    api<Hit[]>("/api/products/search?q=").then(setProducts).catch((e) => setErr(`Couldn't load the catalog: ${e.message}`));
  }, []);

  async function run(productId?: string) {
    setBusy(true); setErr(null); setDone(null);
    setSteps(PLAN.map((label, i) => ({ label, state: i === 0 ? "run" : "wait" })));
    timers.current.forEach(clearTimeout); timers.current = [];
    [700, 1500, 2300, 6500].forEach((t, i) => timers.current.push(setTimeout(() =>
      setSteps((s) => s.map((x, j) => ({ ...x, state: j <= i ? "done" : j === i + 1 ? "run" : x.state }))), t)));
    const { query, maxUsdc: max } = parseBuyerPrompt(prompt);
    try {
      const r = await post("/api/agent/buy", { productId, query, maxUsdc: max, deliverTo: "Mum, Adum, Kumasi" });
      timers.current.forEach(clearTimeout);
      const o = r.order;
      setSteps([
        { label: "Search agent-ready sellers", detail: `${o.seller?.name}, ${o.seller?.town}`, state: "done" },
        { label: "Check the price against your budget", detail: `${o.amountUsdc} USDC${max !== undefined ? `, under $${max}` : ""}`, state: "done" },
        { label: "Create the order", detail: o.id, state: "done" },
        { label: "Pay USDC into escrow", detail: short(r.txHash, 8), href: o.links?.pay, state: "done" },
        { label: "Check the escrow on Stellar", detail: "funds locked", href: o.links?.escrowContract, state: "done" },
      ]);
      setDone(o); onPaid?.(o);
    } catch (e: any) {
      timers.current.forEach(clearTimeout);
      setSteps((s) => s.map((x) => (x.state === "run" ? { ...x, state: "fail" } : x)));
      setErr(e.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr]">
      <section className="overflow-hidden rounded-xl border border-line bg-surface" aria-label="Buyer's agent">
        <div className="flex items-center justify-between bg-forest px-5 py-3 text-bone-on-forest">
          <h3 className="text-[15px] font-semibold">Buyer&apos;s agent</h3>
          <span className="text-[13px] opacity-80">Spends at most 100 USDC per order</span>
        </div>
        <div className="space-y-4 p-5">
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-medium">What should it buy?</span>
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="w-full resize-none rounded-lg border border-line bg-paper p-3 text-[15px] leading-relaxed outline-none focus:border-forest" />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[14px] text-muted">Nothing is paid until you approve.</span>
            <Press onClick={() => run()} disabled={busy} className="btn-primary">{busy ? "Agent is paying…" : "Approve purchase"}</Press>
          </div>

          {steps.length > 0 && (
            <ol className="divide-y divide-line rounded-lg border border-line" aria-live="polite">
              {steps.map((s) => (
                <li key={s.label} className="flex items-center gap-3 px-3.5 py-2.5 text-[14px]">
                  <span className="grid h-4 w-4 shrink-0 place-items-center" aria-hidden>
                    {s.state === "done" && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-2.5 w-2.5 rounded-full bg-accent" />}
                    {s.state === "run" && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-gold-deep" />}
                    {s.state === "wait" && <span className="h-2 w-2 rounded-full bg-line" />}
                    {s.state === "fail" && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
                  </span>
                  <span className={s.state === "wait" ? "text-muted" : ""}>{s.label}</span>
                  {s.detail && (s.href
                    ? <a href={s.href} target="_blank" rel="noreferrer" className="mono link ml-auto truncate text-muted">{s.detail}</a>
                    : <span className="ml-auto truncate text-[13px] text-muted">{s.detail}</span>)}
                </li>
              ))}
            </ol>
          )}

          <AnimatePresence>
            {done && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-accent-soft p-4">
                <div className="text-[14px] text-accent">Paid into escrow</div>
                <div className="text-[22px] font-bold">{done.amountUsdc} USDC <span className="text-[15px] font-normal text-muted">({ghs(done.amountGhs)})</span></div>
                <div className="mt-3">{after?.(done)}</div>
              </motion.div>
            )}
          </AnimatePresence>
          {err && <p role="alert" className="rounded-lg bg-clay/10 p-3 text-[14px] text-clay">{err}</p>}
        </div>
      </section>

      <section aria-label="Catalog the agent searches">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-[15px] font-semibold">What the agent can see</h3>
          <code className="font-mono text-[12px] text-muted">GET /api/products/search</code>
        </div>
        {products.length === 0 && !err && <div className="h-40 rounded-xl shimmer" />}
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {products.slice(0, 4).map((p) => (
            <li key={p.id} className="flex items-center gap-4 p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md"><ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="h-full w-full" /></div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{p.name}</div>
                <div className="truncate text-[13px] text-muted">{p.sellerName}, {p.sellerTown}</div>
                <div className="text-[13px]">{ghs(p.priceGhs)} <span className="text-muted">/ {p.priceUsdc} USDC</span></div>
              </div>
              <Press onClick={() => run(p.id)} disabled={busy} className="btn-quiet !px-3 !py-1.5 text-[14px]">Buy this</Press>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
