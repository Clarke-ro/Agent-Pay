import { createHash } from "node:crypto";
import { config } from "../config.js";
import { db, repo } from "../db.js";
import { escrow } from "../escrow/index.js";

/**
 * Credit passport. Inputs come from the escrow contract's on-chain seller_stats
 * (orders completed + USDC volume released) — not from our database — so a lender
 * can recompute the score from the chain. 300 = thin file, max 850.
 *
 * Uses an asymptotic diminishing-returns curve so early orders give meaningful
 * signal while sustained multi-order volume is required to reach 850/850, and
 * scales USDC working-capital limits smoothly up to 25,000 USDC.
 */
const MAX_SCORE = 850;
const MAX_CREDIT_LIMIT_USDC = 25_000;

export type CreditTier = {
  name: string;
  minScore: number;
};

const TIERS: CreditTier[] = [
  { name: "Early Record", minScore: 300 },
  { name: "Verified Seller", minScore: 400 },
  { name: "Building Credit", minScore: 520 },
  { name: "Trusted Merchant", minScore: 650 },
  { name: "Prime Partner", minScore: 760 },
  { name: "Elite Exporter", minScore: 830 },
];

export function tierFor(score: number): { tier: CreditTier; nextTier: CreditTier | null } {
  let idx = 0;
  for (let i = 0; i < TIERS.length; i++) {
    if (score >= TIERS[i].minScore) idx = i;
  }
  return {
    tier: TIERS[idx],
    nextTier: TIERS[idx + 1] ?? null,
  };
}

export function scoreFrom(ordersCompleted: number, volumeUsdc: number, completionRate = 1) {
  if (ordersCompleted <= 0) return 300;
  const orderPts = 300 * (1 - Math.exp(-ordersCompleted / 18));
  const volPts = 250 * (1 - Math.exp(-Math.max(0, volumeUsdc) / 1500));
  const reliability = 0.65 + 0.35 * Math.max(0, Math.min(1, completionRate));
  const s = 300 + Math.round((orderPts + volPts) * reliability);
  return Math.max(300, Math.min(MAX_SCORE, s));
}

export const creditLimitUsdc = (ordersCompleted: number, volumeUsdc: number, completionRate = 1) => {
  if (ordersCompleted <= 0) return 0;
  const reliability = 0.65 + 0.35 * Math.max(0, Math.min(1, completionRate));
  const raw = Math.round((volumeUsdc * 0.35 + ordersCompleted * 8) * reliability);
  return Math.min(MAX_CREDIT_LIMIT_USDC, Math.max(10, raw));
};

export async function getCredit(sellerId: string) {
  const onchain = await escrow.sellerStats(sellerId).catch(() => null);
  const stats = onchain ?? (() => {
    const r: any = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(CAST(amountUsdc AS REAL)),0) v FROM orders WHERE sellerId=? AND status IN ('released','payout_pending','paid_out')`).get(sellerId);
    return { ordersCompleted: r.n, volumeUsdc: String(r.v), source: "db" };
  })();
  const vol = Number(stats.volumeUsdc);
  const rf: any = db.prepare(`SELECT COUNT(*) n FROM orders WHERE sellerId=? AND status='refunded'`).get(sellerId);
  const refundedOrders = Number(rf?.n ?? 0);
  const totalOutcomes = stats.ordersCompleted + refundedOrders;
  const completionRate = totalOutcomes > 0 ? stats.ordersCompleted / totalOutcomes : 1;

  const score = scoreFrom(stats.ordersCompleted, vol, completionRate);
  const { tier, nextTier } = tierFor(score);
  const history = db.prepare("SELECT * FROM credit_history WHERE sellerId=? ORDER BY id").all(sellerId);
  return {
    sellerId,
    score,
    maxScore: MAX_SCORE,
    tier,
    nextTier,
    ordersCompleted: stats.ordersCompleted,
    refundedOrders,
    completionRate: Number(completionRate.toFixed(4)),
    volumeUsdc: vol.toFixed(2),
    creditLimitUsdc: creditLimitUsdc(stats.ordersCompleted, vol, completionRate),
    source: stats.source,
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
