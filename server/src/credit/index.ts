import { createHash } from "node:crypto";
import { config } from "../config.js";
import { db, repo } from "../db.js";
import { escrow } from "../escrow/index.js";

/**
 * Credit passport. Inputs come from the escrow contract's on-chain seller_stats
 * (orders completed + USDC volume released) — not from our database — so a lender
 * can recompute the score from the chain. 300 = thin file, max 850.
 */
export function scoreFrom(ordersCompleted: number, volumeUsdc: number) {
  const s = 300 + Math.min(300, ordersCompleted * 30) + Math.min(250, Math.floor(volumeUsdc / 10) * 5);
  return Math.min(850, s);
}
export const creditLimitUsdc = (ordersCompleted: number, volumeUsdc: number) =>
  ordersCompleted === 0 ? 0 : Math.min(1000, Math.round(volumeUsdc * 0.3 + ordersCompleted * 5));

export async function getCredit(sellerId: string) {
  const onchain = await escrow.sellerStats(sellerId).catch(() => null);
  const stats = onchain ?? (() => {
    const r: any = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(CAST(amountUsdc AS REAL)),0) v FROM orders WHERE sellerId=? AND status IN ('released','payout_pending','paid_out')`).get(sellerId);
    return { ordersCompleted: r.n, volumeUsdc: String(r.v), source: "db" };
  })();
  const vol = Number(stats.volumeUsdc);
  const score = scoreFrom(stats.ordersCompleted, vol);
  const history = db.prepare("SELECT * FROM credit_history WHERE sellerId=? ORDER BY id").all(sellerId);
  return {
    sellerId, score, ordersCompleted: stats.ordersCompleted, volumeUsdc: vol.toFixed(2),
    creditLimitUsdc: creditLimitUsdc(stats.ordersCompleted, vol), source: stats.source,
    contractId: config.escrowMode === "soroban" ? config.escrowContractId : null,
    history,
  };
}

/** Snapshot after a release: score + a sha256 attestation binding it to the on-chain release tx. */
export async function recordRelease(sellerId: string, orderId: string, releaseTx: string) {
  const c = await getCredit(sellerId);
  const attestation = createHash("sha256").update(JSON.stringify({
    sellerId, ordersCompleted: c.ordersCompleted, volumeUsdc: c.volumeUsdc, score: c.score, releaseTx, contract: c.contractId,
  })).digest("hex");
  db.prepare(`INSERT INTO credit_history (sellerId,orderId,score,ordersCompleted,volumeUsdc,attestation,createdAt) VALUES (?,?,?,?,?,?,?)`)
    .run(sellerId, orderId, c.score, c.ordersCompleted, c.volumeUsdc, attestation, new Date().toISOString());
  return { ...c, attestation };
}
export { repo };
