import { StrKey } from "@stellar/stellar-sdk";
import { customAlphabet } from "nanoid";
import { config, explorer } from "./config.js";
import { db, repo, type Order } from "./db.js";
import { HttpError } from "./errors.js";
import { escrow } from "./escrow/index.js";
import { emit } from "./events.js";
import { whatsapp } from "./notify.js";
import { startPayout } from "./payout/index.js";
import { getCredit, recordRelease } from "./credit/index.js";

export { HttpError };

const nid = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 12);
const ghs = (n: number) => `GH₵ ${n.toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;

const orderLocks = new Map<string, Promise<unknown>>();
const inFlightTx = new Set<string>();

function withOrderLock<T>(id: string, task: () => Promise<T>): Promise<T> {
  const run = (orderLocks.get(id) ?? Promise.resolve()).catch(() => {}).then(task);
  const tail = run.catch(() => {});
  orderLocks.set(id, tail);
  tail.then(() => { if (orderLocks.get(id) === tail) orderLocks.delete(id); });
  return run;
}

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
  if (typeof productId !== "string" || !productId.trim()) throw new HttpError(400, "productId is required");
  if (typeof buyerAddress !== "string" || !StrKey.isValidEd25519PublicKey(buyerAddress)) {
    throw new HttpError(400, "buyerAddress must be a valid Stellar G... address");
  }
  const p = repo.product(productId);
  if (!p || p.active === 0) throw new HttpError(404, "product not found");
  const seller = repo.seller(p.sellerId);
  if (!seller || !seller.active) throw new HttpError(409, "seller is not active");
  const now = new Date();
  const order: Order = {
    id: `ord_${nid()}`, productId, sellerId: p.sellerId, buyerAddress, amountUsdc: p.priceUsdc, amountGhs: p.priceGhs,
    status: "created", escrowRef: null, deadline: new Date(now.getTime() + config.escrowTimeoutSecs * 1000).toISOString(),
    tx: {}, deliverTo, channel, createdAt: now.toISOString(), shippedAt: null, releasedAt: null,
  };
  const payment = escrow.instructions(order);
  repo.insertOrder(order);
  emit("order.created", { orderId: order.id });
  return { order: view(order), payment };
}

export async function markPaid(id: string, txHash: string) {
  if (!/^[0-9a-f]{64}$/i.test(txHash)) throw new HttpError(400, "txHash required");
  const hash = txHash.toLowerCase();
  return withOrderLock(id, async () => {
    const o = repo.order(id);
    if (!o) throw new HttpError(404, "order not found");
    if (o.status !== "created") throw new HttpError(409, `order is ${o.status}`);
    if (repo.isTxUsed(hash) || inFlightTx.has(hash)) throw new HttpError(409, "tx hash already used");
    inFlightTx.add(hash);
    let next: Order;
    try {
      const { escrowRef, lockTx } = await escrow.verifyAndLock(o, hash);
      next = db.transaction(() => {
        if (!repo.claimTx(hash)) throw new HttpError(409, "tx hash already used");
        return repo.updateOrder(id, { status: "paid", escrowRef, tx: { pay: hash, ...(lockTx ? { lock: lockTx } : {}) } });
      })();
    } finally {
      inFlightTx.delete(hash);
    }
    const p = repo.product(o.productId)!;
    whatsapp(o.sellerId, `New order from an AI agent: ${p.name} x1, ${ghs(o.amountGhs)}.${o.deliverTo ? ` Deliver to: ${o.deliverTo}.` : ""} Order ${o.id}. ${o.amountUsdc} USDC is locked in escrow. Reply SHIPPED when it's on the way.`);
    emit("order.paid", { orderId: id, txHash: hash, sellerId: o.sellerId, productName: p.name });
    return view(next);
  });
}

export function markShipped(id: string) {
  return withOrderLock(id, async () => {
    const o = repo.order(id);
    if (!o) throw new HttpError(404, "order not found");
    if (o.status !== "paid") throw new HttpError(409, `order is ${o.status}`);
    const next = repo.updateOrder(id, { status: "shipped", shippedAt: new Date().toISOString() });
    whatsapp(o.sellerId, "SHIPPED", "in");
    whatsapp(o.sellerId, `Marked as shipped. We'll pay you as soon as the buyer confirms delivery.`);
    const p = repo.product(o.productId);
    emit("order.shipped", { orderId: id, sellerId: o.sellerId, productName: p?.name ?? o.id });
    return view(next);
  });
}

export async function confirmDelivery(id: string) {
  return withOrderLock(id, async () => {
    const o = repo.order(id);
    if (!o) throw new HttpError(404, "order not found");
    if (o.status !== "paid" && o.status !== "shipped") throw new HttpError(409, `order is ${o.status}`);
    const before = await getCredit(o.sellerId).catch(() => null);
    const { hash, confirmedBy } = await escrow.release(o);
    let next = repo.updateOrder(id, { status: "released", releasedAt: new Date().toISOString(), tx: { release: hash } });
    emit("order.released", { orderId: id, txHash: hash, confirmedBy });
    const credit = await recordRelease(o.sellerId, id, hash);
    whatsapp(o.sellerId, `Credit passport updated: score ${credit.score} (${credit.ordersCompleted} verified orders on Stellar).`);
    emit("credit.updated", { sellerId: o.sellerId, score: credit.score });
    await startPayout(next);
    next = repo.order(id)!;
    return {
      ...view(next),
      confirmedBy,
      credit: {
        score: credit.score,
        previousScore: before?.score ?? 300,
        ordersCompleted: credit.ordersCompleted,
        creditLimitUsdc: credit.creditLimitUsdc,
        tier: credit.tier?.name,
        attestation: credit.attestation,
      },
    };
  });
}

export async function refund(id: string) {
  return withOrderLock(id, async () => {
    const o = repo.order(id);
    if (!o) throw new HttpError(404, "order not found");
    if (o.status !== "paid" && o.status !== "shipped") throw new HttpError(409, `order is ${o.status}`);
    const hash = await escrow.refund(o);
    const next = repo.updateOrder(id, { status: "refunded", tx: { refund: hash } });
    emit("order.refunded", { orderId: id, txHash: hash });
    return view(next);
  });
}
