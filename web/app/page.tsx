"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, short } from "./lib/api";
import { HeroPhone } from "./components/HeroPhone";

const X = "https://stellar.expert/explorer/testnet";
const FALLBACK_CONTRACT = "CDGQS4GL66HJEN47USL6B77NRYNUXGK3JWGTOXRHOIH45SGI3MJLJWJD";
const PROOF = [
  { k: "Agent pays into escrow", sub: "76.00 USDC, buyer to contract", h: "e400ed42a783c4f24cb2d2f472bd828a235da218ad842ed8d24abd2663594d1c" },
  { k: "Escrow releases on delivery", sub: "76.00 USDC, contract to payout", h: "d72680c5642e974aaec3c2b7161f63f8ba2b638bbb63f1dd52fc9a195032ff37" },
];

const LOOP = [
  { t: "She joins on WhatsApp", d: "Shop name, town, MoMo number, then a photo and a price for each product. The bot turns it into a catalog any AI agent can read." },
  { t: "An agent pays into escrow", d: "The buyer approves. Their agent finds her, checks the budget and pays USDC into a Soroban escrow contract. We never hold the money." },
  { t: "Delivery releases it", d: "She ships, the buyer confirms, and the contract releases the USDC. Refunds and a delivery deadline are built into the contract." },
  { t: "Cedis out, credit up", d: "She's paid in cedis on mobile money, and the contract counts the sale toward a credit record a lender can check." },
];

const STATUS = [
  ["Escrow, USDC and credit score", "Live on testnet", "Our Soroban contract and Circle's testnet USDC. The score is read from the contract's own record."],
  ["Buyer agent and MCP tools", "Live on testnet", "search_products and buy_product, with a server-side wallet capped at 100 USDC per order."],
  ["WhatsApp onboarding", "Simulated", "Same bot logic as the webhook, shown on screen instead of a real phone number."],
  ["Cedi payout to MoMo", "Simulated", "The USDC really reaches the payout account; the anchor's cedi conversion and the MoMo credit are mocked."],
  ["x402 payments", "Next", "Agents pay the escrow directly today. x402 is the next integration."],
] as const;

export default function Overview() {
  const [contract, setContract] = useState(FALLBACK_CONTRACT);
  useEffect(() => { api<any>("/api/health").then((h) => { const id = String(h?.escrowContract ?? "").split("/").pop(); if (id?.startsWith("C")) setContract(id); }).catch(() => {}); }, []);

  return (
    <div data-landing>
      {/* Hero */}
      <section className="border-b border-line bg-forest text-bone-on-forest">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.2fr_minmax(0,380px)] lg:py-20">
          <div>
            <h1 className="headline max-w-[15ch] text-[46px] text-white sm:text-[68px]">WhatsApp sellers, paid by AI shopping agents.</h1>
            <p className="mt-6 max-w-[52ch] text-[19px] leading-relaxed opacity-90">AI agents already buy things for people, but only from stores with a website and a checkout they can use. AgentPay puts sellers who only have WhatsApp and mobile money in front of those agents, holds the payment in escrow on Stellar, and pays them in cedis.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/demo" className="btn-primary px-6 py-3 text-[16px]">Run the demo</Link>
              <a href="#how" className="btn-on-forest px-6 py-3 text-[16px]">How it works</a>
            </div>
          </div>
          <HeroPhone />
        </div>
      </section>

      {/* Problem */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-[32px] font-bold leading-tight [font-stretch:115%] sm:text-[40px]">To an AI agent, she doesn&apos;t exist.</h2>
          <p className="mt-5 max-w-[56ch] text-[18px] leading-relaxed text-muted">Ama sells kente in Kumasi. Her customers message her on WhatsApp and pay with MTN MoMo. An agent asked to &ldquo;buy kente from Ghana&rdquo; can&apos;t read her catalog or pay her, so it buys from a big store instead.</p>
        </div>
        <ul className="divide-y divide-line border-y border-line text-[17px] leading-relaxed">
          <li className="py-5"><strong className="text-[22px]">11%</strong> of small businesses are ready for AI agents to buy from them. <span className="text-muted">Visa and PYMNTS, 2026.</span></li>
          <li className="py-5"><strong className="text-[22px]">0</strong> of the sellers who only use WhatsApp and mobile money can be found or paid by one today.</li>
          <li className="py-5"><strong className="text-[22px]">1 to 2%</strong> of each agent sale is our fee. Dollars come in from anywhere; cedis go out to MoMo.</li>
        </ul>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-16 border-t border-line bg-lightpaper">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-[32px] font-bold leading-tight [font-stretch:115%] sm:text-[40px]">How a sale works</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {LOOP.map((s, i) => (
              <li key={s.t} className="border-t-[3px] border-forest pt-5">
                <div className="text-[15px] font-bold text-gold-deep">Step {i + 1}</div>
                <h3 className="mt-1 text-[20px] font-bold leading-snug">{s.t}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-muted">{s.d}</p>
                <Link href={`/demo?step=${i + 1}`} className="link mt-3 inline-block text-[15px] font-semibold">Try this step</Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* What's real */}
      <section id="proof" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-20">
        <h2 className="text-[32px] font-bold leading-tight [font-stretch:115%] sm:text-[40px]">What&apos;s real and what&apos;s simulated</h2>
        <p className="mt-4 max-w-[60ch] text-[18px] leading-relaxed text-muted">Everything runs on Stellar testnet. Open the transactions yourself.</p>
        <div className="mt-8 overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-[16px]">
            <thead className="bg-soft text-[14px] text-muted"><tr><th className="px-5 py-3 font-semibold">Part</th><th className="px-5 py-3 font-semibold">Status</th><th className="hidden px-5 py-3 font-semibold md:table-cell">Detail</th></tr></thead>
            <tbody className="divide-y divide-line">
              {STATUS.map(([a, b, c]) => (
                <tr key={a} className="align-top">
                  <td className="px-5 py-4 font-semibold">{a}<div className="mt-1 text-[14px] font-normal text-muted md:hidden">{c}</div></td>
                  <td className="whitespace-nowrap px-5 py-4"><span className={`rounded-md px-2 py-1 text-[13px] font-semibold ${b === "Live on testnet" ? "bg-accent-soft text-accent" : b === "Simulated" ? "bg-gold/15 text-gold" : "bg-soft text-muted"}`}>{b}</span></td>
                  <td className="hidden px-5 py-4 text-muted md:table-cell">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {PROOF.map((p) => (
            <li key={p.h}><a href={`${X}/tx/${p.h}`} target="_blank" rel="noreferrer" className="block h-full rounded-xl border border-line bg-surface p-5 hover:border-ink">
              <div className="text-[15px] text-muted">{p.k}</div>
              <div className="mt-1 text-[18px] font-bold">{p.sub}</div>
              <div className="mono mt-3 text-accent underline underline-offset-4">{short(p.h, 12)}</div>
            </a></li>
          ))}
          <li><a href={`${X}/contract/${contract}`} target="_blank" rel="noreferrer" className="block h-full rounded-xl bg-forest p-5 text-bone-on-forest hover:bg-forest-2">
            <div className="text-[15px] opacity-80">Escrow contract (Soroban, Rust)</div>
            <div className="mt-1 text-[18px] font-bold text-white">pay, confirm, refund, release on timeout</div>
            <div className="mono mt-3 text-gold underline underline-offset-4">{short(contract, 12)}</div>
          </a></li>
        </ul>
      </section>

      {/* Call to action */}
      <section className="border-b border-line bg-forest text-bone-on-forest">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-14">
          <div>
            <h2 className="headline text-[32px] text-white sm:text-[44px]">See it end to end</h2>
            <p className="mt-2 text-[17px] opacity-85">Four steps, about three minutes, real testnet USDC.</p>
          </div>
          <Link href="/demo" className="btn-primary px-6 py-3 text-[16px]">Run the demo</Link>
        </div>
      </section>
    </div>
  );
}
