/**
 * One-shot Stellar TESTNET setup (idempotent):
 *  - creates/funds platform, payout, buyer accounts with Friendbot
 *  - adds Circle testnet USDC trustlines
 *  - buys testnet USDC for the buyer agent on the testnet DEX (XLM -> USDC path payment)
 *    (Circle's faucet needs a browser; the DEX gets the same Circle-issued testnet USDC)
 *  - deploys + inits the Soroban escrow contract with the stellar CLI
 *  - writes everything into the repo-root .env (git-ignored)
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { Asset, BASE_FEE, Keypair, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { ENV_PATH, ROOT, config } from "../src/config.js";
import { horizon, usdc, usdcBalance } from "../src/stellar/index.js";

const BUYER_USDC_TARGET = Number(process.env.BUYER_USDC_TARGET ?? 400);
const stellarBin = process.env.STELLAR_BIN ?? "stellar";

if (!fs.existsSync(ENV_PATH)) fs.copyFileSync(path.join(ROOT, ".env.example"), ENV_PATH);
let envText = fs.readFileSync(ENV_PATH, "utf8");
const setEnv = (k: string, v: string) => {
  const re = new RegExp(`^${k}=.*$`, "m");
  envText = re.test(envText) ? envText.replace(re, `${k}=${v}`) : envText + `\n${k}=${v}`;
  fs.writeFileSync(ENV_PATH, envText);
  process.env[k] = v;
};
const getEnv = (k: string) => (envText.match(new RegExp(`^${k}=([^\\s#]*)`, "m"))?.[1] ?? "").trim();

// Demo-friendly modes for the local build (see README "What is mocked").
setEnv("ESCROW_MODE", getEnv("ESCROW_MODE") || "soroban");
setEnv("PAYMENT_MODE", "direct");
setEnv("PAYOUT_MODE", "mock");
setEnv("MOMO_MODE", "sim");
setEnv("EXTRACT_MODE", "text");
setEnv("BUYER_AGENT", "webchat");
setEnv("REGISTRY_MODE", "db");

async function ensureAccount(name: string, envKey: string) {
  let secret = getEnv(envKey);
  if (!secret) { secret = Keypair.random().secret(); setEnv(envKey, secret); }
  const k = Keypair.fromSecret(secret);
  try { await horizon.loadAccount(k.publicKey()); console.log(`- ${name} exists ${k.publicKey()}`); }
  catch {
    const r = await fetch(`https://friendbot.stellar.org/?addr=${k.publicKey()}`);
    if (!r.ok) throw new Error(`friendbot failed for ${name}: ${r.status} ${await r.text()}`);
    console.log(`- ${name} funded by friendbot ${k.publicKey()}`);
  }
  return k;
}

async function submit(k: Keypair, ops: any[]) {
  const acc = await horizon.loadAccount(k.publicKey());
  const b = new TransactionBuilder(acc, { fee: BASE_FEE, networkPassphrase: config.passphrase }).setTimeout(60);
  ops.forEach((o) => b.addOperation(o));
  const tx = b.build(); tx.sign(k);
  return (await horizon.submitTransaction(tx)).hash;
}

async function ensureTrustline(name: string, k: Keypair) {
  const acc = await horizon.loadAccount(k.publicKey());
  if (acc.balances.some((b: any) => b.asset_code === config.usdcCode && b.asset_issuer === config.usdcIssuer)) return;
  const h = await submit(k, [Operation.changeTrust({ asset: usdc() })]);
  console.log(`- ${name} USDC trustline tx ${h}`);
}

function cli(args: string[]) {
  // Pass the network explicitly; the CLI otherwise picks up SOROBAN_RPC_URL etc. from our .env.
  const env = { ...process.env, STELLAR_RPC_URL: config.rpcUrl, STELLAR_NETWORK_PASSPHRASE: config.passphrase };
  return execFileSync(stellarBin, args.map((a) => (a === "testnet" ? "testnet" : a)), { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
}

async function main() {
  const platform = await ensureAccount("platform", "PLATFORM_SECRET");
  const payout = await ensureAccount("payout", "PAYOUT_SECRET");
  const buyer = await ensureAccount("buyer-agent", "BUYER_SECRET");
  for (const [n, k] of [["platform", platform], ["payout", payout], ["buyer-agent", buyer]] as const) await ensureTrustline(n, k);

  const have = Number(await usdcBalance(buyer.publicKey()));
  if (have < BUYER_USDC_TARGET) {
    const need = (BUYER_USDC_TARGET - have).toFixed(2);
    const h = await submit(buyer, [Operation.pathPaymentStrictReceive({
      sendAsset: Asset.native(), sendMax: "2000", destination: buyer.publicKey(), destAsset: usdc(), destAmount: need, path: [],
    })]);
    console.log(`- buyer bought ${need} testnet USDC on the DEX, tx ${h}`);
  }
  console.log(`  buyer USDC balance: ${await usdcBalance(buyer.publicKey())}`);

  // USDC Stellar Asset Contract (SAC)
  const sacId = usdc().contractId(config.passphrase);
  try { cli(["contract", "asset", "deploy", "--asset", `${config.usdcCode}:${config.usdcIssuer}`, "--source-account", platform.secret(), "--network", "testnet"]); console.log("- deployed USDC SAC"); }
  catch { /* already deployed */ }
  setEnv("USDC_SAC_CONTRACT_ID", sacId);
  console.log(`- USDC SAC ${sacId}`);

  if (!getEnv("ESCROW_CONTRACT_ID") || process.env.REDEPLOY === "1") {
    const wasm = path.join(ROOT, "contracts/target/wasm32v1-none/release/agentpay_escrow.wasm");
    if (!fs.existsSync(wasm)) throw new Error(`build the contract first: cd contracts && stellar contract build (${wasm})`);
    const id = cli(["contract", "deploy", "--wasm", wasm, "--source-account", platform.secret(), "--network", "testnet"]).split("\n").pop()!.trim();
    console.log(`- escrow deployed ${id}`);
    cli(["contract", "invoke", "--id", id, "--source-account", platform.secret(), "--network", "testnet", "--send", "yes", "--",
      "init", "--admin", platform.publicKey(), "--usdc", sacId, "--payout", payout.publicKey(), "--timeout_secs", String(config.escrowTimeoutSecs)]);
    console.log("- escrow initialised");
    setEnv("ESCROW_CONTRACT_ID", id);
  }
  console.log(`\nDone. Escrow: https://stellar.expert/explorer/testnet/contract/${getEnv("ESCROW_CONTRACT_ID")}`);
}
main().catch((e) => { console.error(e?.response?.data ?? e); process.exit(1); });
