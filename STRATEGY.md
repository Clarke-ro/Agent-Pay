# AgentPay — Strategy and positioning (December 2026)

> Records the direction agreed after the hackathon, plus an engineering and market review of it. `ROADMAP.md` turns this into build items. `RESEARCH.md` is the hackathon-era research and still holds the payout and anchor background.

## 1. What changed

| | Hackathon version | New direction |
| --- | --- | --- |
| Merchants | Informal WhatsApp/Instagram sellers with no website | **Every business**: restaurants on delivery apps, shops with websites, WhatsApp sellers. Informal sellers stay as a bonus no one else reaches. |
| Buyer side | Any AI agent (Claude via MCP) | **Our own commerce-only agent** for everyday users, plus an open door for ChatGPT, Gemini, Muse and others |
| Starting point | One kente seller in Kumasi | **Food in Accra** (e.g. restaurants in Osu and East Legon), then more categories and cities |

**One line:** AgentPay is the agentic commerce platform that makes every business buyable by AI agents, with its own shopping agent and an open door for ChatGPT, Gemini and Muse.

**Shape:** a hub, not a mesh. Businesses connect to AgentPay; agents connect to AgentPay.

## 2. The two products

**A. The merchant layer (the moat).** Turn any business into a live, agent-ready listing with almost no effort, and keep it accurate.
1. *Paste your link*: build the catalog from a website (Shopify/WooCommerce APIs or a crawl), Instagram, a WhatsApp catalog, or a photo/PDF of the menu. The owner reviews and approves. Target: under 10 minutes from link to live.
2. *Keep it live*: re-sync sources, connect to POS where one exists, let owners update by WhatsApp ("jollof finished today").
3. *Don't change how they work*: orders arrive on WhatsApp, a tablet, POS or email with one tap to accept; payout in cedis to MoMo or bank. They never touch crypto.
4. *Publish everywhere*: one listing goes out through MCP, OpenAI's ACP, Google's UCP/AP2, Muse connectors, and our own agent.
5. *Density first*: preview listings from public info, door-to-door "claim your listing", free to list, small fee per completed order, real demand from our own agent in week one, partner with agencies, POS vendors, Hubtel/Paystack.

**B. The buyer agent (the demand).** A commerce-only agent that finishes the job: "plan my week of meals on GH₵300" → a plan → real orders from AgentPay businesses → escrow → delivery tracking. Other use cases: groceries, gifts, price watches.

**Why an agent picks an AgentPay business:** live menus and prices, verified businesses, escrow protecting the buyer, and an on-chain track record per seller. We win by being the best source, not the only one.

**Why a business joins:** more orders from agents, one setup instead of one per agent platform, fast settlement, and a track record that can unlock financing.

**Metrics:** minutes from link to live; listing accuracy; data freshness; days to a business's first agent order; 90-day retention of businesses; for buyers, orders per user per week and repeat rate.

## 3. Review

I agree with the core: the hub framing, "best source, not only source", and making conversion plus freshness the moat. These are the points I'd push on before building.

### 3.1 Sequence the four companies hidden in this plan
"All businesses" + a consumer agent + adapters for every agent protocol + a payment rail is four products. The plan works only if they come one after another, each feeding the next:
1. Merchant layer for **one category in one area** (Accra restaurants).
2. Our buyer agent, used as the **demand engine** for those merchants, not as a separate consumer product competing with ChatGPT.
3. Protocol adapters once there is supply worth exposing.
4. Every other category and city.

### 3.2 Fulfilment is the missing piece for food
A one-week meal plan is 14–21 hot-food orders, each with a delivery window. The ideation covers discovery and payment but not who carries the food. Restaurants on Glovo and Bolt Food mostly rely on those platforms' riders. Choose early: restaurants that deliver themselves, a rider partner (courier API), or pickup. Escrow terms change too: for cooked food the confirm window is hours, not a day, and "not delivered" disputes will be the most common case.

### 3.3 Plan from the catalog, not the other way round
"Plan the menu, then search for food" produces dishes nobody nearby sells. The agent should build the plan from what AgentPay merchants actually have in stock at that price and time. The plan is only the hook; this is the point raised in the ideation, and it needs to be how the planner works, not a check after.

### 3.4 Delivery-app imports: use the owner's data, not the platform's
Pulling a menu from a Glovo or Bolt Food listing likely breaches those platforms' terms even with the owner's permission, because the listing is the platform's data. Amazon blocking Meta's Muse over scraping and credentials shows how platforms respond. Prefer the owner's own sources: their menu photo/PDF, website, Instagram or WhatsApp catalog. Treat delivery-app import as a manual fallback only.

### 3.5 Where Stellar actually earns its place
For a buyer in Accra paying a restaurant in Accra, the money starts and ends in cedis. Routing it through USDC adds an on-ramp and an off-ramp to a local payment that MoMo already does in one step. Stellar and escrow are strongest when:
- **the buyer is abroad**: the diaspora ordering a week of meals or a gift for family in Ghana, paid from London or New York (the original "gift for my mum in Kumasi" story). This is a real, underserved use case that Glovo and Bolt don't serve, and USDC is the natural rail.
- **the buyer is an outside agent** paying by x402.
- **the record matters**: an on-chain order history per business, which feeds the track record and financing pitch.

Suggestion: make **diaspora → family in Accra** an explicit early segment. It uses every part of the stack, it is the clearest reason for Stellar, and the big agents don't serve it. Local buyers pay by MoMo or card through a local processor (Paystack/Hubtel), with escrow kept in our ledger, or in the contract once an on-ramp partner exists. Check Bank of Ghana rules on virtual assets before taking stablecoin payments from local users.

### 3.6 The competitive window (checked December 2026)
- **Meta Muse** launched in September 2026, US first and then the UK, with connectors to large retailers (Walmart, Best Buy, Gap, Sephora and others) and Shopify checkout through Shop Pay. Amazon blocked it. It is not in Ghana, and its connectors are for big retailers.
- **Google UCP** (January 2026, open source, with AP2 for payments) and **OpenAI ACP** (with Stripe) are US-first and aimed at merchants on major platforms. OpenAI has reportedly pulled back on ChatGPT Instant Checkout.
- So the gap is real for now: no one is making Accra restaurants and shops buyable by agents. It will not stay open forever. Shopify merchants in Ghana will become reachable through these protocols without us, so our supply advantage is businesses *not* on Shopify, plus a local payout.
- Speaking UCP/ACP/MCP for merchants is a good pitch, but each adapter is ongoing work against moving specs. Build MCP (have it) and one of UCP/ACP first, chosen by where Ghanaian users actually shop with agents.

### 3.7 Smaller points
- **Credit record**: keep the on-chain order history; don't promise financing until a lender partner exists.
- **Free to list, fee per order**: fine, but the fee has to cover payment processing and any rider cost on small food orders. Model it before quoting 1–2%.
- **Preview listings built from public info**: only make them visible to agents once the owner claims them, as the ideation says. Publishing unclaimed businesses as "orderable" would create orders no one accepts.

## 4. Open questions for the founders
1. Who delivers the food in the Accra launch?
2. Is the diaspora segment in scope for the first 90 days?
3. Local payment processor: Paystack, Hubtel, or the MoMo APIs directly?
4. Which protocol adapter first: OpenAI ACP or Google UCP?
5. Payout partner (unchanged from `ROADMAP.md`).
