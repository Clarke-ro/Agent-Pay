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

const BEFORE = [
  "Customers ask “is this still available?” in your DMs, one by one.",
  "A separate setup for every app and platform.",
  "High commissions on every order.",
  "Waiting days to be paid.",
  "Buyers worry they will be scammed, so many never pay.",
];
const AFTER = [
  "AI agents read your live stock and prices and order for the buyer.",
  "One listing reaches every agent.",
  "Free to list. A small fee only when an order is delivered.",
  "Paid in cedis to mobile money once delivery is confirmed.",
  "Every payment waits in escrow, so buyers pay with confidence.",
];

const STEPS = [
  { n: "1", t: "Paste your link", d: "Your website, Instagram or WhatsApp catalog, or a photo of your price list. We build the listing; you check it." },
  { n: "2", t: "Take orders where you already work", d: "Orders arrive on WhatsApp. Accept with one tap. Sold out? Send a message and every agent knows." },
  { n: "3", t: "Get paid in cedis", d: "When the buyer confirms delivery, the money lands in your mobile money. You never touch crypto." },
];

const FAQ = [
  { q: "What kinds of businesses can join?", a: "Any business that sells something: shops, grocers, restaurants, bakeries, fashion, pharmacies, phone shops, services and WhatsApp sellers. We are starting in Accra." },
  { q: "Do I need to know anything about crypto?", a: "No. Buyers can pay by card, mobile money or USDC. You are paid in cedis to your mobile money." },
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
        <header className="mx-auto flex max-w-[1120px] items-center justify-between py-5">
          <Link href="/" className="text-[19px] font-semibold tracking-[-0.02em]">AgentPay</Link>
          <Link href="/shop" className="rounded-[8px] border border-white/60 px-3.5 py-1.5 text-[14px] font-medium transition-colors hover:bg-white/10">Try the agent</Link>
        </header>
        <div className="mx-auto max-w-[760px] pb-16 pt-14 text-center sm:pt-20">
          <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[60px]">Make your business buyable by AI&nbsp;agents</h1>
          <p className="mx-auto mt-5 max-w-[520px] text-[18px] leading-relaxed text-white/90">AI agents find you, order from you and pay. You get cedis on mobile money.</p>
          <Link href="/onboard" className="mt-9 inline-flex items-center gap-2 rounded-[10px] bg-white px-6 py-3.5 text-[16px] font-semibold text-[#111827] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] transition-transform hover:-translate-y-0.5">List my business <Arrow /></Link>
          <p className="mt-5 text-[14px] text-white/80">Free to list. Starting in Accra. Beta on Stellar testnet.</p>
        </div>
        <ProductShot />
      </section>

      {/* COMPARISON */}
      <section className="px-5 py-24 sm:py-28">
        <h2 className="text-center text-[30px] font-semibold tracking-[-0.025em] sm:text-[40px]">Tired of chasing every sale?</h2>
        <div className="mx-auto mt-14 grid max-w-[900px] gap-12 sm:grid-cols-2 sm:gap-16">
          <div>
            <h3 className="text-[16px] font-semibold text-[#374151]">Selling today</h3>
            <ul className="mt-5 space-y-3.5 text-[15.5px] text-[#4b5563]">{BEFORE.map((t) => <li key={t} className="flex gap-3"><No />{t}</li>)}</ul>
          </div>
          <div>
            <h3 className="text-[16px] font-semibold text-[#374151]">Selling with AgentPay</h3>
            <ul className="mt-5 space-y-3.5 text-[15.5px] text-[#111827]">{AFTER.map((t) => <li key={t} className="flex gap-3"><Yes />{t}</li>)}</ul>
          </div>
        </div>
      </section>

      {/* STEPS */}
      <section id="how" className="bg-[#f8f8f9] px-5 py-24 sm:py-28">
        <h2 className="text-center text-[30px] font-semibold tracking-[-0.025em] sm:text-[40px]">Live in three steps</h2>
        <div className="mx-auto mt-14 grid max-w-[1040px] gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-[12px] border border-black/10 bg-white p-6">
              <div className="grid h-9 w-9 place-items-center rounded-full text-[15px] font-semibold text-white" style={{ background: BRAND }}>{s.n}</div>
              <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.01em]">{s.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#4b5563]">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BAND: the buyer side */}
      <section className="px-5 py-24 text-center text-white sm:py-28" style={{ background: BRAND }}>
        <h2 className="text-[30px] font-semibold tracking-[-0.025em] sm:text-[40px]">Shopping, not selling?</h2>
        <p className="mx-auto mt-4 max-w-[480px] text-[17px] text-white/90">Tell the AgentPay agent what you need and your budget. It plans from shops that have it in stock, and you approve once.</p>
        <Link href="/shop" className="mt-9 inline-flex min-w-[220px] items-center justify-center gap-2 rounded-[10px] bg-white px-6 py-3.5 text-[16px] font-semibold text-[#111827] transition-transform hover:-translate-y-0.5">Try the agent <Arrow /></Link>
        <p className="mt-4 text-[13px] text-white/75">Test money only during the beta</p>
      </section>

      {/* PROOF */}
      <section className="px-5 py-24 sm:py-28">
        <div className="mx-auto grid max-w-[880px] items-center gap-8 rounded-[14px] border border-black/10 p-6 sm:grid-cols-[220px_1fr] sm:p-8">
          <img src="/photos/kente-6yd.jpg" alt="Kente cloth, 6 yards, the item in the test sale" className="aspect-square w-full rounded-[10px] object-cover" />
          <div>
            <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Every payment is held by a contract, not by us</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#4b5563]">Our first test sale, to Ama&apos;s Kente in Kumasi, ran on Stellar testnet with test USDC. Anyone can check it.</p>
            <div className="mt-5 grid gap-2 text-[14px] sm:grid-cols-2">
              <a href={`${X}/tx/${TX_FUNDED}`} target="_blank" rel="noreferrer" className="rounded-[8px] bg-[#f8f8f9] px-3.5 py-2.5 hover:bg-[#f1f1f3]"><span className="block font-medium">76 USDC paid into escrow</span><span className="font-mono text-[12px] text-[#9a3a06]">{short(TX_FUNDED, 8)}</span></a>
              <a href={`${X}/tx/${TX_RELEASED}`} target="_blank" rel="noreferrer" className="rounded-[8px] bg-[#f8f8f9] px-3.5 py-2.5 hover:bg-[#f1f1f3]"><span className="block font-medium">76 USDC released on delivery</span><span className="font-mono text-[12px] text-[#9a3a06]">{short(TX_RELEASED, 8)}</span></a>
            </div>
            <a href={`${X}/contract/${contract}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#9a3a06] hover:underline">Open the escrow contract <Arrow /></a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-[#f8f8f9] px-5 py-24 sm:py-28">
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
            <p className="mt-2 max-w-[300px]">Every business, buyable by AI agents. Starting in Accra.</p>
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
