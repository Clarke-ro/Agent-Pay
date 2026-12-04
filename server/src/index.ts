import { app } from "./app.js";
import { config } from "./config.js";
import { repo, seedDefaultSeller } from "./db.js";
import { reconcilePendingPayouts, refillDemoBuyer } from "./payout/index.js";

if (repo.sellers().length === 0) {
  seedDefaultSeller();
  console.log("[seed] initialized demo seller sel_amaskente");
}
reconcilePendingPayouts();

app.listen(config.port, () => {
  console.log(`AgentPay server on http://localhost:${config.port}  (escrow=${config.escrowMode}, payment=${config.paymentMode}, payout=${config.payoutMode}/${config.momoMode})`);
  if (config.escrowMode === "soroban") console.log(`Escrow contract: https://stellar.expert/explorer/testnet/contract/${config.escrowContractId}`);
  refillDemoBuyer().catch((e) => console.warn(`[refill] skipped: ${e?.message ?? e}`));
});
