export const API = process.env.NEXT_PUBLIC_API_URL ?? "";

export async function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + path, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) }, cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
  return j as T;
}
export const post = <T = any>(path: string, body?: unknown) => api<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });

export const ghs = (n: number) => `GH₵ ${Number(n).toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;
export const short = (s: string, n = 6) => (s && s.length > 2 * n ? `${s.slice(0, n)}…${s.slice(-n)}` : s);
export const DEMO_SELLER = "sel_amaskente";
export const EASE = [0.16, 1, 0.3, 1] as const;

const PROMPT_STOP = new Set([
  "find", "buy", "get", "order", "want", "need", "looking", "shop", "please",
  "from", "with", "that", "this", "some", "good", "nice", "gift", "for", "the",
  "and", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "under", "below", "less", "than", "max", "budget", "within", "about",
  "around", "dollars", "dollar", "usdc", "ghs", "cedis", "seller", "sellers",
  "ghana", "kumasi", "bonwire", "accra", "mum", "mom", "dad", "friend",
]);

/** Extract budget cap and meaningful search terms from a natural-language buyer prompt. */
export function parseBuyerPrompt(prompt: string): { query: string; maxUsdc?: number } {
  const maxMatch = prompt.match(/\$\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:usdc|dollars?)\b|(?:under|below|max|within|budget)\s*\$?\s*(\d+(?:\.\d+)?)/i);
  const rawMax = maxMatch?.[1] ?? maxMatch?.[2] ?? maxMatch?.[3];
  const maxUsdc = rawMax !== undefined ? Number(rawMax) : undefined;
  const cleaned = prompt
    .replace(/(?:under|below|less\s+than|max|within|budget(?:\s+of)?)\s*\$?\s*\d+(?:\.\d+)?\s*(?:usdc|dollars?)?/gi, " ")
    .replace(/\$\s*\d+(?:\.\d+)?/g, " ")
    .toLowerCase();
  const words = cleaned.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !PROMPT_STOP.has(w));
  const specific = words.filter((w) => ["stole", "bag", "clutch", "scarf", "dress", "shirt"].includes(w));
  if (specific.length && words.includes("kente")) return { query: `kente ${specific[0]}`, maxUsdc };
  if (specific.length) return { query: specific[0], maxUsdc };
  if (words.includes("kente")) return { query: "kente", maxUsdc };
  return { query: words[0] ?? "kente", maxUsdc };
}

export const usd = (n: number | string) => Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
