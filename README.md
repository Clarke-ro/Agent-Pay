# AgentPay

The agentic commerce platform that makes every business buyable by AI agents, with its own commerce-only shopping agent and an open door for ChatGPT, Gemini and Muse. Any category, starting in Accra. Payments and escrow on Stellar, payouts to mobile money.

- **What we're building now (start here):** [`ROADMAP.md`](./ROADMAP.md)
- **Strategy and positioning:** [`STRATEGY.md`](./STRATEGY.md)
- **Reference (flow, API, contracts):** [`BUILD.md`](./BUILD.md)
- **Research and reasoning:** [`RESEARCH.md`](./RESEARCH.md)
- **Rules for coding agents:** [`AGENTS.md`](./AGENTS.md)
- **Config and mode switches:** [`.env.example`](./.env.example)

## Getting started
1. Clone the repo and copy `.env.example` to `.env`.
2. Follow "Run the demo locally" below. Pick work from [`ROADMAP.md`](./ROADMAP.md).

## Repo layout
| Folder | Contents |
| --- | --- |
| `contracts/` | Soroban escrow contract |
| `server/` | API, orders, escrow, payout, chat bot, extraction |
| `mcp/` | MCP server for buyer agents |
| `web/` | Seller pages, order page, MoMo simulator, web-chat buyer agent |

Started at a Stellar hackathon (hackathon role briefs archived in `docs/hackathon-roles/`). Testnet only.

---

## Run the demo locally (`demo-build` branch)

Everything runs on one laptop against **Stellar testnet**. Ports: server `4000`, web `3000`.

**Needs:** Node 20+ (tested on Node 24), Rust with the `wasm32v1-none` target, and the [`stellar` CLI](https://developers.stellar.org/docs/tools/cli) (v23+; tested with 30.0.1). The CLI and Rust are only needed once, to build and deploy the escrow contract.

```bash
npm install                    # installs server, web and mcp workspaces
npm run build:contracts        # builds contracts/escrow -> wasm
npm run test:contracts         # 3 unit tests (pay+confirm, open+refund, timeout release)
npm run setup:testnet          # friendbot accounts, USDC trustlines, buyer USDC, deploy + init escrow; writes .env
npm run seed                   # demo seller "Ama's Kente" (Kumasi) + 3 products
npm run dev                    # server :4000 + web :3000
```

Then open http://localhost:3000. To prove the whole loop from the terminal (server must be running):

```bash
npm run demo:flow              # search -> order -> USDC into escrow -> ship -> confirm -> release -> MoMo -> credit score
```

`setup:testnet` is idempotent: re-run it to top the buyer back up to 400 testnet USDC. `npm run demo:fresh` deploys a fresh escrow contract and clears orders, so the credit score starts again at 300 (use it before a rehearsal).

**Secrets** (`PLATFORM_SECRET`, `PAYOUT_SECRET`, `BUYER_SECRET`) live only in the git-ignored root `.env`, read by the server. The web app never sees a key: the "buyer agent" signs on the server (`POST /api/agent/buy`).

### Pages
| URL | What it shows |
| --- | --- |
| `/` | Overview: the problem, how a sale works, what's real vs simulated, on-chain proof |
| `/demo` | Seller Wallet & Transactions workspace (routes from "Run the demo") |
| `/shop` | AI Agent Shop chat interface (switches cleanly from Seller Wallet via Agent toggle) |
| `/onboard` | WhatsApp-style onboarding: tap through the script, photos + prices become a live catalog |
| `/sellers/[id]` | Store catalog: two-column square product listings linking straight to AI checkout |
| `/orders/[id]` | Live escrow timeline, "Seller: mark shipped", "Buyer: confirm delivery", stellar.expert links |
| `/phone/sel_amaskente` | Seller's phone: WhatsApp order alerts + MoMo payout notification |
| `/passport/sel_amaskente` | Credit passport: score, verified orders, volume, working capital, attestation history |

### 3-minute demo script
1. **Onboard** (`/onboard`): tap "Send" through the chat. Shop name, town, MoMo number, three product photos with prices, DONE, OK. The shop is live.
2. **Agent buys** (`/`): "Find six yards of kente under $80…", press **Approve purchase**. The agent searches, checks the budget, and pays 76 USDC into the Soroban escrow contract. Open the payment link on stellar.expert.
3. **Seller's phone** (`/phone/sel_amaskente`, second window): the WhatsApp order alert has arrived.
4. **Deliver** (`/orders/...`): press **Seller: mark shipped**, then **Buyer: confirm delivery**. The buyer's wallet signs `confirm_delivery`; the contract releases USDC to the payout account (link appears).
5. **Payout**: about 3 s later the seller's phone shows the MoMo credit "You have received GH₵ 950" and a WhatsApp confirmation.
6. **Credit** (`/passport/sel_amaskente`): the score has gone up, computed from the escrow contract's on-chain `seller_stats`.

Claude Desktop (optional): `npm run build:mcp`, then add
`{ "mcpServers": { "agentpay": { "command": "node", "args": ["/ABSOLUTE/PATH/mcp/dist/index.js"], "env": { "AGENTPAY_API": "http://localhost:4000" } } } }`.
Tools: `search_products`, `get_product`, `buy_product`, `get_order`.

### Live demo behaviour
- **The seller you onboard is the one who gets paid.** Finishing `/onboard` makes that seller the *featured* seller: the agent's search ranks her products first, and the nav's phone and passport links open her pages. `GET /api/demo` shows the featured seller; `POST /api/demo/featured` with `{"sellerId":"sel_amaskente"}` (or `{}`) switches back to Ama.
- **Re-onboarding the same shop name updates it** instead of creating a duplicate (her old products are hidden, old orders still resolve).
- **The demo wallet protects itself:** the public buy button is capped at `AGENT_BUYS_PER_HOUR` (default 20), refuses with a clear message if the buyer wallet is low, and with `DEMO_RECYCLE=1` (default, mock payout only) the released USDC is sent back to the demo buyer after the simulated MoMo payout.
- **Keep-alive:** `.github/workflows/keepalive.yml` pings the hosted server every 10 minutes so Render's free plan doesn't sleep.

### What is real and what is mocked
| Part | Status |
| --- | --- |
| USDC | **Real** Circle testnet USDC (`GBBD47…LFLA5`), bought for the buyer on the testnet DEX with friendbot XLM (Circle's faucet needs a browser) |
| Escrow | **Real** Soroban contract `contracts/escrow` (`pay_order`, `open_order`, `confirm_delivery`, `release_expired`, `refund`, `get_order`, `seller_stats`). `ESCROW_MODE=claimable` fallback (claimable balances) also works |
| Payment | `PAYMENT_MODE=direct`: the agent calls `pay_order` itself; the server verifies the tx and the contract's order record (buyer, amount, seller) and rejects reused tx hashes. **x402 is not wired** in this build |
| Credit passport | Score inputs come from the contract's on-chain `seller_stats` (orders completed, volume). Each release also stores a sha256 attestation bound to the release tx. Formula is a demo, not a lending model |
| WhatsApp | **Simulated** (same bot logic as BUILD.md §7.7, rendered in `/onboard` and `/phone`). Twilio not wired |
| Product extraction | `EXTRACT_MODE=text`: parses captions like "Kente, 6 yards, 950 cedis". No vision LLM. Product visuals are CSS patterns, not photos |
| Shopping Agent AI | Optional `LLM_API_KEY` (`LLM_PROVIDER=gemini \| openai \| anthropic`) via `POST /api/agent/chat`, gracefully falling back to deterministic catalog search when no API key is set |
| Anchor payout + MoMo | **Mocked** (`PAYOUT_MODE=mock`, `MOMO_MODE=sim`): USDC lands in the payout account on-chain; the cedi conversion and MoMo credit are simulated |
| Seller registry contract | Not built (`REGISTRY_MODE=db`) |


### Photo credit
The photograph of kente cloth used on the homepage hero and for “Kente cloth, 6 yards” in the catalog is a real photograph, not generated:

- File: [Ewe kente stripes, Ghana.jpg](https://commons.wikimedia.org/wiki/File:Ewe_kente_stripes,_Ghana.jpg) on Wikimedia Commons
- Photographer: [ZSM](https://commons.wikimedia.org/wiki/User:ZSM) (own work), 26 March 2008
- License: [Creative Commons Attribution-ShareAlike 3.0 Unported (CC BY-SA 3.0)](https://creativecommons.org/licenses/by-sa/3.0/)
- Changes made: resized and lightly cropped for the web catalog and the in-chat product card (`web/public/photos/`). A copy of this notice also lives in `web/public/photos/ATTRIBUTION.txt`.
