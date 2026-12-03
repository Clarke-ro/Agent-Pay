import { config, explorer } from "../config.js";
import { repo } from "../db.js";
import { escrow } from "../escrow/index.js";
import { buyerKp } from "../stellar/index.js";
import { createOrder, HttpError, markPaid } from "../orders.js";

/**
 * Demo buyer agent (BUYER_AGENT=webchat fallback without the LLM): searches the catalog,
 * applies the BUYER_MAX_USDC guardrail, creates the order and pays USDC into escrow with
 * BUYER_SECRET. Runs server-side so the secret never reaches the browser.
 */
export async function agentBuy(input: { productId?: string; query?: string; maxUsdc?: number; deliverTo?: string }) {
  const steps: string[] = [];
  let productId = input.productId;
  if (!productId) {
    const hits = repo.search(input.query ?? "kente", input.maxUsdc);
    steps.push(`search_products("${input.query ?? "kente"}"${input.maxUsdc ? `, max ${input.maxUsdc} USDC` : ""}) → ${hits.length} result(s)`);
    if (!hits.length) throw new HttpError(404, "no matching products");
    productId = hits[0].id;
  }
  const p = repo.product(productId!);
  if (!p) throw new HttpError(404, "product not found");
  if (Number(p.priceUsdc) > config.buyerMaxUsdc) throw new HttpError(400, `guardrail: ${p.priceUsdc} USDC is above BUYER_MAX_USDC=${config.buyerMaxUsdc}`);
  steps.push(`buy_product(${p.id}) → ${p.name}, ${p.priceUsdc} USDC`);
  const buyer = buyerKp();
  const { order } = createOrder(p.id, buyer.publicKey(), input.deliverTo ?? "", "agent");
  steps.push(`order ${order.id} created`);
  const txHash = await escrow.buyerPay(buyer, repo.order(order.id)!);
  steps.push(`paid ${p.priceUsdc} USDC into escrow (${escrow.mode}) → ${explorer("tx", txHash)}`);
  const paid = await markPaid(order.id, txHash);
  steps.push(`server verified payment on-chain → status ${paid.status}`);
  return { order: paid, txHash, steps };
}
