/** Seeds the demo seller "Ama's Kente" (Kumasi) with 3 products. Safe to re-run. */
import { config } from "../src/config.js";
import { db, repo } from "../src/db.js";

const SELLER_ID = "sel_amaskente";
const usdc = (ghs: number) => (ghs / config.ghsPerUsdc).toFixed(2);
const products = [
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

if (process.argv.includes("--reset")) {
  db.exec("DELETE FROM orders; DELETE FROM messages; DELETE FROM credit_history; DELETE FROM used_tx; DELETE FROM onboarding;");
}
if (!repo.seller(SELLER_ID)) {
  repo.insertSeller({ id: SELLER_ID, name: "Ama's Kente", town: "Kumasi", momoNumber: "+233241234567", chatChannel: "whatsapp", chatId: "whatsapp:+233241234567", country: "GH", currency: "GHS", active: true, createdAt: new Date().toISOString() });
}
for (const p of products) {
  const row = { id: p.id, sellerId: SELLER_ID, name: p.name, description: p.description, priceGhs: p.priceGhs, priceUsdc: usdc(p.priceGhs), imageUrl: p.imageUrl };
  if (!repo.product(p.id)) repo.insertProduct(row);
  else db.prepare("UPDATE products SET name=@name, description=@description, priceGhs=@priceGhs, priceUsdc=@priceUsdc, imageUrl=@imageUrl WHERE id=@id").run(row);
}
console.log(`Seeded ${SELLER_ID} with ${repo.productsBySeller(SELLER_ID).length} products:`);
for (const p of repo.productsBySeller(SELLER_ID)) console.log(`  ${p.id}  ${p.name}  GH₵ ${p.priceGhs} = ${p.priceUsdc} USDC  ${p.imageUrl || "(pattern)"}`);
