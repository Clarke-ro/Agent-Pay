"use client";
import "@fontsource-variable/schibsted-grotesk";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, short } from "./lib/api";

/*
 * Landing page. Structure follows the owner.com reference the founders chose:
 * centred headline with one input, a product phone over a big rounded colour
 * panel, a photo/card carousel, a two-tone headline with tabs, a full-bleed
 * colour section, a bento, a proof card and a closing call to action.
 * Colour is AgentPay's own orange. No invented reviews or stats.
 */

const INK = "#262626";
const GREY = "#8a8a8f";
const X = "https://stellar.expert/explorer/testnet";
const FALLBACK_CONTRACT = "CDGQS4GL66HJEN47USL6B77NRYNUXGK3JWGTOXRHOIH45SGI3MJLJWJD";
const TX_FUNDED = "e400ed42a783c4f24cb2d2f472bd828a235da218ad842ed8d24abd2663594d1c";
const TX_RELEASED = "d72680c5642e974aaec3c2b7161f63f8ba2b638bbb63f1dd52fc9a195032ff37";

const font = { fontFamily: '"Schibsted Grotesk Variable", "Helvetica Neue", Arial, sans-serif' };
const h1 = "font-semibold tracking-[-0.04em] leading-[0.98]";
const h2 = "font-semibold tracking-[-0.035em] leading-[1.02]";

function Lines({ className = "" }: { className?: string }) {
  // Fine curved guide lines over the colour panels, as in the reference.
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} preserveAspectRatio="none" viewBox="0 0 1200 600">
      {Array.from({ length: 14 }).map((_, i) => (
        <path key={i} d={`M${-200 + i * 110} 620 C ${200 + i * 60} 300, ${500 + i * 40} 120, ${1400} ${-40 + i * 18}`} fill="none" stroke="white" strokeOpacity="0.14" strokeWidth="1" />
      ))}
    </svg>
  );
}

function LinkForm({ dark = false }: { dark?: boolean }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); router.push(link ? `/onboard?link=${encodeURIComponent(link)}` : "/onboard"); }}
      className={`mx-auto flex w-full max-w-[560px] items-center gap-2 rounded-[18px] p-2 ${dark ? "bg-white/12 ring-1 ring-white/25" : "bg-white shadow-[0_10px_40px_-12px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.05)]"}`}
    >
      <label htmlFor={dark ? "link-bottom" : "link-top"} className="sr-only">Your website, Instagram or WhatsApp link</label>
      <input
        id={dark ? "link-bottom" : "link-top"}
        value={link}
        onChange={(e) => setLink(e.target.value)}
        placeholder="Your website, Instagram or WhatsApp link"
        className={`min-w-0 flex-1 bg-transparent px-3 py-3 text-[16px] outline-none ${dark ? "text-white placeholder:text-white/70" : "text-[#262626] placeholder:text-[#9a9aa0]"}`}
      />
      <button type="submit" className={`shrink-0 rounded-[12px] px-5 py-3 text-[15px] font-semibold transition-colors ${dark ? "bg-white text-[#9a3a06] hover:bg-[#fff1e6]" : "bg-[#b8470a] text-white hover:bg-[#9a3a06]"}`}>
        List my business
      </button>
    </form>
  );
}

/* ---------- Hero phone: a real seller, as agents see her ---------- */
function HeroPhone() {
  return (
    <div className="relative mx-auto w-[300px] rounded-[48px] bg-[#111] p-[10px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.45)] sm:w-[340px]">
      <div className="overflow-hidden rounded-[39px] bg-[#fbf8f4]">
        <div className="mx-auto mt-3 h-[26px] w-[96px] rounded-full bg-[#111]" />
        <div className="space-y-4 px-5 pb-6 pt-5">
          <div className="flex items-center gap-3">
            <img src="/photos/kente-6yd-card.jpg" alt="" className="h-12 w-12 rounded-full object-cover" />
            <div>
              <div className="text-[19px] font-semibold tracking-[-0.02em]">Ama&apos;s Kente</div>
              <div className="text-[13px] text-[#6f6f73]">Kumasi</div>
            </div>
          </div>
          <div className="rounded-[20px] bg-white p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">
            <div className="text-[13px] text-[#6f6f73]">How AI agents see this shop</div>
            <div className="mt-1 text-[30px] font-semibold tracking-[-0.03em] text-[#b8470a]">Agent-ready</div>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              {["Catalog every agent can read", "Live prices and stock", "Buyers pay into escrow", "Paid in cedis to MoMo"].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="11" fill="#fde7d6" /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#b8470a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[20px] bg-[#262626] p-4 text-white">
            <div className="text-[12px] text-white/60">New order from an AI agent</div>
            <div className="mt-1 flex items-baseline justify-between"><span className="text-[15px] font-medium">Kente cloth, 6 yards</span><span className="text-[17px] font-semibold">GH₵950</span></div>
            <div className="mt-1 text-[12px] text-white/60">Paid into escrow. Deliver to Adum, Kumasi.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Category carousel ---------- */
const CATEGORIES = [
  { tag: "Fashion and cloth", title: "Kente, fabric, tailoring", line: "Kente cloth, 6 yards", price: "GH₵950", photo: "/photos/kente-6yd-card.jpg", bg: "#3a2a1e" },
  { tag: "Groceries", title: "Market stalls and minimarts", line: "Rice, 5kg bag", price: "GH₵185", bg: "#e9efe1" },
  { tag: "Restaurants", title: "Chop bars and kitchens", line: "Jollof with chicken", price: "GH₵75", bg: "#f6e4d3" },
  { tag: "Bakeries", title: "Bread, cakes, pastries", line: "Chocolate cake, 8 inch", price: "GH₵210", bg: "#efe6f0" },
  { tag: "School and books", title: "Uniforms, shoes, textbooks", line: "Class 4 textbook set", price: "GH₵465", bg: "#e2ebf3" },
  { tag: "Phones and electronics", title: "Phones, chargers, repairs", line: "Phone charger, 20W", price: "GH₵120", bg: "#ececec" },
];

function CategoryCard({ c }: { c: (typeof CATEGORIES)[number] }) {
  const dark = !!c.photo;
  return (
    <div className="relative flex h-[440px] w-[300px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[28px] p-5 sm:w-[340px]" style={{ background: c.bg }}>
      {c.photo && <><img src={c.photo} alt="Kente cloth from Ama's Kente in Kumasi" className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/70" /></>}
      <span className={`relative w-fit rounded-[10px] px-2.5 py-1 text-[13px] font-medium ${dark ? "bg-white text-[#262626]" : "bg-white/80 text-[#262626]"}`}>{c.tag}</span>
      <div className="relative space-y-4">
        <div className={`text-[26px] font-semibold leading-[1.05] tracking-[-0.03em] ${dark ? "text-white" : "text-[#262626]"}`}>{c.title}</div>
        <div className="flex items-center justify-between rounded-[16px] bg-white px-4 py-3 text-[14px] text-[#262626]">
          <span>{c.line}</span><span className="font-semibold">{c.price}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Tabs ---------- */
const TABS = [
  {
    k: "Get listed",
    t: "Paste a link or send a photo of your price list. Your catalog is live for every agent in minutes.",
    ui: (
      <div className="space-y-2.5">
        <div className="rounded-[14px] bg-white px-4 py-3 text-[14px] text-[#6f6f73] shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">instagram.com/osufreshmart</div>
        {[["Rice, 5kg bag", "GH₵185"], ["Vegetable oil, 3L", "GH₵140"], ["Tomatoes, crate", "GH₵320"], ["Eggs, tray of 30", "GH₵75"]].map(([a, b]) => (
          <div key={a} className="flex items-center justify-between rounded-[14px] bg-white px-4 py-3 text-[14px] shadow-[0_0_0_1px_rgba(0,0,0,0.05)]"><span>{a}</span><span className="font-semibold">{b}</span></div>
        ))}
        <div className="pt-1 text-[13px] text-[#6f6f73]">Found 142 products. Check them, then go live.</div>
      </div>
    ),
  },
  {
    k: "Take orders",
    t: "Orders arrive on WhatsApp. Accept with one tap. Sold out? Send a message and every agent knows.",
    ui: (
      <div className="space-y-2.5 text-[14px]">
        <div className="w-fit max-w-[90%] rounded-[16px] rounded-tl-[4px] bg-white px-4 py-3 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">New order from an AI agent: 2 school uniforms, GH₵520. Deliver to Madina by Saturday.</div>
        <div className="flex gap-2"><span className="rounded-[12px] bg-[#262626] px-4 py-2.5 font-medium text-white">Accept</span><span className="rounded-[12px] bg-white px-4 py-2.5 font-medium shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">Decline</span></div>
        <div className="ml-auto w-fit max-w-[90%] rounded-[16px] rounded-tr-[4px] bg-[#fde7d6] px-4 py-3">Size 10 sold out today</div>
        <div className="w-fit max-w-[90%] rounded-[16px] rounded-tl-[4px] bg-white px-4 py-3 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">Done. Agents will see it as sold out until tomorrow.</div>
      </div>
    ),
  },
  {
    k: "Get paid",
    t: "The buyer's money waits in escrow. When delivery is confirmed, it lands in your mobile money in cedis.",
    ui: (
      <div className="space-y-3">
        {[["Paid into escrow", "Tue 10:02"], ["Accepted by you", "Tue 10:05"], ["Delivered and confirmed", "Sat 11:48"]].map(([a, b]) => (
          <div key={a} className="flex items-center gap-3 text-[14px]"><span className="h-3 w-3 rounded-full bg-[#b8470a]" /><span className="flex-1">{a}</span><span className="text-[#6f6f73]">{b}</span></div>
        ))}
        <div className="mt-2 rounded-[16px] bg-[#ffcb05] p-4 text-[14px] text-black">
          <div className="text-[11px] font-semibold">MoMo</div>You have received GH₵520 from AGENTPAY.
        </div>
      </div>
    ),
  },
  {
    k: "Build a record",
    t: "Every delivered order is counted on Stellar. Agents pick businesses with a strong record first.",
    ui: (
      <div className="rounded-[18px] bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">
        <div className="text-[13px] text-[#6f6f73]">Kids &amp; Co. Tailoring</div>
        <div className="mt-1 text-[44px] font-semibold tracking-[-0.04em]">212</div>
        <div className="text-[14px] text-[#6f6f73]">orders delivered, verified on-chain</div>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-[#f1ece6]"><div className="w-[96%] bg-[#b8470a]" /></div>
        <div className="mt-2 text-[13px] text-[#6f6f73]">96% delivered on time</div>
      </div>
    ),
  },
];

/* ---------- Agent requests (full-bleed section) ---------- */
const ASKS = [
  "Restock my household for the month, under GH₵800.",
  "Uniform, shoes and books for back-to-school, GH₵1,500 max.",
  "A birthday cake and a gift for my mum in Kumasi, by Saturday.",
  "Plan a week of lunches for two on GH₵300.",
  "Drinks and small chops for a 50-person party next weekend.",
  "Buy this phone as soon as it drops under GH₵4,000.",
  "Fabric and a tailor for a wedding outfit, ready in two weeks.",
  "Fresh fish and vegetables delivered to Tema every Friday.",
];

export default function Home() {
  const [tab, setTab] = useState(0);
  const [contract, setContract] = useState(FALLBACK_CONTRACT);
  useEffect(() => { api<any>("/api/health").then((h) => { const id = String(h?.escrowContract ?? "").split("/").pop(); if (id && id.startsWith("C")) setContract(id); }).catch(() => {}); }, []);

  return (
    <div data-landing className="overflow-x-clip bg-white text-[#262626]" style={font}>
      {/* HERO */}
      <section className="px-5 pt-32 text-center sm:pt-40">
        <p className="text-[15px] font-medium text-[#6f6f73]">Live on Stellar testnet. Starting in Accra.</p>
        <h1 className={`${h1} mx-auto mt-6 max-w-[1100px] text-[48px] sm:text-[72px] lg:text-[88px]`}>Every business, buyable by AI&nbsp;agents.</h1>
        <p className="mx-auto mt-6 max-w-[620px] text-[18px] leading-relaxed text-[#5b5b60]">List once on AgentPay and any AI agent can find you, order from you and pay you. You get paid in cedis to mobile money.</p>
        <div className="mt-10"><LinkForm /></div>
        <p className="mt-4 text-[14px] text-[#6f6f73]">Shopping instead? <Link href="/shop" className="font-medium text-[#b8470a] underline underline-offset-4">Try the AgentPay agent</Link></p>
      </section>

      <section className="relative mx-auto mt-16 max-w-[1240px] px-5">
        <div className="relative z-10"><HeroPhone /></div>
        <div className="absolute inset-x-5 bottom-0 top-[180px] overflow-hidden rounded-[36px] bg-[linear-gradient(120deg,#8f3305_0%,#c44a08_45%,#f4741c_100%)]">
          <Lines />
        </div>
        <div className="h-10" />
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-[1240px] px-5 pt-28">
        <h2 className={`${h2} text-[36px] sm:text-[52px]`}>Built for the businesses Accra buys from</h2>
        <div className="mt-10 -mr-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4 pr-5 [scrollbar-width:none]">
          {CATEGORIES.map((c) => <CategoryCard key={c.tag} c={c} />)}
        </div>
      </section>

      {/* TWO-TONE + TABS */}
      <section id="business" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pt-32">
        <h2 className={`${h2} max-w-[1040px] text-[40px] sm:text-[64px]`}>
          <span style={{ color: GREY }}>With AgentPay, your business gets </span>found, ordered from and paid by every AI agent
        </h2>
        <div role="tablist" aria-label="What AgentPay does for a business" className="mt-14 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          {TABS.map((t, i) => (
            <button key={t.k} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
              className={`border-b-2 pb-3 text-left text-[18px] font-semibold tracking-[-0.02em] transition-colors sm:text-[22px] ${tab === i ? "border-[#262626] text-[#262626]" : "border-[#ececec] text-[#a9a9ae] hover:text-[#6f6f73]"}`}>
              {t.k}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="mt-6 grid items-center gap-10 rounded-[32px] bg-[#f5ede4] p-8 sm:p-14 lg:grid-cols-2">
          <p className="max-w-[440px] text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">{TABS[tab].t}</p>
          <div className="mx-auto w-full max-w-[420px]">{TABS[tab].ui}</div>
        </div>
      </section>

      {/* FULL-BLEED: one listing, every agent */}
      <section id="agents" className="relative mt-32 overflow-hidden rounded-t-[48px] bg-[linear-gradient(160deg,#f4741c_0%,#c44a08_55%,#8f3305_100%)] pb-28 pt-28 text-white">
        <Lines />
        <div className="relative mx-auto max-w-[1240px] px-5 text-center">
          <h2 className={`${h2} mx-auto max-w-[900px] text-[44px] sm:text-[80px]`}>One listing. Every agent.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {[["AgentPay agent", "Live"], ["Claude and any MCP client", "Live"], ["Agents paying by x402", "Next"], ["ChatGPT, Gemini and Muse", "Planned"]].map(([a, b]) => (
              <span key={a} className="inline-flex items-center gap-2 rounded-[12px] bg-white/15 px-3.5 py-2.5 text-[15px] font-medium backdrop-blur-sm">{a}<span className="rounded-[6px] bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold text-[#9a3a06]">{b}</span></span>
            ))}
          </div>
        </div>
        <div className="relative mt-16 space-y-3">
          {[ASKS.slice(0, 4), ASKS.slice(4)].map((row, r) => (
            <div key={r} className={`flex gap-3 ${r ? "pl-24" : "-ml-10"}`}>
              {row.map((q) => (
                <Link key={q} href={`/shop?q=${encodeURIComponent(q)}`} className="flex h-[190px] w-[300px] shrink-0 flex-col justify-between rounded-[24px] bg-[#fff1e6] p-5 text-[#262626] transition-transform hover:-translate-y-1">
                  <span className="text-[18px] font-medium leading-snug tracking-[-0.01em]">&ldquo;{q}&rdquo;</span>
                  <span className="text-[14px] font-semibold text-[#b8470a]">Ask the agent</span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* BENTO */}
      <section className="rounded-t-[48px] bg-[#faf7f3] pb-28 pt-28 -mt-12 relative">
        <div className="mx-auto max-w-[1240px] px-5">
          <h2 className={`${h2} max-w-[700px] text-[36px] sm:text-[52px]`}>Give your business the same reach as the big brands</h2>
          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            <div className="relative overflow-hidden rounded-[32px] bg-[#2b2118] p-8 text-white sm:p-10 lg:col-span-2">
              <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
                <p className="max-w-[460px] text-[24px] font-semibold leading-[1.2] tracking-[-0.02em] sm:text-[30px]">Buyers tell their agent what they need. Your products show up in the plan, and one tap places the order.</p>
                <div className="w-full max-w-[360px] rounded-[26px] bg-[#fbfaf7] p-4 text-[#262626]">
                  <div className="text-[17px] font-semibold tracking-[-0.02em]">Kofi&apos;s back-to-school plan</div>
                  <div className="text-[13px] text-[#6f6f73]">3 shops, all in stock, by Saturday</div>
                  <div className="mt-3 space-y-2">
                    {[["Kids & Co. Tailoring", "2 uniforms", "GH₵520"], ["Step Right Shoes", "School shoes, size 34", "GH₵380"], ["EPP Books Madina", "Class 4 textbooks", "GH₵465"]].map(([a, b, c]) => (
                      <div key={a} className="flex items-center justify-between rounded-[14px] bg-[#f4f2ed] px-3.5 py-2.5 text-[14px]"><span><span className="block font-medium">{a}</span><span className="text-[12.5px] text-[#6f6f73]">{b}</span></span><span className="font-semibold">{c}</span></div>
                    ))}
                  </div>
                  <div className="mt-3 rounded-[14px] bg-[#b8470a] py-3 text-center text-[15px] font-semibold text-white">Approve GH₵1,410</div>
                </div>
              </div>
            </div>
            <div className="relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-[32px] bg-[linear-gradient(150deg,#f4741c,#9a3a06)] p-8 text-white sm:p-10">
              <Lines />
              <div className="relative text-[80px] font-semibold leading-none tracking-[-0.05em]">GH₵</div>
              <p className="relative mt-6 max-w-[360px] text-[22px] font-semibold leading-[1.2] tracking-[-0.02em]">Paid in cedis to your mobile money as soon as delivery is confirmed.</p>
            </div>
            <div className="flex min-h-[380px] flex-col justify-between rounded-[32px] bg-[#f1e6da] p-8 sm:p-10">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#9a3a06" strokeWidth="1.4" strokeLinejoin="round" aria-hidden><path d="M12 2.5l8 3v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10v-6z" /><path d="M8.5 12l2.5 2.5 4.5-5" strokeLinecap="round" /></svg>
              <p className="max-w-[360px] text-[22px] font-semibold leading-[1.2] tracking-[-0.02em]">The buyer&apos;s money waits in escrow, so people order from you with confidence.</p>
            </div>
          </div>
        </div>
      </section>

      {/* PROOF */}
      <section className="bg-white pb-28 pt-28">
        <div className="mx-auto max-w-[1240px] px-5">
          <h2 className={`${h2} text-[36px] sm:text-[52px]`}>Real money movement, open for anyone to check</h2>
          <div className="mt-12 grid overflow-hidden rounded-[32px] bg-[#faf7f3] lg:grid-cols-2">
            <div className="flex flex-col justify-between gap-10 p-8 sm:p-12">
              <div>
                <p className="max-w-[480px] text-[26px] font-semibold leading-[1.2] tracking-[-0.025em] sm:text-[30px]">Every order is held and released by a smart contract on Stellar, not by us.</p>
                <p className="mt-4 text-[16px] text-[#5b5b60]">This sale to Ama&apos;s Kente, our first test seller, ran on Stellar testnet with test USDC.</p>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <a href={`${X}/tx/${TX_FUNDED}`} target="_blank" rel="noreferrer" className="group"><div className="text-[40px] font-semibold tracking-[-0.04em]">76.00</div><div className="text-[14px] text-[#5b5b60]">USDC paid into escrow</div><div className="mt-1 font-mono text-[12px] text-[#b8470a] group-hover:underline">{short(TX_FUNDED, 8)}</div></a>
                <a href={`${X}/tx/${TX_RELEASED}`} target="_blank" rel="noreferrer" className="group"><div className="text-[40px] font-semibold tracking-[-0.04em]">76.00</div><div className="text-[14px] text-[#5b5b60]">USDC released on delivery</div><div className="mt-1 font-mono text-[12px] text-[#b8470a] group-hover:underline">{short(TX_RELEASED, 8)}</div></a>
              </div>
              <a href={`${X}/contract/${contract}`} target="_blank" rel="noreferrer" className="w-fit rounded-[12px] bg-[#262626] px-5 py-3 text-[15px] font-semibold text-white hover:bg-black">Open the escrow contract</a>
            </div>
            <div className="relative min-h-[360px] p-4">
              <img src="/photos/kente-6yd.jpg" alt="Kente cloth, 6 yards, the item in the test sale" className="h-full w-full rounded-[24px] object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* CLOSING CTA */}
      <section className="relative overflow-hidden rounded-t-[48px] bg-[#262626] px-5 pb-28 pt-28 text-center text-white">
        <h2 className={`${h2} mx-auto max-w-[900px] text-[40px] sm:text-[64px]`}>The easiest way to make your business buyable by AI.</h2>
        <p className="mx-auto mt-5 max-w-[520px] text-[17px] text-white/70">Free to list. A small fee only when an order is delivered.</p>
        <div className="mt-10"><LinkForm dark /></div>
      </section>
    </div>
  );
}
