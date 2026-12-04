import {
  Address, Asset, BASE_FEE, Contract, Horizon, Keypair, nativeToScVal, rpc, scValToNative,
  TransactionBuilder, xdr,
} from "@stellar/stellar-sdk";
import { createHash } from "node:crypto";
import { config } from "../config.js";

export const horizon = new Horizon.Server(config.horizonUrl);
export const soroban = new rpc.Server(config.rpcUrl);
export const usdc = () => new Asset(config.usdcCode, config.usdcIssuer);

export const kp = (secret: string) => {
  if (!secret) throw new Error("missing Stellar secret in .env — run `npm run setup:testnet`");
  return Keypair.fromSecret(secret);
};
export const platformKp = () => kp(config.platformSecret);
export const payoutKp = () => kp(config.payoutSecret);
export const buyerKp = () => kp(config.buyerSecret);

/** USDC has 7 decimals on Stellar. "76.00" -> 760000000n */
export const toStroops = (amount: string) => {
  const clean = amount.trim();
  const neg = clean.startsWith("-");
  const [i, f = ""] = (neg ? clean.slice(1) : clean).split(".");
  const v = BigInt(i || "0") * 10_000_000n + BigInt((f + "0000000").slice(0, 7));
  return neg ? -v : v;
};
export const fromStroops = (v: bigint) => {
  const s = v.toString().padStart(8, "0");
  return `${s.slice(0, -7)}.${s.slice(-7)}`.replace(/0+$/, "").replace(/\.$/, ".00");
};

/** Order / seller ids map to BytesN<32> as sha256(id string) (BUILD.md §7.3). */
export const id32 = (id: string) => createHash("sha256").update(id).digest();

export const sv = {
  addr: (a: string) => new Address(a).toScVal(),
  bytes: (b: Buffer) => nativeToScVal(b),
  i128: (v: bigint) => nativeToScVal(v, { type: "i128" }),
  u64: (v: number | bigint) => nativeToScVal(BigInt(v), { type: "u64" }),
};

/**
 * Run transactions from the same account one at a time.
 * Every Stellar transaction uses its account's next sequence number; two built at
 * once from the same wallet get the same number and the network drops one.
 */
const queues = new Map<string, Promise<unknown>>();
export function serializeFor<T>(signer: Keypair, task: () => Promise<T>): Promise<T> {
  const key = signer.publicKey();
  const run = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(task);
  const tail = run.catch(() => {});
  queues.set(key, tail);
  tail.then(() => { if (queues.get(key) === tail) queues.delete(key); });
  return run;
}

/** Sign + submit a classic (Horizon) transaction, queued per account. */
export function submitClassic(signer: Keypair, ops: xdr.Operation[]) {
  return serializeFor(signer, async () => {
    const acc = await horizon.loadAccount(signer.publicKey());
    const b = new TransactionBuilder(acc, { fee: BASE_FEE, networkPassphrase: config.passphrase }).setTimeout(60);
    ops.forEach((o) => b.addOperation(o));
    const tx = b.build();
    tx.sign(signer);
    return (await horizon.submitTransaction(tx)).hash as string;
  });
}

/** Sign + submit a Soroban contract call and wait for the result. */
export function invoke(signer: Keypair, contractId: string, method: string, args: xdr.ScVal[]) {
  return serializeFor(signer, () => invokeNow(signer, contractId, method, args));
}

async function invokeNow(signer: Keypair, contractId: string, method: string, args: xdr.ScVal[]) {
  const account = await soroban.getAccount(signer.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: config.passphrase })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(60)
    .build();
  const prepared = await soroban.prepareTransaction(tx);
  prepared.sign(signer);
  const sent = await soroban.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error(`${method} rejected: ${JSON.stringify(sent.errorResult)}`);
  const res = await soroban.pollTransaction(sent.hash, { attempts: 30, sleepStrategy: () => 1000 });
  if (res.status !== "SUCCESS") throw new Error(`${method} failed on-chain: ${res.status} (${sent.hash})`);
  return { hash: sent.hash, result: res.returnValue ? scValToNative(res.returnValue) : undefined };
}

/** Read-only contract call via simulation. */
export async function read(contractId: string, method: string, args: xdr.ScVal[]) {
  const account = await soroban.getAccount(platformKp().publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: config.passphrase })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build();
  const sim = await soroban.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(`${method} simulation failed: ${sim.error}`);
  return sim.result ? scValToNative(sim.result.retval) : undefined;
}

export async function usdcBalance(address: string) {
  const acc = await horizon.loadAccount(address);
  const b = acc.balances.find(
    (x: any) => x.asset_code === config.usdcCode && x.asset_issuer === config.usdcIssuer,
  ) as any;
  return b ? b.balance : "0";
}
