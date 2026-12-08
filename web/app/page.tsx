"use client";
import "@fontsource-variable/schibsted-grotesk";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, short } from "./lib/api";

/*
 * Landing page. Deliberately plain, after the careerhound.io reference:
 * one colour hero with a single call to action and the product peeking out
 * of its bottom edge, a before/after comparison, three steps, a call-to-action
 * band, on-chain proof, FAQ. No invented reviews, ratings or user counts.
 */

const BRAND = "#c44a08";
const X = "https://stellar.expert/explorer/testnet";
const FALLBACK_CONTRACT = "CDGQS4GL66HJEN47USL6B77NRYNUXGK3JWGTOXRHOIH45SGI3MJLJWJD";
const TX_FUNDED = "e400ed42a783c4f24cb2d2f472bd828a235da218ad842ed8d24abd2663594d1c";
const TX_RELEASED = "d72680c5642e974aaec3c2b7161f63f8ba2b638bbb63f1dd52fc9a195032ff37";
const font = { fontFamily: '"Schibsted Grotesk Variable", "Helvetica Neue", Arial, sans-serif' };

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const No = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="mt-[3px] shrink-0"><circle cx="12" cy="12" r="10" fill="#ef4444" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>
);
const Yes = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="mt-[3px] shrink-0"><circle cx="12" cy="12" r="10" fill="#16a34a" /><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

function Dots({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden className={`pointer-events-none absolute ${className}`} width="72" height="120" viewBox="0 0 72 120">
      {Array.from({ length: 6 * 10 }).map((_, i) => <circle key={i} cx={6 + (i % 6) * 12} cy={6 + Math.floor(i / 6) * 12} r="1.6" fill="currentColor" />)}
    </svg>
  );
}

/* The product, peeking out of the hero: a seller dashboard with an agent order. */
function ProductShot() {
  const rows = [
    ["Kente cloth, 6 yards", "GH₵950", "In stock"],
    ["Kente stole", "GH₵180", "In stock"],
    ["Smock, adult", "GH₵420", "2 left"],
    ["Kente bag", "GH₵260", "Sold out"],
  ];
  return (
    <div className="relative mx-auto w-full max-w-[880px]">
      <Dots className="-right-10 -top-12 hidden text-white/50 sm:block" />
      <Dots className="-left-12 top-24 hidden text-[#c44a08]/25 sm:block" />
      <div className="grid gap-4 rounded-t-[14px] border border-b-0 border-black/10 bg-[#f6f6f7] p-4 text-left text-[#111827] shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.35)] sm:grid-cols-[200px_1fr]">
        <aside className="hidden rounded-[10px] border border-black/10 bg-white p-4 sm:block">
          <div className="flex items-center gap-2.5">
            <img src="/photos/kente-6yd-card.jpg" alt="" className="h-9 w-9 rounded-full object-cover" />
            <div className="leading-tight"><div className="text-[13px] font-semibold">Ama&apos;s Kente</div><div className="text-[11.5px] text-[#6b7280]">Kumasi</div></div>
          </div>
          <div className="mt-5 space-y-1 text-[12.5px]">
            {["Orders", "Catalog", "Payouts", "Track record"].map((t, i) => (
              <div key={t} className={`rounded-[6px] px-2.5 py-1.5 ${i === 1 ? "bg-[#fdeee3] font-semibold text-[#9a3a06]" : "text-[#4b5563]"}`}>{t}</div>
            ))}
          </div>
          <div className="mt-5 rounded-[8px] bg-[#f0fdf4] p-2.5 text-[11.5px] text-[#166534]">Visible to AI agents</div>
        </aside>
        <div className="space-y-3">
          <div className="rounded-[10px] border border-black/10 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11.5px] font-medium text-[#9a3a06]">New order from an AI agent</div>
                <div className="mt-0.5 text-[15px] font-semibold">Kente cloth, 6 yards</div>
                <div className="text-[12px] text-[#6b7280]">Paid into escrow. Deliver to Adum, Kumasi by Saturday.</div>
              </div>
              <div className="text-[15px] font-semibold">GH₵950</div>
            </div>
            <div className="mt-3 flex gap-2 text-[12px]">
              <span className="rounded-[6px] bg-[#111827] px-3 py-1.5 font-medium text-white">Accept</span>
              <span className="rounded-[6px] border border-black/15 px-3 py-1.5 font-medium">Decline</span>
            </div>
          </div>
          <div className="rounded-[10px] border border-black/10 bg-white">
            <div className="flex items-center justify-between border-b border-black/10 px-4 py-2.5 text-[12px] text-[#6b7280]"><span>Catalog</span><span>Synced from WhatsApp 2 min ago</span></div>
            {rows.map(([a, b, c]) => (
              <div key={a} className="flex items-center justify-between border-b border-black/5 px-4 py-2.5 text-[13px] last:border-0">
                <span>{a}</span>
                <span className="flex items-center gap-4"><span className={`text-[11.5px] ${c === "Sold out" ? "text-[#9ca3af]" : "text-[#16a34a]"}`}>{c}</span><span className="w-[64px] text-right font-medium">{b}</span></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- How it works: one plain example, then three short points ---------- */
const PICKS = [
  { name: "Smokehouse Burger Co.", note: "Best rated, arrives 7:35", price: "$38" },
  { name: "Grill & Bun", note: "Best value, arrives 7:50", price: "$24" },
  { name: "The Patty Lab", note: "Most premium, arrives 8:10", price: "$71" },
];

function AgentChat() {
  return (
    <div className="mx-auto w-full max-w-[520px] rounded-[14px] border border-black/10 bg-white p-5 text-left text-[15px]">
      <div className="ml-auto w-fit max-w-[85%] rounded-[12px] px-4 py-2.5 text-white" style={{ background: BRAND }}>I need the best burger in town under $100, delivered by 8.</div>
      <p className="mt-4 text-[#4b5563]">I compared 14 places that deliver to you. Here are the best three.</p>
      <div className="mt-3 divide-y divide-black/10 border-y border-black/10">
        {PICKS.map((p) => (
          <div key={p.name} className="flex items-center justify-between py-3">
            <div><div className="font-semibold">{p.name}</div><div className="text-[13.5px] text-[#6b7280]">{p.note}</div></div>
            <div className="font-semibold">{p.price}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-[10px] py-3 text-center font-semibold text-white" style={{ background: BRAND }}>Approve $38</div>
    </div>
  );
}

const PEOPLE = [
  { t: "Ask", d: "Say what you want, your budget and when." },
  { t: "Compare", d: "The agent checks menus, prices, reviews and delivery times for you." },
  { t: "Approve", d: "Pick an option. The agent pays and places the order." },
];

const BUSINESS = [
  { t: "Onboard", d: "Paste your website or social link, or upload your menu or price list." },
  { t: "Get recommended", d: "Agents put you forward when someone asks for what you sell." },
  { t: "Get paid", d: "Orders and bookings arrive with payment held. You are paid when it is done." },
];

function Points({ items }: { items: { t: string; d: string }[] }) {
  return (
    <div className="mx-auto mt-16 grid max-w-[900px] gap-10 text-center sm:grid-cols-3">
      {items.map((s) => (
        <div key={s.t}>
          <h3 className="text-[18px] font-semibold">{s.t}</h3>
          <p className="mx-auto mt-2 max-w-[260px] text-[15px] leading-relaxed text-[#6b7280]">{s.d}</p>
        </div>
      ))}
    </div>
  );
}

const FAQ = [
  { q: "What kinds of businesses can join?", a: "Any business that sells something: shops, grocers, restaurants, coffee shops, salons, grocers, retail and local services." },
  { q: "Do I need to know anything about crypto?", a: "No. Buyers pay by card, mobile money or stablecoin, and you are paid out in your local currency." },
  { q: "What does it cost?", a: "Listing is free. We take a small fee only on orders that are delivered." },
  { q: "Which AI agents can buy from me?", a: "Our own AgentPay agent and any agent that speaks MCP, such as Claude, today. ChatGPT, Gemini and others are on the way." },
  { q: "What if a buyer says the order never arrived?", a: "The money stays in escrow until it is sorted out. It is only released to you once delivery is confirmed." },
  { q: "Is this live?", a: "AgentPay is in beta on the Stellar test network. No real money moves yet." },
];

export default function Home() {
  const [contract, setContract] = useState(FALLBACK_CONTRACT);
  const [open, setOpen] = useState<number | null>(0);
  useEffect(() => {
    api<any>("/api/health").then((h) => { const id = String(h?.escrowContract ?? "").split("/").pop(); if (id && id.startsWith("C")) setContract(id); }).catch(() => {});
  }, []);

  return (
    <div data-landing className="bg-white text-[#111827] antialiased" style={font}>
      {/* HERO */}
      <section className="relative overflow-hidden px-5 text-white" style={{ background: BRAND }}>
        <div className="mx-auto max-w-[760px] pb-16 pt-32 text-center sm:pt-40">
          <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[60px]">Make your business buyable by AI&nbsp;agents</h1>
          <p className="mx-auto mt-5 max-w-[520px] text-[18px] leading-relaxed text-white/90">People ask an AI agent for what they want. It finds the best businesses on AgentPay and, once they approve, buys from them.</p>
          <Link href="/onboard" className="mt-9 inline-flex items-center gap-2 rounded-[10px] bg-white px-6 py-3.5 text-[16px] font-semibold text-[#111827] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] transition-transform hover:-translate-y-0.5">List my business <Arrow /></Link>
          <p className="mt-5 text-[14px] text-white/80">Free to list. Now in beta.</p>
        </div>
        <ProductShot />
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="scroll-mt-20 px-5 py-24 text-center sm:py-28">
        <h2 className="text-[30px] font-semibold tracking-[-0.025em] sm:text-[40px]">Ask. Approve. Done.</h2>
        <p className="mx-auto mt-4 max-w-[520px] text-[17px] leading-relaxed text-[#4b5563]">No more opening websites and reading reviews. The agent does the searching and buys once you approve.</p>
        <div className="mt-12"><AgentChat /></div>
        <Points items={PEOPLE} />
      </section>

      {/* FOR BUSINESSES */}
      <section id="business" className="scroll-mt-20 bg-[#f8f8f9] px-5 py-24 text-center sm:py-28">
        <h2 className="text-[30px] font-semibold tracking-[-0.025em] sm:text-[40px]">Be the business agents recommend</h2>
        <p className="mx-auto mt-4 max-w-[560px] text-[17px] leading-relaxed text-[#4b5563]">Restaurants, coffee shops, salons, grocers, retail and local services. List once and every agent can find you and buy from you.</p>
        <Points items={BUSINESS} />
        <Link href="/onboard" className="mt-14 inline-flex items-center gap-2 rounded-[10px] px-6 py-3.5 text-[16px] font-semibold text-white transition-transform hover:-translate-y-0.5" style={{ background: BRAND }}>List my business <Arrow /></Link>
      </section>

      {/* CTA BAND: the buyer side */}
      <section id="buyers" className="scroll-mt-20 px-5 py-24 text-center text-white sm:py-28" style={{ background: BRAND }}>
        <h2 className="text-[30px] font-semibold tracking-[-0.025em] sm:text-[40px]">Ask for anything</h2>
        <p className="mx-auto mt-4 max-w-[480px] text-[17px] text-white/90">A burger, a coffee order, a haircut on Saturday. Tell the agent, approve, done.</p>
        <Link href="/shop" className="mt-9 inline-flex min-w-[220px] items-center justify-center gap-2 rounded-[10px] bg-white px-6 py-3.5 text-[16px] font-semibold text-[#111827] transition-transform hover:-translate-y-0.5">Try the agent <Arrow /></Link>
        <p className="mt-4 text-[13px] text-white/75">Test money only during the beta</p>
      </section>

      {/* PROOF */}
      <section className="px-5 py-24 sm:py-28">
        <div className="mx-auto grid max-w-[880px] items-center gap-8 rounded-[14px] border border-black/10 p-6 sm:grid-cols-[220px_1fr] sm:p-8">
          <img src="/photos/kente-6yd.jpg" alt="Kente cloth, 6 yards, the item in the test sale" className="aspect-square w-full rounded-[10px] object-cover" />
          <div>
            <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Every payment is held by a contract, not by us</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#4b5563]">Payments run on Stellar, a proven payments network. Our first test sale, to Ama&apos;s Kente, ran on testnet with test USDC. Anyone can check it.</p>
            <div className="mt-5 grid gap-2 text-[14px] sm:grid-cols-2">
              <a href={`${X}/tx/${TX_FUNDED}`} target="_blank" rel="noreferrer" className="rounded-[8px] bg-[#f8f8f9] px-3.5 py-2.5 hover:bg-[#f1f1f3]"><span className="block font-medium">76 USDC paid into escrow</span><span className="font-mono text-[12px] text-[#9a3a06]">{short(TX_FUNDED, 8)}</span></a>
              <a href={`${X}/tx/${TX_RELEASED}`} target="_blank" rel="noreferrer" className="rounded-[8px] bg-[#f8f8f9] px-3.5 py-2.5 hover:bg-[#f1f1f3]"><span className="block font-medium">76 USDC released on delivery</span><span className="font-mono text-[12px] text-[#9a3a06]">{short(TX_RELEASED, 8)}</span></a>
            </div>
            <a href={`${X}/contract/${contract}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#9a3a06] hover:underline">Open the escrow contract <Arrow /></a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-[#f8f8f9] px-5 py-24 sm:py-28">
        <h2 className="text-center text-[30px] font-semibold tracking-[-0.025em] sm:text-[40px]">Frequently asked questions</h2>
        <div className="mx-auto mt-12 max-w-[680px] divide-y divide-black/10 border-y border-black/10">
          {FAQ.map((f, i) => (
            <div key={f.q}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[16.5px] font-semibold">
                {f.q}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className={`shrink-0 transition-transform ${open === i ? "rotate-45" : ""}`}><path d="M12 5v14M5 12h14" /></svg>
              </button>
              {open === i && <p className="-mt-1 pb-5 text-[15.5px] leading-relaxed text-[#4b5563]">{f.a}</p>}
            </div>
          ))}
        </div>
        <div className="mt-14 text-center">
          <Link href="/onboard" className="inline-flex items-center gap-2 rounded-[10px] px-6 py-3.5 text-[16px] font-semibold text-white transition-transform hover:-translate-y-0.5" style={{ background: BRAND }}>List my business <Arrow /></Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#14100c] px-5 pb-10 pt-16 text-[14px] text-white/70">
        <div className="mx-auto grid max-w-[1120px] gap-10 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <div className="text-[17px] font-semibold text-white">AgentPay</div>
            <p className="mt-2 max-w-[300px]">Every business, buyable by AI agents.</p>
          </div>
          <div>
            <div className="font-semibold text-white">For businesses</div>
            <ul className="mt-3 space-y-2"><li><Link href="/onboard" className="hover:text-white">List your business</Link></li><li><a href="#how" className="hover:text-white">How it works</a></li></ul>
          </div>
          <div>
            <div className="font-semibold text-white">For buyers</div>
            <ul className="mt-3 space-y-2"><li><Link href="/shop" className="hover:text-white">Try the agent</Link></li><li><a href={`${X}/contract/${contract}`} target="_blank" rel="noreferrer" className="hover:text-white">Escrow contract</a></li></ul>
          </div>
        </div>
        <div className="mx-auto mt-14 max-w-[1120px] border-t border-white/10 pt-6 text-[12.5px] text-white/50">Beta on Stellar testnet. WhatsApp and mobile money payouts are simulated, so no real money moves.</div>
      </footer>
    </div>
  );
}
