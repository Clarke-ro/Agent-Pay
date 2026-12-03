"use client";
import { useEffect, useState } from "react";
import { api, DEMO_SELLER } from "./api";

export type Featured = { sellerId: string; name: string; town: string; isDefault: boolean };

/** The seller the demo is about: the one onboarded last, else the seeded seller. */
export function useFeatured() {
  const [f, setF] = useState<Featured>({ sellerId: DEMO_SELLER, name: "Ama's Kente", town: "Kumasi", isDefault: true });
  useEffect(() => {
    let live = true;
    const load = () => api<Featured>("/api/demo").then((d) => live && setF(d)).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => { live = false; clearInterval(t); };
  }, []);
  return f;
}
