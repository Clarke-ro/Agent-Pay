import { config } from "../config.js";
import { repo, type Order } from "../db.js";
import { emit } from "../events.js";
import { momoSms, whatsapp } from "../notify.js";
import { Operation } from "@stellar/stellar-sdk";
import { buyerKp, payoutKp, submitClassic, usdc, usdcBalance } from "../stellar/index.js";

const ghs = (n: number) => `GH₵ ${n.toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;

// PAYOUT_MODE / MOMO_MODE branch here only. This build ships the fallbacks:
// PAYOUT_MODE=mock (SEP-24-like pending -> completed) and MOMO_MODE=sim (simulator page).
export async function startPayout(order: Order) {
  if (config.payoutMode !== "mock" || config.momoMode !== "sim") {
    console.warn(`[payout] ${config.payoutMode}/${config.momoMode} not implemented in this build; using mock/sim`);
  }
  const seller = repo.seller(order.sellerId)!;
  const ref = `MOCK-SEP24-${order.id.slice(4, 12).toUpperCase()}`;
  repo.updateOrder(order.id, { status: "payout_pending", tx: { payout: ref } });
  emit("payout.pending", { orderId: order.id, amountGhs: order.amountGhs, ref });
  setTimeout(() => {
    repo.updateOrder(order.id, { status: "paid_out" });
    const txid = `MP${Date.now().toString().slice(-10)}`;
    momoSms(seller.id, `You have received ${ghs(order.amountGhs)} from AGENTPAY. Ref: ${order.id}. Transaction ID: ${txid}. Your new balance is available.`);
    whatsapp(seller.id, `${ghs(order.amountGhs)} sent to your MoMo (${seller.momoNumber}). Order ${order.id} complete.`);
    emit("payout.completed", { orderId: order.id, amountGhs: order.amountGhs, ref, txid });
    recycle(order).catch((e) => console.warn(`[recycle] ${order.id}: ${e?.message ?? e}`));
  }, 3000);
}

/**
 * Demo only: the cedi off-ramp is simulated, so the released USDC would pile up in the payout
 * account. Send it back to the demo buyer so the public demo keeps working. Turn off with DEMO_RECYCLE=0.
 */
async function recycle(order: Order) {
  if (!config.demoRecycle || config.payoutMode !== "mock") return;
  let buyer: string;
  try { buyer = buyerKp().publicKey(); } catch { return; }
  if (order.buyerAddress !== buyer) return;
  const hash = await submitClassic(payoutKp(), [Operation.payment({ destination: buyer, asset: usdc(), amount: order.amountUsdc })]);
  console.log(`[recycle] ${order.amountUsdc} USDC payout -> demo buyer for ${order.id} tx ${hash}`);
}

/**
 * Demo only, at server start: move any USDC sitting in the payout account back to the demo buyer.
 * The cedi off-ramp is simulated, so this money would otherwise sit idle while the buyer runs dry.
 */
export async function refillDemoBuyer() {
  if (!config.demoRecycle || config.payoutMode !== "mock") return;
  let buyer: string; const payout = payoutKp();
  try { buyer = buyerKp().publicKey(); } catch { return; }
  const amount = Number(await usdcBalance(payout.publicKey()));
  if (!(amount >= 1)) return;
  const hash = await submitClassic(payout, [Operation.payment({ destination: buyer, asset: usdc(), amount: amount.toFixed(7) })]);
  console.log(`[refill] moved ${amount.toFixed(2)} USDC payout -> demo buyer, tx ${hash}`);
}
