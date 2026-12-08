# Role S — Scaffold (one person, about 10 minutes, before anyone else)

**Goal:** create the empty repo skeleton so A, B, C and D can work in parallel. Build no features.

## Do
1. Root `package.json` with npm workspaces for `server`, `mcp`, `web` (Node 20, TypeScript).
2. A minimal `package.json` and `tsconfig.json` in `server/`, `mcp/`, `web/` — no app code.
3. A Cargo workspace in `contracts/` with two empty Soroban contract crates: `escrow` and `registry`.
4. Check `.gitignore` covers `.env`, `.agentpay-role`, `node_modules`, `dist`, `.next`, `target`, `*.db`.

## Rules
- Branch `scaffold`, one PR, merge quickly so others can pull.
- Done when: `npm install` runs at the root and `cargo build` runs in `contracts/`.
