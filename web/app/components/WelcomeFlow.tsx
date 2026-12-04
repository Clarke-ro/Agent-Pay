"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EASE } from "../lib/api";
import { useWalletApp } from "./WalletContext";

const SAMPLE_TOWNS = ["Kumasi", "Accra", "Bonwire", "Tamale"];

const FIELD_CLS = "field";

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
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-hidden bg-paper px-5 py-10 text-ink"
    >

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
              className="headline text-[clamp(2.25rem,8vw,4.5rem)]"
            >
              Welcome to <span className="wordmark">AgentPay</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.6, ease: EASE }}
              className="mt-4 max-w-md text-[17px] leading-relaxed text-muted sm:text-[19px]"
            >
              Put your shop in front of every AI shopping agent, and get paid through escrow on Stellar.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.6, ease: EASE }}
              className="mt-8"
            >
              <button
                type="button"
                onClick={() => setStage("questions")}
                className="btn-primary px-8 py-3.5 text-[17px]"
              >
                Get started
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
              <span className="eyebrow">Three quick questions</span>
              <h2 className="title-1 mt-2">
                Set up your seller shop
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                Then continue on WhatsApp to add products and go live.
              </p>
            </div>

            <div className="card p-6 sm:p-7">
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={fillSample}
                  className="text-[13px] font-medium text-accent hover:underline"
                >
                  Fill with sample
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="q-shop-name" className="mb-1.5 block text-[13px] font-medium text-ink-2">
                    Shop name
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
                  <label htmlFor="q-town" className="mb-1.5 block text-[13px] font-medium text-ink-2">
                    Town or city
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
                        data-active={town === t}
                        className="chip !px-3 !py-1 !text-[12.5px]"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="q-momo" className="mb-1.5 block text-[13px] font-medium text-ink-2">
                    MTN MoMo number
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
                  <div role="alert" className="rounded-[12px] bg-negative-soft px-3.5 py-2.5 text-[13px] text-negative">
                    {err}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="btn-primary mt-2 w-full py-3.5"
                >
                  {busy ? "Opening WhatsApp…" : "Continue on WhatsApp"}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[13px] text-muted">
                <button
                  type="button"
                  onClick={() => setStage("intro")}
                  className="font-medium text-accent hover:underline"
                >
                  Back
                </button>
                <Link href="/demo" className="font-medium text-accent hover:underline">
                  Open existing wallet
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
