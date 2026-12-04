import Database from "better-sqlite3";
import { config } from "./config.js";

export const db = new Database(config.dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS sellers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, town TEXT NOT NULL, momoNumber TEXT NOT NULL,
  chatChannel TEXT NOT NULL DEFAULT 'whatsapp', chatId TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'GH', currency TEXT NOT NULL DEFAULT 'GHS',
  active INTEGER NOT NULL DEFAULT 1, createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, sellerId TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL,
  priceGhs REAL NOT NULL, priceUsdc TEXT NOT NULL, imageUrl TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, productId TEXT NOT NULL, sellerId TEXT NOT NULL, buyerAddress TEXT NOT NULL,
  amountUsdc TEXT NOT NULL, amountGhs REAL NOT NULL, status TEXT NOT NULL,
  escrowRef TEXT, deadline TEXT NOT NULL, tx TEXT NOT NULL DEFAULT '{}',
  deliverTo TEXT NOT NULL DEFAULT '', channel TEXT NOT NULL DEFAULT 'agent',
  createdAt TEXT NOT NULL, shippedAt TEXT, releasedAt TEXT
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, sellerId TEXT NOT NULL, kind TEXT NOT NULL,
  direction TEXT NOT NULL, text TEXT NOT NULL, createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS credit_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT, sellerId TEXT NOT NULL, orderId TEXT,
  score INTEGER NOT NULL, ordersCompleted INTEGER NOT NULL, volumeUsdc TEXT NOT NULL,
  attestation TEXT NOT NULL, createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS used_tx (hash TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS onboarding (
  chatId TEXT PRIMARY KEY, state TEXT NOT NULL, data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);
// Products replaced by re-onboarding are hidden, not deleted, so old orders still resolve.
try { db.exec("ALTER TABLE products ADD COLUMN active INTEGER NOT NULL DEFAULT 1"); } catch { /* already there */ }

export type Seller = {
  id: string; name: string; town: string; momoNumber: string;
  chatChannel: "whatsapp" | "telegram"; chatId: string; country: "GH"; currency: "GHS";
  active: boolean; createdAt: string;
};
export type Product = {
  id: string; sellerId: string; name: string; description: string;
  priceGhs: number; priceUsdc: string; imageUrl: string; active?: number;
};
export type OrderStatus = "created" | "paid" | "shipped" | "released" | "payout_pending" | "paid_out" | "refunded";
export type Order = {
  id: string; productId: string; sellerId: string; buyerAddress: string;
  amountUsdc: string; amountGhs: number; status: OrderStatus; escrowRef: string | null;
  deadline: string; tx: { pay?: string; lock?: string; release?: string; refund?: string; payout?: string };
  deliverTo: string; channel: string; createdAt: string; shippedAt: string | null; releasedAt: string | null;
};

const rowToSeller = (r: any): Seller => ({ ...r, active: !!r.active });
const rowToOrder = (r: any): Order => ({ ...r, tx: JSON.parse(r.tx || "{}") });

export const repo = {
  seller: (id: string) => {
    const r = db.prepare("SELECT * FROM sellers WHERE id=?").get(id);
    return r ? rowToSeller(r) : null;
  },
  sellers: () => db.prepare("SELECT * FROM sellers ORDER BY createdAt").all().map(rowToSeller),
  insertSeller: (s: Seller) =>
    db.prepare(`INSERT INTO sellers (id,name,town,momoNumber,chatChannel,chatId,country,currency,active,createdAt)
      VALUES (@id,@name,@town,@momoNumber,@chatChannel,@chatId,@country,@currency,@active,@createdAt)`)
      .run({ ...s, active: s.active ? 1 : 0 }),
  product: (id: string) => (db.prepare("SELECT * FROM products WHERE id=?").get(id) as Product) ?? null,
  productsBySeller: (sellerId: string) =>
    db.prepare("SELECT * FROM products WHERE sellerId=? AND active=1 ORDER BY priceGhs DESC").all(sellerId) as Product[],
  insertProduct: (p: Product) =>
    db.prepare(`INSERT INTO products (id,sellerId,name,description,priceGhs,priceUsdc,imageUrl)
      VALUES (@id,@sellerId,@name,@description,@priceGhs,@priceUsdc,@imageUrl)`).run(p),
  search: (q: string, maxUsdc?: number) => {
    const rows = db.prepare(`SELECT p.*, s.name AS sellerName, s.town AS sellerTown FROM products p
      JOIN sellers s ON s.id=p.sellerId WHERE s.active=1 AND p.active=1 ORDER BY p.priceGhs DESC`).all() as any[];
    const terms = q.toLowerCase().split(/[\s,.;:!?]+/).filter((t) => t.length > 1);
    const hay = (r: any) => `${r.name} ${r.description} ${r.sellerName} ${r.sellerTown}`.toLowerCase();
    const hasMax = maxUsdc !== undefined && Number.isFinite(maxUsdc);
    const hits = rows.filter((r) => terms.every((t) => hay(r).includes(t)) && (!hasMax || Number(r.priceUsdc) <= maxUsdc));
    // The seller being demoed (usually the one just onboarded) ranks first, so the agent buys from her.
    const featured = featuredSellerId();
    return [...hits.filter((r) => r.sellerId === featured), ...hits.filter((r) => r.sellerId !== featured)];
  },
  order: (id: string) => {
    const r = db.prepare("SELECT * FROM orders WHERE id=?").get(id);
    return r ? rowToOrder(r) : null;
  },
  allOrders: () => db.prepare("SELECT * FROM orders ORDER BY createdAt DESC").all().map(rowToOrder),
  ordersBySeller: (sellerId: string) =>
    db.prepare("SELECT * FROM orders WHERE sellerId=? ORDER BY createdAt DESC").all(sellerId).map(rowToOrder),
  ordersByStatus: (status: OrderStatus) =>
    db.prepare("SELECT * FROM orders WHERE status=? ORDER BY createdAt ASC").all(status).map(rowToOrder),
  insertOrder: (o: Order) =>
    db.prepare(`INSERT INTO orders (id,productId,sellerId,buyerAddress,amountUsdc,amountGhs,status,escrowRef,deadline,tx,deliverTo,channel,createdAt)
      VALUES (@id,@productId,@sellerId,@buyerAddress,@amountUsdc,@amountGhs,@status,@escrowRef,@deadline,@tx,@deliverTo,@channel,@createdAt)`)
      .run({ ...o, tx: JSON.stringify(o.tx) }),
  updateOrder: (id: string, patch: Partial<Order>) => {
    const cur = repo.order(id);
    if (!cur) throw new Error("order not found");
    const next = { ...cur, ...patch, tx: { ...cur.tx, ...(patch.tx ?? {}) } };
    db.prepare(`UPDATE orders SET status=@status, escrowRef=@escrowRef, tx=@tx, shippedAt=@shippedAt, releasedAt=@releasedAt WHERE id=@id`)
      .run({ ...next, tx: JSON.stringify(next.tx) });
    return next;
  },
  addMessage: (sellerId: string, kind: "whatsapp" | "momo", direction: "in" | "out", text: string) =>
    db.prepare("INSERT INTO messages (sellerId,kind,direction,text,createdAt) VALUES (?,?,?,?,?)")
      .run(sellerId, kind, direction, text, new Date().toISOString()),
  messages: (sellerId: string) =>
    db.prepare("SELECT * FROM messages WHERE sellerId=? ORDER BY id").all(sellerId),
  sellerByName: (name: string) => {
    const r = db.prepare("SELECT * FROM sellers WHERE lower(name)=lower(?) ORDER BY createdAt DESC").get(name.trim());
    return r ? rowToSeller(r) : null;
  },
  updateSeller: (s: Seller) =>
    db.prepare("UPDATE sellers SET name=@name, town=@town, momoNumber=@momoNumber, chatId=@chatId, active=@active WHERE id=@id")
      .run({ ...s, active: s.active ? 1 : 0 }),
  hideProductsBySeller: (sellerId: string) => db.prepare("UPDATE products SET active=0 WHERE sellerId=?").run(sellerId),
  getSetting: (key: string) => (db.prepare("SELECT value FROM settings WHERE key=?").get(key) as { value: string } | undefined)?.value ?? null,
  setSetting: (key: string, value: string) =>
    db.prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, value),
  isTxUsed: (hash: string) => !!db.prepare("SELECT 1 FROM used_tx WHERE hash=?").get(hash),
  claimTx: (hash: string) => {
    try { db.prepare("INSERT INTO used_tx (hash) VALUES (?)").run(hash); return true; } catch { return false; }
  },
};

/** The seller the live demo is about: the last one onboarded, else the seeded Ama's Kente. */
export const DEFAULT_SELLER = "sel_amaskente";
export function featuredSellerId(): string {
  const id = repo.getSetting("featuredSeller");
  if (id && repo.seller(id)?.active) return id;
  if (repo.seller(DEFAULT_SELLER)?.active) return DEFAULT_SELLER;
  return repo.sellers().find((s) => s.active)?.id ?? DEFAULT_SELLER;
}

const DEMO_PRODUCTS = [
  {
    id: "prd_kente6yd",
    name: "Kente cloth, 6 yards",
    description: "Hand-woven Bonwire kente, 6 yards, gold/green/red. Ideal gift.",
    priceGhs: 950,
    // Real photograph (not generated): ZSM, “Ewe kente stripes, Ghana”, CC BY-SA 3.0, Wikimedia Commons.
    imageUrl: "/photos/kente-6yd.jpg",
  },
  { id: "prd_kentestole", name: "Kente graduation stole", description: "Kente stole, 72 inches, can be personalised.", priceGhs: 250, imageUrl: "" },
  { id: "prd_kentebag", name: "Kente clutch bag", description: "Kente-trim clutch bag with zip, 30cm.", priceGhs: 180, imageUrl: "" },
];

/** Seeds Ama's Kente + 3 demo products. Safe to re-run; clears transient tables when reset=true. */
export function seedDefaultSeller(reset = false) {
  if (reset) {
    db.exec("DELETE FROM orders; DELETE FROM messages; DELETE FROM credit_history; DELETE FROM used_tx; DELETE FROM onboarding;");
  }
  if (!repo.seller(DEFAULT_SELLER)) {
    repo.insertSeller({
      id: DEFAULT_SELLER, name: "Ama's Kente", town: "Kumasi", momoNumber: "+233241234567",
      chatChannel: "whatsapp", chatId: "whatsapp:+233241234567", country: "GH", currency: "GHS",
      active: true, createdAt: new Date().toISOString(),
    });
  }
  for (const p of DEMO_PRODUCTS) {
    const row = {
      id: p.id, sellerId: DEFAULT_SELLER, name: p.name, description: p.description,
      priceGhs: p.priceGhs, priceUsdc: (p.priceGhs / config.ghsPerUsdc).toFixed(2), imageUrl: p.imageUrl,
    };
    if (!repo.product(p.id)) repo.insertProduct(row);
    else db.prepare("UPDATE products SET name=@name, description=@description, priceGhs=@priceGhs, priceUsdc=@priceUsdc, imageUrl=@imageUrl WHERE id=@id").run(row);
  }
  return repo.productsBySeller(DEFAULT_SELLER);
}
