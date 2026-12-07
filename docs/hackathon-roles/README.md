# Roles

> **Archived.** These briefs were for the 18-hour hackathon. The role system is retired; see `ROADMAP.md`.

Every coding session works as exactly **one** role. The agent asks which one at the start (see `AGENTS.md`), saves the answer in `.agentpay-role` (git-ignored, local to your machine), and stays in that role until all of its items are done.

| Pick | Role | Brief | Owns |
| --- | --- | --- | --- |
| `S` | Scaffold (one person, first 10 min) | [`S-scaffold.md`](./S-scaffold.md) | Repo skeleton only |
| `A` | Contracts | [`A-contracts.md`](./A-contracts.md) | `/contracts` |
| `B` | Payments | [`B-payments.md`](./B-payments.md) | `/server` core |
| `C` | Agent side | [`C-agent.md`](./C-agent.md) | `server/src/extract`, catalog routes, `/mcp`, web chat |
| `D` | Seller side and demo | [`D-seller.md`](./D-seller.md) | `server/src/bot`, `/web` |

To switch roles, tell your agent "switch role" (it will ask again), or delete `.agentpay-role`.

Checkpoint prompt for everyone at hour 7 and hour 12 (paste to your agent):

```
Checkpoint: check my items against BUILD.md section 6. For each one, say whether it passes
"Done when" in its primary mode, in its fallback mode, or in neither. List what's left, shortest first.
```
