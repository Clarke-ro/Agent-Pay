"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { api, post, ghs, short, DEMO_SELLER, EASE } from "./lib/api";
import { CountUp, Item, Press, Stagger } from "./components/Motion";
import { ProductVisual } from "./components/ProductVisual";
import { HeroPhone } from "./components/HeroPhone";

type Hit = { id: string; name: string; description: string; priceGhs: number; priceUsdc: string; imageUrl?: string; sellerId: string; sellerName: string; sellerTown: string };
type Step = { label: string; detail?: string; href?: string; state: "wait" | "run" | "done" | "fail" };

const PLAN = ["Search agent-ready sellers", "Check price against your budget", "Create order with the seller", "Sign USDC payment into escrow", "Verify escrow on Stellar"];

export default function Home() {
  const router = useRouter();
  const [products, setProducts] = useState<Hit[]>([]);
  const [credit, setCredit] = useState<any>(null);
  const [prompt, setPrompt] = useState("Find six yards of kente cloth under $80 from a seller in Ghana. It's a gift for my mum in Kumasi.");
  const [steps, setSteps] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<any>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    api<Hit[]>("/api/products/search?q=").then(setProducts).catch((e) => setErr(`Server not reachable: ${e.message}`));
    api(`/api/sellers/${DEMO_SELLER}/credit`).then(setCredit).catch(() => {});
  }, []);

  async function run(productId?: string) {
    setBusy(true); setErr(null); setDone(null);
    setSteps(PLAN.map((label, i) => ({ label, state: i === 0 ? "run" : "wait" })));
    // Advance the visible plan while the real on-chain call runs; reconcile with the actual result after.
    [700, 1500, 2300, 6500].forEach((t, i) => timers.current.push(setTimeout(() =>
      setSteps((s) => s.map((x, j) => ({ ...x, state: j <= i ? "done" : j === i + 1 ? "run" : x.state }))), t)));
    const max = Number(prompt.match(/\$\s?(\d+)/)?.[1] ?? 0) || undefined;
    try {
      const r = await post("/api/agent/buy", { productId, query: /kente/i.test(prompt) ? "kente" : prompt.split(/\s+/).find((w) => w.length > 4), maxUsdc: max, deliverTo: "Mum, Adum, Kumasi" });
      timers.current.forEach(clearTimeout);
      const o = r.order;
      setSteps([
        { label: "Search agent-ready sellers", detail: `${o.seller?.name}, ${o.seller?.town}`, state: "done" },
        { label: "Check price against your budget", detail: `${o.amountUsdc} USDC${max ? ` within $${max}` : ""}`, state: "done" },
        { label: "Create order with the seller", detail: o.id, state: "done" },
        { label: "Sign USDC payment into escrow", detail: short(r.txHash, 8), href: o.links?.pay, state: "done" },
        { label: "Verify escrow on Stellar", detail: "funds locked in contract", href: o.links?.escrowContract, state: "done" },
      ]);
      setDone(o);
    } catch (e: any) {
      timers.current.forEach(clearTimeout);
      setSteps((s) => s.map((x) => (x.state === "run" ? { ...x, state: "fail" } : x)));
      setErr(e.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-28">
      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_minmax(0,420px)] lg:gap-16">
        <Stagger className="space-y-7" gap={0.09}>
          <Item><div className="eyebrow">Stellar Buildathon 2026 · Accra</div></Item>
          <Item>
            <h1 className="display text-[56px] leading-[0.98] sm:text-[76px]">
              Every WhatsApp seller, <em className="text-accent">payable</em> by AI agents.
            </h1>
          </Item>
          <Item><p className="max-w-[34rem] text-[17px] leading-relaxed text-muted">A seller sends photos and prices on WhatsApp. Any shopping agent can find her and pay in USDC into escrow on Stellar. She is paid in cedis on mobile money, and every delivered order builds a credit record that lenders can verify on-chain.</p></Item>
          <Item>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/onboard" className="btn-primary">Onboard a seller</Link>
              <Link href={`/passport/${DEMO_SELLER}`} className="btn-quiet">Credit passport{credit ? <span className="tabular-nums text-muted">· {credit.score}</span> : null}</Link>
            </div>
          </Item>
          <Item>
            <p className="max-w-sm text-[13px] leading-relaxed text-muted">Watch a sale play out on the seller&apos;s phone: an AI agent orders, the payment sits in escrow, she ships, the buyer confirms, and cedis arrive on MoMo.</p>
          </Item>
        </Stagger>

        <HeroPhone />
      </section>

      {/* Live buyer agent — same loop, for real, on Stellar testnet */}
      <section className="grid items-start gap-8 lg:grid-cols-[1fr_1.15fr]">
        <div className="space-y-3 lg:pt-6">
          <div className="eyebrow">Try it</div>
          <h2 className="display text-[40px] leading-[1.02] sm:text-[48px]">Approve a purchase. The agent pays into escrow.</h2>
          <p className="max-w-md text-[15px] leading-relaxed text-muted">This is not a mock of the payment. The agent signs real testnet USDC into the Soroban escrow contract. You can open the transaction on stellar.expert afterwards.</p>
        </div>
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE }}
          className="panel relative overflow-hidden shadow-[0_30px_60px_-30px_rgba(0,0,0,.25)]">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <span className="text-[13px] font-medium">Buyer&apos;s agent</span>
            <span className="text-[11px] text-muted">Guardrail · 100 USDC max</span>
          </div>
          <div className="space-y-4 p-5">
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3}
              className="w-full resize-none rounded-xl border border-line bg-paper p-3.5 text-[14px] leading-relaxed outline-none transition focus:border-ink/30 focus:bg-white" />
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] text-muted">You approve. The agent pays.</span>
              <Press onClick={() => run()} disabled={busy} className="btn-accent">{busy ? "Agent working" : "Approve purchase"}</Press>
            </div>
            <AnimatePresence>
              {steps.length > 0 && (
                <motion.ol initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="space-y-0 rounded-xl border border-line bg-paper p-1.5">
                    {steps.map((s, i) => (
                      <motion.li key={s.label} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-[13px]">
                        <span className="relative grid h-4 w-4 shrink-0 place-items-center">
                          {s.state === "done" && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-2.5 w-2.5 rounded-full bg-accent" />}
                          {s.state === "run" && <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-ink/15 border-t-ink" />}
                          {s.state === "wait" && <span className="h-2 w-2 rounded-full bg-line" />}
                          {s.state === "fail" && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
                        </span>
                        <span className={s.state === "wait" ? "text-muted" : ""}>{s.label}</span>
                        {s.detail && (s.href
                          ? <a href={s.href} target="_blank" rel="noreferrer" className="mono link ml-auto truncate text-muted">{s.detail}</a>
                          : <span className="mono ml-auto truncate text-muted">{s.detail}</span>)}
                      </motion.li>
                    ))}
                  </div>
                </motion.ol>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {done && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between gap-3 rounded-xl bg-ink p-4 text-white">
                  <div>
                    <div className="text-[13px] text-white/60">Paid into escrow</div>
                    <div className="text-xl font-semibold tabular-nums">{done.amountUsdc} USDC <span className="text-sm font-normal text-white/50">{ghs(done.amountGhs)}</span></div>
                  </div>
                  <Press onClick={() => router.push(`/orders/${done.id}`)} className="btn bg-white text-ink hover:bg-white/90">Track order</Press>
                </motion.div>
              )}
            </AnimatePresence>
            {err && <p className="rounded-lg bg-[#fbeae6] p-3 text-[13px] text-clay">{err}</p>}
          </div>
        </motion.div>
      </section>

      {/* How it works */}
      <section className="space-y-10">
        <div className="max-w-2xl space-y-3">
          <div className="eyebrow">How it works</div>
          <h2 className="display text-[44px] leading-[1.02]">From a WhatsApp chat to a verified sale, in one loop.</h2>
        </div>
        <Stagger className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["01", "Onboard on WhatsApp", "Photos and prices become a catalog any AI agent can read. No website, card machine or bank account."],
            ["02", "Agent pays in USDC", "The buyer approves; their agent pays straight into a Soroban escrow contract on Stellar."],
            ["03", "Delivery releases funds", "The buyer confirms delivery and the contract releases USDC. Refunds and timeouts are built in."],
            ["04", "Cedis out, credit up", "The seller gets mobile money in cedis, and the release is counted in her on-chain credit record."],
          ].map(([n, t, d]) => (
            <Item key={n} className="group bg-white p-6 transition-colors duration-300 hover:bg-paper">
              <div className="display text-[40px] leading-none text-ink/25 transition-colors duration-300 group-hover:text-accent">{n}</div>
              <div className="mt-8 text-[15px] font-semibold">{t}</div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{d}</p>
            </Item>
          ))}
        </Stagger>
      </section>

      {/* Catalog */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-3">
            <div className="eyebrow">Agent-readable catalog</div>
            <h2 className="display text-[44px] leading-[1.02]">What the agent sees.</h2>
          </div>
          <code className="rounded-full border border-line bg-white px-3 py-1.5 font-mono text-[12px] text-muted">GET /api/products/search</code>
        </div>
        {products.length > 0 && <Stagger key={products.length} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Item key={p.id}>
              <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}
                className="panel group flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,.25)]">
                <div className="overflow-hidden"><ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="aspect-[5/4] w-full" imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]" /></div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="text-[12px] text-muted">{p.sellerName} · {p.sellerTown}</div>
                  <div className="mt-1 text-[16px] font-semibold">{p.name}</div>
                  <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">{p.description}</p>
                  <div className="mt-auto flex items-end justify-between pt-5">
                    <div>
                      <div className="text-[18px] font-semibold tabular-nums">{ghs(p.priceGhs)}</div>
                      <div className="text-[12px] tabular-nums text-muted">{p.priceUsdc} USDC</div>
                    </div>
                    <Press onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); run(p.id); }} disabled={busy} className="btn-quiet">Buy with agent</Press>
                  </div>
                </div>
              </motion.div>
            </Item>
          ))}
        </Stagger>}
        {!products.length && !err && <div className="h-40 rounded-2xl bg-soft shimmer" />}
      </section>

      {/* Proof band */}
      {credit && (
        <section className="overflow-hidden rounded-3xl bg-ink p-10 text-white sm:p-14">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div className="space-y-4">
              <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/50">Why it matters</div>
              <h2 className="display text-[44px] leading-[1.02]">Sales become a credit record a lender can check on Stellar.</h2>
              <Link href={`/passport/${DEMO_SELLER}`} className="inline-block text-[14px] text-white/70 underline decoration-white/30 underline-offset-4 transition hover:text-white">Open Ama&apos;s credit passport</Link>
            </div>
            <div className="grid grid-cols-3 gap-6 border-t border-white/10 pt-8 lg:border-0 lg:pt-0">
              {[["Score", credit.score, 0], ["Verified orders", credit.ordersCompleted, 0], ["USDC volume", Number(credit.volumeUsdc), 2]].map(([k, v, d]) => (
                <div key={k as string}>
                  <div className="text-[34px] font-semibold tabular-nums leading-none"><CountUp value={v as number} decimals={d as number} /></div>
                  <div className="mt-2 text-[12px] text-white/50">{k}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
