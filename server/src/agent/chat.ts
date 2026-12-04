import { config } from "../config.js";
import { repo } from "../db.js";
import { HttpError } from "../errors.js";

const STOP_WORDS = new Set([
  "find", "buy", "get", "order", "want", "need", "looking", "shop", "please",
  "from", "with", "that", "this", "some", "good", "nice", "gift", "gifts", "for", "the",
  "and", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "under", "below", "less", "than", "max", "budget", "within", "about",
  "around", "dollars", "dollar", "usdc", "ghs", "cedis", "seller", "sellers",
  "ghana", "kumasi", "bonwire", "accra", "mum", "mom", "dad", "friend",
  "what", "which", "who", "how", "why", "can", "could", "would", "should",
  "recommend", "suggest", "anything", "something", "available", "sell", "selling",
  "items", "item", "product", "products", "best", "else", "apart", "you", "your",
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

function extractGeminiText(data: any): string {
  const parts: any[] = data?.candidates?.[0]?.content?.parts ?? [];
  const nonThought = parts
    .filter((p) => !p?.thought && typeof p?.text === "string")
    .map((p) => p.text)
    .join("\n")
    .trim();
  return nonThought || parts.find((p) => typeof p?.text === "string")?.text || "";
}

async function callGeminiModel(model: string, system: string, message: string, key: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const generationConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
    temperature: 0.2,
  };
  if (model.includes("2.5")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }
  const res = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(12_000),
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: message }] }],
      generationConfig,
    }),
  });
  if (!res.ok) {
    const errBody: any = await res.json().catch(() => null);
    const detail = errBody?.error?.message ? `: ${String(errBody.error.message).slice(0, 120)}` : "";
    throw new Error(`Gemini HTTP ${res.status}${detail}`);
  }
  const data: any = await res.json();
  const content = extractGeminiText(data);
  const parsed = extractJson(content);
  if (!parsed || typeof parsed.reply !== "string" || !parsed.reply.trim()) {
    throw new Error(`Gemini returned non-JSON or empty reply (${model})`);
  }
  return { parsed, provider: "gemini" as const, model };
}

async function callLlm(message: string, catalog: any[]) {
  const system = `You are the AgentPay AI Shopping Assistant for Ghana WhatsApp sellers on Stellar.
Live verified catalog across active sellers (prices in GHS and USDC): ${JSON.stringify(catalog.map((p) => ({
    id: p.id, name: p.name, description: p.description, priceGhs: p.priceGhs, priceUsdc: p.priceUsdc, sellerName: p.sellerName, sellerTown: p.sellerTown,
  })))}
Rules: Max ${config.buyerMaxUsdc} USDC per order, buyer pays USDC into Soroban escrow and confirms delivery before seller MoMo settlement. Never invent products, prices, or order IDs.
Reply strictly with raw JSON (no markdown): {"reply":"<helpful 1-3 sentence answer directly addressing the user's question>","productIds":["<matching catalog ids up to 4, or [] if pure Q&A>"]}.`;

  const provider = config.llmProvider;
  const key = config.llmApiKey;

  if (provider === "openai") {
    const model = config.llmModel || "gpt-4o-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(12_000),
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
      signal: AbortSignal.timeout(12_000),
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

  const candidates = Array.from(new Set([config.llmModel || "gemini-2.5-flash", "gemini-2.0-flash"]));
  let lastErr: Error | null = null;
  for (const model of candidates) {
    try {
      return await callGeminiModel(model, system, message, key);
    } catch (e: any) {
      lastErr = e instanceof Error ? e : new Error(String(e));
      console.warn(`[agent/chat] ${model} failed:`, lastErr.message);
    }
  }
  throw lastErr ?? new Error("Gemini call failed");
}

/** Conversational shopping search: uses LLM when LLM_API_KEY is configured, else falls back cleanly to rule search. */
export async function agentChat(rawMessage: string) {
  const message = rawMessage.trim();
  if (!message) throw new HttpError(400, "message is required");

  const catalog = repo.search("");
  if (!config.llmApiKey) {
    return { ...ruleSearch(message), provider: "rule", model: null, fallbackReason: "LLM_API_KEY not set" };
  }

  try {
    const { parsed, provider, model } = await callLlm(message, catalog);
    if (!parsed || typeof parsed.reply !== "string" || !parsed.reply.trim()) {
      return { ...ruleSearch(message), provider: "rule", model: null, fallbackReason: "Empty LLM JSON reply" };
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
    const reason = (e?.message ?? String(e)).slice(0, 140);
    console.warn(`[agent/chat] ${config.llmProvider} fallback to rule search:`, reason);
    return { ...ruleSearch(message), provider: "rule", model: null, fallbackReason: reason };
  }
}
