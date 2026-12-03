import type { Keypair } from "@stellar/stellar-sdk";
import type { Order } from "../db.js";

export interface EscrowDriver {
  mode: "soroban" | "claimable";
  instructions(order: Order): Record<string, string>;
  /** Buyer-agent side: pay this order into escrow. Returns tx hash. */
  buyerPay(buyer: Keypair, order: Order): Promise<string>;
  /** Server side: check the payment on-chain and make sure funds are locked to the order. */
  verifyAndLock(order: Order, txHash: string): Promise<{ escrowRef: string; lockTx?: string }>;
  release(order: Order): Promise<{ hash: string; confirmedBy: string }>;
  refund(order: Order): Promise<string>;
  sellerStats(sellerId: string): Promise<{ ordersCompleted: number; volumeUsdc: string; source: string } | null>;
}
