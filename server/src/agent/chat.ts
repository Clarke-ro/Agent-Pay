import { config } from "../config.js";
import { repo } from "../db.js";
import { HttpError } from "../errors.js";

const STOP_WORDS = new Set([
  "find", "buy", "get", "order", "want", "need", "looking", "shop", "please",
  "from", "with", "that", "this", "some", "good", "nice", "gift", "for", "the",
  "and", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "under", "below", "less", "than", "max", "budget", "within", "about",
  "around", "dollars", "dollar", "usdc", "ghs", "cedis", "seller", "sellers",
  "ghana", "kumasi", "bonwire", "accra", "mum", "mom", "dad", "friend",
]);

function parsePrompt(prompt: string): { query: string; maxUsdc?: number; showAll: boolean } {
  const text = prompt.trim();
  if (/^(all|show all|browse|catalog|products|list)/i.test(text)) {
    return { query: "", maxUsdc: undefined, showAll: true };
  }
  const maxMatch = text.match(/\$\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:usdc|dollars?)\b|(?:under|below|max|within|budget)\s*\$?\s*(\d+(?:\.\d+)?)/i);
  const rawMax = maxMatch?.[1] ?? maxMatch?.[2] ?? maxMatch?.[3];
  const maxUsdc = rawMax !== undefined ? Number(rawMax) : undefined;
  const cleaned = text
    .replace(/(?:under|below|less\s+than|max|within|budget(?:\s+of)?)\s*\$?\s*\d+(?:\.\d+)?\s*(?:usdc|dollars?)?/gi, " ")
    .replace(/\$\s*\d+(?:\.\d+)?/g, " ")
    .toLowerCase();
  const words = cleaned.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const specific = words.filter((w) => ["stole", "bag", "clutch", "scarf", "dress", "shirt"].includes(w));
  let query = words[0] ?? "kente";
  if (specific.length && words.includes("kente")) query = `kente ${specific[0]}`;
  else if (specific.length) query = specific[0];
  else if (words.includes("kente")) query = "kente";
  return { query, maxUsdc, showAll: false };
}

function ruleSearch(message: string) {
  const { query, maxUsdc, showAll } = parsePrompt(message);
  let hits = repo.search(showAll ? "" : query, maxUsdc);
  if (!hits.length && query) {
    hits = repo.search("");
    return {
      reply: `No exact match for "${query}"${maxUsdc !== undefined ? ` under $${maxUsdc}` : ""}. Here is everything available right now:`,
      hits: hits.slice(0, 4),
      mode: "rule" as const,
    };
  }
  return {
    reply: `Found ${hits.length} product${hits.length === 1 ? "" : "s"}${maxUsdc !== undefined ? ` within $${maxUsdc}` : ""}. Tap Buy to lock USDC in escrow:`,
    hits: hits.slice(0, 4),
    mode: "rule" as const,
  };
}

function extractJson(raw: string): { reply?: string; productIds?: string[] } | null {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function callLlm(message: string, catalog: any[]) {
  const system = `You are the AgentPay AI Shopping Assistant for Ghana WhatsApp sellers on Stellar.
Live verified catalog (prices in GHS and USDC): ${JSON.stringify(catalog.map((p) => ({
    id: p.id, name: p.name, description: p.description, priceGhs: p.priceGhs, priceUsdc: p.priceUsdc, sellerName: p.sellerName, sellerTown: p.sellerTown,
  })))}
Guardrail: Max ${config.buyerMaxUsdc} USDC per order. Never invent products, prices, or order IDs.
Reply strictly with raw JSON (no markdown): {"reply":"<concise 1-2 sentence answer inviting the user to tap Buy>","productIds":["<matching ids from catalog, up to 4>"]}.`;

  const timeout = AbortSignal.timeout(8000);
  const provider = config.llmProvider;
  const key = config.llmApiKey;

  if (provider === "openai") {
    const model = config.llmModel || "gpt-4o-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: timeout,
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content: message }],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
    const data: any = await res.json();
    const content = data?.choices?.[0]?.message?.content ?? "";
    return { parsed: extractJson(content), provider: "openai" as const, model };
  }

  if (provider === "anthropic") {
    const model = config.llmModel || "claude-3-5-haiku-latest";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: timeout,
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model,
        max_tokens: 350,
        system,
        messages: [{ role: "user", content: message }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
    const data: any = await res.json();
    const content = data?.content?.[0]?.text ?? "";
    return { parsed: extractJson(content), provider: "anthropic" as const, model };
  }

  const model = config.llmModel || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    signal: timeout,
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: message }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data: any = await res.json();
  const content = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return { parsed: extractJson(content), provider: "gemini" as const, model };
}

/** Conversational shopping search: uses LLM when LLM_API_KEY is configured, else falls back cleanly to rule search. */
export async function agentChat(rawMessage: string) {
  const message = rawMessage.trim();
  if (!message) throw new HttpError(400, "message is required");

  const catalog = repo.search("");
  if (!config.llmApiKey) {
    return { ...ruleSearch(message), provider: "rule", model: null };
  }

  try {
    const { parsed, provider, model } = await callLlm(message, catalog);
    if (!parsed || typeof parsed.reply !== "string" || !parsed.reply.trim()) {
      return { ...ruleSearch(message), provider: "rule", model: null };
    }
    const byId = new Map(catalog.map((p: any) => [p.id, p]));
    const picked = Array.isArray(parsed.productIds)
      ? parsed.productIds
          .map((id) => byId.get(id))
          .filter((p: any) => p && Number(p.priceUsdc) <= config.buyerMaxUsdc)
          .slice(0, 4)
      : [];
    return { reply: parsed.reply.trim(), hits: picked, mode: "llm" as const, provider, model };
  } catch (e: any) {
    console.warn(`[agent/chat] ${config.llmProvider} fallback to rule search:`, e?.message ?? e);
    return { ...ruleSearch(message), provider: "rule", model: null };
  }
}
