"use client";
import { motion, useMotionValue, animate, useTransform } from "motion/react";
import { useEffect } from "react";
import { CountUp } from "./Motion";

/** Credit score from 300 to 850, drawn as a three-quarter ring. */
export function CreditRing({
  score,
  tierLabel,
  className = "w-56",
  compact = false,
  darkCard = false,
}: {
  score: number;
  tierLabel?: string;
  className?: string;
  compact?: boolean;
  darkCard?: boolean;
}) {
  const pct = Math.max(0, Math.min(1, (score - 300) / 550));
  const R = 92;
  const C = 2 * Math.PI * R * 0.75;
  const mv = useMotionValue(0);
  const dash = useTransform(mv, (p) => `${C * p} ${2 * Math.PI * R}`);
  useEffect(() => {
    const c = animate(mv, pct, { duration: 1.6, ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [pct, mv]);
  const band = tierLabel ?? (score >= 650 ? "Strong" : score >= 450 ? "Building" : "Early record");

  return (
    <div className={`relative mx-auto aspect-square ${className}`}>
      <svg viewBox="0 0 220 220" className="h-full w-full rotate-[135deg]">
        <circle
          cx="110"
          cy="110"
          r={R}
          fill="none"
          stroke={darkCard ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.07)"}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${C} ${2 * Math.PI * R}`}
        />
        <motion.circle
          cx="110"
          cy="110"
          r={R}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="10"
          strokeLinecap="round"
          style={{ strokeDasharray: dash }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className={`${compact ? "text-[36px]" : "text-[58px] sm:text-[64px]"} num font-display font-semibold leading-none tracking-[-0.03em] ${darkCard ? "text-white" : ""}`}>
          <CountUp value={score} duration={1.6} />
        </div>
        {!compact && (
          <div className={`mt-2 max-w-[115px] text-center text-[11px] leading-tight sm:max-w-none sm:text-[13px] ${darkCard ? "text-white/75" : "text-muted"}`}>
            {band}, out of 850
          </div>
        )}
      </div>
    </div>
  );
}
