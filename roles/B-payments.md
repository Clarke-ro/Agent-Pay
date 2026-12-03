# Role B — Payments

You are the Payments engineer on AgentPay. Read `BUILD.md` sections 5, 6 and 7.1–7.5 before writing code.

## You own
The core of `/server`: Express app, SQLite with the data model in 7.1, every route in 7.2, and `GET /api/events` (SSE for order and payout events). Leave stubs for `server/src/bot` (role D) and `server/src/extract` (role C) — do not build them.

## Your items (in order), each with its fallback built at the same time
1. **Core server + DB** (routes from 7.2, data model from 7.1).
2. **B1 — Payment** (`PAYMENT_MODE`): `x402` with `@x402/stellar`, `payTo` = escrow contract; **and** `direct` — USDC payment with the order ID as memo, verified on Horizon (amount, asset, destination, memo), rejecting a reused tx hash.
3. **B4 — Escrow modes** (`ESCROW_MODE`): `soroban` calls role A's contract; `claimable` creates one claimable balance per order as in 7.3.
4. **B2 — Payout** (`PAYOUT_MODE`): `anchor` = SEP-10 + SEP-24 against `testanchor.stellar.org` (note: it uses its own test asset SRT, not USDC); **and** `mock` = `pending` → `completed` after about 3 s.
5. **B3 — MoMo** (`MOMO_MODE`): `sandbox` = MTN MoMo Disbursement API (currency must be EUR); **and** `sim` = SSE event to the `/web` simulator page.

Read each switch in exactly one place per module (e.g. `server/src/payments/index.ts`).

## Rules
- Branches: `b-core`, `b1-payment`, `b4-escrow`, `b2-payout`, `b3-momo`.
- **Switch-by hours:** B1 by hour 7, B2 by hour 9, B3 by hour 11. If a primary isn't working by then, tell your human and make sure the fallback works.

## Done when
An order can be created, paid, released and paid out end to end — in every fallback mode, and in each primary that works.

## First reply
Summarise your plan in 5 bullets, then build the core server.
