# AgentPay — Research and Reasoning

This file explains **why** we are building AgentPay this way: what already exists, what is missing, and whether the money can really reach a seller's mobile money wallet. Read it so you can answer judges' questions and so coding agents understand the intent behind `BUILD.md`. Research done 3 December 2026.

---

## 1. How we got here

We started from an earlier spec, "AgentPay v1": an AI agent with a Soroban vault (`init`, `set_limit`, `toggle_pause`, `spend`) that pays APIs through a custom 402 flow, with a MoMo simulator. Research showed this exact product is already crowded on Stellar, so we kept the name and the Stellar + agent payments + mobile money ingredients, but changed **who it serves**.

We also tested and rejected several other angles before settling (all were already built or too thin):

| Angle considered | Why we dropped it |
| --- | --- |
| Agent wallet with on-chain spending limits | Already built many times on Stellar alone (see section 2). |
| Agents paying mobile money numbers for people without cards | Real gap, but the demo is weaker and the market narrower than the seller side. |
| "Agent Purchase Protection" — refunds when an agent buys wrong | Escrow, arbitration and audit logs already exist separately (x402r, Kleros, MnemoPay); harder to demo in 18 hours. |
| AI treasurer for savings groups (susu/chama) | SusuFlow AI and Chama Agent exist; Chamasoft acts as an online treasurer. |
| WhatsApp invoice-paying agent for SMEs | PopPay (South Africa), Imali AI, Bujeti and others exist. |
| Agent that turns subscriptions into pay-per-use | Subster, Minipay and pay-per-minute streaming exist. |
| Agent receipts and expense reports | Traceipt and enterprise expense agents exist. |

The one gap no one was serving: **AI shopping agents cannot buy from sellers who have no website.**

---

## 2. Agent wallets on Stellar are already crowded

- **AgentCard by 402.md** — USDC spending cards for agents on Stellar testnet with daily and per-transaction caps enforced by the network; built for the Stellar x402 Hackathon in April 2026. https://github.com/402md/agentcard
- **Vellar** — passkey smart wallet on Stellar; agents get scoped session keys and the chain refuses over-budget payments. https://devpost.com/software/vellar
- **MandateRegistry** (Stellar Community Fund) — Soroban contract enforcing per-agent budget caps, period limits and merchant restrictions. https://communityfund.stellar.org/submissions/recWPt0QGLHnbv5Z
- **Crossmint agent wallets**, **OpenZeppelin smart accounts** and **AWS AgentCore Payments** all ship on-chain spending limits.
- Stellar's own x402 page lists OpenZeppelin smart accounts with spending limits as the standard way to give agents controlled spending power. https://stellar.org/x402

Conclusion: a spending-limit vault would look like the sixth version of something judges have already seen.

---

## 3. What is missing in agentic payments

**Disputes and liability.** Payment networks have launched agent programs, but who bears the loss when an agent buys wrong is still unsettled (Worldpay, Chargebacks911, Forkast). Stablecoin rails like x402 have no built-in refunds or chargebacks. Partial fixes exist: x402r (escrow + arbiter), Kleros agent arbitration, MnemoPay (audit log + agent reputation). American Express offers Agent Purchase Protection, but only for its cards.
- https://worldpay.com/insights/articles/agentic-commerce-liability-is-still-being-written
- https://thepaypers.com/fraud-and-fincrime/news/chargebacks911-warns-of-dispute-risk-gap-in-agentic-payments
- https://www.producthunt.com/products/x402r-refund-protocol

**Card networks require cards.** Visa Intelligent Commerce only accepts tokenizable cards enrolled in Visa's token framework; Mastercard Agent Pay is built on card tokenization. Commentators in Africa call the missing card "the wall nobody talks about".
- https://developer.visa.com/capabilities/visa-intelligent-commerce
- https://dailytrust.com/?p=1945749

**Merchants are not agent-ready — this is our gap.**
- Only 11% of small and medium businesses qualify as agent-ready, versus 19% of large merchants; only 15% of merchants have structured product data for agents (PYMNTS / Visa Acceptance Solutions, 2026). https://www.pymnts.com/smbs/2026/visa-says-small-merchants-could-move-faster-on-ai-shopping/
- AI shopping search sends buyers to big chains about nine times out of ten (Entrepreneur). https://www.entrepreneur.com/business-news/tech/ai-search-is-tipping-the-balance-in-favor-of-big-box-stores-heres-how-small-retailers-can-fight-back
- a16z: the agent buyer never sees your website; it sees your API, pricing and uptime. https://www.a16zcrypto.com/posts/article/ai-agent-commerce-headless-merchant

---

## 4. Who already fixes merchant readiness, and why we are different

| Player | What it does | Who it serves | Gap we fill |
| --- | --- | --- | --- |
| **xpay** (xpay.sh) | Puts a store's catalog in ChatGPT, Gemini, Claude, Perplexity and agent checkouts; x402 facilitator | Shopify, WooCommerce, Wix, Squarespace, Ecwid stores | Sellers with **no store at all**; xpay's own readiness index scores a WhatsApp shop platform as having no x402, no agent catalog and no MCP server |
| **x402 Foundation Agentic.Market** | Storefront for agents to find x402 services | Digital services: inference, data, media, search, social, infra, trading | Physical goods from small sellers |
| **Google/Shopify UCP, OpenAI ACP** | Protocols that make stores readable by agents | Stores with engineering or platform plugins | Sellers who only have a phone |
| **WhatsApp commerce bots** (ChatCash, WigWag, Omata, InvoChat) | Sales and bookkeeping inside WhatsApp | Human buyers | Not readable or payable by AI agents |

Sources: https://xpay.sh/agentic-commerce · https://www.xpay.sh/agent-ready-index/whatsappshop-co/ · https://www.bankless.com/read/news/x402-foundation-launches-storefront-for-agentic-commerce

**Our one-line answer to judges:** "xpay needs a Shopify, WooCommerce or Wix store. We serve sellers who only have a phone, and we pay them in mobile money."

---

## 5. Can USDC really be paid out to local mobile money?

**Yes for Ghana and Kenya through existing Stellar anchors; Nigeria pays out to bank accounts rather than mobile money.** Production access needs a business agreement and KYC with the anchor, so the hackathon uses testnet plus sandboxes.

| Provider | What it does | Countries and rails | Status |
| --- | --- | --- | --- |
| Paychant | SEP-24 anchor, Stellar USDC on/off-ramp | Kenya (M-Pesa), Ghana (MTN MoMo, AirtelTigo, Vodafone Cash), Uganda (MTN, Airtel), Nigeria (bank transfer) | Listed by Circle as a Stellar on/off-ramp for Ghana, Kenya, Nigeria, Tanzania, Uganda |
| Sikadesk | Stellar Anchor Platform with GHS mobile money payout | Ghana | In development (Stellar Community Fund proposal) |
| Fonbnk | Off-ramp API paying local currency to bank or mobile money | 20 countries | Live |
| Yellow Card | Licensed ramp, USDC on Stellar | 20 African countries | Live |
| MoneyGram Access | SEP-24 cash pickup for Stellar USDC | 180+ countries | Live (cash, not mobile money) |

Sources:
- https://communityfund.stellar.org/submissions/rec0PwqUKV2KdEvpm (Paychant)
- https://partners.circle.com/partner/paychant
- https://communityfund.stellar.org/submissions/recqGOOjzFp6WU5iX (Sikadesk)
- https://stablecoininsider.org/best-stablecoin-ramps-africa/ (Fonbnk)
- https://ffnews.com/newsarticle/cryptocurrency/yellow-card-introduces-usd-coin-usdc-on-stellar-network-for-lightning-fast-cross-border-transactions/
- https://developers.stellar.org/docs/tutorials/moneygram-access-integration-guide

**What this means for the build**
- We implement the standard SEP-10 + SEP-24 client once; any compliant anchor then works.
- Demo: Stellar test anchor for the SEP flow (it uses its own test asset, SRT) + MTN MoMo sandbox for "money arrives on the phone", with mock/simulator fallbacks (see `BUILD.md` §5).
- After the hackathon: request sandbox access from Paychant and Sikadesk; a real partner reply is strong proof.

**Open questions**
- Which anchor gives a sandbox fastest?
- Can small sellers stay below KYC thresholds, or must every seller pass the anchor's KYC?

---

## 6. Market and business model

- Mobile money scale: MTN MoMo runs in 24 countries with about 69.5M monthly active users; M-Pesa serves 60M+ customers in 8 countries (Spark research). https://www.spark.money/research/africa-mobile-money-stablecoin-bridge
- Sellers who sell through chat apps and get paid by mobile money or instant local rails exist worldwide: West and East Africa first, then Indonesia (Instagram/WhatsApp sellers) and Brazil (Pix).
- Revenue: 1–2% take on each agent-driven sale (same model as xpay's take on agent sales). Network effect: the more sellers we onboard, the more useful we are to agents.

---

## 7. Risks we know about

| Risk | Answer |
| --- | --- |
| Fraud on physical goods | Escrow until delivery confirmed; seller bond later |
| Payout depends on an anchor | Standard SEP interfaces, so anchors are swappable; licensed anchor does KYC and holds the licence |
| Regulation (e.g. Nigeria stablecoin rules) | Start in Ghana and Kenya; we are the software layer, the anchor is the regulated party |
| "Big platforms will do this" | They are serving stores with catalogs first; phone-only sellers need chat onboarding and mobile money payout, which is our wedge |

---

## 8. Demand: what AI agents actually buy today (checked 3 December 2026)

**Machine-to-machine payments (x402) are almost all digital.** Agents use x402 to buy information needed to finish a task: model inference is the largest category, followed by data and search APIs, code review and financial data. More than 90% of recorded x402 payments are worth under a penny, and TRM Labs found that most x402 volume does not come from AI agents at all.
- https://techflowpost.com/en-US/article/34585 (Chainalysis breakdown)
- https://beincrypto.com/state-of-ai-agent-payments-2026/
- https://decrypt.co/378103/ai-agents-spending-money-research

**Consumer shopping agents do buy physical goods — from big retailers.**
- 7–18% of US AI users completed a purchase through an AI tool in the past three months, with apparel and grocery leading (McKinsey, June 2026). https://www.mckinsey.com/featured-insights/charts/from-prompt-to-purchase
- Amazon closed 60% of consumers' most recent AI-assisted purchases; AI is changing product discovery faster than checkout (PYMNTS, October 2026). https://www.pymnts.com/?p=4257424
- Google, Amazon and Meta complete purchases inside their own interfaces; ChatGPT dropped in-chat Instant Checkout in March 2026. Agent-completed orders rose from 0.27% of retail orders in Q2 2026 to 0.68% in Q3 2026, mostly in late September (First Page Sage). https://firstpagesage.com/?p=41091
- Shoppers want the final say: agent checkouts with shopper approval outnumber fully autonomous purchases more than five to one. https://www.firstpagesage.com/seo-blog/agentic-commerce-statistics

**What this means for AgentPay**
1. The question is not *whether* agents buy physical goods — they already do. The gap is *who they can buy from*: agent shopping is building up around Amazon, Google and Meta, and phone-only sellers are invisible.
2. Our demo is **human-approved** (agent finds → person approves → agent pays), matching how people actually shop with agents.
3. Using x402 for physical goods is our design choice, not our demand evidence. Be upfront about this if asked.

---

## 9. Answers to expected judge questions

**"Agents aren't really buying from WhatsApp sellers. Where's the demand?"**
Concede, then reframe: agents already buy clothes and groceries, but Amazon closes most of those sales. Demand is being built by Visa, Mastercard, Google, Amazon and Meta; supply is where nobody is ready — only 11% of small businesses are agent-ready (PYMNTS/Visa) and phone-only sellers are at zero. Marketplaces are won by gathering the hard side first; here that is millions of informal sellers.

**"Who actually buys first?"**
The diaspora. Someone in London buying fabric, groceries or a gift from a seller in Kumasi for family there can't browse WhatsApp sellers 5,000 km away; an agent is the natural interface, and paying in dollars with a cedi payout is exactly our rails.

**"Who confirms delivery? How do shipping and returns work?"**
We don't change delivery — these sellers already deliver to WhatsApp customers every day by rider, bus or in person. We change who carries the risk. Today the buyer sends money upfront to a stranger with no protection; with AgentPay the money sits in escrow until the buyer or the recipient confirms, a timeout releases payment so honest sellers aren't held hostage, and refunds are built into the contract. Returns follow the seller's own policy, as today. Quality disputes are out of scope for this prototype; the next step is a seller deposit lost on proven non-delivery.

**"You're just wrapping x402, MCP and anchors."**
This is a Stellar hackathon; using the ecosystem's rails is the point. What nobody has built is the part we own: onboarding a seller who has only a phone, making her readable and payable by any agent, and paying her in mobile money.

**20-second version**
> "AI agents already buy clothes and groceries, but almost all of it goes to Amazon, Google and Meta. The seller on WhatsApp is invisible. We put her in the results and give buyers escrow, so she can compete without a saved card or a returns department. And we don't change delivery — she already delivers to WhatsApp customers every day. We just replace 'send money to a stranger and hope' with escrow."
