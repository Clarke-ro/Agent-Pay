# AgentPay — Execution plan

> What we build, in what order, by whom, and how we know each piece is done. Product direction is in [`STRATEGY.md`](./STRATEGY.md); interfaces (routes, data model, contracts) are in [`BUILD.md`](./BUILD.md) §7 and must be updated in the same PR as any change to them.
>
> **How to use this file.** Pick the lowest-numbered open ticket in your stream whose dependencies are done. One branch and one PR per ticket, named after the ticket id (`p0-1-tests`). The PR description pastes the ticket's **Check** and shows it passing. Tick the box when merged.

## 1. Where we start (7 December 2026)

The full loop runs on Stellar testnet: search → order → USDC into a Soroban escrow → ship → confirm → release → payout → on-chain record. Only the escrow and USDC are real. WhatsApp, product extraction, the anchor payout, MoMo and x402 are simulated. There is no login, the server holds the buyer's wallet key, payouts run on an in-memory timer, and the only tests are three contract tests.

## 2. Decisions, with defaults

Work never waits on a decision. Each one has a default we build against; the founders can overrule it any time before its deadline, after which the default stands.

| # | Decision | Default we build against | Decide by |
| --- | --- | --- | --- |
| D1 | Launch categories in Accra | Groceries & household, restaurants & bakeries, fashion & gifts | 18 Dec |
| D2 | Who delivers | The business delivers, or the buyer picks up. A courier partner is evaluated in M4. | 18 Dec |
| D3 | Diaspora buyers (abroad → family in Ghana) as an early segment | Yes. They pay in USDC (card on-ramp later); local buyers pay by MoMo/card. | 18 Dec |
| D4 | Local payment processor | Paystack (MoMo + card in Ghana, sandbox available) | 8 Jan |
| D5 | First external agent protocol after MCP | Google UCP (open source, works alongside MCP) | 5 Feb |
| D6 | Payout partner for cedis | Start talks in week 1 with Paychant and one alternative; test anchor + MoMo sandbox until signed | 5 Feb |
| D7 | Website visual direction | Pick one of: order docket, painted shop sign, route map (see `.claude/skills/frontend-design-deslop`) | 11 Dec |
| D8 | Registry contract | Dropped. The on-chain record is `seller_stats` in the escrow contract. | done |
| D9 | "Credit score" wording | Renamed "track record". No financing claims until a lender partner exists. | done |

## 3. Streams

Four streams so four people (each with coding agents) can work in parallel without editing the same files.

| Stream | Owns | Focus |
| --- | --- | --- |
| **P — Platform** | `server/src/{app,db,config,orders,events}.ts`, migrations, auth, jobs, CI | Safety, data model, infrastructure |
| **M — Merchant** | `server/src/{bot,import,catalog}/`, business pages and landing page in `web/` | Import, claim, freshness, order inbox, dashboard, website |
| **A — Agent** | `server/src/agent/`, `mcp/`, `web/app/(app)/shop` | Buyer agent, planner, MCP, protocol adapter |
| **$ — Money** | `server/src/{escrow,payout,payments,stellar}/`, `contracts/` | Payments in, escrow, payouts, contract |

## 4. Milestones

| Milestone | Weeks | Ends | Demo at the end (must work live) |
| --- | --- | --- | --- |
| **M0 Foundations** | 1–2 | 18 Dec | CI runs the full order loop in tests; every money-moving route rejects the wrong caller; demo code is behind `DEMO_MODE`. |
| *Holiday slack* | 3–4 | 1 Jan | No milestone. Finish M0 leftovers; merchant interviews. |
| **M1 Merchant onboarding** | 5–7 | 22 Jan | A real Accra business photographs its price list, reviews, claims and goes live in under 10 minutes, then accepts a test order on WhatsApp. |
| **M2 Buyer agent** | 7–9 | 5 Feb | "Back-to-school under GH₵1,500" produces a plan only from in-stock items across 3+ businesses; one approval places all orders. |
| **M3 Real payments (testnet/sandbox)** | 9–11 | 19 Feb | A local buyer pays by MoMo (Paystack sandbox); a diaspora buyer pays USDC by x402 from their own wallet; both release on delivery and pay out through the job queue. |
| **M4 Pilot readiness** | 12–14 | 12 Mar | 50 claimed businesses across D1 categories; contract audited; payout partner integrated; fees, disputes, terms live. |
| **M5 Accra pilot (mainnet, capped)** | 15+ | — | Real orders with per-order and daily caps. Weekly metrics review. |

---

## 5. Tickets

Format: **id · title** (stream, estimate in dev-days, depends on). **Do** = the steps. **Check** = the pass/fail test for the PR.

### M0 — Foundations (weeks 1–2)

- [ ] **P0-1 · Test harness and loop test** (P, 2d)
  - Do: use Node's built-in `node:test` with `tsx` (no new framework). Add `npm test` at root and in `server`. Make `db.ts` accept `DB_PATH=:memory:`. Add an in-memory `EscrowDriver` (`server/src/escrow/memory.ts`) selected only when `NODE_ENV=test`. Write tests for: `bot/extract.ts` captions; the order state machine (`created→paid→shipped→released→payout_pending→paid_out`, plus `refunded`, plus illegal transitions → 409); reused tx hash → 409.
  - Check: `npm test` passes locally and in CI with no network access; `.github/workflows/ci.yml` runs it on every PR.
- [ ] **P0-2 · Split demo from product** (P, 1.5d, P0-1)
  - Do: move featured seller, `/api/agent/buy`, `/api/demo*`, the buy rate limit, USDC recycle and refill into `server/src/demo/`, mounted only when `DEMO_MODE=1`. Read the flag in `config.ts`; add it to `.env.example`.
  - Check: with `DEMO_MODE=0`, a test asserts none of the demo routes exist; with `DEMO_MODE=1`, `npm run demo:flow` still passes on testnet.
- [ ] **P0-3 · Auth** (P, 3d, P0-1)
  - Do: three callers. **Business**: phone + 6-digit code sent over the chat channel (simulated in dev), session cookie. **Buyer**: phone + code in our app; Stellar signature for external agents (with $3-3). **Admin**: `ADMIN_API_KEY` header. Add `requireBusiness`, `requireBuyer`, `requireAdmin` middleware. Apply: ship → business; confirm → buyer or admin; refund → business or admin; `/sellers/:id/reply` → business.
  - Check: a test per route: wrong caller → 401/403, right caller → 200.
- [ ] **P0-4 · Durable jobs and state guards** (P, 2.5d, P0-1)
  - Do: `jobs` table (`id, kind, payload, runAt, attempts, lastError, doneAt`) and a worker loop in the server process with retry and backoff. Move payout steps onto it. Schedule a `release_expired` job at each order's deadline. Replace the in-memory order lock with `UPDATE orders SET status=? WHERE id=? AND status=?` and check the row count.
  - Check: a test makes the worker throw after payout step 1, restarts it, and the order ends `paid_out` exactly once; an order past its deadline is released by the job.
- [ ] **P0-5 · Migrations and Postgres** (P, 2d, P0-4)
  - Do: plain SQL migration files in `server/migrations/` with a small runner (no ORM). SQLite for dev/test, Postgres when `DATABASE_URL` is set, behind one `db` interface. Remove the `ALTER TABLE … try/catch`.
  - Check: `npm run migrate` on empty SQLite and empty Postgres reaches the same schema; CI runs tests on both.
- [ ] **P0-6 · Logs, errors, health** (P, 1d)
  - Do: structured JSON logs with `orderId`/`sellerId` on each line; error tracking (Sentry); `/api/health` reports Horizon, RPC, DB and job-queue lag.
  - Check: a forced RPC failure shows `degraded` in `/api/health` and an event in Sentry.
- [ ] **$0-1 · Contract admin hygiene** ($, 2d)
  - Do: add `set_admin`, `pause`/`unpause` (blocks `pay_order`/`open_order`, never `refund`), and a per-order `max_amount` to `contracts/escrow`. Update `BUILD.md` §7.3.
  - Check: `npm run test:contracts` covers each new function, including "refund still works while paused".
- [ ] **$0-2 · Key handling** ($, 0.5d)
  - Do: secrets only from env / host secret store, never logged; document rotation in `docs/ops.md`.
  - Check: a test that logging the config object prints no secret values.
- [ ] **M0-1 · Merchant discovery** (M, weeks 1–4, not code)
  - Do: interview 15 Accra businesses across D1 categories: what they already have (website, Instagram, WhatsApp catalogue, paper price list), how they take orders, who delivers, how they get paid. Notes in `docs/research/merchants.md` (no personal phone numbers in git).
  - Check: 15 interviews logged by 1 Jan; catalogue formats ranked by frequency (this sets the M1 import order).

### M1 — Merchant onboarding (weeks 5–7)

- [ ] **M1-1 · Business data model** (P+M, 2d, P0-5)
  - Do: migration: `businesses` (category, hours, delivery towns, fulfilment `deliver|pickup`, `claimedAt`, `status draft|preview|live|paused`); `products` gain `options` (JSON), `availability` (`in_stock|sold_out_today|unavailable`), `source`, `lastSyncedAt`. Old `sellers` routes keep working. Update `BUILD.md` §7.1.
  - Check: migration test from today's schema keeps existing orders resolvable; search returns only `live` businesses' `in_stock` items.
- [ ] **M1-2 · Import from a photo or PDF** (M, 4d, M1-1)
  - Do: `server/src/import/vision.ts`: upload → store image (object storage; local disk in dev) → vision LLM returns `[{name, description, priceGhs, options}]` against a JSON schema → draft products. `EXTRACT_MODE=text` stays as fallback. Owner review screen: edit, delete, approve each item.
  - Check: 3 real catalogues from different categories (in `server/test/fixtures/catalogues/`, with owner permission) import with ≥ 90% of items at the right price; `npm run eval:import` prints the score.
- [ ] **M1-3 · Claim and go live** (M, 2d, P0-3, M1-1)
  - Do: staff create a `preview` business from public info; the owner gets a claim link, verifies by phone code, reviews the catalogue, taps "Go live". Previews are never shown to agents.
  - Check: test that a `preview` business never appears in search or MCP; end-to-end claim test.
- [ ] **M1-4 · Real WhatsApp** (M, 3d, P0-3)
  - Do: Twilio WhatsApp sandbox webhook `/webhooks/whatsapp` with signature check → `bot/onboarding.ts`; outbound via `notify.ts`. Commands: new order with Accept/Decline, `SOLD OUT <item>`, `BACK <item>`, `DELIVERED <order>`. `CHAT_CHANNEL=sim` keeps the simulated phone page.
  - Check: from a real phone: onboard, receive an order, accept it, mark an item sold out and see search change within 1 minute.
- [ ] **M1-5 · Acceptance timeout** (P, 1d, P0-4, M1-4)
  - Do: orders not accepted within `ACCEPT_TIMEOUT_MINS` (per category: 15 for restaurants, 120 otherwise) auto-refund via the job queue and notify the buyer.
  - Check: job-queue test with a fake clock.
- [ ] **M1-6 · Business dashboard v1** (M, 3d, M1-3)
  - Do: signed-in pages for orders (accept, mark delivered), catalogue (price, availability), payouts and track record. Replaces `/phone` and `/incoming` for real businesses; the demo pages stay under `DEMO_MODE`.
  - Check: Playwright test: sign in, edit a price, accept an order.
- [ ] **M1-7 · Landing page rebuild** (M, 3d, D7)
  - Do: follow `.claude/skills/frontend-design-deslop`: write `DESIGN.md`, rebuild `web/app/page.tsx` in the chosen direction, run `references/slop-checklist.md` against screenshots.
  - Check: audit result recorded in `DESIGN.md` with no failed items; Lighthouse accessibility ≥ 95.

### M2 — Buyer agent (weeks 7–9)

- [ ] **A2-1 · Catalog tools for the agent** (A, 2d, M1-1)
  - Do: tool functions the LLM calls: `search_products({query, category?, maxGhs?, area})`, `get_business`, `check_availability(productIds)`. Same tools in `mcp/`. Keep the single LLM-provider switch in `config.ts`.
  - Check: unit tests; tools listed and callable from Claude Desktop.
- [ ] **A2-2 · Planner** (A, 4d, A2-1)
  - Do: `server/src/agent/planner.ts`: goal + budget + area → plan (baskets per business, optional schedule) built only from tool results. Validate before showing: every item exists, is `in_stock`, price matches, total ≤ budget; on failure repair or say what's missing. No use case hard-coded.
  - Check: `npm run eval:planner` runs 20 goal fixtures (household, school, gifts, meals, party, mixed) against a seeded catalogue: 100% of plans pass validation; ≥ 80% marked useful in the review sheet.
- [ ] **A2-3 · Approve once, place many** (A+P, 2d, A2-2, P0-4)
  - Do: `POST /api/plans/:id/approve` creates one order per business (scheduled ones as jobs), one payment session, plan total enforced. Add route to `BUILD.md` §7.2.
  - Check: a 3-business plan creates 3 orders and charges once; a price change between plan and approval forces re-approval.
- [ ] **A2-4 · Buyer app** (A, 3d, A2-3)
  - Do: `/shop` becomes the agent: chat, plan view, approve, tracking (accepted, out for delivery, delivered), confirm delivery. Buyer sign-in by phone code.
  - Check: Playwright run of the M2 demo script.
- [ ] **A2-5 · Delivery confirmation link** (A, 1d, A2-3)
  - Do: link by SMS/WhatsApp to the buyer or recipient; escrow window per category (hours for cooked food, days for goods).
  - Check: confirming through the link releases exactly that order.

### M3 — Real payments on testnet / sandbox (weeks 9–11)

- [ ] **$3-1 · Payments interface** ($, 1.5d, P0-4)
  - Do: `server/src/payments/index.ts` selects by `PAYMENT_MODE` = `direct | x402 | paystack`; common `createIntent(plan)`, `verify(intentId)`, `refund(orderId)`.
  - Check: existing direct-mode tests pass through the new interface.
- [ ] **$3-2 · Paystack (MoMo + card)** ($, 3d, $3-1, D4)
  - Do: Paystack sandbox charge → signed webhook → orders `paid`; funds tracked in a ledger table until release; refunds through the Paystack API.
  - Check: a sandbox MoMo payment and a refund complete end to end; replaying the webhook changes nothing.
- [ ] **$3-3 · x402 into Soroban escrow** ($, 3d, $3-1)
  - Do: in `x402` mode `POST /api/orders` returns 402 with requirements; verify via the testnet facilitator; call `open_order`. Confirm on `stellar.org/x402` whether `payTo` may be the contract.
  - Check: `npm run demo:x402`: an x402 client with its own key (not ours) completes a purchase.
- [ ] **$3-4 · MCP signs locally** (A, 2d, $3-3)
  - Do: `mcp/` signs with a key from the user's MCP config; spending limit and confirmation kept; publish `@agentpay/mcp` to npm.
  - Check: `npx @agentpay/mcp` works in Claude Desktop with a fresh testnet key.
- [ ] **$3-5 · Payout through the job queue** ($, 3d, P0-4)
  - Do: `PAYOUT_MODE=anchor`: SEP-10 + SEP-24 against the test anchor; `MOMO_MODE=sandbox`: MTN Disbursement sandbox (EUR in sandbox, GHS shown). Each step is a retried job.
  - Check: release → payout completes in both modes; a forced anchor error retries and then completes.
- [ ] **$3-6 · Fees** ($, 1d, $3-1)
  - Do: model fee vs Paystack and delivery cost in `docs/fees.md`; then `PLATFORM_FEE_BPS` taken at release, shown before approval.
  - Check: payout = amount − fee, to the pesewa.

### M4 — Pilot readiness (weeks 12–14)

- [ ] **P4-1 · Hosting** (P, 1.5d): paid server plan, managed Postgres, backups; remove the keep-alive workflow. Check: a restore from backup has been rehearsed.
- [ ] **$4-1 · Payout partner** ($, 4d, D6): replace the test anchor with the signed partner (SEP-24/6/31 as supported). Check: a small payout reaches a team member's MoMo on the partner's test or capped live account.
- [ ] **$4-2 · Audit and mainnet deploy** ($, external, $0-1): independent review, fixes, deploy with `max_amount` and a daily cap. Check: report in `docs/audit/`, no open high or critical findings.
- [ ] **P4-2 · Business verification (KYB)** (P, 2d, D6): collect what the partners require, store the minimum, hash payout numbers. Check: a business can't go live without KYB `approved`.
- [ ] **P4-3 · Disputes v1** (P, 2d): buyer opens "not delivered" / "wrong item" before release; release pauses; admin releases or refunds. Check: tests for both outcomes.
- [ ] **A4-1 · Google UCP adapter** (A, 4d, D5): live businesses exposed through UCP alongside MCP. Check: a UCP sample client completes a test purchase.
- [ ] **M4-1 · Freshness** (M, 2d): nightly re-sync of link sources; listings not updated in 7 days are flagged and down-ranked. Check: search ranking test.
- [ ] **M4-2 · Import from a link** (M, 4d): Shopify and WooCommerce product APIs, then a generic crawl through the same extraction. No delivery-app scraping. Check: one real Shopify and one WooCommerce store import at ≥ 95% accuracy.
- [ ] **M4-3 · Field sign-up** (M, ongoing): 50 claimed businesses across D1 categories, clustered in 2–3 neighbourhoods. Check: 50 `live` businesses with ≥ 10 products each.
- [ ] **P4-4 · Terms, privacy, support** (P, 1d + legal review). Check: pages live; support WhatsApp answered within one business day.

## 6. Metrics (from M1, reviewed weekly)

- **Businesses:** minutes from start to live (target < 10); import accuracy (≥ 90%); share of listings updated in the last 7 days; days to first order; % active at 90 days.
- **Buyers:** plans approved ÷ plans generated; orders per buyer per week; repeat rate; on-time delivery; dispute rate.
- **Money:** time from confirmation to payout; fee margin per order.

## 7. Weekly rhythm

- **Monday:** each stream picks its tickets for the week from this file.
- **Thursday:** rehearse the next milestone demo on staging; anything that fails is Friday's first ticket.
- **Friday:** tick merged tickets; update `BUILD.md` if interfaces changed; review metrics and the decision deadlines in §2.

## 8. Top risks

| Risk | Early signal | Response |
| --- | --- | --- |
| Too few businesses for the agent to be useful | < 20 live by end of M2 | Narrow D1 to two categories in one neighbourhood |
| Deliveries fail and buyers lose trust | On-time < 85% | Bring the courier partner forward from M4 |
| No payout partner signed | No signature by 5 Feb | Pilot on local payments only (Paystack in and out); USDC path stays on testnet |
| Stablecoin rules for local users | Bank of Ghana guidance | Local buyers stay on MoMo/card; USDC only for diaspora and external agents |
| Planner suggests unavailable items | Eval validation failures | Planner may only cite tool results; A2-2 doesn't merge until the eval passes |
