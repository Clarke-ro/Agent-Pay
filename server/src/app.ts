import express from "express";
import cors from "cors";
import { config, explorer } from "./config.js";
import { repo, featuredSellerId, DEFAULT_SELLER } from "./db.js";
import { subscribe } from "./events.js";
import { confirmDelivery, createOrder, HttpError, markPaid, markShipped, refund, view } from "./orders.js";
import { getCredit } from "./credit/index.js";
import { handleMessage, onboardingState } from "./bot/onboarding.js";
import { agentBuy } from "./agent/buyer.js";
import { agentChat } from "./agent/chat.js";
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
    modes: {
      escrow: config.escrowMode,
      payment: config.paymentMode,
      payout: config.payoutMode,
      momo: config.momoMode,
      extract: config.extractMode,
      llm: config.llmApiKey ? config.llmProvider : "rule",
    },
    escrowContract: config.escrowContractId ? explorer("contract", config.escrowContractId) : null,
    accounts: { platform: addr(platformKp), payout, buyer },
    balances: { buyerUsdc: buyer ? await usdcBalance(buyer).catch(() => "?") : null, payoutUsdc: payout ? await usdcBalance(payout).catch(() => "?") : null },
  };
}));

// Catalog (BUILD.md §7.2)
app.get("/api/products/search", h((req) => {
  const q = String(req.query.q ?? "");
  let max: number | undefined;
  if (req.query.maxUsdc !== undefined && req.query.maxUsdc !== "") {
    max = Number(req.query.maxUsdc);
    if (!Number.isFinite(max) || max < 0) throw new HttpError(400, "maxUsdc must be a non-negative number");
  }
  return repo.search(q, max);
}));
app.get("/api/products/:id", h((req) => {
  const p = repo.product(req.params.id);
  if (!p || p.active === 0) throw new HttpError(404, "product not found");
  const s = repo.seller(p.sellerId);
  if (!s || !s.active) throw new HttpError(404, "product not found");
  return { ...p, sellerName: s.name, sellerTown: s.town };
}));
app.get("/api/sellers", h(() => repo.sellers().map(publicSeller)));

const requireSeller = (id: string) => {
  const s = repo.seller(id);
  if (!s) throw new HttpError(404, "seller not found");
  return s;
};
const publicSeller = ({ momoNumber: _m, chatId: _c, ...pub }: ReturnType<typeof requireSeller>) => pub;

// Which seller the demo pages show (the last one onboarded, else the seeded seller).
const featuredView = () => {
  const s = repo.seller(featuredSellerId());
  if (!s) throw new HttpError(404, "no sellers available — run `npm run seed`");
  return { sellerId: s.id, name: s.name, town: s.town, isDefault: s.id === DEFAULT_SELLER };
};
app.get("/api/demo", h(() => featuredView()));
app.post("/api/demo/featured", h((req) => {
  const id = String(req.body?.sellerId ?? DEFAULT_SELLER);
  requireSeller(id);
  repo.setSetting("featuredSeller", id);
  return featuredView();
}));
app.get("/api/sellers/:id", h((req) => publicSeller(requireSeller(req.params.id))));
app.get("/api/sellers/:id/catalog", h((req) => {
  const pub = publicSeller(requireSeller(req.params.id));
  return { seller: pub, products: repo.productsBySeller(pub.id) };
}));
app.get("/api/sellers/:id/credit", h((req) => {
  requireSeller(req.params.id);
  return getCredit(req.params.id);
}));
app.get("/api/sellers/:id/messages", h((req) => {
  requireSeller(req.params.id);
  return repo.messages(req.params.id);
}));
app.get("/api/sellers/:id/orders", h((req) => {
  requireSeller(req.params.id);
  return repo.ordersBySeller(req.params.id).map(view);
}));

// Orders
app.get("/api/orders", h((req) => {
  const sellerId = req.query.sellerId ? String(req.query.sellerId) : null;
  const list = sellerId ? repo.ordersBySeller(sellerId) : repo.allOrders();
  return list.map(view);
}));
app.post("/api/orders", h((req) => {
  const body = req.body ?? {};
  return createOrder(body.productId, body.buyerAddress, body.deliverTo, body.channel);
}));
app.post("/api/orders/:id/pay", h((req) => {
  const body = req.body ?? {};
  return markPaid(req.params.id, String(body.txHash ?? ""));
}));
app.post("/api/orders/:id/ship", h((req) => markShipped(req.params.id)));
app.post("/api/orders/:id/confirm", h((req) => confirmDelivery(req.params.id)));
app.post("/api/orders/:id/refund", h((req) => refund(req.params.id)));
app.get("/api/orders/:id", h((req) => { const o = repo.order(req.params.id); if (!o) throw new HttpError(404, "order not found"); return view(o); }));

// Demo buyer agent (server-side signer; see agent/buyer.ts & agent/chat.ts)
app.post("/api/agent/buy", h((req) => agentBuy(req.body ?? {})));
app.post("/api/agent/chat", h((req) => agentChat(String(req.body?.message ?? ""))));

// Simulated WhatsApp onboarding (CHAT_CHANNEL simulated in /web/onboard)
app.post("/api/onboard/message", h((req) => {
  const { chatId = "demo-phone", text = "", imageUrl } = req.body ?? {};
  return { replies: handleMessage(String(chatId), String(text), imageUrl), state: onboardingState(String(chatId)) };
}));
// Seller replying SHIPPED/DELIVERED from the phone page
app.post("/api/sellers/:id/reply", h((req) => {
  requireSeller(req.params.id);
  const text = String(req.body?.text ?? "").trim();
  if (!text) throw new HttpError(400, "text is required");
  const requestedId = req.body?.orderId ? String(req.body.orderId) : null;
  const sellerOrders = repo.ordersBySeller(req.params.id);
  const open = requestedId
    ? sellerOrders.find((o) => o.id === requestedId && o.status === "paid")
    : sellerOrders.find((o) => o.status === "paid");
  if (/^(shipped|delivered)$/i.test(text) && open) return markShipped(open.id);
  whatsapp(req.params.id, text, "in");
  return { ok: true };
}));

app.get("/api/events", (req, res) => subscribe(res));
