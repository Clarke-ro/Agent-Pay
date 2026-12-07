# AgentPay — Build Guide (18-hour hackathon)

> **Every human and every coding agent reads this file first.** It is the single source of truth for what we build, how the parts talk to each other, and what to do when something breaks. Background research and the reasoning behind the idea are in [`RESEARCH.md`](./RESEARCH.md). Rules for coding agents are in [`AGENTS.md`](./AGENTS.md).
>
> **The hackathon is over.** What we build next is in [`ROADMAP.md`](./ROADMAP.md); this file stays the reference for the flow, architecture, mode switches and interfaces (§3–§5, §7). The checklist (§6), team plan (§8) and demo script (§9) are the hackathon record.

---

## 1. The idea in one paragraph

AgentPay makes any small seller who sells on WhatsApp or Instagram **findable and payable by AI shopping agents**, with no website, card machine or bank account. A seller onboards by sending photos and prices on WhatsApp. We turn that into a catalog any AI agent can read (an MCP server plus an x402 payment endpoint). A buyer's agent anywhere in the world pays in **USDC on Stellar** into an **escrow contract**. When delivery is confirmed, a **Stellar anchor** pays the seller in **local currency to mobile money** (cedis to MTN MoMo for the demo), and the seller gets a WhatsApp message.

**Why it matters:** AI agents already buy physical goods — mostly clothes and groceries — but almost all of it goes to Amazon, Google and Meta, where a card is saved and returns are familiar. Agents can only buy from stores with structured catalogs and agent payment support. Only about 11% of small businesses are agent-ready, and sellers who only use WhatsApp and mobile money are at zero. Existing tools (xpay, Shopify's agent feeds, the x402 Foundation's Agentic.Market) cover sellers who already have an online store or who sell digital services. See `RESEARCH.md` §8.

**Our framing (use these words):** We are not betting that agents will buy physical goods — they already do. We are fixing who they can buy from. Using x402 for physical goods is our design choice (instant dollar settlement, local payout through an anchor), not our proof of demand; the demand evidence comes from consumer shopping agents.

**Why Stellar:** dollars in from anywhere, cedis or shillings out to mobile money, with fees small enough for $10 orders. Anchors such as Paychant already connect Stellar USDC to MTN MoMo and M-Pesa.

**Demo moment:** we onboard a seller live on WhatsApp, a judge asks Claude to buy from them, and within a minute the seller's phone buzzes with the order and the payout.

---

## 2. Team summary (paste this to anyone joining)

> We're building AgentPay: it makes any seller who sells on WhatsApp or Instagram findable and payable by AI shopping agents, with no website, card machine or bank account. A seller sends photos and prices on WhatsApp. We turn that into a catalog any AI agent can read. A buyer's agent anywhere pays in USDC on Stellar into an escrow contract. Once delivery is confirmed, a Stellar anchor pays the seller in cedis to their MoMo. Demo: we onboard a seller live, a judge asks Claude to buy from them, and the seller's phone buzzes with the order and payout within a minute. 18 hours, 4 roles, each person driving AI coding agents. Every risky part has a fallback built in from hour 0, switchable by one setting.

---

## 3. Full user flow

### Stage 1 — Seller onboards (once, about 2 minutes)
1. Seller messages the AgentPay WhatsApp number: "Hi."
2. Bot asks for shop name, town, and MoMo number.
3. Seller sends product photos with a caption, e.g. "Kente, 6 yards, 950 cedis."
4. AI reads each photo + caption into a product: name, description, price in GHS, price in USDC, image.
5. Bot sends back a summary; seller replies "OK" to publish.
6. Backend registers the seller (registry contract, or DB in fallback) and publishes the catalog.
7. Bot replies with the seller's agent listing link.

### Stage 2 — A buyer's agent finds and pays
1. A buyer anywhere tells their AI agent what they want, with a budget.
2. Agent calls MCP tool `search_products` → listings with USDC prices.
3. (Optional) agent checks the seller is registered and active.
4. Agent calls `buy_product`. Our endpoint answers **HTTP 402** with the price and the escrow as `payTo`.
5. Agent signs a USDC payment on Stellar; the facilitator settles it.
6. Our endpoint verifies the payment and opens the order in escrow. The USDC is now locked to this order.
7. Seller gets: "New order from an AI agent: Kente x1, GH₵ 950. Deliver to …"

### Stage 3 — Delivery and payout
1. Seller delivers and replies "Delivered."
2. Buyer (or their agent, or the admin in the demo) confirms → `confirm_delivery`. If nobody responds before the deadline, anyone can call `release_expired`.
3. Escrow emits `order_released` and sends USDC to the payout account.
4. Payout service authenticates with the anchor (SEP-10) and starts a withdrawal (SEP-24) to the seller's MoMo number.
5. Anchor converts USDC → GHS and pays the MoMo wallet (MoMo sandbox, or simulator in fallback).
6. Seller gets: "GH₵ 950 sent to your MoMo."

**If something goes wrong:** seller can't fulfil, or buyer cancels before shipping → admin or seller calls `refund`, USDC returns to the buyer.

---

## 4. Architecture

```
 Seller's phone ──WhatsApp/Telegram──► [ /server  AgentPay backend ]
   (no website)                          ├─ Chat bot (onboarding, notifications)
                                         ├─ Product extraction (LLM vision)
 Buyer's AI agent ──MCP (stdio)──► [ /mcp ]──HTTP──► ├─ Catalog API
   (Claude Desktop, or /web chat)                     ├─ x402 payment endpoint ──USDC──► [ Escrow contract ]  (Stellar testnet)
                                                      ├─ Order service ───────────────► [ Seller registry ] (Stellar testnet)
                                                      └─ Payout service ─SEP-10/24──► [ Stellar anchor ] ──► Seller's MoMo
 [ /web ] Order page · MoMo simulator · web-chat buyer agent (fallback)
```

The buyer's agent never touches our database: it pays USDC through x402 straight into the escrow contract, and only a release sends money on to the anchor.

### Repo layout and ownership

| Folder | Owner | What lives there | Stack |
| --- | --- | --- | --- |
| `/contracts` | A: Contracts | `escrow/`, `registry/` Soroban contracts + tests + deploy script | Rust, `soroban-sdk`, Stellar CLI |
| `/server` | B: Payments (+ D for bot routes, C for extraction module) | Express API, x402, orders, payout, chat webhooks, SQLite | TypeScript, Node 20, `@x402/stellar`, `@stellar/stellar-sdk` |
| `/mcp` | C: Agent side | MCP server exposing `search_products`, `buy_product` | TypeScript, `@modelcontextprotocol/sdk` |
| `/web` | D: Seller side & demo | Order page, MoMo simulator page, web-chat buyer agent | Next.js |

Use npm workspaces at the root. Ports: **server 4000**, **web 3000**. Expose the server with a tunnel (ngrok or cloudflared) for chat webhooks.

---

## 5. Mode switches (fallbacks built in from hour 0)

Every risky part is built **twice**: the primary path and its fallback, chosen by one variable in `.env`. If the primary isn't working by its **switch-by hour**, flip the switch and move on. Never debug a primary past its switch-by hour.

| Switch | Primary | Fallback | Switch by |
| --- | --- | --- | --- |
| `ESCROW_MODE` | `soroban` — escrow contract | `claimable` — one Stellar claimable balance per order | hour 7 |
| `REGISTRY_MODE` | `soroban` — registry contract | `db` — sellers in SQLite only | hour 7 |
| `PAYMENT_MODE` | `x402` | `direct` — USDC payment with order ID as memo, verified on Horizon | hour 7 |
| `PAYOUT_MODE` | `anchor` — Stellar test anchor, SEP-10 + SEP-24 | `mock` — our own endpoint mimicking SEP-24 status | hour 9 |
| `MOMO_MODE` | `sandbox` — MTN MoMo sandbox disbursement | `sim` — MoMo simulator page in `/web` | hour 11 |
| `CHAT_CHANNEL` | `whatsapp` — Twilio WhatsApp sandbox | `telegram` | hour 4 |
| `BUYER_AGENT` | `mcp` — Claude Desktop | `webchat` — our chat page, same two tools | hour 9 |
| `EXTRACT_MODE` | `vision` — LLM reads photo + caption | `text` — seller types "Name, price" | hour 5 |

All switches live in [`.env.example`](./.env.example). **Every service reads the same `.env`.** Code must branch on these values in one place per module (e.g. `server/src/payments/index.ts` picks `x402` or `direct`), never scattered.

---

## 6. Build checklist (the bucket list)

Tick items in your PR description as you finish them. "Done when" is the test.

### Prep — first 30 minutes, everyone
- [ ] Stellar testnet: **platform**, **buyer-agent**, **payout** accounts funded with Friendbot; USDC trustlines on all three; test USDC from Circle's testnet faucet into buyer-agent
- [ ] Twilio WhatsApp sandbox joined on 2 phones; Telegram bot token created (BotFather)
- [ ] LLM API key with vision
- [ ] MTN MoMo developer sandbox signup started (Disbursement product)
- [ ] Claude Desktop installed on the demo laptop
- [ ] 3 product photos + captions for the demo seller (kente cloth)
- [ ] Repo scaffold: root `package.json` with workspaces, `/contracts`, `/server`, `/mcp`, `/web`, `.env` copied from `.env.example`

### A — Contracts (`/contracts`)
- [ ] **A1. Escrow contract**: `init`, `open_order`, `confirm_delivery`, `release_expired`, `refund`, `get_order`; unit tests pass; deployed to testnet; contract ID in `.env`
  - Done when: a test opens an order, releases it, and the payout account balance goes up by the amount.
  - Fallback (switch by hour 7): `ESCROW_MODE=claimable` (built by B in `/server`, see 7.3).
- [ ] **A2. Seller registry contract**: `init`, `register_seller`, `set_active`, `get_seller`; deployed
  - Fallback (switch by hour 7): `REGISTRY_MODE=db`; drop the registry check from the demo.

### B — Payments (`/server`)
- [ ] **B1. x402 endpoint** with `@x402/stellar` and a testnet facilitator; `payTo` = escrow contract
  - Done when: an x402 client pays testnet USDC and the order becomes `paid`.
  - Fallback (switch by hour 7): `PAYMENT_MODE=direct` — agent sends USDC with memo = order ID; server checks Horizon (amount, asset, destination, memo) and rejects a reused tx hash.
- [ ] **B2. Anchor payout**: SEP-10 auth + SEP-24 withdrawal against the Stellar test anchor
  - Fallback (switch by hour 9): `PAYOUT_MODE=mock` — returns `pending_anchor` → `completed` after ~3 s with the GHS amount.
- [ ] **B3. MoMo last leg**: MTN MoMo sandbox disbursement to the seller's number
  - Fallback (switch by hour 11): `MOMO_MODE=sim` — server pushes the payout event to the simulator page in `/web` ("You have received GH₵ 950").
- [ ] **B4. Claimable-balance escrow fallback** (`ESCROW_MODE=claimable`), built alongside B1 (see 7.3)

### C — Agent side (`/mcp` + extraction module in `/server`)
- [ ] **C1. Product extraction**: photo + caption → `{name, description, priceGhs}`
  - Fallback (switch by hour 5): `EXTRACT_MODE=text` — parse "Kente 6 yards, 950".
- [ ] **C2. Catalog API**: `GET /api/products/search`, `GET /api/sellers/:id/catalog`
  - No fallback needed.
- [ ] **C3. MCP server** with `search_products` and `buy_product`; works in Claude Desktop
  - Fallback (switch by hour 9): `BUYER_AGENT=webchat` — LLM function calling with the same two tools on `/web/chat`.

### D — Seller side and demo (`/web` + bot routes in `/server`)
- [ ] **D1. Onboarding bot**: shop name, town, MoMo number, photos → publishes listing, replies with listing link
  - Fallback (switch by hour 4): `CHAT_CHANNEL=telegram`, same flow.
- [ ] **D2. Seller notifications**: new order, payment released (same channel as D1)
- [ ] **D3. Order page** `/web/orders/[id]`: status, amounts (USDC + GHS), testnet transaction links (stellar.expert)
- [ ] **D4. Demo assets**: 2 slides (problem, business model) + backup video of the full loop

**Not in this build:** mainnet, real KYC, seller bond, delivery tracking, disputes beyond refund, a second country.

---

## 7. Technical specification (so parallel agents don't collide)

### 7.1 Shared data model (`/server`, SQLite)

```ts
type Seller = {
  id: string;            // "sel_" + nanoid
  name: string; town: string;
  momoNumber: string;    // E.164, e.g. "+233241234567"
  chatChannel: "whatsapp" | "telegram"; chatId: string;
  country: "GH"; currency: "GHS";
  active: boolean; createdAt: string;
};
type Product = {
  id: string; sellerId: string;  // "prd_" + nanoid
  name: string; description: string;
  priceGhs: number; priceUsdc: string;   // priceUsdc = (priceGhs / GHS_PER_USDC).toFixed(2)
  imageUrl: string;
};
type OrderStatus = "created" | "paid" | "released" | "payout_pending" | "paid_out" | "refunded";
type Order = {
  id: string;            // "ord_" + nanoid; also the memo in direct mode (≤ 28 bytes)
  productId: string; sellerId: string;
  buyerAddress: string;  // Stellar G... address of the buyer agent
  amountUsdc: string; amountGhs: number;
  status: OrderStatus;
  escrowRef: string | null;   // Soroban order id, or claimable balance id
  deadline: string;            // ISO time; createdAt + ESCROW_TIMEOUT_SECS
  tx: { pay?: string; release?: string; refund?: string; payout?: string };
};
```

Demo FX: fixed rate `GHS_PER_USDC` in `.env` (12.5 → GH₵ 950 = 76.00 USDC).

### 7.2 Server HTTP API (`/server`, port 4000)

| Method & path | Who calls | Behaviour |
| --- | --- | --- |
| `POST /webhooks/whatsapp` | Twilio | Onboarding + "Delivered" replies. Media in `MediaUrl0`. |
| `POST /webhooks/telegram` | Telegram | Same flow (fallback). |
| `GET /api/products/search?q=&maxUsdc=` | MCP, web chat | Returns `Product[]` with seller name and town. |
| `GET /api/sellers/:id/catalog` | MCP, listing link | Returns seller + products. |
| `GET /api/sellers/:id` | anyone | Seller public info + `active`. |
| `POST /api/orders` `{productId, buyerAddress}` | MCP `buy_product` | Creates order. **x402 mode:** this route is x402-protected; responds `402` with payment requirements (`payTo` = escrow contract, amount = `amountUsdc`); on paid retry, verifies, calls `open_order`, returns `Order`. **direct mode:** returns `{order, payTo, amount, asset, memo}` without payment. |
| `POST /api/orders/:id/pay` `{txHash}` | MCP (direct mode only) | Verifies on Horizon, marks `paid`, opens escrow. |
| `POST /api/orders/:id/confirm` | web order page, admin, bot "Delivered" | Release → payout → notify. |
| `POST /api/orders/:id/refund` | admin, seller | Refund to buyer. |
| `GET /api/orders/:id` | web | Order with status and tx links. |
| `GET /api/events` (SSE) | web simulator + order page | Pushes `order.*` and `payout.*` events live. |

**demo-build additions (local demo branch):** `OrderStatus` gains `"shipped"` (between `paid` and `released`). Extra routes: `POST /api/orders/:id/ship` (seller marks shipped), `GET /api/sellers/:id/credit` (credit passport), `GET /api/sellers/:id/messages` and `POST /api/sellers/:id/reply` (simulated WhatsApp/MoMo inbox), `POST /api/onboard/message` (simulated WhatsApp onboarding), `POST /api/agent/buy` (server-side demo buyer agent). The escrow contract adds `pay_order(order_id, buyer, seller_id, amount)` (buyer pays into escrow in one call, used in direct mode), `confirm_delivery(order_id, caller)` takes the caller explicitly (admin or buyer), and `seller_stats(seller_id)` returns on-chain `{orders_completed, volume, last_release}` for the credit passport.

### 7.3 Escrow — both modes

**`ESCROW_MODE=soroban` (contract A1)**

| Function | Auth | Behaviour |
| --- | --- | --- |
| `init(admin, usdc, payout, registry, timeout_secs)` | deployer, once | Stores config. |
| `open_order(order_id: BytesN<32>, buyer, seller_id: BytesN<32>, amount: i128)` | admin | Requires contract USDC balance ≥ `total_locked + amount` (the x402 payment already landed); locks it; deadline = now + timeout; emits `order_opened`. |
| `confirm_delivery(order_id)` | admin or buyer | Status → Released; transfers `amount` USDC to `payout`; `total_locked -= amount`; emits `order_released`. |
| `release_expired(order_id)` | anyone, after deadline | Same as confirm. |
| `refund(order_id)` | admin | Transfers `amount` back to buyer; emits `order_refunded`. |
| `get_order(order_id) -> Order` | anyone | Read. |

State: `Order { buyer, seller_id, amount, created_at, deadline, status }` keyed by `order_id`, plus `total_locked: i128`. Order ids are `sha256(orderId string)` in the backend.

**`ESCROW_MODE=claimable` (fallback, in `/server`)** — after payment is verified, the platform account creates a claimable balance of `amountUsdc` with two claimants: **payout account** (unconditional — the platform claims it on release) and **buyer** (claimable only after `deadline + 1 day`, as a safety refund if we never act). Release = payout account claims. Refund = platform claims then pays the buyer back. Store the balance id in `escrowRef`. In direct/claimable mode the agent pays the **platform account**, not a contract.

### 7.4 Registry (`REGISTRY_MODE=soroban`, contract A2)

`init(admin)` · `register_seller(seller_id: BytesN<32>, payout_ref_hash: BytesN<32>, country: Symbol)` (admin; stores a hash of the MoMo number, never the number) · `set_active(seller_id, bool)` (admin) · `get_seller(seller_id) -> Seller { payout_ref_hash, country, active, orders_completed }`.

### 7.5 Payout

- **`PAYOUT_MODE=anchor`:** SEP-10 auth with the platform/payout keypair against the anchor's `stellar.toml` `WEB_AUTH_ENDPOINT`, then SEP-24 `POST /transactions/withdraw/interactive`, then send the asset with the memo the anchor returns, then poll `GET /transaction?id=` until `completed`. **Note:** the SDF test anchor (`testanchor.stellar.org`) issues its own test asset (SRT), not Circle USDC — in anchor mode the payout step withdraws SRT to prove the SEP-10/24 flow. Say this honestly if asked. Production uses a licensed anchor (Paychant or similar), usually through SEP-6/SEP-31 for business payouts.
- **`PAYOUT_MODE=mock`:** emits `payout.pending` then `payout.completed` (≈3 s) with `amountGhs`.
- **`MOMO_MODE=sandbox`:** MTN MoMo Disbursement API sandbox (`sandbox.momodeveloper.mtn.com`): create API user + key, get token, `POST /disbursement/v1_0/transfer` with `payee.partyIdType=MSISDN`. **Note:** the MoMo sandbox only accepts currency **EUR**; send the amount in EUR and display GHS in our UI.
- **`MOMO_MODE=sim`:** SSE event to `/web/momo/[sellerId]`, a phone-sized page that shows the MTN-style "You have received GH₵ 950 from AgentPay" message.

### 7.6 MCP server (`/mcp`, stdio)

| Tool | Input | Output |
| --- | --- | --- |
| `search_products` | `{ query: string, maxUsdc?: number }` | List: product id, name, seller name, town, price GHS, price USDC, image URL |
| `buy_product` | `{ productId: string }` | Creates order via `POST /api/orders`, pays (x402 client signing with `BUYER_SECRET`, or direct payment + `/pay`), returns order id, amount, tx hash, order page URL |

Guardrail: refuse any purchase above `BUYER_MAX_USDC`. Claude Desktop config:
```json
{ "mcpServers": { "agentpay": { "command": "node", "args": ["/ABSOLUTE/PATH/mcp/dist/index.js"], "env": { "AGENTPAY_API": "http://localhost:4000" } } } }
```

### 7.7 Chat bot script (D1/D2)

```
Seller: Hi
Bot:    Welcome to AgentPay! What's your shop name?
Seller: Ama's Kente
Bot:    Which town are you in?
Seller: Kumasi
Bot:    What MoMo number should we pay you on?
Seller: 024 123 4567
Bot:    Send a photo of each product with the name and price in the caption. Type DONE when finished.
Seller: [photo] Kente, 6 yards, 950 cedis
Bot:    Added: Kente cloth, 6 yards — GH₵ 950 (≈ 76.00 USDC). Next photo or DONE?
Seller: DONE
Bot:    Here's your shop: 1 product. Reply OK to go live.
Seller: OK
Bot:    You're live! AI shopping agents can now find and pay you. Listing: <url>
--- later ---
Bot:    🛒 New order from an AI agent: Kente cloth x1, GH₵ 950. Order <id>. Reply DELIVERED when done.
Seller: DELIVERED
Bot:    ✅ GH₵ 950 sent to your MoMo (024 123 4567).
```

---

## 8. 18-hour plan

First full loop by **hour 9**, feature freeze at **hour 12**, backup video at **hour 15**.

| Hours | A: Contracts | B: Payments | C: Agent side | D: Seller side |
| --- | --- | --- | --- | --- |
| 0–0.5 | Prep checklist (all) | Prep | Prep | Prep |
| 0.5–4 | A1 escrow + tests | B1 x402 endpoint + `direct` fallback | C1 extraction + `text` fallback; C2 catalog | D1 bot on WhatsApp + Telegram fallback |
| 4–7 | Deploy A1; A2 registry | B2 test anchor + `mock` fallback; B4 claimable fallback | C3 MCP server | D2 notifications; D3 order page |
| 7 | **Switch check:** A1, A2, B1 → primary or fallback (all) | | | |
| 7–9 | Integrate: first full loop end to end (all) | Integrate | C3 `webchat` fallback | Integrate |
| 9–12 | Fix loop bugs | B3 MoMo sandbox + `sim` fallback | Claude Desktop end-to-end test | Seller demo data; slides |
| 12 | **Feature freeze.** Run the loop once in every fallback mode (all) | | | |
| 12–15 | Bug fixes (all) | Bug fixes | Bug fixes | UI polish |
| 15–16 | Record backup video of the full loop (all) | | | |
| 16–18 | Rehearse the demo 3 times; README; submit (all) | | | |

**Git workflow:** one branch per checklist item (`a1-escrow`, `b1-x402`, …), small PRs into `main`, merge often. Never commit `.env` or secret keys.

---

## 9. 3-minute demo script

| Time | On screen | What we say |
| --- | --- | --- |
| 0:00–0:25 | Slide: a market seller holding a phone | "AI agents already buy clothes and groceries for people — but almost all of it goes to Amazon, Google and Meta. They can't buy from her. She sells kente on WhatsApp and gets paid by MoMo. To AI shoppers, she's invisible." |
| 0:25–1:05 | Teammate's phone, mirrored: WhatsApp chat with our bot | "Watch her get agent-ready. She sends three photos and prices." Bot replies with the listing link. "That's it. No website, no bank account." |
| 1:05–1:55 | Claude Desktop with our MCP server | A judge types: "Find me six yards of kente cloth under $80 from a seller in Ghana — a gift for my mum in Kumasi." Claude finds the listing and shows the price; **the judge approves**; Claude pays. "That's how people actually shop with agents: the agent finds, you approve, it pays. It just paid 76 USDC on Stellar, and the money is sitting in escrow, not with us." Show the testnet tx link. |
| 1:55–2:30 | Seller's phone + order page | Teammate confirms delivery. Seller's phone buzzes: "GH₵ 950 sent to your MoMo." "Dollars in from anywhere, cedis out to mobile money, in seconds, through a Stellar anchor." |
| 2:30–3:00 | Slide: market + business model | "Every AI shopping agent can now reach sellers who only have a phone. We take 1–2% of each agent sale. Next: Kenya on M-Pesa, then Indonesia and Brazil." |

**Rehearsal rules**
- Pre-fund the judge's agent wallet with testnet USDC before going on stage.
- Keep the recorded backup video ready in case Wi-Fi or the WhatsApp sandbox fails.
- The sandbox payout is not real money. Say "sandbox" once, then move on.
- Answers to the questions judges will ask are in `RESEARCH.md` §9. Learn the three short ones:
  - **"Do agents even buy physical goods?"** — "Yes: clothes and groceries lead, but Amazon closes about 60% of AI-assisted purchases. Agent shopping is building up around the biggest retailers; we put small sellers in it."
  - **"Who confirms delivery? What about returns?"** — "We don't change delivery; these sellers already deliver to WhatsApp customers every day. We change who carries the risk: money sits in escrow until the buyer or the recipient confirms, a timeout protects honest sellers, and refunds are built in. Returns follow the seller's own policy. Quality disputes are out of scope for this prototype."
  - **"Doesn't xpay do this?"** — "xpay needs a Shopify, WooCommerce or Wix store. We serve sellers who only have a phone, and pay them in mobile money."

---

## 10. Useful endpoints and references

- Horizon testnet: `https://horizon-testnet.stellar.org` · Soroban RPC testnet: `https://soroban-testnet.stellar.org` · Friendbot: `https://friendbot.stellar.org/?addr=G...`
- Testnet USDC: Circle faucet `https://faucet.circle.com` (choose Stellar testnet). Issuer is in `.env.example`; confirm it on the faucet page.
- x402 on Stellar: `https://stellar.org/x402` (quickstart, facilitator list, OpenZeppelin smart accounts). Check there for the current testnet facilitator URL.
- Stellar agentic payments skill: `https://skills.stellar.org/skills/agentic-payments/SKILL.md`
- SEP-10 / SEP-24: `https://developers.stellar.org` (Anchor docs) · test anchor `https://testanchor.stellar.org/.well-known/stellar.toml`
- MTN MoMo developer sandbox: `https://momodeveloper.mtn.com`
- Twilio WhatsApp sandbox: Twilio Console → Messaging → Try it out → WhatsApp
- MCP TypeScript SDK: `@modelcontextprotocol/sdk`
- Block explorer: `https://stellar.expert/explorer/testnet`
