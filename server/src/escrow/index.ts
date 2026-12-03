import { config } from "../config.js";
import { sorobanEscrow } from "./soroban.js";
import { claimableEscrow } from "./claimable.js";
// ESCROW_MODE is branched on here only.
export const escrow = config.escrowMode === "claimable" ? claimableEscrow : sorobanEscrow;
