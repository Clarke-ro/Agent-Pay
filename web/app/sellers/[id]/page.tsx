"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { use } from "react";
import { usePoll } from "../../lib/usePoll";
import { ghs } from "../../lib/api";
import { Item, Stagger } from "../../components/Motion";
import { ProductVisual } from "../../components/ProductVisual";

export default function SellerListing({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = usePoll<any>(`/api/sellers/${id}/catalog`, 10000);
  const { data: c } = usePoll<any>(`/api/sellers/${id}/credit`, 10000);
  if (error && !data) return <div className="panel p-6 text-clay">{error}</div>;
  if (!data) return <div className="h-60 rounded-2xl bg-soft shimmer" />;
  return (
    <div className="space-y-12">
      <Stagger className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-3">
          <Item><div className="eyebrow">{data.seller.active ? "Agent-ready seller" : "Inactive"}</div></Item>
          <Item><h1 className="headline text-gradient text-[48px] sm:text-[56px]">{data.seller.name}</h1></Item>
          <Item><div className="text-[14px] text-muted">{data.seller.town}, Ghana · paid by MTN MoMo · {data.products.length} products</div></Item>
        </div>
        <Item>
          <div className="flex gap-2">
            <Link href={`/passport/${id}`} className="btn-quiet">Credit score <span className="tabular-nums text-muted">{c?.score ?? ""}</span></Link>
            <Link href={`/phone/${id}`} className="btn-quiet">Seller phone</Link>
          </div>
        </Item>
      </Stagger>
      <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.products.map((p: any) => (
          <Item key={p.id}>
            <motion.div whileHover={{ y: -4 }} className="panel group overflow-hidden">
              <div className="overflow-hidden"><ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="aspect-[5/4] w-full" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" /></div>
              <div className="p-5">
                <div className="text-[16px] font-semibold">{p.name}</div>
                <div className="mt-1 text-[14px] tabular-nums text-muted">{ghs(p.priceGhs)} · {p.priceUsdc} USDC</div>
                <div className="mono mt-3 text-muted">{p.id}</div>
              </div>
            </motion.div>
          </Item>
        ))}
      </Stagger>
      <p className="text-[13px] text-muted">Agents read this catalog at <code className="font-mono text-ink">GET /api/sellers/{id}/catalog</code>. Buy from the <Link className="link" href="/">shop</Link>.</p>
    </div>
  );
}
