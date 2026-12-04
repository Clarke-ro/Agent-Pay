import { Claimant, Memo, Operation, TransactionBuilder, BASE_FEE } from "@stellar/stellar-sdk";
import { config } from "../config.js";
import { HttpError } from "../errors.js";
import { horizon, usdc, platformKp, payoutKp, serializeFor, toStroops } from "../stellar/index.js";
import type { Keypair } from "@stellar/stellar-sdk";
import type { EscrowDriver } from "./types.js";

// Fallback (BUILD.md §7.3): buyer pays the platform account with memo = order id,
// platform locks the funds in a claimable balance (payout unconditional, buyer after deadline+1d).
function submit(signer: Keypair, build: (b: TransactionBuilder) => TransactionBuilder, memo?: string) {
  return serializeFor(signer, async () => {
    const acc = await horizon.loadAccount(signer.publicKey());
    let b = new TransactionBuilder(acc, { fee: BASE_FEE, networkPassphrase: config.passphrase }).setTimeout(60);
    if (memo) b = b.addMemo(Memo.text(memo.slice(0, 28)));
    const tx = build(b).build();
    tx.sign(signer);
    const res = await horizon.submitTransaction(tx);
    return res.hash;
  });
}

export const claimableEscrow: EscrowDriver = {
  mode: "claimable",
  instructions(order) {
    return { method: "stellar:payment+memo", payTo: platformKp().publicKey(), asset: `${config.usdcCode}:${config.usdcIssuer}`, amount: order.amountUsdc, memo: order.id };
  },
  async buyerPay(buyer, order) {
    return submit(buyer, (b) => b.addOperation(Operation.payment({ destination: platformKp().publicKey(), asset: usdc(), amount: order.amountUsdc })), order.id);
  },
  async verifyAndLock(order, txHash) {
    let tx: any;
    try { tx = await horizon.transactions().transaction(txHash).call(); }
    catch { throw new HttpError(400, "payment transaction not found on Horizon"); }
    if (!tx.successful) throw new HttpError(400, "payment failed");
    if (tx.memo !== order.id.slice(0, 28)) throw new HttpError(400, "memo mismatch");
    const ops = await horizon.operations().forTransaction(txHash).call();
    const expected = toStroops(order.amountUsdc);
    const ok = ops.records.some((op: any) =>
      op.type === "payment" && op.to === platformKp().publicKey() &&
      op.asset_code === config.usdcCode && op.asset_issuer === config.usdcIssuer &&
      toStroops(String(op.amount)) === expected && op.from === order.buyerAddress,
    );
    if (!ok) throw new HttpError(400, "no matching USDC payment in tx");
    const refundAfter = Math.floor(new Date(order.deadline).getTime() / 1000) + 86400;
    const lockTx = await submit(platformKp(), (b) => b.addOperation(Operation.createClaimableBalance({
      asset: usdc(), amount: order.amountUsdc,
      claimants: [
        new Claimant(payoutKp().publicKey(), Claimant.predicateUnconditional()),
        new Claimant(order.buyerAddress, Claimant.predicateNot(Claimant.predicateBeforeAbsoluteTime(String(refundAfter)))),
      ],
    })));
    const effects = await horizon.effects().forTransaction(lockTx).call();
    const created: any = effects.records.find((e: any) => e.type === "claimable_balance_created");
    return { escrowRef: created?.balance_id ?? "unknown", lockTx };
  },
  async release(order) {
    const hash = await submit(payoutKp(), (b) => b.addOperation(Operation.claimClaimableBalance({ balanceId: order.escrowRef! })));
    return { hash, confirmedBy: payoutKp().publicKey() };
  },
  async refund(order) {
    // Atomic 2-op tx: payout account claims the balance and sends USDC back to the buyer together.
    return submit(
      payoutKp(),
      (b) => b
        .addOperation(Operation.claimClaimableBalance({ balanceId: order.escrowRef! }))
        .addOperation(Operation.payment({ destination: order.buyerAddress, asset: usdc(), amount: order.amountUsdc })),
      order.id,
    );
  },
  async sellerStats() { return null; },
};
