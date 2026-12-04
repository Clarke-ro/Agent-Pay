"use client";
import { useEffect, useState } from "react";

type ViewportBox = { height: number | null; offsetTop: number };

/**
 * Tracks mobile window.visualViewport height/offset so iOS Safari's onscreen
 * keyboard never overlays fixed chat composers (`WhatsAppView`, `AgentChatbot`).
 * Returns `{ height: null, offsetTop: 0 }` on desktop (`>= 1024px`).
 */
export function useVisualViewport(): ViewportBox {
  const [box, setBox] = useState<ViewportBox>({ height: null, offsetTop: 0 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      if (window.innerWidth >= 1024) {
        setBox((prev) => (prev.height === null && prev.offsetTop === 0 ? prev : { height: null, offsetTop: 0 }));
        return;
      }
      const nextHeight = Math.round(vv.height);
      const nextOffset = Math.max(0, Math.round(vv.offsetTop));
      setBox((prev) =>
        prev.height === nextHeight && prev.offsetTop === nextOffset
          ? prev
          : { height: nextHeight, offsetTop: nextOffset },
      );
    };

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return box;
}
