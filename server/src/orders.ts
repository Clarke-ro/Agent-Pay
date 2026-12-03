import { customAlphabet } from "nanoid";
import { config, explorer } from "./config.js";
import { repo, type Order } from "./db.js";
import { escrow } from "./escrow/index.js";
import { emit } from "./events.js";
import { whatsapp } from "./notify.js";
import { startPayout } from "./payout/index.js";
import { recordRelease } from "./credit/index.js";

const nid = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 12);
export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

const ghs = (n: number) => `GH₵ ${n.toLocaleString("en-GH")}`;

export function view(o: Order) {
  const product = repo.product(o.productId);
  const seller = repo.seller(o.sellerId);
  const links: Record<string, string> = {};
  for (const [k, v] of Object.entries(o.tx)) if (v && /^[0-9a-f]{64}$/.test(v)) links[k] = explorer("tx", v);
  if (config.escrowMode === "soroban" && config.escrowContractId) links.escrowContract = explorer("contract", config.escrowContractId);
  return { ...o, product, seller: seller && { id: seller.id, name: seller.name, town: seller.town }, links, escrowMode: escrow.mode, orderPage: `${config.webUrl}/orders/${o.id}` };
}

export function createOrder(productId: string, buyerAddress: string, deliverTo = "", channel = "agent") {
  if (config.paymentMode === "x402") throw new HttpError(501, "PAYMENT_MODE=x402 is not implemented in this build; use PAYMENT_MODE=direct");
  const p = repo.product(productId);
  if (!p) throw new HttpError(404, "product not found");
  if (!/^G[A-Z2-7]{55}$/.test(buyerAddress)) throw new HttpError(400, "buyerAddress must be a Stellar G... address");
  const now = new Date();
  const order: Order = {
    id: `ord_${nid()}`, productId, sellerId: p.sellerId, buyerAddress, amountUsdc: p.priceUsdc, amountGhs: p.priceGhs,
    status: "created", escrowRef: null, deadline: new Date(now.getTime() + config.escrowTimeoutSecs * 1000).toISOString(),
    tx: {}, deliverTo, channel, createdAt: now.toISOString(), shippedAt: null, releasedAt: null,
  };
  repo.insertOrder(order);
  emit("order.created", { orderId: order.id });
  return { order: view(order), payment: escrow.instructions(order) };
}

export async function markPaid(id: string, txHash: string) {
  const o = repo.order(id);
  if (!o) throw new HttpError(404, "order not found");
  if (o.status !== "created") throw new HttpError(409, `order is ${o.status}`);
  if (!/^[0-9a-f]{64}$/i.test(txHash)) throw new HttpError(400, "txHash required");
  if (!repo.claimTx(txHash.toLowerCase())) throw new HttpError(409, "tx hash already used");
  const { escrowRef, lockTx } = await escrow.verifyAndLock(o, txHash.toLowerCase());
  const next = repo.updateOrder(id, { status: "paid", escrowRef, tx: { pay: txHash.toLowerCase(), ...(lockTx ? { lock: lockTx } as any : {}) } });
  const p = repo.product(o.productId)!;
  whatsapp(o.sellerId, `🛒 New order from an AI agent: ${p.name} x1, ${ghs(o.amountGhs)}.${o.deliverTo ? ` Deliver to: ${o.deliverTo}.` : ""} Order ${o.id}. ${o.amountUsdc} USDC is locked in escrow. Reply SHIPPED when it's on the way.`);
  emit("order.paid", { orderId: id, txHash });
  return view(next);
}

export function markShipped(id: string) {
  const o = repo.order(id);
  if (!o) throw new HttpError(404, "order not found");
  if (o.status !== "paid") throw new HttpError(409, `order is ${o.status}`);
  const next = repo.updateOrder(id, { status: "shipped", shippedAt: new Date().toISOString() });
  whatsapp(o.sellerId, "SHIPPED", "in");
  whatsapp(o.sellerId, `👍 Marked as shipped. We'll pay you as soon as the buyer confirms delivery.`);
  emit("order.shipped", { orderId: id });
  return view(next);
}

export async function confirmDelivery(id: string) {
  const o = repo.order(id);
  if (!o) throw new HttpError(404, "order not found");
  if (o.status !== "paid" && o.status !== "shipped") throw new HttpError(409, `order is ${o.status}`);
  const { hash, confirmedBy } = await escrow.release(o);
  let next = repo.updateOrder(id, { status: "released", releasedAt: new Date().toISOString(), tx: { release: hash } });
  emit("order.released", { orderId: id, txHash: hash, confirmedBy });
  const credit = await recordRelease(o.sellerId, id, hash);
  whatsapp(o.sellerId, `📈 Credit passport updated: score ${credit.score} (${credit.ordersCompleted} verified orders on Stellar).`);
  emit("credit.updated", { sellerId: o.sellerId, score: credit.score });
  await startPayout(next);
  next = repo.order(id)!;
  return { ...view(next), confirmedBy, credit: { score: credit.score, ordersCompleted: credit.ordersCompleted, attestation: credit.attestation } };
}

export async function refund(id: string) {
  const o = repo.order(id);
  if (!o) throw new HttpError(404, "order not found");
  if (o.status !== "paid" && o.status !== "shipped") throw new HttpError(409, `order is ${o.status}`);
  const hash = await escrow.refund(o);
  const next = repo.updateOrder(id, { status: "refunded", tx: { refund: hash } });
  emit("order.refunded", { orderId: id, txHash: hash });
  return view(next);
}
