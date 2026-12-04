import { app } from "./app.js";
import { config } from "./config.js";
import { refillDemoBuyer } from "./payout/index.js";

app.listen(config.port, () => {
  console.log(`AgentPay server on http://localhost:${config.port}  (escrow=${config.escrowMode}, payment=${config.paymentMode}, payout=${config.payoutMode}/${config.momoMode})`);
  if (config.escrowMode === "soroban") console.log(`Escrow contract: https://stellar.expert/explorer/testnet/contract/${config.escrowContractId}`);
  refillDemoBuyer().catch((e) => console.warn(`[refill] skipped: ${e?.message ?? e}`));
});
