"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { api, post, ghs, short, EASE, parseBuyerPrompt } from "./lib/api";
import { useFeatured } from "./lib/useFeatured";
import { CountUp, Fit, Item, Press, Stagger } from "./components/Motion";
import { ProductVisual } from "./components/ProductVisual";
import { HeroAgent } from "./components/HeroAgent";
import { WordReveal } from "./components/Scroll";

type Hit = { id: string; name: string; description: string; priceGhs: number; priceUsdc: string; imageUrl?: string; sellerId: string; sellerName: string; sellerTown: string };
type Step = { label: string; detail?: string; href?: string; state: "wait" | "run" | "done" | "fail" };

const PLAN = ["Search AgentPay businesses", "Check price against your budget", "Create order with the seller", "Sign USDC payment into escrow", "Verify escrow on Stellar"];
const X = "https://stellar.expert/explorer/testnet";
const FALLBACK_CONTRACT = "CDGQS4GL66HJEN47USL6B77NRYNUXGK3JWGTOXRHOIH45SGI3MJLJWJD";
const PROOF = [
  { k: "Escrow funded", sub: "76.00 USDC, buyer to contract", h: "e400ed42a783c4f24cb2d2f472bd828a235da218ad842ed8d24abd2663594d1c" },
  { k: "Escrow released", sub: "76.00 USDC, contract to payout", h: "d72680c5642e974aaec3c2b7161f63f8ba2b638bbb63f1dd52fc9a195032ff37" },
];

function Section({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`relative mx-auto max-w-[1080px] px-5 ${className}`}>{children}</section>;
}
function Heading({ eyebrow, title, sub, center }: { eyebrow: string; title: React.ReactNode; sub?: string; center?: boolean }) {
  return (
    <Stagger className={`space-y-4 ${center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}`}>
      <Item><div className="eyebrow">{eyebrow}</div></Item>
      <Item><h2 className="headline text-[40px] sm:text-[60px]">{title}</h2></Item>
      {sub && <Item><p className="text-[17px] leading-relaxed text-muted">{sub}</p></Item>}
    </Stagger>
  );
}

/* ---------- How it works: sticky, scroll-driven ---------- */
const STORY = [
  { n: "01", t: "A business lists once", d: "Paste a website link, share a catalogue or menu, or send photos and prices on WhatsApp. AgentPay turns whatever the business already has into a live catalog every AI agent can read. The owner reviews, then goes live." },
  { n: "02", t: "An agent plans, the buyer approves, it pays", d: "The buyer gives a goal and a budget. The agent plans only from what AgentPay businesses have in stock, the buyer approves once, and payment goes into a Soroban escrow contract on Stellar. We never hold the money." },
  { n: "03", t: "Delivery releases the funds", d: "The business delivers and the buyer confirms. The contract releases the payment. Refunds and timeouts are built into the contract." },
  { n: "04", t: "Paid in cedis, with a track record", d: "The business is paid in cedis to mobile money and never touches crypto. Every delivered order is recorded on-chain, building a track record agents and lenders can check." },
];
function StoryVisual({ i }: { i: number }) {
  const rows: Record<number, React.ReactNode> = {
    0: (
      <div className="space-y-2.5 text-[13px]">
        {[["out", "osufreshmart.com"], ["in", "Found 142 products with prices. Review them before you go live?"], ["out", "Photo · our price list"], ["in", "Added 18 more items from the photo."], ["out", "Rice 5kg sold out today"], ["in", "Marked as sold out. Agents will see it now."]].map(([d, t], k) => (
          <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.08 }} className={`flex ${d === "out" ? "justify-end" : ""}`}>
            <div className={`max-w-[80%] rounded-[16px] px-3 py-2 ${d === "out" ? "bg-wa-out text-[#111b21]" : "bg-soft"}`}>{t}</div>
          </motion.div>
        ))}
      </div>
    ),
    1: (
      <div className="space-y-2 font-mono text-[12px] leading-relaxed">
        {[["plan", '"restock household", ≤ GH₵800', "3 shops"], ["search_products", "in stock, near the buyer", "11 items"], ["approve", "buyer, once", "GH₵ 694"], ["pay_order", "buyer → escrow contract", "signed"]].map(([a, b, c], k) => (
          <motion.div key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.12 }} className="flex items-center gap-3 rounded-[12px] bg-soft px-3 py-2.5">
            <span className="text-accent-ink">{a}</span><span className="truncate text-muted">{b}</span><span className="ml-auto text-ink">{c}</span>
          </motion.div>
        ))}
      </div>
    ),
    2: (
      <div className="space-y-4">
        {["Paid into escrow", "Accepted by the business", "Delivered and confirmed", "Funds released"].map((t, k) => (
          <motion.div key={t} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.12 }} className="flex items-center gap-4">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1 + k * 0.12, type: "spring" }} className="h-3 w-3 rounded-full bg-accent" />
            <span className="text-[15px]">{t}</span>
          </motion.div>
        ))}
      </div>
    ),
    3: (
      <div className="space-y-4">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[16px] bg-surface p-3 text-[13px] text-[#111b21] shadow-[var(--shadow-card)]">
          <div className="mb-1 flex items-center gap-2 text-[11px] text-[#54656f]"><span className="rounded bg-momo px-1.5 py-0.5 text-[9px] font-semibold text-black">MoMo</span>now</div>
          You have received GH₵ 950 from AGENTPAY.
        </motion.div>
        <div className="flex items-end justify-between rounded-[16px] bg-soft p-4">
          <div><div className="text-[12px] text-muted">Track record</div><div className="num text-[40px] font-semibold leading-none">605</div></div>
          <div className="rounded-full bg-accent-soft px-2.5 py-1 text-[13px] font-medium text-accent-ink">+65</div>
        </div>
      </div>
    ),
  };
  return <AnimatePresence mode="wait"><motion.div key={i} initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -10, filter: "blur(6px)" }} transition={{ duration: 0.45 }}>{rows[i]}</motion.div></AnimatePresence>;
}
function StoryStep({ s, i, active, setActive }: { s: (typeof STORY)[number]; i: number; active: number; setActive: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-45% 0px -45% 0px" });
  useEffect(() => { if (inView) setActive(i); }, [inView, i, setActive]);
  return (
    <div ref={ref} className="flex min-h-[48vh] items-center">
      <div className={`transition-opacity duration-500 ${active === i ? "opacity-100" : "opacity-30"}`}>
        <div className="num display text-[40px] leading-none text-accent-ink">{s.n}</div>
        <h3 className="title-1 mt-5 sm:text-[34px]">{s.t}</h3>
        <p className="mt-3 max-w-md text-[16px] leading-relaxed text-muted">{s.d}</p>
      </div>
    </div>
  );
}
function Story() {
  const [active, setActive] = useState(0);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr]">
      <div>{STORY.map((s, i) => <StoryStep key={s.n} s={s} i={i} active={active} setActive={setActive} />)}</div>
      <div className="relative hidden lg:block">
        <div className="sticky top-[22vh]">
          <div className="panel overflow-hidden">
            <div className="flex items-center border-b border-line px-5 py-3">
              <span className="text-[12px] font-medium text-muted">Step {STORY[active].n} of 04</span>
            </div>
            <div className="min-h-[300px] p-6"><StoryVisual i={active} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [products, setProducts] = useState<Hit[]>([]);
  const [credit, setCredit] = useState<any>(null);
  const [sellerCount, setSellerCount] = useState(0);
  const [prompt, setPrompt] = useState("Find six yards of kente cloth under $80 from a seller in Ghana. It's a gift for my mum in Kumasi.");
  const [steps, setSteps] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<any>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const featured = useFeatured();
  const SELLER = featured.sellerId;
  const [CONTRACT, setContract] = useState(FALLBACK_CONTRACT);
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  useEffect(() => { api<any>("/api/health").then((h) => { const id = String(h?.escrowContract ?? "").split("/").pop(); if (id && id.startsWith("C")) setContract(id); }).catch(() => {}); }, []);

  useEffect(() => {
    api<Hit[]>("/api/products/search?q=").then(setProducts).catch((e) => setErr(`Server not reachable: ${e.message}`));
    api(`/api/sellers/${SELLER}/credit`).then(setCredit).catch(() => {});
    api<unknown[]>("/api/sellers").then((l) => setSellerCount(l.length)).catch(() => {});
  }, [SELLER, done]);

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
        { label: "Search AgentPay businesses", detail: `${o.seller?.name}, ${o.seller?.town}`, state: "done" },
        { label: "Check price against your budget", detail: `${o.amountUsdc} USDC${max !== undefined ? ` within $${max}` : ""}`, state: "done" },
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
  const scrollToDemo = (id?: string) => { document.getElementById("demo")?.scrollIntoView({ behavior: "smooth", block: "start" }); run(id); };

  return (
    <div data-landing className="overflow-x-clip">
      {/* HERO */}
      <div className="relative isolate overflow-hidden bg-surface">
        <Section className="grid items-center gap-10 pb-24 pt-28 lg:grid-cols-[1.15fr_minmax(0,400px)] lg:gap-14 lg:pt-36">
          <Stagger className="space-y-8" gap={0.09}>
            <Item>
              <span className="inline-flex items-center gap-2 rounded-full bg-soft py-1 pl-1.5 pr-3.5 text-[13px] text-ink-2">
                <span className="rounded-full bg-accent-ink px-2 py-0.5 text-[11px] font-semibold text-on-accent">Beta</span>
                Starting in Accra · escrow on Stellar
              </span>
            </Item>
            <Item>
              <h1 className="headline text-[44px] sm:text-[60px] lg:text-[68px]">
                Every business, <span className="text-accent-ink">buyable</span> by AI agents.
              </h1>
            </Item>
            <Item><p className="max-w-[34rem] text-[19px] leading-relaxed text-muted">List once on AgentPay, from your website, your catalogue or your WhatsApp, and any AI agent can find you, order from you and pay you. Our own shopping agent turns a goal into a plan, and the plan into real orders.</p></Item>
            <Item>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/shop" className="btn-primary">Try the agent</Link>
                <Link href="/onboard" className="btn-quiet">List your business</Link>
              </div>
            </Item>
            <Item>
              <div className="grid max-w-md grid-cols-3 gap-6 [&>*]:min-w-0 border-t border-line pt-6">
                {[["Orders verified on-chain", credit?.ordersCompleted ?? 0, 0], ["USDC settled", Number(credit?.volumeUsdc ?? 0), 0], ["Businesses live", sellerCount, 0]].map(([k, v, d]) => (
                  <div key={k as string} className="min-w-0"><Fit max={28} min={14} className="font-semibold tracking-[-0.02em] num"><CountUp value={v as number} decimals={d as number} /></Fit><div className="mt-1.5 text-[12px] text-muted">{k}</div></div>
                ))}
              </div>
            </Item>
          </Stagger>
          <HeroAgent />
        </Section>
        <div className="hairline-t bg-paper">
          <Section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-6 text-[13px] text-muted">
            <span className="eyebrow">Built on</span>
            {["Stellar", "Soroban smart contracts", "Circle USDC", "MCP for AI agents"].map((t) => <span key={t} className="text-[15px] font-medium tracking-tight text-ink-2">{t}</span>)}
          </Section>
        </div>
      </div>

      {/* PROBLEM */}
      <Section id="problem" className="py-32 sm:py-44">
        <div className="eyebrow mb-8">The problem</div>
        <WordReveal className="headline max-w-4xl text-[32px] sm:text-[52px]" text="AI agents already shop for people, but they can only buy from businesses with a structured catalog and an agent-ready checkout. Most businesses have neither, and each agent platform wants its own setup." />
        <Stagger className="mt-16 grid gap-px overflow-hidden rounded-[20px] bg-line shadow-[var(--shadow-card)] sm:grid-cols-3">
          {[["11%", "of small businesses are agent-ready today", "Visa, via PYMNTS"], ["1", "listing on AgentPay, reachable by every agent", "Our own agent, MCP today, more platforms next"], ["0", "crypto for the business to touch", "Paid in cedis to mobile money"]].map(([a, b, c]) => (
            <Item key={a} className="bg-surface p-7"><div className="headline text-[44px] text-accent-ink">{a}</div><div className="mt-3 text-[15px] font-medium">{b}</div><div className="mt-1.5 text-[12.5px] text-muted">{c}</div></Item>
          ))}
        </Stagger>
      </Section>

      {/* TWO SIDES */}
      <Section id="business" className="scroll-mt-20 pb-32">
        <Heading eyebrow="One platform, two sides" title={<>Businesses list once. Buyers just say what they <span className="text-accent-ink">need</span>.</>} />
        <Stagger className="mt-14 grid gap-4 lg:grid-cols-2">
          <Item className="card h-full p-8">
            <div className="eyebrow text-accent-ink">For businesses</div>
            <h3 className="title-1 mt-3">From what you already have to agent-ready in minutes.</h3>
            <ul className="mt-6 space-y-4 text-[15px] leading-relaxed">
              {[["Paste your link", "Website, online store, Instagram or WhatsApp catalogue. Or send a photo of your menu or price list."], ["Stay live", "Sold out or new price? Send a WhatsApp message and every agent sees it."], ["Orders where you work", "Accept new orders with one tap on WhatsApp or a tablet. No new system to learn."], ["Paid in cedis", "Payment waits in escrow, then lands in your mobile money or bank. You never touch crypto."]].map(([t, d]) => (
                <li key={t} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /><span><span className="font-medium">{t}.</span> <span className="text-muted">{d}</span></span></li>
              ))}
            </ul>
            <Link href="/onboard" className="btn-primary mt-8">List your business</Link>
          </Item>
          <Item className="card h-full p-8">
            <div className="eyebrow text-accent-ink">For buyers</div>
            <h3 className="title-1 mt-3">An agent that only does commerce, and finishes the job.</h3>
            <ul className="mt-6 space-y-4 text-[15px] leading-relaxed">
              {[["Say the goal", "Give it what you need and a budget, in your own words."], ["Get a real plan", "It plans only from what businesses near you actually have in stock, at today's prices."], ["Approve once", "One approval places every order, across as many businesses as the plan needs."], ["Protected until delivered", "Your money sits in escrow and is released only when you confirm delivery."]].map(([t, d]) => (
                <li key={t} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /><span><span className="font-medium">{t}.</span> <span className="text-muted">{d}</span></span></li>
              ))}
            </ul>
            <Link href="/shop" className="btn-quiet mt-8">Try the agent</Link>
          </Item>
        </Stagger>
      </Section>

      {/* USE CASES */}
      <div className="bg-surface py-28">
        <Section>
          <Heading eyebrow="Any category" title={<>One agent for everything you <span className="text-accent-ink">buy</span>.</>} sub="Groceries, school supplies, gifts, meals, home and party supplies. If a business can sell it, the agent can plan it, buy it and track it." />
          <Stagger className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[["Household", "Restock my household for the month, under GH₵800."], ["School", "Uniform, shoes and books for back-to-school, GH₵1,500 max."], ["Gifts", "A birthday gift and a cake for my mum in Kumasi, delivered Saturday."], ["Meals", "Plan a week of lunches for two on GH₵300."], ["Events", "Drinks and small chops for a 50-person party next weekend."], ["Price watch", "Buy this phone as soon as it drops under GH₵4,000."]].map(([k, q]) => (
              <Item key={k}><Link href={`/shop?q=${encodeURIComponent(q)}`} className="card-interactive group flex h-full flex-col justify-between gap-6 p-6">
                <span className="eyebrow">{k}</span>
                <span className="text-[17px] font-medium leading-snug tracking-tight">&ldquo;{q}&rdquo;</span>
                <span className="text-[13px] font-medium text-accent-ink opacity-70 transition-opacity group-hover:opacity-100">Ask the agent</span>
              </Link></Item>
            ))}
          </Stagger>
          <p className="mt-6 text-[12.5px] text-muted">Our first businesses are still joining, so the agent&apos;s catalog is small during the beta.</p>
        </Section>
      </div>

      {/* HOW IT WORKS */}
      <Section id="how" className="pb-24">
        <Heading eyebrow="How it works" title={<>From a listing to a <span className="text-accent-ink">verified</span> sale.</>} />
        <div className="mt-8"><Story /></div>
      </Section>

      {/* LIVE DEMO */}
      <div id="demo" className="relative scroll-mt-16 bg-surface py-28">
        <Section>
          <Heading eyebrow="Live demo" title="You are the buyer. Approve, and the agent pays." sub="This runs for real on Stellar testnet with one of our first businesses, a kente seller in Kumasi. Real test USDC moves into the escrow contract." />
          <div className="mt-14 grid items-start gap-8 lg:grid-cols-[1.1fr_1fr]">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE }} className="panel relative overflow-hidden">
              <div className="relative">
                <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                  <span className="flex items-center gap-2 text-[13px] font-medium"><span className="h-2 w-2 rounded-full bg-accent" />Buyer&apos;s agent</span>
                  <span className="text-[11px] text-muted">100 USDC max</span>
                </div>
                <div className="space-y-4 p-5">
                  <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="field resize-none leading-relaxed" />
                  <div className="flex items-center justify-between gap-3">
                    <span />
                    <Press onClick={() => run()} disabled={busy} className="btn-accent">{busy ? "Agent working" : "Approve purchase"}</Press>
                  </div>
                  <AnimatePresence>
                    {steps.length > 0 && (
                      <motion.ol initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="well p-1.5">
                          {steps.map((s, i) => (
                            <motion.li key={s.label} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-[13px]">
                              <span className="relative grid h-4 w-4 shrink-0 place-items-center">
                                {s.state === "done" && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-2.5 w-2.5 rounded-full bg-accent" />}
                                {s.state === "run" && <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-black/10 border-t-accent-ink" />}
                                {s.state === "wait" && <span className="h-2 w-2 rounded-full bg-black/15" />}
                                {s.state === "fail" && <span className="h-2.5 w-2.5 rounded-full bg-negative" />}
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
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between gap-3 rounded-[16px] bg-accent-soft p-4">
                        <div><div className="text-[13px] text-accent-ink">Paid into escrow</div><div className="num text-xl font-semibold">{done.amountUsdc} USDC <span className="text-sm font-normal text-muted">{ghs(done.amountGhs)}</span></div></div>
                        <Press onClick={() => router.push(`/orders/${done.id}`)} className="btn-primary btn-sm">Track order</Press>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {err && <p className="rounded-[12px] bg-negative-soft p-3 text-[13px] text-negative">{err}</p>}
                </div>
              </div>
            </motion.div>

            <div className="space-y-3">
              <div className="flex items-center justify-between"><span className="eyebrow">Agent-readable catalog</span><code className="font-mono text-[11px] text-muted">GET /api/products/search</code></div>
              {products.length === 0 && !err && <div className="h-40 rounded-[20px] shimmer" />}
              {products.slice(0, 3).map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.7, ease: EASE }} whileHover={{ y: -3 }}
                  className="card-interactive group flex items-center gap-4 overflow-hidden p-3">
                  <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[12px]"><ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="h-full w-full" imgClassName="transition-transform duration-700 group-hover:scale-110" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] text-muted">{p.sellerName} · {p.sellerTown}</div>
                    <div className="truncate text-[15px] font-medium">{p.name}</div>
                    <div className="num text-[13px] text-muted">{p.priceUsdc} USDC · {ghs(p.priceGhs)}</div>
                  </div>
                  <Press onClick={() => scrollToDemo(p.id)} disabled={busy} className="btn-quiet btn-sm !text-accent-ink">Buy</Press>
                </motion.div>
              ))}
            </div>
          </div>
        </Section>
      </div>

      {/* WHY AGENTS CHOOSE */}
      <Section id="agents" className="scroll-mt-20 py-32">
        <Heading eyebrow="Open to every agent" title={<>The business agents can <span className="text-accent-ink">trust</span> gets picked.</>} sub="Agents choose where to buy. We don't make them choose us; we make AgentPay businesses the easiest to trust and complete a purchase with." />
        <Stagger className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[["Live catalogs", "Prices and stock kept current from the business's own sources."], ["Verified businesses", "Every business is claimed by its owner and checked before it goes live."], ["Escrow for buyers", "Payment is held in a contract and released on delivery, with refunds built in."], ["A record on-chain", "Delivered orders are counted on Stellar, so a track record can't be faked."]].map(([t, d]) => (
            <Item key={t} className="card h-full p-6"><div className="title-3">{t}</div><p className="mt-2 text-[14px] leading-relaxed text-muted">{d}</p></Item>
          ))}
        </Stagger>
        <Stagger className="card mt-10 overflow-hidden">
          {[["AgentPay shopping agent", "Live", "Our own commerce-only agent, in beta"], ["Any MCP client (Claude and others)", "Live", "search_products, get_product, buy_product, get_order"], ["x402 for any paying agent", "Next", "Agents pay from their own wallet over HTTP"], ["ChatGPT, Gemini and Muse", "Planned", "Through each platform's own commerce protocol, so the business sets up nothing extra"]].map(([a, b, c]) => (
            <Item key={a} className="grid grid-cols-[1.3fr_90px_2fr] items-center gap-4 border-b border-line px-6 py-4 text-[14px] last:border-0 max-sm:grid-cols-1">
              <span className="font-medium">{a}</span>
              <span className={`w-fit rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${b === "Live" ? "bg-accent-soft text-accent-ink" : "bg-soft text-muted"}`}>{b}</span>
              <span className="text-muted">{c}</span>
            </Item>
          ))}
        </Stagger>
      </Section>

      {/* TRACK RECORD */}
      <div id="passport" className="bg-surface py-32">
        <Section>
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <Heading eyebrow="Track record" title={<>Every delivered order builds a record anyone can <span className="text-accent-ink">check</span>.</>} sub="Agents use it to pick reliable businesses. Over time, it can help a business get financing." />
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9 }} className="panel relative overflow-hidden p-8">
              <div className="relative grid min-w-0 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-end gap-4">
                <div className="min-w-0">
                  <div className="truncate text-[12px] text-muted">{featured.name}</div>
                  <Fit max={88} min={32} className="headline mt-2 num"><CountUp value={credit?.score ?? 300} duration={1.6} /></Fit>
                </div>
                <div className="min-w-0 text-right">
                  <div className="text-[12px] text-muted">Verified orders</div>
                  <Fit max={34} min={14} className="mt-1 text-right font-semibold text-accent-ink num"><CountUp value={credit?.ordersCompleted ?? 0} /></Fit>
                </div>
              </div>
              <div className="relative mt-8 h-1.5 overflow-hidden rounded-full bg-soft"><motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} whileInView={{ width: `${Math.round((((credit?.score ?? 300) - 300) / 550) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1.6, ease: EASE }} /></div>
              <div className="relative mt-6 flex items-center justify-between text-[13px] text-muted"><span className="num">{credit?.volumeUsdc ?? "0.00"} USDC settled</span><Link href={`/passport/${SELLER}`} className="link">Open record</Link></div>
            </motion.div>
          </div>
        </Section>
      </div>

      {/* UNDER THE HOOD */}
      <div id="hood" className="bg-paper py-28">
        <Section>
          <Stagger className="max-w-3xl space-y-4">
            <Item><div className="eyebrow">Under the hood</div></Item>
            <Item><h2 className="headline text-[40px] sm:text-[60px]">Real contracts. Real transactions. Open them yourself.</h2></Item>
          </Stagger>
          <Stagger className="mt-14 grid gap-4 md:grid-cols-3">
            {PROOF.map((p) => (
              <Item key={p.h}><a href={`${X}/tx/${p.h}`} target="_blank" rel="noreferrer" className="card-interactive group block h-full p-6">
                <div className="text-[12px] text-muted">{p.k}</div><div className="mt-1 text-[20px] font-semibold tracking-tight">{p.sub}</div>
                <div className="mono link mt-5 block">{short(p.h, 14)}</div>
              </a></Item>
            ))}
            <Item><a href={`${X}/contract/${CONTRACT}`} target="_blank" rel="noreferrer" className="card-interactive group block h-full p-6">
              <div className="text-[12px] text-muted">Escrow contract</div>
              <div className="mt-1 text-[20px] font-semibold tracking-tight">Soroban, Rust</div>
              <div className="mono mt-5 text-accent-ink">{short(CONTRACT, 14)}</div>
              <div className="mt-4 font-mono text-[11px] leading-relaxed text-muted">pay_order · confirm_delivery<br />release_expired · refund<br />seller_stats</div>
            </a></Item>
          </Stagger>
          <Stagger className="card mt-10 overflow-hidden">
            {[["Escrow, USDC, on-chain order record", "Real", "Soroban contract on Stellar testnet, Circle testnet USDC"], ["Shopping agent and MCP tools", "Real", "Search, plan and buy against the live catalog, with a spending limit"], ["Import from a link, catalogue or menu photo", "Next", "Today businesses list by chat, with a name and price per product"], ["WhatsApp ordering and updates", "Simulated", "Same bot logic as the real integration; not on a phone number yet"], ["Payout in cedis to mobile money", "Simulated", "Payment reaches the payout account on-chain; the cedi transfer is mocked"]].map(([a, b, c]) => (
              <Item key={a} className="grid grid-cols-[1.3fr_90px_2fr] items-center gap-4 border-b border-line px-6 py-4 text-[14px] last:border-0 max-sm:grid-cols-1">
                <span className="font-medium">{a}</span>
                <span className={`w-fit rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${b === "Real" ? "bg-accent-soft text-accent-ink" : "bg-soft text-muted"}`}>{b}</span>
                <span className="text-muted">{c}</span>
              </Item>
            ))}
          </Stagger>
        </Section>
      </div>

      {/* FINAL CTA */}
      <div className="relative isolate overflow-hidden bg-surface py-32">
        <Section className="text-center">
          <Stagger className="mx-auto max-w-3xl space-y-8">
            <Item><h2 className="headline text-[40px] sm:text-[64px]">List once. Be buyable by every agent.</h2></Item>
            <Item><p className="mx-auto max-w-xl text-[17px] leading-relaxed text-muted">Free to list. A small fee only when an order is delivered.</p></Item>
            <Item><div className="flex flex-wrap justify-center gap-3"><Link href="/onboard" className="btn-primary">List your business</Link><Link href="/shop" className="btn-quiet">Try the agent</Link></div></Item>
          </Stagger>
        </Section>
      </div>
    </div>
  );
}
