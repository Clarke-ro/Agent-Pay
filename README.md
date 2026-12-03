# AgentPay

Make any WhatsApp or Instagram seller findable and payable by AI shopping agents — USDC on Stellar in, local mobile money out.

- **Build guide (start here):** [`BUILD.md`](./BUILD.md)
- **Research and reasoning:** [`RESEARCH.md`](./RESEARCH.md)
- **Rules for coding agents:** [`AGENTS.md`](./AGENTS.md)
- **Config and mode switches:** [`.env.example`](./.env.example)

## Repo layout
| Folder | Owner | Contents |
| --- | --- | --- |
| `contracts/` | A: Contracts | Soroban escrow + seller registry |
| `server/` | B: Payments (+ C extraction, D bot) | API, x402, orders, payout, chat webhooks |
| `mcp/` | C: Agent side | MCP server for buyer agents |
| `web/` | D: Seller side & demo | Order page, MoMo simulator, web-chat buyer agent |

Built for a Stellar hackathon. Testnet only.
