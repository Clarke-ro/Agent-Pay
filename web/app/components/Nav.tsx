"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Marketing header: frosted, sticky, one wordmark and one action. */
export function Nav() {
  const path = usePathname();
  if (path !== "/") return null;
  return (
    <header className="frosted hairline-b sticky top-0 z-30">
      <div className="mx-auto flex h-12 max-w-[1080px] items-center justify-between gap-4 px-5 sm:h-14">
        <Link href="/" className="wordmark text-[19px]">AgentPay</Link>
        <nav className="flex shrink-0 items-center gap-1 text-[13px]" aria-label="Main">
          <a href="#how" className="hidden rounded-full px-3 py-1.5 text-ink-2 transition-colors hover:text-ink sm:inline">How it works</a>
          <a href="#passport" className="hidden rounded-full px-3 py-1.5 text-ink-2 transition-colors hover:text-ink sm:inline">Credit passport</a>
          <Link href="/shop" className="hidden rounded-full px-3 py-1.5 text-ink-2 transition-colors hover:text-ink md:inline">Shop</Link>
          <Link href="/welcome" className="btn-primary btn-sm ml-1">Try the demo</Link>
        </nav>
      </div>
    </header>
  );
}
