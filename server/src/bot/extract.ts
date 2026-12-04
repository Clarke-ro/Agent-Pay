import { config } from "../config.js";

function parseAmount(raw: string): number {
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(raw)) return Number(raw.replace(/,/g, ""));
  return Number(raw.replace(",", "."));
}

/** EXTRACT_MODE=text: parse captions like "Kente, 6 yards, 950 cedis" or "Kente stole 250". */
export function extractProduct(caption: string) {
  if (config.extractMode !== "text") console.warn("[extract] vision mode not wired in this build; using text parser");
  const clean = caption.trim().replace(/[.!?]+$/, "").trim();
  const m =
    clean.match(/(?:gh[s₵c]?\s*)?(-?\d{1,3}(?:,\d{3})*(?:\.\d+)?|-?\d+(?:[.,]\d+)?)\s*(?:cedis?|ghs|gh₵)?$/i) ??
    clean.match(/(-?\d{1,3}(?:,\d{3})*(?:\.\d+)?|-?\d+(?:[.,]\d+)?)/);
  if (!m || m.index === undefined || m[1].startsWith("-")) return null;
  const priceGhs = parseAmount(m[1]);
  if (!Number.isFinite(priceGhs) || priceGhs <= 0) return null;
  const before = clean.slice(0, m.index).replace(/(gh[s₵c]?|cedis?)\s*$/i, "").replace(/[,\-–:\s]+$/, "").trim();
  const [head, ...rest] = before.split(",").map((s) => s.trim()).filter(Boolean);
  if (!head) return null;
  const name = /cloth|bag|stole|scarf|dress|shirt/i.test(head) || rest.length === 0 ? head : `${head} cloth`;
  const description = rest.length ? `${name}, ${rest.join(", ")}` : name;
  return { name: rest.length ? `${name}, ${rest.join(", ")}` : name, description, priceGhs, priceUsdc: (priceGhs / config.ghsPerUsdc).toFixed(2) };
}
