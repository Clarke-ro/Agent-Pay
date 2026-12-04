import { FeeBumpTransaction, StrKey, TransactionBuilder, scValToNative } from "@stellar/stellar-sdk";
import { config } from "../config.js";
import { HttpError } from "../errors.js";
import { id32, invoke, read, sv, toStroops, platformKp, buyerKp, soroban, fromStroops } from "../stellar/index.js";
import type { Keypair } from "@stellar/stellar-sdk";
import type { Order } from "../db.js";
import type { EscrowDriver } from "./types.js";

const cid = () => {
  if (!config.escrowContractId) throw new HttpError(503, "ESCROW_CONTRACT_ID missing — run `npm run setup:testnet`");
  return config.escrowContractId;
};

function txInvokesOrder(envelopeXdr: any, contractId: string, expectedOrderHex: string): boolean {
  try {
    const parsed = TransactionBuilder.fromXDR(envelopeXdr, config.passphrase);
    const inner = parsed instanceof FeeBumpTransaction ? parsed.innerTransaction : parsed;
    return inner.operations.some((op: any) => {
      if (op.type !== "invokeHostFunction" || op.func?.type !== "hostFunctionTypeInvokeContract") return false;
      const ic = op.func.invokeContract;
      if (!ic || ic.contractAddress?.type !== "scAddressTypeContract") return false;
      const invokedContract = StrKey.encodeContract(Buffer.from(ic.contractAddress.contractId.value));
      const fn = Buffer.from(ic.functionName.bytes).toString("utf8");
      if (invokedContract !== contractId || (fn !== "pay_order" && fn !== "open_order")) return false;
      const arg0 = ic.args?.[0] ? Buffer.from(scValToNative(ic.args[0])).toString("hex") : "";
      return arg0 === expectedOrderHex;
    });
  } catch {
    return false;
  }
}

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
    const contractId = cid();
    const orderHex = id32(order.id).toString("hex");
    const tx = await soroban.getTransaction(txHash);
    if (tx.status === "NOT_FOUND") throw new HttpError(400, "payment transaction not found on Stellar yet");
    if (tx.status !== "SUCCESS") throw new HttpError(400, `payment tx not successful: ${tx.status}`);
    if (!txInvokesOrder(tx.envelopeXdr, contractId, orderHex)) {
      throw new HttpError(400, "tx does not invoke escrow payment for this order");
    }
    const onchain: any = await read(contractId, "get_order", [sv.bytes(id32(order.id))]).catch(() => null);
    if (!onchain) throw new HttpError(400, "escrow has no record of this order");
    const status = Array.isArray(onchain.status) ? onchain.status[0] : onchain.status;
    if (status !== "Open") throw new HttpError(409, `escrow order status is ${String(status)}`);
    if (onchain.buyer !== order.buyerAddress) throw new HttpError(400, "escrow buyer mismatch");
    if (BigInt(onchain.amount) !== toStroops(order.amountUsdc)) throw new HttpError(400, "escrow amount mismatch");
    if (Buffer.from(onchain.seller_id).toString("hex") !== id32(order.sellerId).toString("hex")) throw new HttpError(400, "seller mismatch");
    return { escrowRef: `${contractId}#${orderHex.slice(0, 16)}` };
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
