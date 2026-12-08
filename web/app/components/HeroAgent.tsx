"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Homepage hero: the AgentPay shopping agent turning a goal into a plan,
 * and the plan into orders from several businesses. Cycles through goals from
 * different categories to show the agent is not tied to one.
 * Illustrative copy only; the live, working demo is further down the page.
 */
type Line = { shop: string; kind: string; item: string; ghs: number };
type Goal = { ask: string; budget: number; lines: Line[] };

const GOALS: Goal[] = [
  {
    ask: "Restock my household for the month. Keep it under GH₵800.",
    budget: 800,
    lines: [
      { shop: "Osu Fresh Mart", kind: "Grocer", item: "Rice 5kg, oil, tomatoes, eggs", ghs: 412 },
      { shop: "CleanHome Supplies", kind: "Shop", item: "Detergent, soap, tissue", ghs: 186 },
      { shop: "Mama's Kitchen", kind: "Restaurant", item: "Shito and pepper sauce jars", ghs: 96 },
    ],
  },
  {
    ask: "Everything for back-to-school: uniform, shoes, books. GH₵1,500 max.",
    budget: 1500,
    lines: [
      { shop: "Kids & Co. Tailoring", kind: "Fashion", item: "2 uniforms, made to size", ghs: 520 },
      { shop: "Step Right Shoes", kind: "Shop", item: "Black school shoes, size 34", ghs: 380 },
      { shop: "EPP Books Accra", kind: "Bookshop", item: "Class 4 textbook set", ghs: 465 },
    ],
  },
  {
    ask: "A birthday gift and a cake for my mum in Kumasi, delivered Saturday.",
    budget: 1200,
    lines: [
      { shop: "Ama's Kente", kind: "WhatsApp seller", item: "Kente cloth, 6 yards", ghs: 950 },
      { shop: "Sweet Crumbs Bakery", kind: "Bakery", item: "Chocolate cake, 8 inch", ghs: 210 },
    ],
  },
];

const fmt = (n: number) => `GH₵ ${n.toLocaleString("en-GH")}`;

export function HeroAgent() {
  const reduce = useReducedMotion();
  const [g, setG] = useState(0);
  const [stage, setStage] = useState(0); // 0 ask, 1 planning, 2..n lines, n+1 total
  const goal = GOALS[g];
  const last = goal.lines.length + 2;

  useEffect(() => {
    if (reduce) { setStage(last); return; }
    const t = setTimeout(() => {
      if (stage < last) setStage(stage + 1);
      else { setStage(0); setG((g + 1) % GOALS.length); }
    }, stage === 0 ? 900 : stage === 1 ? 1100 : stage === last ? 3600 : 520);
    return () => clearTimeout(t);
  }, [stage, last, g, reduce]);

  const shown = goal.lines.slice(0, Math.max(0, stage - 1));
  const total = goal.lines.reduce((s, l) => s + l.ghs, 0);

  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <span className="flex items-center gap-2 text-[13px] font-medium"><span className="h-2 w-2 rounded-full bg-accent" />AgentPay agent</span>
          <span className="flex gap-1" aria-hidden>{GOALS.map((_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === g ? "bg-accent-ink" : "bg-black/15"}`} />)}</span>
        </div>
        <div className="min-h-[392px] space-y-3 p-5">
          <AnimatePresence mode="wait">
            <motion.div key={g} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }} className="space-y-3">
              <div className="flex justify-end">
                <div className="max-w-[88%] rounded-[16px] rounded-tr-[4px] bg-accent-ink px-3.5 py-2.5 text-[13.5px] leading-snug text-on-accent">{goal.ask}</div>
              </div>

              {stage === 1 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-[12.5px] text-muted">
                  <span className="typing"><span /><span /><span /></span>Planning from what businesses near you have in stock
                </motion.div>
              )}

              {shown.length > 0 && (
                <div className="well space-y-1 p-1.5">
                  {shown.map((l) => (
                    <motion.div key={l.shop} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 380, damping: 30 }} className="flex items-start gap-3 rounded-[10px] bg-surface px-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2"><span className="truncate text-[13px] font-medium">{l.shop}</span><span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-[10.5px] text-muted">{l.kind}</span></div>
                        <div className="truncate text-[12px] text-muted">{l.item}</div>
                      </div>
                      <span className="num shrink-0 text-[13px] font-medium">{fmt(l.ghs)}</span>
                    </motion.div>
                  ))}
                </div>
              )}

              {stage === last && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                  <div className="flex items-baseline justify-between px-1 text-[13px]">
                    <span className="text-muted">{goal.lines.length} businesses · within {fmt(goal.budget)}</span>
                    <span className="num text-[17px] font-semibold">{fmt(total)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-[14px] bg-accent-soft px-4 py-3">
                    <span className="text-[12.5px] leading-snug text-accent-ink">Paid into escrow. Each business is paid when you confirm delivery.</span>
                    <span className="btn-primary btn-sm pointer-events-none">Approve</span>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <p className="mt-3 text-center text-[11.5px] text-faint">Illustration. Try the working agent below.</p>
    </div>
  );
}
