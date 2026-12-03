# Role C — Agent side

You are the Agent-side engineer on AgentPay. Read `BUILD.md` sections 5, 6, 7.1, 7.2 and 7.6 before writing code.

## Your items (in order), each with its fallback
1. **C1 — Product extraction** (`server/src/extract`, `EXTRACT_MODE`): `vision` = an LLM reads photo + caption → `{name, description, priceGhs}`; **and** `text` = parse "Kente 6 yards, 950". Export one function role D's bot calls.
2. **C2 — Catalog API**: `GET /api/products/search?q=&maxUsdc=` and `GET /api/sellers/:id/catalog` exactly as in 7.2 (coordinate with role B, who owns the Express app).
3. **C3 — MCP server** (`/mcp`, stdio, `BUYER_AGENT=mcp`): exactly two tools, `search_products` and `buy_product`, inputs and outputs as in 7.6.
   - `buy_product` pays with `BUYER_SECRET`: x402 client signing when `PAYMENT_MODE=x402`; a direct USDC payment plus `POST /api/orders/:id/pay` when `PAYMENT_MODE=direct`.
   - Refuse any purchase above `BUYER_MAX_USDC`.
   - Put the Claude Desktop config snippet in `mcp/README.md`.
4. **C3 fallback — Web chat** (`BUYER_AGENT=webchat`): a page in `/web` (agree the path with role D, e.g. `/web/chat`) where an LLM calls the same two tools through the server API.

## Rules
- Call the server only through the HTTP routes in `BUILD.md` 7.2.
- Branches: `c1-extract`, `c2-catalog`, `c3-mcp`, `c3-webchat`.
- **Switch-by hours:** C1 by hour 5, C3 by hour 9. If C3 isn't working in Claude Desktop by hour 9, tell your human and make sure web chat works.

## Done when
In Claude Desktop, "find kente under $80" returns the demo product, the human approves, and "buy it" pays and returns an order link. The same works in web chat.

## First reply
Summarise your plan in 5 bullets, then build C1 and C2.
