"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Marketing nav: the same detached frosted pill as the app, floating at the top. */
export function Nav() {
  const path = usePathname();
  if (path !== "/") return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-40 flex justify-center px-3">
      <header className="pointer-events-auto flex w-full max-w-[640px] items-center justify-between gap-2 rounded-full bg-white/80 py-1.5 pl-5 pr-1.5 shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_10px_32px_-8px_rgba(0,0,0,0.22)] backdrop-blur-xl backdrop-saturate-[1.8]">
        <Link href="/" className="wordmark shrink-0 text-[18px]">AgentPay</Link>
        <nav className="flex shrink-0 items-center gap-0.5 text-[13.5px]" aria-label="Main">
          <a href="#how" className="hidden rounded-full px-3 py-2 text-ink-2 transition-colors hover:bg-black/5 hover:text-ink sm:inline">How it works</a>
          <a href="#business" className="hidden rounded-full px-3 py-2 text-ink-2 transition-colors hover:bg-black/5 hover:text-ink sm:inline">Businesses</a>
          <a href="#agents" className="hidden rounded-full px-3 py-2 text-ink-2 transition-colors hover:bg-black/5 hover:text-ink md:inline">Agents</a>
                    <Link href="/shop" className="btn-primary !px-4 !py-2.5 !text-[13.5px]">Try the agent</Link>
        </nav>
      </header>
    </div>
  );
}
