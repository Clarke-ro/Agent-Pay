# AgentPay

Make any WhatsApp or Instagram seller findable and payable by AI shopping agents — USDC on Stellar in, local mobile money out.

- **Build guide (start here):** [`BUILD.md`](./BUILD.md)
- **Research and reasoning:** [`RESEARCH.md`](./RESEARCH.md)
- **Rules for coding agents:** [`AGENTS.md`](./AGENTS.md)
- **Your role brief (A, B, C, D):** [`roles/`](./roles/) — your coding agent asks which role you are on at the start of each session
- **Config and mode switches:** [`.env.example`](./.env.example)

## Getting started
1. Clone the repo and copy `.env.example` to `.env`.
2. Open your coding agent in the repo folder and say "start". It will ask which role you are on (S, A, B, C or D), remember it in `.agentpay-role`, and work only on that role until it's done.

## Repo layout
| Folder | Owner | Contents |
| --- | --- | --- |
| `contracts/` | A: Contracts | Soroban escrow + seller registry |
| `server/` | B: Payments (+ C extraction, D bot) | API, x402, orders, payout, chat webhooks |
| `mcp/` | C: Agent side | MCP server for buyer agents |
| `web/` | D: Seller side & demo | Order page, MoMo simulator, web-chat buyer agent |

Built for a Stellar hackathon. Testnet only.
