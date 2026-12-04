import type { Response } from "express";

// Server-sent events hub (BUILD.md §7.2 GET /api/events).
const clients = new Set<Response>();
export function subscribe(res: Response) {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  res.write(": connected\n\n");
  clients.add(res);
  const keepalive = setInterval(() => {
    try { res.write(": ping\n\n"); } catch { clients.delete(res); clearInterval(keepalive); }
  }, 25_000);
  res.on("close", () => { clearInterval(keepalive); clients.delete(res); });
}
export function emit(type: string, data: unknown) {
  const payload = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of clients) {
    try { c.write(payload); } catch { clients.delete(c); }
  }
  console.log(`[event] ${type}`);
}
