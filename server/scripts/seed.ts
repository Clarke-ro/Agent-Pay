/** Seeds the demo seller "Ama's Kente" (Kumasi) with 3 products. Safe to re-run. */
import { DEFAULT_SELLER, seedDefaultSeller } from "../src/db.js";

const products = seedDefaultSeller(process.argv.includes("--reset"));
console.log(`Seeded ${DEFAULT_SELLER} with ${products.length} products:`);
for (const p of products) console.log(`  ${p.id}  ${p.name}  GH₵ ${p.priceGhs} = ${p.priceUsdc} USDC  ${p.imageUrl || "(pattern)"}`);
