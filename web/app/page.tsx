"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { api, post, ghs, short, EASE, parseBuyerPrompt } from "./lib/api";
import { useFeatured } from "./lib/useFeatured";
import { CountUp, Item, Press, Stagger } from "./components/Motion";
import { ProductVisual } from "./components/ProductVisual";
import { HeroPhone } from "./components/HeroPhone";
import { Tilt, WordReveal } from "./components/Scroll";

type Hit = { id: string; name: string; description: string; priceGhs: number; priceUsdc: string; imageUrl?: string; sellerId: string; sellerName: string; sellerTown: string };
type Step = { label: string; detail?: string; href?: string; state: "wait" | "run" | "done" | "fail" };

const PLAN = ["Search agent-ready sellers", "Check price against your budget", "Create order with the seller", "Sign USDC payment into escrow", "Verify escrow on Stellar"];
const X = "https://stellar.expert/explorer/testnet";
const FALLBACK_CONTRACT = "CDGQS4GL66HJEN47USL6B77NRYNUXGK3JWGTOXRHOIH45SGI3MJLJWJD";
const PROOF = [
  { k: "Escrow funded", sub: "76.00 USDC, buyer to contract", h: "e400ed42a783c4f24cb2d2f472bd828a235da218ad842ed8d24abd2663594d1c" },
  { k: "Escrow released", sub: "76.00 USDC, contract to payout", h: "d72680c5642e974aaec3c2b7161f63f8ba2b638bbb63f1dd52fc9a195032ff37" },
];

function Section({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`relative mx-auto max-w-6xl px-5 ${className}`}>{children}</section>;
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
  { n: "01", t: "She sends photos on WhatsApp", d: "Shop name, town, MoMo number, then a photo and a price per product. No website, no card machine, no bank account. The bot turns it into a catalog any AI agent can read." },
  { n: "02", t: "An agent pays into escrow", d: "The buyer approves; their agent searches, checks the budget and signs a USDC payment straight into a Soroban escrow contract on Stellar. We never hold the money." },
  { n: "03", t: "Delivery releases the funds", d: "The seller ships and the buyer confirms. The contract releases USDC to the payout account. Refunds and timeouts are built into the contract." },
  { n: "04", t: "Cedis out, credit record up", d: "She is paid in cedis on mobile money. The release is counted on-chain, so every delivered order builds a credit record a lender can verify." },
];
function StoryVisual({ i }: { i: number }) {
  const rows: Record<number, React.ReactNode> = {
    0: (
      <div className="space-y-2.5 text-[13px]">
        {[["in", "Welcome to AgentPay. What's your shop name?"], ["out", "Ama's Kente"], ["in", "Which town are you in?"], ["out", "Kumasi"], ["in", "Send a photo of each product with the name and price in the caption."], ["out", "Photo · Kente, 6 yards, 950 cedis"]].map(([d, t], k) => (
          <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.08 }} className={`flex ${d === "out" ? "justify-end" : ""}`}>
            <div className={`max-w-[80%] rounded-xl px-3 py-2 ${d === "out" ? "bg-wa-out text-[#111b21]" : "bg-white/10"}`}>{t}</div>
          </motion.div>
        ))}
      </div>
    ),
    1: (
      <div className="space-y-2 font-mono text-[12px] leading-relaxed">
        {[["search_products", '"kente", max 80 USDC', "1 match"], ["buy_product", "prd_kente6yd", "76.00 USDC"], ["pay_order", "buyer → escrow contract", "signed"], ["verify", "order locked on-chain", "ok"]].map(([a, b, c], k) => (
          <motion.div key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.12 }} className="flex items-center gap-3 rounded-lg border border-line bg-white/[0.03] px-3 py-2.5">
            <span className="text-accent">{a}</span><span className="truncate text-muted">{b}</span><span className="ml-auto text-ink">{c}</span>
          </motion.div>
        ))}
      </div>
    ),
    2: (
      <div className="space-y-4">
        {["Paid into escrow", "Shipped", "Delivery confirmed", "Funds released"].map((t, k) => (
          <motion.div key={t} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.12 }} className="flex items-center gap-4">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1 + k * 0.12, type: "spring" }} className="h-3 w-3 rounded-full bg-accent shadow-[0_0_14px_rgba(63,207,142,.7)]" />
            <span className="text-[15px]">{t}</span>
          </motion.div>
        ))}
      </div>
    ),
    3: (
      <div className="space-y-4">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-white/95 p-3 text-[13px] text-[#111b21]">
          <div className="mb-1 flex items-center gap-2 text-[11px] text-[#54656f]"><span className="rounded bg-momo px-1.5 py-0.5 text-[9px] font-bold text-black">MoMo</span>now</div>
          You have received GH₵ 950 from AGENTPAY.
        </motion.div>
        <div className="flex items-end justify-between rounded-xl border border-line bg-white/[0.03] p-4">
          <div><div className="text-[12px] text-muted">Credit passport</div><div className="text-[40px] font-semibold leading-none tabular-nums">605</div></div>
          <div className="rounded-full bg-accent-soft px-2.5 py-1 text-[13px] font-medium text-accent">+65</div>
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
        <div className="display text-[44px] leading-none text-accent">{s.n}</div>
        <h3 className="mt-5 text-[28px] font-medium leading-tight tracking-tight sm:text-[34px]">{s.t}</h3>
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
          <div className="absolute -inset-8 -z-10 rounded-[3rem] bg-[radial-gradient(ellipse_at_center,rgba(63,207,142,.14),transparent_70%)]" />
          <div className="panel overflow-hidden">
            <div className="flex items-center gap-1.5 border-b border-line px-4 py-3">
              {[0, 1, 2].map((d) => <span key={d} className="h-2.5 w-2.5 rounded-full bg-white/10" />)}
              <span className="ml-3 text-[12px] text-muted">Step {STORY[active].n}</span>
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
        { label: "Search agent-ready sellers", detail: `${o.seller?.name}, ${o.seller?.town}`, state: "done" },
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
    <div data-landing className="marketing overflow-x-clip">
      {/* HERO */}
      <div className="relative isolate overflow-hidden border-b border-line">
        <div className="grid-bg absolute inset-0 -z-10" />
        <div className="absolute left-1/2 top-[-20%] -z-10 h-[700px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(63,207,142,.2),transparent_65%)]" />
        <div className="absolute right-[-10%] top-[30%] -z-10 h-[500px] w-[600px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(224,180,90,.12),transparent_65%)]" />
        <Section className="grid items-center gap-10 pb-24 pt-16 lg:grid-cols-[1.15fr_minmax(0,400px)] lg:gap-14 lg:pt-24">
          <Stagger className="space-y-8" gap={0.09}>
            <Item>
              <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-white/[0.04] py-1 pl-2 pr-3.5 text-[12px] text-muted backdrop-blur">
                <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#04130b]">Live</span>
                Real USDC escrow on Stellar testnet
              </span>
            </Item>
            <Item>
              <h1 className="headline text-gradient text-[48px] sm:text-[68px] lg:text-[78px]">
                Every WhatsApp seller, <em className="display pr-1 text-accent [-webkit-text-fill-color:var(--color-accent)]">payable</em> by AI agents.
              </h1>
            </Item>
            <Item><p className="max-w-[34rem] text-[18px] leading-relaxed text-muted">Sellers who only use WhatsApp and mobile money are invisible to AI shopping agents. AgentPay makes them findable, paid through on-chain escrow, and bankable from their first delivered order.</p></Item>
            <Item>
              <div className="flex flex-wrap items-center gap-3">
                <Press onClick={() => scrollToDemo()} className="btn-primary">Try the live demo</Press>
                <Link href="/onboard" className="btn-quiet">Onboard a seller</Link>
              </div>
            </Item>
            <Item>
              <div className="grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
                {[["Verified orders", credit?.ordersCompleted ?? 0, 0], ["USDC settled", Number(credit?.volumeUsdc ?? 0), 0], ["Credit score", credit?.score ?? 300, 0]].map(([k, v, d]) => (
                  <div key={k as string}><div className="text-[26px] font-semibold tabular-nums leading-none"><CountUp value={v as number} decimals={d as number} /></div><div className="mt-1.5 text-[12px] text-muted">{k}</div></div>
                ))}
              </div>
            </Item>
          </Stagger>
          <Tilt><HeroPhone /></Tilt>
        </Section>
        <div className="border-t border-line bg-black/20">
          <Section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-6 text-[13px] text-muted">
            <span className="eyebrow">Built on</span>
            {["Stellar", "Soroban smart contracts", "Circle USDC", "MCP for AI agents", "MTN MoMo"].map((t) => <span key={t} className="text-[15px] font-medium tracking-tight text-ink/70">{t}</span>)}
          </Section>
        </div>
      </div>

      {/* PROBLEM */}
      <Section id="problem" className="py-32 sm:py-44">
        <div className="eyebrow mb-8">The problem</div>
        <WordReveal className="headline max-w-4xl text-[32px] sm:text-[52px]" text="AI agents already shop for people, but only from stores with a catalog and an agent-ready checkout. A seller in Makola who sells on WhatsApp and gets paid on MoMo is invisible to every one of them." />
        <Stagger className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          {[["11%", "of small businesses are agent-ready today", "Formal retailers in the US, Brazil and the UAE (Visa via PYMNTS)"], ["0", "WhatsApp and MoMo-only sellers that agents can reach", "No store, no card terminal, no structured catalog"], ["1 to 2%", "our take of each agent sale", "Dollars in from anywhere, cedis out to mobile money"]].map(([a, b, c]) => (
            <Item key={a} className="bg-surface p-7"><div className="headline text-[44px] text-accent">{a}</div><div className="mt-3 text-[15px] font-medium">{b}</div><div className="mt-1.5 text-[13px] text-muted">{c}</div></Item>
          ))}
        </Stagger>
      </Section>

      {/* HOW IT WORKS */}
      <Section id="how" className="pb-24">
        <Heading eyebrow="How it works" title={<>One loop, from a chat to a <span className="display italic text-accent">verified</span> sale.</>} />
        <div className="mt-8"><Story /></div>
      </Section>

      {/* LIVE DEMO */}
      <div id="demo" className="relative scroll-mt-16 border-y border-line bg-gradient-to-b from-surface to-paper py-28">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
        <Section>
          <Heading eyebrow="Live demo" title="You are the buyer. Approve, and the agent pays." sub="This is not a mock of the payment. The agent signs real testnet USDC into the Soroban escrow contract. Judges: type what you want, press approve, and open the transaction afterwards." />
          <div className="mt-14 grid items-start gap-8 lg:grid-cols-[1.1fr_1fr]">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE }} className="panel relative overflow-hidden">
              {busy && <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"><div className="beam absolute -inset-[60%] opacity-30" /></div>}
              <div className="relative m-px rounded-2xl bg-surface/95">
                <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                  <span className="flex items-center gap-2 text-[13px] font-medium"><span className="h-2 w-2 rounded-full bg-accent" />Buyer&apos;s agent</span>
                  <span className="text-[11px] text-muted">Guardrail · 100 USDC max</span>
                </div>
                <div className="space-y-4 p-5">
                  <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="w-full resize-none rounded-xl border border-line bg-soft p-3.5 text-[14px] leading-relaxed text-ink outline-none transition focus:border-accent/50" />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] text-muted">You approve. The agent pays.</span>
                    <Press onClick={() => run()} disabled={busy} className="btn-accent">{busy ? "Agent working" : "Approve purchase"}</Press>
                  </div>
                  <AnimatePresence>
                    {steps.length > 0 && (
                      <motion.ol initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="rounded-xl border border-line bg-black/30 p-1.5">
                          {steps.map((s, i) => (
                            <motion.li key={s.label} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-[13px]">
                              <span className="relative grid h-4 w-4 shrink-0 place-items-center">
                                {s.state === "done" && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-2.5 w-2.5 rounded-full bg-accent shadow-[0_0_10px_rgba(63,207,142,.8)]" />}
                                {s.state === "run" && <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-white/15 border-t-accent" />}
                                {s.state === "wait" && <span className="h-2 w-2 rounded-full bg-white/15" />}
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
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between gap-3 rounded-xl bg-ink p-4 text-paper">
                        <div><div className="text-[13px] text-paper/60">Paid into escrow</div><div className="text-xl font-semibold tabular-nums">{done.amountUsdc} USDC <span className="text-sm font-normal text-paper/50">{ghs(done.amountGhs)}</span></div></div>
                        <Press onClick={() => router.push(`/orders/${done.id}`)} className="btn bg-paper text-ink hover:bg-black">Track order</Press>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {err && <p className="rounded-lg bg-clay/10 p-3 text-[13px] text-clay">{err}</p>}
                </div>
              </div>
            </motion.div>

            <div className="space-y-3">
              <div className="flex items-center justify-between"><span className="eyebrow">Agent-readable catalog</span><code className="font-mono text-[11px] text-muted">GET /api/products/search</code></div>
              {products.length === 0 && !err && <div className="h-40 rounded-2xl shimmer" />}
              {products.slice(0, 3).map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.7, ease: EASE }} whileHover={{ y: -3 }}
                  className="panel group flex items-center gap-4 overflow-hidden p-3 transition-colors hover:border-line-strong">
                  <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl"><ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="h-full w-full" imgClassName="transition-transform duration-700 group-hover:scale-110" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] text-muted">{p.sellerName} · {p.sellerTown}</div>
                    <div className="truncate text-[15px] font-medium">{p.name}</div>
                    <div className="text-[13px] tabular-nums text-muted">{ghs(p.priceGhs)} · {p.priceUsdc} USDC</div>
                  </div>
                  <Press onClick={() => scrollToDemo(p.id)} disabled={busy} className="btn-quiet !px-4 !py-2 text-[13px]">Buy</Press>
                </motion.div>
              ))}
            </div>
          </div>
        </Section>
      </div>

      {/* CREDIT PASSPORT */}
      <Section id="passport" className="py-32">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Heading eyebrow="Credit passport" title={<>Every delivered order becomes a record a lender can <span className="display italic text-accent">check</span>.</>} sub="The escrow contract counts each release on Stellar. The score is recomputed from the chain, not from our database. This is the part that pays off today: working capital for sellers banks cannot see." />
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9 }} className="panel relative overflow-hidden p-8">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(63,207,142,.18),transparent_70%)]" />
            <div className="relative flex items-end justify-between">
              <div><div className="text-[12px] text-muted">{featured.name} · {featured.town}</div><div className="headline mt-2 text-[88px] leading-none tabular-nums"><CountUp value={credit?.score ?? 300} duration={1.6} /></div><div className="mt-2 text-[13px] text-muted">score, 300 to 850</div></div>
              <div className="text-right"><div className="text-[12px] text-muted">Working capital</div><div className="text-[34px] font-semibold tabular-nums text-accent"><CountUp value={credit?.creditLimitUsdc ?? 0} /> <span className="text-[14px] font-normal text-muted">USDC</span></div></div>
            </div>
            <div className="relative mt-8 h-1.5 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full bg-gradient-to-r from-accent-deep to-accent" initial={{ width: 0 }} whileInView={{ width: `${Math.round((((credit?.score ?? 300) - 300) / 550) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1.6, ease: EASE }} /></div>
            <div className="relative mt-6 flex items-center justify-between text-[13px] text-muted"><span>{credit?.ordersCompleted ?? 0} verified orders · {credit?.volumeUsdc ?? "0.00"} USDC</span><Link href={`/passport/${SELLER}`} className="link text-ink">Open passport</Link></div>
          </motion.div>
        </div>
      </Section>

      {/* UNDER THE HOOD */}
      <div id="hood" className="border-t border-line bg-lightpaper py-28 text-[#0b0b0c]">
        <Section>
          <Stagger className="max-w-3xl space-y-4">
            <Item><div className="eyebrow !text-[#6b6a66]">Under the hood</div></Item>
            <Item><h2 className="headline text-[40px] sm:text-[60px]">Real contracts. Real transactions. Open them yourself.</h2></Item>
            <Item><p className="text-[17px] leading-relaxed text-[#55544f]">Everything below runs on Stellar testnet. The USDC is Circle&apos;s testnet issue and the escrow is a Soroban contract we wrote, with unit tests for payment, refund and timeout release.</p></Item>
          </Stagger>
          <Stagger className="mt-14 grid gap-4 md:grid-cols-3">
            {PROOF.map((p) => (
              <Item key={p.h}><a href={`${X}/tx/${p.h}`} target="_blank" rel="noreferrer" className="group block h-full rounded-2xl border border-black/10 bg-white p-6 transition hover:-translate-y-1 hover:shadow-[0_30px_50px_-30px_rgba(0,0,0,.35)]">
                <div className="text-[12px] text-[#6b6a66]">{p.k}</div><div className="mt-1 text-[20px] font-semibold tracking-tight">{p.sub}</div>
                <div className="mono mt-5 text-[#0e5a3a] underline decoration-black/10 underline-offset-4 group-hover:decoration-[#0e5a3a]">{short(p.h, 14)}</div>
                <div className="mt-2 text-[12px] text-[#6b6a66]">Open on stellar.expert</div>
              </a></Item>
            ))}
            <Item><a href={`${X}/contract/${CONTRACT}`} target="_blank" rel="noreferrer" className="group block h-full rounded-2xl bg-[#0b0b0c] p-6 text-white transition hover:-translate-y-1 hover:shadow-[0_30px_50px_-30px_rgba(0,0,0,.6)]">
              <div className="text-[12px] text-white/50">Escrow contract</div>
              <div className="mt-1 text-[20px] font-semibold tracking-tight">Soroban, Rust</div>
              <div className="mono mt-5 text-[#3fcf8e]">{short(CONTRACT, 14)}</div>
              <div className="mt-4 font-mono text-[11px] leading-relaxed text-white/50">pay_order · confirm_delivery<br />release_expired · refund<br />seller_stats</div>
            </a></Item>
          </Stagger>
          <Stagger className="mt-10 overflow-hidden rounded-2xl border border-black/10 bg-white">
            {[["Escrow, USDC, credit score", "Real", "Soroban contract, Circle testnet USDC, score read from on-chain seller_stats"], ["Buyer agent and MCP tools", "Real", "search_products, get_product, buy_product, get_order; server-side signer with a spend guardrail"], ["WhatsApp onboarding", "Simulated", "Same bot logic as the Twilio webhook; not connected to a phone number yet"], ["Cedi payout to MoMo", "Simulated", "USDC reaches the payout account on-chain; the anchor and MoMo credit are mocked"], ["x402 payment standard", "Not yet", "Direct escrow payment today; x402 is the next integration"]].map(([a, b, c]) => (
              <Item key={a} className="grid grid-cols-[1.1fr_90px_2fr] items-center gap-4 border-b border-black/5 px-6 py-4 text-[14px] last:border-0 max-sm:grid-cols-1">
                <span className="font-medium">{a}</span>
                <span className={`w-fit rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${b === "Real" ? "bg-[#e6f0ea] text-[#0e5a3a]" : b === "Simulated" ? "bg-[#fbf3df] text-[#8a6412]" : "bg-black/5 text-[#55544f]"}`}>{b}</span>
                <span className="text-[#55544f]">{c}</span>
              </Item>
            ))}
          </Stagger>
        </Section>
      </div>

      {/* FINAL CTA */}
      <div className="relative isolate overflow-hidden py-32">
        <div className="absolute left-1/2 top-1/2 -z-10 h-[500px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(63,207,142,.18),transparent_65%)]" />
        <Section className="text-center">
          <Stagger className="mx-auto max-w-3xl space-y-8">
            <Item><h2 className="headline text-gradient text-[44px] sm:text-[72px]">Make her shop visible to every agent.</h2></Item>
            <Item><div className="flex flex-wrap justify-center gap-3"><Link href="/onboard" className="btn-primary">Onboard a seller</Link><Link href={`/phone/${SELLER}`} className="btn-quiet">See the seller&apos;s phone</Link><Link href={`/passport/${SELLER}`} className="btn-quiet">Credit passport</Link></div></Item>
          </Stagger>
        </Section>
      </div>
    </div>
  );
}
