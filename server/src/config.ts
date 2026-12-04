import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, "../..");
export const ENV_PATH = path.join(ROOT, ".env");
dotenv.config({ path: ENV_PATH });

const e = (k: string, d = "") => (process.env[k] ?? d).trim();

// Every mode switch is read here and only here (BUILD.md §5).
export const config = {
  escrowMode: e("ESCROW_MODE", "soroban") as "soroban" | "claimable",
  paymentMode: e("PAYMENT_MODE", "direct") as "x402" | "direct",
  payoutMode: e("PAYOUT_MODE", "mock") as "anchor" | "mock",
  momoMode: e("MOMO_MODE", "sim") as "sandbox" | "sim",
  extractMode: e("EXTRACT_MODE", "text") as "vision" | "text",

  horizonUrl: e("HORIZON_URL", "https://horizon-testnet.stellar.org"),
  rpcUrl: e("SOROBAN_RPC_URL", "https://soroban-testnet.stellar.org"),
  passphrase: e("NETWORK_PASSPHRASE", "Test SDF Network ; September 2015"),
  usdcIssuer: e("USDC_ISSUER", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"),
  usdcCode: e("USDC_CODE", "USDC"),
  usdcSac: e("USDC_SAC_CONTRACT_ID"),

  platformSecret: e("PLATFORM_SECRET"),
  payoutSecret: e("PAYOUT_SECRET"),
  buyerSecret: e("BUYER_SECRET"),
  buyerMaxUsdc: Number(e("BUYER_MAX_USDC", "100")),
  escrowContractId: e("ESCROW_CONTRACT_ID"),
  escrowTimeoutSecs: Number(e("ESCROW_TIMEOUT_SECS", "86400")),

  ghsPerUsdc: Number(e("GHS_PER_USDC", "12.5")),
  // Demo safety: the public buy button signs with the server's buyer wallet.
  agentBuysPerHour: Number(e("AGENT_BUYS_PER_HOUR", "10")),
  // Optional LLM configuration for /api/agent/chat (falls back to rule search when unset).
  llmProvider: (e("LLM_PROVIDER", "gemini") || "gemini").toLowerCase() as "gemini" | "openai" | "anthropic",
  llmApiKey: e("LLM_API_KEY").replace(/^["']|["']$/g, "").trim(),
  llmModel: e("LLM_MODEL"),
  // Payout is mocked, so send released USDC back to the demo buyer and the demo never runs dry.
  demoRecycle: e("DEMO_RECYCLE", "1") !== "0",
  port: Number(e("PORT") || e("SERVER_PORT", "4000")), // PORT is set by hosts (Render, Railway)
  webUrl: e("WEB_URL", "http://localhost:3000"),
  dbPath: e("DB_PATH", path.join(ROOT, "server", "agentpay.db")),
};

export const explorer = (kind: "tx" | "account" | "contract", id: string) =>
  `https://stellar.expert/explorer/testnet/${kind}/${id}`;
