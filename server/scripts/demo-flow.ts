/**
 * Scripted end-to-end run against a running server (npm run dev:server):
 * buyer agent searches → creates order → pays USDC into escrow on Stellar testnet →
 * seller marks shipped → buyer confirms delivery → escrow releases → mock MoMo payout →
 * credit passport goes up. Prints testnet explorer links.
 */
import { config, explorer } from "../src/config.js";
import { escrow } from "../src/escrow/index.js";
import { buyerKp, usdcBalance, payoutKp } from "../src/stellar/index.js";

const API = process.env.AGENTPAY_API ?? `http://localhost:${config.port}`;
const SELLER = process.env.SELLER_ID ?? "sel_amaskente";
const call = async (method: string, path: string, body?: unknown) => {
  const r = await fetch(API + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j: any = await r.json();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${j.error}`);
  return j;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const buyer = buyerKp();
  console.log(`API ${API} | escrow mode: ${escrow.mode}`);
  const [buyerBefore, payoutBefore] = [await usdcBalance(buyer.publicKey()), await usdcBalance(payoutKp().publicKey())];
  console.log(`Buyer USDC ${buyerBefore} | Payout USDC ${payoutBefore}`);

  const before = await call("GET", `/api/sellers/${SELLER}/credit`);
  console.log(`\n[1] Credit score BEFORE: ${before.score} (orders on-chain: ${before.ordersCompleted}, volume ${before.volumeUsdc} USDC, source ${before.source})`);

  const hits = await call("GET", `/api/products/search?q=kente&maxUsdc=80`);
  const p = hits.find((h: any) => h.sellerId === SELLER) ?? hits[0];
  console.log(`[2] search_products("kente", <=80 USDC) → ${hits.length} hits; picking ${p.name} from ${p.sellerName}, ${p.sellerTown} — GH₵ ${p.priceGhs} = ${p.priceUsdc} USDC`);

  const { order, payment } = await call("POST", "/api/orders", { productId: p.id, buyerAddress: buyer.publicKey(), deliverTo: "Mum, Adum, Kumasi" });
  console.log(`[3] Order ${order.id} created (status ${order.status}); pay ${payment.amount} USDC to ${payment.payTo} via ${payment.method}`);

  const payHash = await escrow.buyerPay(buyer, { ...order, tx: {} });
  console.log(`[4] Buyer agent paid into escrow: ${explorer("tx", payHash)}`);
  const paid = await call("POST", `/api/orders/${order.id}/pay`, { txHash: payHash });
  console.log(`   server verified on-chain → status ${paid.status}, escrowRef ${paid.escrowRef}`);

  const shipped = await call("POST", `/api/orders/${order.id}/ship`);
  console.log(`[5] Seller marked shipped → status ${shipped.status}`);

  const conf = await call("POST", `/api/orders/${order.id}/confirm`);
  console.log(`[6] Buyer confirmed delivery → escrow released: ${explorer("tx", conf.tx.release)} (signed by ${conf.confirmedBy === buyer.publicKey() ? "buyer" : "admin"})`);

  let final = conf;
  for (let i = 0; i < 10 && final.status !== "paid_out"; i++) { await sleep(1000); final = await call("GET", `/api/orders/${order.id}`); }
  console.log(`[7] Payout: status ${final.status} (mock SEP-24 ref ${final.tx.payout})`);
  const msgs = await call("GET", `/api/sellers/${SELLER}/messages`);
  for (const m of msgs.slice(-4)) console.log(`   [${m.kind}${m.direction === "in" ? " <- seller" : ""}] ${m.text}`);

  const after = await call("GET", `/api/sellers/${SELLER}/credit`);
  console.log(`\n[8] Credit score AFTER: ${after.score} (orders on-chain: ${after.ordersCompleted}, volume ${after.volumeUsdc} USDC, limit ${after.creditLimitUsdc} USDC) — was ${before.score}`);
  console.log(`   attestation sha256: ${after.history.at(-1)?.attestation}`);
  console.log(`\nBuyer USDC ${buyerBefore} → ${await usdcBalance(buyer.publicKey())} | Payout USDC ${payoutBefore} → ${await usdcBalance(payoutKp().publicKey())}`);
  console.log(`Order page: ${config.webUrl}/orders/${order.id}`);
  if (final.links?.escrowContract) console.log(`Escrow contract: ${final.links.escrowContract}`);
}
main().catch((e) => { console.error("FLOW FAILED:", e.message ?? e); process.exit(1); });
