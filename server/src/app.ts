import express from "express";
import cors from "cors";
import { config, explorer } from "./config.js";
import { repo, featuredSellerId, DEFAULT_SELLER } from "./db.js";
import { subscribe } from "./events.js";
import { confirmDelivery, createOrder, HttpError, markPaid, markShipped, refund, view } from "./orders.js";
import { getCredit } from "./credit/index.js";
import { handleMessage, onboardingState } from "./bot/onboarding.js";
import { agentBuy } from "./agent/buyer.js";
import { whatsapp } from "./notify.js";
import { platformKp, payoutKp, buyerKp, usdcBalance } from "./stellar/index.js";

export const app = express();
app.use(cors());
app.use(express.json());

const h = (fn: (req: express.Request, res: express.Response) => Promise<unknown> | unknown) =>
  async (req: express.Request, res: express.Response) => {
    try { const out = await fn(req, res); if (out !== undefined) res.json(out); }
    catch (e: any) {
      const status = e instanceof HttpError ? e.status : 500;
      console.error(`[${req.method} ${req.path}]`, e?.message ?? e);
      res.status(status).json({ error: e?.message ?? String(e) });
    }
  };

app.get("/api/health", h(async () => {
  const addr = (f: () => any) => { try { return f().publicKey(); } catch { return null; } };
  const buyer = addr(buyerKp), payout = addr(payoutKp);
  return {
    ok: true, network: "testnet",
    modes: { escrow: config.escrowMode, payment: config.paymentMode, payout: config.payoutMode, momo: config.momoMode, extract: config.extractMode },
    escrowContract: config.escrowContractId ? explorer("contract", config.escrowContractId) : null,
    accounts: { platform: addr(platformKp), payout, buyer },
    balances: { buyerUsdc: buyer ? await usdcBalance(buyer).catch(() => "?") : null, payoutUsdc: payout ? await usdcBalance(payout).catch(() => "?") : null },
  };
}));

// Catalog (BUILD.md §7.2)
app.get("/api/products/search", h((req) => {
  const q = String(req.query.q ?? "");
  const max = req.query.maxUsdc ? Number(req.query.maxUsdc) : undefined;
  return repo.search(q, max);
}));
app.get("/api/sellers", h(() => repo.sellers()));

// Which seller the demo pages show (the last one onboarded, else the seeded seller).
const featuredView = () => {
  const s = repo.seller(featuredSellerId())!;
  return { sellerId: s.id, name: s.name, town: s.town, isDefault: s.id === DEFAULT_SELLER };
};
app.get("/api/demo", h(() => featuredView()));
app.post("/api/demo/featured", h((req) => {
  const id = String(req.body?.sellerId ?? DEFAULT_SELLER);
  if (!repo.seller(id)) throw new HttpError(404, "seller not found");
  repo.setSetting("featuredSeller", id);
  return featuredView();
}));
app.get("/api/sellers/:id", h((req) => {
  const s = repo.seller(req.params.id); if (!s) throw new HttpError(404, "seller not found");
  const { momoNumber, chatId, ...pub } = s; return pub;
}));
app.get("/api/sellers/:id/catalog", h((req) => {
  const s = repo.seller(req.params.id); if (!s) throw new HttpError(404, "seller not found");
  const { momoNumber, chatId, ...pub } = s;
  return { seller: pub, products: repo.productsBySeller(s.id) };
}));
app.get("/api/sellers/:id/credit", h((req) => getCredit(req.params.id)));
app.get("/api/sellers/:id/messages", h((req) => repo.messages(req.params.id)));
app.get("/api/sellers/:id/orders", h((req) => repo.ordersBySeller(req.params.id).map(view)));

// Orders
app.post("/api/orders", h((req) => createOrder(req.body.productId, req.body.buyerAddress, req.body.deliverTo, req.body.channel)));
app.post("/api/orders/:id/pay", h((req) => markPaid(req.params.id, String(req.body.txHash ?? ""))));
app.post("/api/orders/:id/ship", h((req) => markShipped(req.params.id)));
app.post("/api/orders/:id/confirm", h((req) => confirmDelivery(req.params.id)));
app.post("/api/orders/:id/refund", h((req) => refund(req.params.id)));
app.get("/api/orders/:id", h((req) => { const o = repo.order(req.params.id); if (!o) throw new HttpError(404, "order not found"); return view(o); }));

// Demo buyer agent (server-side signer; see agent/buyer.ts)
app.post("/api/agent/buy", h((req) => agentBuy(req.body ?? {})));

// Simulated WhatsApp onboarding (CHAT_CHANNEL simulated in /web/onboard)
app.post("/api/onboard/message", h((req) => {
  const { chatId = "demo-phone", text = "", imageUrl } = req.body ?? {};
  return { replies: handleMessage(String(chatId), String(text), imageUrl), state: onboardingState(String(chatId)) };
}));
// Seller replying SHIPPED/DELIVERED from the phone page
app.post("/api/sellers/:id/reply", h((req) => {
  const text = String(req.body.text ?? "").trim();
  const open = repo.ordersBySeller(req.params.id).find((o) => o.status === "paid");
  if (/^(shipped|delivered)$/i.test(text) && open) return markShipped(open.id);
  whatsapp(req.params.id, text, "in");
  return { ok: true };
}));

app.get("/api/events", (req, res) => subscribe(res));
