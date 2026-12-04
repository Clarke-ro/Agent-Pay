"use client";
import Link from "next/link";
import { motion } from "motion/react";

export type NavItem = { href: string; label: string; active: boolean; badge?: number };

/**
 * The one navigation for the app: a detached, frosted pill that floats above the content.
 * Bottom of the screen on phones (respecting the home-indicator inset), top on desktop.
 * The orange indicator slides between destinations.
 */
export function FloatingNav({ items, split = 3, hidden = false }: { items: NavItem[]; split?: number; hidden?: boolean }) {
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 bottom-[calc(0.625rem+env(safe-area-inset-bottom))] lg:bottom-auto lg:top-4 ${hidden ? "max-lg:hidden" : ""}`}
    >
      <nav
        aria-label="App navigation"
        className="pointer-events-auto flex max-w-full select-none items-center gap-0.5 rounded-full bg-white/80 p-1.5 shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_10px_32px_-8px_rgba(0,0,0,0.22)] backdrop-blur-xl backdrop-saturate-[1.8]"
      >
        <Link href="/" aria-label="AgentPay home" className="wordmark mr-1 hidden shrink-0 px-3.5 text-[17px] lg:block">
          AgentPay
        </Link>
        {items.map((it, i) => (
          <div key={it.label} className="flex items-center">
            {i === split && <span aria-hidden className="mx-1 hidden h-4 w-px bg-black/10 sm:block" />}
            <Link
              href={it.href}
              aria-current={it.active ? "page" : undefined}
              className={`relative flex h-10 items-center whitespace-nowrap rounded-full px-[clamp(0.5rem,2.6vw,1rem)] text-[clamp(12px,3.3vw,14px)] font-medium transition-colors duration-200 ${
                it.active ? "text-white" : "text-ink-2 hover:text-ink"
              }`}
            >
              {it.active && (
                <motion.span
                  layoutId="floating-nav-indicator"
                  className="absolute inset-0 rounded-full bg-accent-ink shadow-[0_2px_8px_-2px_rgba(196,74,8,0.55)]"
                  transition={{ type: "spring", stiffness: 520, damping: 38, mass: 0.8 }}
                />
              )}
              <span className="relative">{it.label}</span>
              {!!it.badge && (
                <span
                  className={`absolute -right-0.5 -top-0.5 z-10 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-semibold leading-none num ring-2 ring-white ${
                    it.active ? "bg-ink text-white" : "bg-accent-ink text-white"
                  }`}
                >
                  {it.badge > 9 ? "9+" : it.badge}
                </span>
              )}
            </Link>
          </div>
        ))}
      </nav>
    </div>
  );
}
