"use client";
import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

export const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

// Layout wrappers. Sections no longer fade in on scroll: motion is kept for things a person does.
export function Stagger({ children, className }: { children: ReactNode; className?: string; delay?: number; gap?: number }) {
  return <div className={className}>{children}</div>;
}
export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

/** Number that counts from its previous value to the new one. */
export function CountUp({ value, decimals = 0, duration = 1.2, className }: { value: number; decimals?: number; duration?: number; className?: string }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [value, inView, mv, duration]);
  return <motion.span ref={ref} className={className}>{text}</motion.span>;
}

export function Press({ children, className, ...rest }: React.ComponentProps<typeof motion.button>) {
  return <motion.button whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} className={className} {...rest}>{children}</motion.button>;
}
