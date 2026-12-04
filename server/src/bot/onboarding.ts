import { customAlphabet } from "nanoid";
import { config } from "../config.js";
import { db, repo } from "../db.js";
import { extractProduct } from "./extract.js";

const nid = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 10);
type Draft = { name?: string; town?: string; momo?: string; products: { name: string; description: string; priceGhs: number; priceUsdc: string; imageUrl: string }[]; sellerId?: string };

const load = (chatId: string): { state: string; data: Draft } => {
  const r: any = db.prepare("SELECT * FROM onboarding WHERE chatId=?").get(chatId);
  return r ? { state: r.state, data: JSON.parse(r.data) } : { state: "new", data: { products: [] } };
};
const save = (chatId: string, state: string, data: Draft) =>
  db.prepare("INSERT INTO onboarding (chatId,state,data) VALUES (?,?,?) ON CONFLICT(chatId) DO UPDATE SET state=excluded.state, data=excluded.data")
    .run(chatId, state, JSON.stringify(data));

const toE164 = (s: string): string | null => {
  const d = s.replace(/\D/g, "");
  if (d.length < 9 || d.length > 15) return null;
  return d.startsWith("233") ? `+${d}` : d.startsWith("0") ? `+233${d.slice(1)}` : `+${d}`;
};

const safeImageUrl = (url?: string) => {
  if (typeof url !== "string") return "";
  const u = url.trim();
  return /^(\/photos\/|https?:\/\/)/i.test(u) ? u : "";
};

/** WhatsApp onboarding script from BUILD.md §7.7. Returns the bot's replies. */
export function handleMessage(chatId: string, text: string, imageUrl?: string): string[] {
  const { state, data } = load(chatId);
  const t = (text ?? "").trim();
  const reply = (next: string, ...msgs: string[]) => { save(chatId, next, data); return msgs; };

  if (/^(hi|hello|start|restart)$/i.test(t) || state === "new" || (state === "live" && /^(hi|hello)$/i.test(t))) {
    data.products = []; delete data.sellerId;
    return reply("name", "Welcome to AgentPay. What's your shop name?");
  }
  switch (state) {
    case "name":
      if (!t) return reply("name", "Please send your shop name.");
      data.name = t; return reply("town", "Which town are you in?");
    case "town":
      if (!t) return reply("town", "Which town are you in?");
      data.town = t; return reply("momo", "What MoMo number should we pay you on?");
    case "momo": {
      const momo = toE164(t);
      if (!momo) return reply("momo", "Please send a valid mobile money number (e.g. 024 123 4567).");
      data.momo = momo;
      return reply("products", "Send a photo of each product with the name and price in the caption. Type DONE when finished.");
    }
    case "products": {
      if (/^done$/i.test(t)) {
        if (!data.products.length) return reply("products", "Send at least one photo with a caption first.");
        const list = data.products.map((p) => `• ${p.name} — GH₵ ${p.priceGhs} (≈ ${p.priceUsdc} USDC)`).join("\n");
        return reply("confirm", `Here's your shop: ${data.products.length} product(s).\n${list}\nReply OK to go live.`);
      }
      const p = extractProduct(t);
      if (!p) return reply("products", "I couldn't read a price. Try a caption like: Kente, 6 yards, 950 cedis");
      data.products.push({ ...p, imageUrl: safeImageUrl(imageUrl) });
      return reply("products", `Added: ${p.name} — GH₵ ${p.priceGhs} (≈ ${p.priceUsdc} USDC). Next photo or DONE?`);
    }
    case "confirm": {
      if (!/^ok$/i.test(t)) return reply("confirm", "Reply OK to go live, or HI to start again.");
      // Re-onboarding a shop with the same name updates it instead of adding a duplicate (rehearsals).
      const existing = repo.sellerByName(data.name!);
      const seller = { id: existing?.id ?? `sel_${nid()}`, name: data.name!, town: data.town!, momoNumber: data.momo!, chatChannel: "whatsapp" as const, chatId, country: "GH" as const, currency: "GHS" as const, active: true, createdAt: existing?.createdAt ?? new Date().toISOString() };
      if (existing) { repo.updateSeller(seller); repo.hideProductsBySeller(seller.id); } else repo.insertSeller(seller);
      const sellerId = seller.id;
      for (const p of data.products) repo.insertProduct({ id: `prd_${nid()}`, sellerId, ...p });
      repo.setSetting("featuredSeller", sellerId);
      data.sellerId = sellerId;
      return reply("live", `You're live. AI shopping agents can now find and pay you.\nListing: ${config.webUrl}/sellers/${sellerId}`);
    }
    default: return reply(state, "Type HI to set up a new shop.");
  }
}
export const onboardingState = (chatId: string) => load(chatId);
