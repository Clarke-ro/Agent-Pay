# Instructions for coding agents

AgentPay makes every business in any category (shops, restaurants, grocers, services, informal sellers) buyable by AI agents, and runs its own commerce-only buyer agent on top. Accra first. Payments and escrow on Stellar, payouts to mobile money. See `STRATEGY.md`. It started as an 18-hour hackathon project; the hackathon is over and we are now building it properly.

## Read first, in this order
1. [`ROADMAP.md`](./ROADMAP.md) — the execution plan: milestones, tickets, and a **Check** for each ticket.
2. [`STRATEGY.md`](./STRATEGY.md) — who we serve and why; read before product decisions.
3. [`BUILD.md`](./BUILD.md) — the reference: flow, architecture, mode switches, API, data model, contracts.
4. [`RESEARCH.md`](./RESEARCH.md) — why we build it this way (only if you need context).

The hackathon role system (S/A/B/C/D, one role per session) is retired. Its briefs are archived in `docs/hackathon-roles/`. Work across the whole repo.

## Rules
1. **Stay on the roadmap.** Build items from `ROADMAP.md`. If something seems missing, say so to your human instead of building it.
2. **Keep the mode switches.** Every item with a switch (`BUILD.md` §5) keeps working in both modes. Read the switch in exactly one place per module (`server/src/config.ts`); never hard-code a mode.
3. **Keep the interfaces in `BUILD.md` §7 in sync.** If you change a route, data model, MCP tool or contract function, update `BUILD.md` in the same PR and tell your human.
4. **Testnet only** until the roadmap says otherwise. Never use mainnet keys or real money. Never commit `.env`, secret keys or API tokens; add new variables to `.env.example` with a placeholder.
5. **Small, working steps.** One branch and PR per ticket in `ROADMAP.md`, named after the ticket id. Each PR states the ticket and shows its Check passing.
6. **Prefer boring choices.** TypeScript on Node 20+, Express, Next.js, `soroban-sdk`, `@stellar/stellar-sdk`, `@modelcontextprotocol/sdk`. Ask before adding a framework or service.
7. **Demo code stays separate.** Demo-only behaviour (featured seller, server-side buyer wallet, USDC recycling) must not leak into product code paths.

## Definition of done for any item
- Runs locally from a clean checkout with `.env` filled from `.env.example`.
- Works in both modes of its switch (if it has one).
- Has tests, and `npm run typecheck` plus the test suite pass in CI.
- The ticket's **Check** in `ROADMAP.md` passes and is shown in the PR.
