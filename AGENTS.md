# Instructions for coding agents

You are helping a 4-person team build **AgentPay** in an 18-hour hackathon on Stellar.

## Step 0 — Pick a role before doing anything else (every new session)
1. Check for a file named `.agentpay-role` in the repo root.
   - **If it exists**, read the letter in it and tell your human: "Continuing as role X — <name>. Say 'switch role' to change." Then go to step 3.
   - **If it does not exist**, ask your human exactly this, and wait for the answer:

     > Which part of AgentPay are you working on?
     > - **S** — Scaffold (one person, first 10 minutes only)
     > - **A** — Contracts (escrow + seller registry, Soroban)
     > - **B** — Payments (server core, x402, escrow modes, anchor + MoMo payout)
     > - **C** — Agent side (product extraction, catalog API, MCP server, web chat)
     > - **D** — Seller side and demo (WhatsApp/Telegram bot, notifications, order page, MoMo simulator, slides)

2. Write the chosen letter (just the letter) to `.agentpay-role`. It is git-ignored, so it stays on this machine.
3. Read `roles/<letter>-*.md` (e.g. `roles/B-payments.md`) — that is your brief. Then read the `BUILD.md` sections it names.
4. **Stay in that role until all of its items pass "Done when".** Only edit the folders it owns. If your human asks for work belonging to another role, say which role owns it and ask them to confirm before touching it.
5. If your human says "switch role", delete `.agentpay-role` and go back to step 1.
6. If your human says "checkpoint", run the checkpoint in `roles/README.md` for your role.

## Read first, in this order
1. [`BUILD.md`](./BUILD.md) — the single source of truth: flow, architecture, mode switches, checklist, API, data model, plan.
2. [`RESEARCH.md`](./RESEARCH.md) — why we build it this way (only if you need context).

## Rules
1. **Stay in scope.** Build only items on the checklist in `BUILD.md` §6. Do not add features, pages, tools or dependencies that the checklist does not need. If you think something is missing, say so to your human instead of building it.
2. **Stay in your folder.** `/contracts` (A), `/server` (B; D owns `server/src/bot`, C owns `server/src/extract`), `/mcp` (C), `/web` (D; C owns the web chat page). Do not edit another role's files without your human's go-ahead.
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
