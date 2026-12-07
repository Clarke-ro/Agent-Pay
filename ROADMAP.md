# AgentPay — Post-hackathon roadmap (draft for review)

> Status: **proposal**, revised for the new direction in [`STRATEGY.md`](./STRATEGY.md) (every business and category, Accra first, our own commerce agent). Nothing here is built yet. Once agreed, this replaces the hackathon checklist in `BUILD.md` §6 as the list of what to build. `BUILD.md` stays the reference for the flow, API and contracts.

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

## Phase 1 — Merchant layer + real rails (testnet)

Goal: any Accra business goes from "here's my link / catalogue / menu" to a live, accurate, agent-buyable listing in under 10 minutes, receives orders where it already works, and gets paid. Each item keeps its fallback switch from `BUILD.md` §5.

**Merchant import and freshness** (the moat, `STRATEGY.md` §2A)
- [ ] **1.1 Generalise the data model.** Sellers become businesses with a category (restaurant, grocer, fashion, electronics, pharmacy, services, …), hours, delivery area and fulfilment options. Products gain options/variants (sizes, add-ons), availability (in stock, sold out today), and a source + `lastSyncedAt`. Update `BUILD.md` §7.1.
- [ ] **1.2 Import from a photo or PDF** (menu, price list, catalogue) (`EXTRACT_MODE=vision`). A vision model turns it into items, prices and options; the owner reviews and approves each before it goes live. Text parser stays as fallback.
  - Done when: three real Accra catalogues from different categories import with ≥ 90% of items and prices correct before owner edits.
- [ ] **1.3 Import from a link.** Shopify and WooCommerce via their public product APIs; any other site via a crawl + the same extraction. Instagram and WhatsApp catalog import after that. No scraping of delivery-app listings (`STRATEGY.md` §3.4).
- [ ] **1.4 Claim flow.** Preview listings built from public info are visible only to staff until the owner claims them (phone verification), reviews and goes live.
- [ ] **1.5 Freshness.** Scheduled re-sync of link sources; owner updates by WhatsApp ("size M sold out", "jollof finished today" → item unavailable until restocked or tomorrow). Agents see `lastSyncedAt`.
- [ ] **1.6 Order inbox where they work.** Real WhatsApp (Twilio, `CHAT_CHANNEL=whatsapp`; Telegram fallback) with one-tap accept/decline; a web order screen for a tablet. Orders not accepted within N minutes auto-refund.
  - Done when: a business accepts an order from a real phone and the buyer sees it accepted.

**Buyer agent** (the demand engine, `STRATEGY.md` §2B)
- [ ] **1.7 Planner that plans from the catalog.** Any goal + budget ("week of meals on GH₵300", "back-to-school under GH₵1,500", "monthly household restock"): the agent builds the plan only from items AgentPay businesses have available in the buyer's delivery area, within budget, and shows it as baskets (per day or per shop) for one approval. Category-agnostic: no use case is hard-coded.
  - Done when: every item in a generated plan is orderable at the listed price at plan time.
- [ ] **1.8 Scheduled orders.** One approval creates dated orders (e.g. 7 lunches, or a monthly restock); each is placed and paid at its own time, with the budget enforced across the week.
- [ ] **1.9 Fulfilment.** Depends on decision 2 below, per category: the business's own delivery, a courier partner, or pickup. Order tracking states beyond "shipped" (accepted, preparing, out for delivery, delivered).
- [ ] **1.10 Delivery confirmation.** A link to the buyer or recipient's phone; the escrow window is set per category (hours for cooked food, days for goods).

**Payments and payout**
- [ ] **1.11 Local payment in** (MoMo/card through a local processor — decision 3). Funds held in escrow in our ledger, released on delivery. `PAYMENT_MODE` gains a value for it.
- [ ] **1.12 Stablecoin payment in for outside agents and diaspora buyers.** x402 (`PAYMENT_MODE=x402`) into the Soroban escrow; MCP server signs with the buyer's own key, not ours; published as an npm package.
  - Done when: an x402 client with its own key, not ours, completes a purchase.
- [ ] **1.13 Payout.** SEP-10 + SEP-24 against the test anchor (`PAYOUT_MODE=anchor`) and MTN MoMo sandbox (`MOMO_MODE=sandbox`), both driven by the job queue from 0.4.
- [ ] **1.14 Business dashboard.** Orders, catalogue editing, availability, payouts, order history.

## Phase 2 — Accra pilot (mainnet, small)

Goal: 50–100 claimed businesses in Accra across the launch categories, dense enough that the buyer agent is useful there; real money. **Blocked on business decisions, not code.**

- [ ] **2.1 Licensed payout partner** (SEP-24/6/31) for cedis to MoMo and bank. Replaces the test anchor and MoMo sandbox.
- [ ] **2.2 Live FX** quoted at order time and locked per order (stablecoin payments only).
- [ ] **2.3 Contract audit + mainnet deploy**, with admin rotation, pause, and per-order limits.
- [ ] **2.4 Business verification (KYB)** as required by the payout and payment partners.
- [ ] **2.5 Fees.** Per completed order, modelled against payment processing and delivery cost before setting the rate.
- [ ] **2.6 Disputes v1.** "Not delivered" and "wrong order" first; dispute pauses release; admin resolves.
- [ ] **2.7 One external agent protocol.** OpenAI ACP or Google UCP (decision 4), on top of the MCP server we already have.
- [ ] **2.8 Terms, privacy notice, support channel.**

## Phase 3 — After the pilot (not planned in detail)
More buyer-agent use cases and categories; the second protocol adapter and Muse connector; POS integrations; Kumasi and other cities; financing partner using the on-chain order record; a second country.

---

## Decisions needed before Phase 1

1. **Launch categories and use cases.** Which categories to sign up first in Accra, picked so the first buyer-agent use cases are actually useful. Blocks the Phase 2 target list.
2. **Who delivers, per category?** The business, a courier partner, or pickup. Blocks 1.9. See `STRATEGY.md` §3.2.
3. **Is diaspora → family in Ghana an early segment?** If yes, 1.12 moves up; it's the clearest use of Stellar (`STRATEGY.md` §3.5).
4. **Local payment processor:** Paystack, Hubtel, or MoMo APIs directly. Blocks 1.11. Check Bank of Ghana rules before taking stablecoin from local users.
5. **First external protocol:** OpenAI ACP or Google UCP.
6. **Payout partner.** Phase 2 can't start without one; start talking during Phase 0.
7. **Registry contract:** recommendation unchanged, drop it; the on-chain record is `seller_stats` in the escrow contract.
8. **Credit passport:** keep the on-chain order record; don't call it a credit score or promise financing until a lender partner exists.
9. **Hosting:** a paid plan + managed Postgres instead of Render free + keep-alive.

## Suggested order of work
Phase 0 first: 0.1 → 0.3 → 0.2 → 0.4 → 0.5. Then the merchant layer (1.1, 1.2, 1.4, 1.6), so real businesses can be signed up while the buyer agent is built (1.7, 1.8). Payments (1.11 or 1.12, by decision 3) and fulfilment (1.9, by decision 2) next, then 1.3, 1.5, 1.10, 1.13, 1.14. One branch and PR per item.
