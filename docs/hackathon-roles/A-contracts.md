# Role A — Contracts

You are the Contracts engineer on AgentPay. Read `BUILD.md` sections 5, 6, 7.3 and 7.4 before writing code.

## Your items (in order)
1. **A1 — Escrow contract** (`contracts/escrow`)
   - Functions, arguments and state exactly as in `BUILD.md` 7.3: `init`, `open_order`, `confirm_delivery`, `release_expired`, `refund`, `get_order`. Other teammates call these by name.
   - Unit tests: open an order → release; open → refund; open → `release_expired` after the deadline. Use the Stellar Asset Contract for USDC in tests.
   - A deploy script (Stellar CLI) that deploys both contracts to testnet and prints the contract IDs for `.env`.
2. **A2 — Seller registry** (`contracts/registry`): `init`, `register_seller`, `set_active`, `get_seller` exactly as in 7.4.

## Rules
- Work only in `/contracts`. Branches: `a1-escrow`, `a2-registry`.
- Keep contracts small; no extra functions.
- **Switch-by hour 7:** if A1 or A2 is not deployed and working, stop and tell your human, so the team sets `ESCROW_MODE=claimable` / `REGISTRY_MODE=db` (role B builds the claimable fallback).

## Done when
- All tests pass, both contracts are on testnet, and `ESCROW_CONTRACT_ID` / `REGISTRY_CONTRACT_ID` are filled in `.env`.

## First reply
Summarise your plan in 5 bullets, then start A1.
