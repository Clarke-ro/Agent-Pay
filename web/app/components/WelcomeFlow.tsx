"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EASE } from "../lib/api";
import { useWalletApp } from "./WalletContext";

const SAMPLE_TOWNS = ["Kumasi", "Accra", "Bonwire", "Tamale"];

const FIELD_CLS =
  "w-full appearance-none rounded-xl border border-white/15 bg-[#15181b] px-4 py-3 text-[16px] text-white placeholder:text-[#8b9199]/65 transition-colors outline-none focus:outline-none focus-visible:outline-none focus:border-[#3fcf8e] focus:bg-[#181c20] focus:ring-2 focus:ring-[#3fcf8e]/25 lg:text-[14.5px]";

/**
 * Dedicated Demo Onboarding Entry (/welcome):
 * 1) Dark minimal animated "Welcome to AgentPay" screen (one line + Continue button)
 * 2) Clean 3-question seller setup card
 * 3) Hands off straight into WhatsApp onboarding to add products & publish store
 */
export function WelcomeFlow() {
  const router = useRouter();
  const { startPreOnboard } = useWalletApp();
  const [stage, setStage] = useState<"intro" | "questions">("intro");
  const [shopName, setShopName] = useState("");
  const [town, setTown] = useState("");
  const [momo, setMomo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function fillSample() {
    const suffix = Math.floor(10 + Math.random() * 89);
    setShopName(`Kwame's Kente #${suffix}`);
    setTown("Kumasi");
    setMomo("024 555 0199");
    setErr(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const sName = shopName.trim();
    const sTown = town.trim();
    const digits = momo.replace(/\D/g, "");
    if (!sName) {
      setErr("Enter your shop name to continue.");
      return;
    }
    if (!sTown) {
      setErr("Enter your town or city.");
      return;
    }
    if (digits.length < 9 || digits.length > 15) {
      setErr("Enter a valid mobile money number (e.g. 024 555 0199).");
      return;
    }

    setBusy(true);
    setErr(null);
    try {
      await startPreOnboard({ shopName: sName, town: sTown, momo: momo.trim() });
      router.push("/onboard");
    } catch (ex: any) {
      setErr(ex?.message ?? "Could not start WhatsApp onboarding. Try again.");
      setBusy(false);
    }
  }

  return (
    <div
      data-landing
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-hidden bg-[#08090a] px-5 py-10 text-white"
    >
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(63,207,142,0.14),transparent_65%)]" />

      <AnimatePresence mode="wait">
        {stage === "intro" ? (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative z-10 flex w-full max-w-4xl flex-col items-center text-center"
          >
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.7, ease: EASE }}
              className="whitespace-nowrap font-bold tracking-[-0.025em] text-[clamp(1.6rem,6.4vw,3.75rem)] leading-none text-white [font-stretch:115%]"
            >
              Welcome to <span className="text-[#3fcf8e]">AgentPay</span>
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.6, ease: EASE }}
              className="mt-8"
            >
              <button
                type="button"
                onClick={() => setStage("questions")}
                className="btn-accent rounded-full px-7 py-3 text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3fcf8e]/50"
              >
                Continue →
              </button>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="questions"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="relative z-10 w-full max-w-[420px]"
          >
            <div className="mb-5 text-center">
              <span className="inline-block rounded-full bg-[#3fcf8e]/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#3fcf8e]">
                3 Quick Questions
              </span>
              <h2 className="mt-3 text-[26px] font-bold tracking-tight text-white sm:text-[28px]">
                Set up your seller shop
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#8b9199]">
                Then continue on WhatsApp to add products and go live.
              </p>
            </div>

            <div className="rounded-[24px] border border-white/12 bg-[#0e1012] p-6 sm:p-7">
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={fillSample}
                  className="text-[12px] font-semibold text-[#e0b45a] underline underline-offset-4 hover:brightness-110"
                >
                  Fill sample
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="q-shop-name" className="mb-1.5 block text-[12.5px] font-semibold text-[#dfe7e2]">
                    1. Shop name
                  </label>
                  <input
                    id="q-shop-name"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Efua's Kente House"
                    className={FIELD_CLS}
                  />
                </div>

                <div>
                  <label htmlFor="q-town" className="mb-1.5 block text-[12.5px] font-semibold text-[#dfe7e2]">
                    2. Town or city
                  </label>
                  <input
                    id="q-town"
                    value={town}
                    onChange={(e) => setTown(e.target.value)}
                    placeholder="e.g. Kumasi"
                    className={FIELD_CLS}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {SAMPLE_TOWNS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTown(t)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3fcf8e]/35 ${
                          town === t
                            ? "border-[#3fcf8e] bg-[#3fcf8e]/15 text-[#3fcf8e]"
                            : "border-white/12 bg-white/[0.03] text-[#8b9199] hover:text-white"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="q-momo" className="mb-1.5 block text-[12.5px] font-semibold text-[#dfe7e2]">
                    3. Mobile Money (MTN MoMo) number
                  </label>
                  <input
                    id="q-momo"
                    type="tel"
                    inputMode="tel"
                    value={momo}
                    onChange={(e) => setMomo(e.target.value)}
                    placeholder="e.g. 024 555 0199"
                    className={FIELD_CLS}
                  />
                </div>

                {err && (
                  <div role="alert" className="rounded-xl border border-[#f08a73]/30 bg-[#f08a73]/10 px-3.5 py-2.5 text-[12.5px] text-[#f08a73]">
                    {err}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="btn-accent mt-1 w-full rounded-full py-3 text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3fcf8e]/50"
                >
                  {busy ? "Opening WhatsApp…" : "Continue to WhatsApp →"}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-[12.5px] text-[#8b9199]">
                <button
                  type="button"
                  onClick={() => setStage("intro")}
                  className="hover:text-white"
                >
                  ← Back
                </button>
                <Link href="/demo" className="font-medium text-[#dfe7e2] underline decoration-white/25 underline-offset-4 hover:decoration-[#3fcf8e]">
                  Existing wallet →
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
