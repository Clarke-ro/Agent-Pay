# Instructions for coding agents

You are helping a 4-person team build **AgentPay** in an 18-hour hackathon on Stellar.

## Read first, in this order
1. [`BUILD.md`](./BUILD.md) — the single source of truth: flow, architecture, mode switches, checklist, API, data model, plan.
2. [`RESEARCH.md`](./RESEARCH.md) — why we build it this way (only if you need context).

## Rules
1. **Stay in scope.** Build only items on the checklist in `BUILD.md` §6. Do not add features, pages, tools or dependencies that the checklist does not need. If you think something is missing, say so to your human instead of building it.
2. **Stay in your folder.** `/contracts` (A), `/server` (B; D owns `server/src/bot`, C owns `server/src/extract`), `/mcp` (C), `/web` (D). Do not edit another role's files without your human's go-ahead.
3. **Build the fallback with the primary.** Every item with a mode switch (`BUILD.md` §5) must work in both modes. Read the switch from `.env` in exactly one place per module; never hard-code a mode.
4. **Follow the contracts in `BUILD.md` §7 exactly** — data model, HTTP routes, MCP tool names and inputs, contract function names. Other agents are building against them in parallel. If you must change one, update `BUILD.md` in the same PR and tell your human.
5. **Testnet only.** Never use mainnet keys or real money. Never commit `.env`, secret keys or API tokens; add new variables to `.env.example` with a placeholder.
6. **Small, working steps.** One branch per checklist item (`a1-escrow`, `b1-x402`, …). Each PR states which checklist item it completes and how it was tested.
7. **Prefer boring, fast choices.** TypeScript on Node 20, Express, SQLite, Next.js, `soroban-sdk`, `@stellar/stellar-sdk`, `@x402/stellar`, `@modelcontextprotocol/sdk`. No new frameworks.
8. **Respect the switch-by hours.** If a primary path is not working by its switch-by hour, stop and make sure the fallback works.

## Definition of done for any item
- Runs locally from a clean checkout with `.env` filled from `.env.example`.
- Works in both modes of its switch (if it has one).
- The "Done when" line in `BUILD.md` §6 passes.
