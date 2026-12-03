import { config } from "../config.js";
import { repo, type Order } from "../db.js";
import { emit } from "../events.js";
import { momoSms, whatsapp } from "../notify.js";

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
    whatsapp(seller.id, `✅ ${ghs(order.amountGhs)} sent to your MoMo (${seller.momoNumber}). Order ${order.id} complete.`);
    emit("payout.completed", { orderId: order.id, amountGhs: order.amountGhs, ref, txid });
  }, 3000);
}
