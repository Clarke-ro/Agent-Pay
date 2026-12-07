# AgentPay — Post-hackathon roadmap (draft for review)

> Status: **proposal**. Nothing here is built yet. Once agreed, this replaces the hackathon checklist in `BUILD.md` §6 as the list of what to build. `BUILD.md` stays the reference for the flow, API and contracts.

## Where we are (end of hackathon)

The full loop runs on Stellar testnet: search → order → USDC into a Soroban escrow → ship → confirm → release → payout → credit score. But only the money movement on-chain is real. Everything at the edges is simulated:

| Part | Today | Real version |
| --- | --- | --- |
| Escrow | Real Soroban contract (`pay_order`, `confirm_delivery`, `release_expired`, `refund`, `seller_stats`) | Keep; audit before mainnet |
| Buyer payment | `PAYMENT_MODE=direct`, and the **server holds the buyer's key** (`BUYER_SECRET`, `/api/agent/buy`) | Buyer's own agent pays from its own wallet (x402) |
| WhatsApp | Simulated (`/onboard`, `/phone` pages) | Twilio / WhatsApp Business API |
| Product extraction | Caption parser (`EXTRACT_MODE=text`) | Vision LLM reads photo + caption |
| Anchor payout | Mock (`PAYOUT_MODE=mock`), 3 s timer, then USDC is *recycled back to the demo buyer* | SEP-10 + SEP-24 (testnet), then a licensed anchor |
| MoMo | Simulator page | MTN MoMo sandbox, then the anchor's own payout |
| Seller registry contract | Not built (`REGISTRY_MODE=db`) | Decide: build or drop (see decisions) |
| FX | Fixed `GHS_PER_USDC=12.5` | Live quote, locked per order |

### Things that are fine for a demo and unsafe for anything else
These come first, because every later phase builds on them:

1. **No authentication.** Anyone can call `POST /api/orders/:id/confirm`, `/refund`, `/ship`, `/api/sellers/:id/reply`, `/api/demo/featured`. Confirm moves money.
2. **Server signs for the buyer.** Fine for the public demo button; wrong for real buyers.
3. **Payout runs on a `setTimeout`** and order locks live in memory. A restart mid-payout is patched by `reconcilePendingPayouts`, but there is no durable job queue and no automatic `release_expired` after the deadline.
4. **No tests outside the contract.** CI only typechecks and builds. `npm run demo:flow` is the only end-to-end check and needs testnet.
5. **SQLite with `ALTER TABLE ... try/catch`** instead of migrations.
6. **Demo-only behaviour mixed into core code:** featured seller, buy rate limit, USDC recycling, refill on start.

---

## Phase 0 — Foundations (no new features)

Goal: the codebase is safe to put real users' data and testnet money through, and changes are checked automatically.

- [ ] **0.1 Tests.** Unit tests for `orders.ts` state machine, `extract.ts`, credit score; an integration test of the full loop against a stubbed escrow (both `soroban` and `claimable` adapters behind the same interface). Run in CI.
  - Done when: CI runs the loop test on every PR without testnet access.
- [ ] **0.2 Auth and roles.** Three actors: **seller** (signs in by WhatsApp number + one-time code sent over the chat channel), **buyer agent** (identified by its Stellar address; actions it takes are signed), **admin** (API key, server-side only). Every state-changing route checks who may call it: ship → seller; confirm → buyer or admin; refund → seller or admin.
  - Done when: each route has a test that a wrong caller gets 401/403.
- [ ] **0.3 Separate demo from product.** Move featured seller, `/api/agent/buy`, rate limit, recycling and refill behind `DEMO_MODE=1` in one module. With `DEMO_MODE=0` none of those routes exist.
- [ ] **0.4 Durable jobs.** A small DB-backed job table (no new service) for: payout steps, retries with backoff, and a keeper that calls `release_expired` for orders past their deadline. Replace the in-memory order lock with a DB-level status check (`UPDATE ... WHERE status = ?`).
  - Done when: killing the server at any point in the loop and restarting it finishes the order correctly.
- [ ] **0.5 Postgres + migrations.** Keep SQLite for local dev if cheap; use a migration tool either way. Hosted on the same provider as the server.
- [ ] **0.6 Key handling.** Platform/admin key and payout key loaded from the host's secret store, never logged. Document key rotation for the escrow admin (the escrow contract has no `set_admin` yet; add one).
- [ ] **0.7 Observability.** Structured logs with order id on every line, error tracking, and an `/api/health` that reports degraded dependencies (Horizon, RPC, anchor, chat provider).

## Phase 1 — Replace every mock (still testnet)

Goal: a stranger with their own AI agent and wallet can buy from a seller who onboarded on a real WhatsApp number, and the seller gets a real (sandbox) MoMo credit. Each item keeps its fallback switch from `BUILD.md` §5.

- [ ] **1.1 x402 payments** (`PAYMENT_MODE=x402`). `POST /api/orders` answers 402 with requirements; the buyer's agent pays; server verifies via a testnet facilitator and opens the escrow order. Check `stellar.org/x402` for the current facilitator and whether `payTo` can be the escrow contract or must be an account that then calls `open_order`.
  - Done when: an x402 client with its own key, not ours, completes a purchase.
- [ ] **1.2 MCP server signs locally.** `buy_product` signs with a key in the user's MCP config (or an x402 client), not via `/api/agent/buy`. Keep the `BUYER_MAX_USDC` guardrail and a confirmation step. Publish the MCP server as an npm package with a one-line install.
- [ ] **1.3 Real WhatsApp** (`CHAT_CHANNEL=whatsapp`). Twilio webhook → the existing `bot/onboarding.ts` state machine; outbound via `notify.ts`. Verify Twilio signatures. Telegram as fallback.
  - Done when: onboarding in `BUILD.md` §7.7 works from a real phone, and order/payout notifications arrive on it.
- [ ] **1.4 Vision extraction** (`EXTRACT_MODE=vision`). Download the media, store the image (object storage), ask a vision model for `{name, description, priceGhs}`; seller confirms each product before it's published. Text parser stays as fallback.
- [ ] **1.5 Anchor flow** (`PAYOUT_MODE=anchor`). SEP-10 + SEP-24 against `testanchor.stellar.org`, driven by the job queue from 0.4. Note: the test anchor uses its own asset (SRT), not Circle USDC.
- [ ] **1.6 MoMo sandbox** (`MOMO_MODE=sandbox`). MTN Disbursement API; sandbox currency is EUR, display GHS.
- [ ] **1.7 Seller dashboard.** Signed-in seller sees orders, marks shipped, edits products, sees payouts and credit passport. Reuses existing `/web` pages, minus demo controls.
- [ ] **1.8 Buyer-side delivery confirmation.** A link sent to the buyer (or the gift recipient's phone) to confirm delivery, so confirmation doesn't depend on the admin.

## Phase 2 — Pilot with real sellers (mainnet, small)

Goal: 5–20 real sellers in one city, real (small) money, a licensed partner moving cedis. **Blocked on business decisions, not code** — see below.

- [ ] **2.1 Licensed payout partner.** Integrate a licensed anchor (e.g. Paychant) via whatever they support (SEP-24, SEP-6 or SEP-31). Replaces both 1.5 and 1.6 for production.
- [ ] **2.2 Live FX.** Quote from the anchor at order time, lock it for the order, show both amounts to buyer and seller.
- [ ] **2.3 Contract audit + mainnet deploy.** Independent review of `contracts/escrow`; add admin rotation and pause; deploy with conservative per-order limits.
- [ ] **2.4 Seller KYC/KYB** as required by the payout partner; store only what's needed, hash the MoMo number on-chain (as `BUILD.md` §7.4 intends).
- [ ] **2.5 Fees.** Platform fee (1–2%, per `RESEARCH.md` §6) taken at release, shown up front.
- [ ] **2.6 Disputes v1.** Buyer can open a dispute before the deadline, which pauses auto-release; admin resolves with release or refund. Anything richer is later.
- [ ] **2.7 Terms, privacy notice, support channel.**

## Phase 3 — After the pilot (not planned in detail)
Second country (Kenya / M-Pesa), agent discovery listings (Agentic.Market, Shopify-style feeds), credit passport used by a real lender, delivery partner integrations.

---

## Decisions needed before Phase 1

1. **Registry contract: build or drop?** Today it adds nothing the DB doesn't. On-chain value would be a public, verifiable seller list for agents. Recommendation: **drop for now**, keep `seller_stats` in the escrow contract as the on-chain record.
2. **Credit passport: keep as a feature?** It's a strong demo, but lending is a regulated business. Recommendation: keep computing it, stop calling it a credit score until a lender partner exists.
3. **Hosting.** The demo runs on Render free plan with a keep-alive ping. Pick a paid plan + managed Postgres, or another host.
4. **WhatsApp provider.** Twilio sandbox for Phase 1; WhatsApp Business API approval takes time, so start it early if Phase 2 is likely.
5. **Who is the payout partner?** Phase 2 can't start without one. Start the conversation during Phase 0.

## Suggested order of work
Phase 0 items 0.1 → 0.3 → 0.2 → 0.4 → 0.5 (tests first so the refactors are safe), then Phase 1 in the order 1.3, 1.4 (seller side visible fast), 1.1, 1.2 (buyer side), 1.5, 1.6, 1.7, 1.8. One branch and PR per item, as before.
