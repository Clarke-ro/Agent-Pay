import { config } from "../config.js";

/** EXTRACT_MODE=text: parse captions like "Kente, 6 yards, 950 cedis" or "Kente stole 250". */
export function extractProduct(caption: string) {
  if (config.extractMode !== "text") console.warn("[extract] vision mode not wired in this build; using text parser");
  const m = caption.match(/(?:gh[s₵c]?\s*)?(\d+(?:[.,]\d+)?)\s*(?:cedis?|ghs|gh₵)?\s*$/i) ?? caption.match(/(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const priceGhs = Number(m[1].replace(",", "."));
  const before = caption.slice(0, m.index).replace(/(gh[s₵c]?|cedis?)\s*$/i, "").replace(/[,\-–:\s]+$/, "").trim();
  const [head, ...rest] = before.split(",").map((s) => s.trim()).filter(Boolean);
  if (!head) return null;
  const name = /cloth|bag|stole|scarf|dress|shirt/i.test(head) || rest.length === 0 ? head : `${head} cloth`;
  const description = rest.length ? `${name}, ${rest.join(", ")}` : name;
  return { name: rest.length ? `${name}, ${rest.join(", ")}` : name, description, priceGhs, priceUsdc: (priceGhs / config.ghsPerUsdc).toFixed(2) };
}
