import { config, explorer } from "../config.js";
import { repo } from "../db.js";
import { escrow } from "../escrow/index.js";
import { buyerKp, usdcBalance } from "../stellar/index.js";
import { createOrder, HttpError, markPaid } from "../orders.js";

/**
 * Demo buyer agent (BUYER_AGENT=webchat fallback without the LLM): searches the catalog,
 * applies the BUYER_MAX_USDC guardrail, creates the order and pays USDC into escrow with
 * BUYER_SECRET. Runs server-side so the secret never reaches the browser.
 */
// Limits how often the public "Approve purchase" button can spend the demo wallet.
const recent: number[] = [];
function rateLimit() {
  const now = Date.now();
  while (recent.length && now - recent[0] > 3_600_000) recent.shift();
  if (recent.length >= config.agentBuysPerHour) throw new HttpError(429, `Demo limit reached (${config.agentBuysPerHour} agent purchases per hour). Try again shortly.`);
  recent.push(now);
}

export async function agentBuy(input: { productId?: string; query?: string; maxUsdc?: number; deliverTo?: string }) {
  const steps: string[] = [];
  let productId = input.productId;
  if (!productId) {
    const query = input.query ?? "kente";
    const hits = repo.search(query, input.maxUsdc);
    steps.push(`search_products("${query}"${input.maxUsdc !== undefined ? `, max ${input.maxUsdc} USDC` : ""}) → ${hits.length} result(s)`);
    if (!hits.length) throw new HttpError(404, "no matching products");
    productId = hits[0].id;
  }
  const p = repo.product(productId!);
  if (!p || p.active === 0) throw new HttpError(404, "product not found");
  if (Number(p.priceUsdc) > config.buyerMaxUsdc) throw new HttpError(400, `guardrail: ${p.priceUsdc} USDC is above BUYER_MAX_USDC=${config.buyerMaxUsdc}`);
  steps.push(`buy_product(${p.id}) → ${p.name}, ${p.priceUsdc} USDC`);
  const buyer = buyerKp();
  const balance = Number(await usdcBalance(buyer.publicKey()).catch(() => "NaN"));
  if (Number.isFinite(balance) && balance < Number(p.priceUsdc))
    throw new HttpError(402, `The demo buyer wallet has ${balance.toFixed(2)} testnet USDC, less than ${p.priceUsdc}. Top it up with npm run setup:testnet.`);
  rateLimit();
  const { order } = createOrder(p.id, buyer.publicKey(), input.deliverTo ?? "", "agent");
  steps.push(`order ${order.id} created`);
  let txHash: string;
  try {
    txHash = await escrow.buyerPay(buyer, repo.order(order.id)!);
  } catch (e) {
    recent.pop();
    throw e;
  }
  repo.updateOrder(order.id, { tx: { pay: txHash.toLowerCase() } });
  steps.push(`paid ${p.priceUsdc} USDC into escrow (${escrow.mode}) → ${explorer("tx", txHash)}`);
  const paid = await markPaid(order.id, txHash);
  steps.push(`server verified payment on-chain → status ${paid.status}`);
  return { order: paid, txHash, steps };
}
