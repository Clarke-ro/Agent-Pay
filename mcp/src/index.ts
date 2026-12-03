#!/usr/bin/env node
/**
 * AgentPay MCP server (stdio) — BUILD.md §7.6.
 * Tools: search_products, get_product, buy_product, get_order.
 * buy_product goes through the AgentPay server's demo buyer agent, so the buyer's
 * Stellar secret stays in the server's .env and never in the MCP client config.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const API = process.env.AGENTPAY_API ?? "http://localhost:4000";
const MAX = Number(process.env.BUYER_MAX_USDC ?? 100);

async function call(method: string, path: string, body?: unknown) {
  const r = await fetch(API + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
  return j;
}
const text = (v: unknown) => ({ content: [{ type: "text" as const, text: typeof v === "string" ? v : JSON.stringify(v, null, 2) }] });

const server = new McpServer({ name: "agentpay", version: "0.1.0" });

server.registerTool("search_products", {
  description: "Search products from small sellers in Ghana who sell on WhatsApp. Prices in GHS and USDC (Stellar).",
  inputSchema: { query: z.string().describe("What to look for, e.g. 'kente'"), maxUsdc: z.number().optional().describe("Budget cap in USDC") },
}, async ({ query, maxUsdc }) => {
  const hits = await call("GET", `/api/products/search?q=${encodeURIComponent(query)}${maxUsdc ? `&maxUsdc=${maxUsdc}` : ""}`);
  return text(hits.map((h: any) => ({ productId: h.id, name: h.name, description: h.description, seller: h.sellerName, town: h.sellerTown, priceGhs: h.priceGhs, priceUsdc: h.priceUsdc })));
});

server.registerTool("get_product", {
  description: "Get one product and its seller's details (including whether the seller is active).",
  inputSchema: { productId: z.string() },
}, async ({ productId }) => {
  const all = await call("GET", `/api/products/search?q=`);
  const p = all.find((x: any) => x.id === productId);
  if (!p) throw new Error("product not found");
  const seller = await call("GET", `/api/sellers/${p.sellerId}`);
  return text({ ...p, seller });
});

server.registerTool("buy_product", {
  description: `Buy a product. Pays USDC into the AgentPay escrow contract on Stellar testnet; the seller is paid only after delivery is confirmed. Ask the user to approve the price first. Refuses anything above ${MAX} USDC.`,
  inputSchema: { productId: z.string(), deliverTo: z.string().optional().describe("Delivery address / recipient") },
}, async ({ productId, deliverTo }) => {
  const all = await call("GET", `/api/products/search?q=`);
  const p = all.find((x: any) => x.id === productId);
  if (!p) throw new Error("product not found");
  if (Number(p.priceUsdc) > MAX) throw new Error(`Guardrail: ${p.priceUsdc} USDC is above the ${MAX} USDC limit`);
  const r = await call("POST", "/api/agent/buy", { productId, deliverTo });
  return text({ orderId: r.order.id, amountUsdc: r.order.amountUsdc, amountGhs: r.order.amountGhs, status: r.order.status, txHash: r.txHash, explorer: r.order.links?.pay, orderPage: r.order.orderPage });
});

server.registerTool("get_order", {
  description: "Check an order's escrow status and on-chain transaction links.",
  inputSchema: { orderId: z.string() },
}, async ({ orderId }) => {
  const o = await call("GET", `/api/orders/${orderId}`);
  return text({ id: o.id, status: o.status, amountUsdc: o.amountUsdc, links: o.links, orderPage: o.orderPage });
});

await server.connect(new StdioServerTransport());
