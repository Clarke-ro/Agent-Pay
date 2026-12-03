import { config } from "../config.js";
import { id32, invoke, read, sv, toStroops, platformKp, buyerKp, soroban, fromStroops } from "../stellar/index.js";
import type { Keypair } from "@stellar/stellar-sdk";
import type { Order } from "../db.js";
import type { EscrowDriver } from "./types.js";

const cid = () => {
  if (!config.escrowContractId) throw new Error("ESCROW_CONTRACT_ID missing — run `npm run setup:testnet`");
  return config.escrowContractId;
};

export const sorobanEscrow: EscrowDriver = {
  mode: "soroban",
  instructions(order) {
    return {
      method: "soroban:pay_order",
      payTo: cid(),
      asset: `${config.usdcCode}:${config.usdcIssuer}`,
      amount: order.amountUsdc,
      memo: order.id,
      orderKey: id32(order.id).toString("hex"),
      sellerKey: id32(order.sellerId).toString("hex"),
    };
  },
  async buyerPay(buyer: Keypair, order: Order) {
    const { hash } = await invoke(buyer, cid(), "pay_order", [
      sv.bytes(id32(order.id)), sv.addr(buyer.publicKey()), sv.bytes(id32(order.sellerId)), sv.i128(toStroops(order.amountUsdc)),
    ]);
    return hash;
  },
  async verifyAndLock(order, txHash) {
    const tx = await soroban.getTransaction(txHash);
    if (tx.status !== "SUCCESS") throw new Error(`payment tx not successful: ${tx.status}`);
    const onchain: any = await read(cid(), "get_order", [sv.bytes(id32(order.id))]);
    if (!onchain) throw new Error("escrow has no record of this order");
    if (onchain.buyer !== order.buyerAddress) throw new Error("escrow buyer mismatch");
    if (BigInt(onchain.amount) !== toStroops(order.amountUsdc)) throw new Error("escrow amount mismatch");
    if (Buffer.from(onchain.seller_id).toString("hex") !== id32(order.sellerId).toString("hex")) throw new Error("seller mismatch");
    return { escrowRef: `${cid()}#${id32(order.id).toString("hex").slice(0, 16)}` };
  },
  async release(order) {
    // The buyer's own key confirms when it is the demo buyer; otherwise the admin confirms for them.
    let signer: Keypair = platformKp();
    try { if (buyerKp().publicKey() === order.buyerAddress) signer = buyerKp(); } catch {}
    const { hash } = await invoke(signer, cid(), "confirm_delivery", [sv.bytes(id32(order.id)), sv.addr(signer.publicKey())]);
    return { hash, confirmedBy: signer.publicKey() };
  },
  async refund(order) {
    const { hash } = await invoke(platformKp(), cid(), "refund", [sv.bytes(id32(order.id))]);
    return hash;
  },
  async sellerStats(sellerId) {
    const s: any = await read(cid(), "seller_stats", [sv.bytes(id32(sellerId))]);
    return { ordersCompleted: Number(s.orders_completed), volumeUsdc: fromStroops(BigInt(s.volume)), source: "soroban:seller_stats" };
  },
};
