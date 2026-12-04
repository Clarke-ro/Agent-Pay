"use client";
import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

export const fadeUp = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };

export function Stagger({ children, className, delay = 0, gap = 0.07 }: { children: ReactNode; className?: string; delay?: number; gap?: number }) {
  return (
    <motion.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}>
      {children}
    </motion.div>
  );
}
export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} variants={fadeUp} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>{children}</motion.div>;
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

/** Soft fade-and-rise on mount. Use once per block; respects reduced motion via MotionConfig. */
export function Rise({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}

export function Press({ children, className, ...rest }: React.ComponentProps<typeof motion.button>) {
  return <motion.button whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} className={className} {...rest}>{children}</motion.button>;
}

/**
 * Fit: keeps one line of text inside its card by shrinking the font size when the value is too wide.
 * Never wraps, never truncates, never overflows. `max` is the size used when it fits.
 */
export function Fit({ children, max, min = 11, className = "" }: { children: ReactNode; max: number; min?: number; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const fit = () => {
      i.style.fontSize = `${max}px`;
      const need = i.scrollWidth, have = o.clientWidth;
      const size = need > have && have > 0 ? Math.max(min, Math.floor(max * (have / need) * 10) / 10) : max;
      i.style.fontSize = `${size}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [max, min]);
  return (
    <div ref={outer} className={`min-w-0 max-w-full overflow-hidden whitespace-nowrap ${className}`}>
      <span ref={inner} className="inline-block whitespace-nowrap leading-[1.1]" style={{ fontSize: max }}>{children}</span>
    </div>
  );
}
