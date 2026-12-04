"use client";
import Link from "next/link";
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
          <Item><h1 className="headline text-[40px] sm:text-[56px]">{data.seller.name}</h1></Item>
          <Item><div className="text-[16px] text-muted">{data.seller.town}, Ghana. Paid by MTN MoMo. {data.products.length} product{data.products.length === 1 ? "" : "s"}{data.seller.active ? "" : ". Not taking orders"}.</div></Item>
        </div>
        <Item>
          <div className="flex gap-2">
            <Link href={`/passport/${id}`} className="btn-quiet">Credit score {c?.score ?? ""}</Link>
            <Link href={`/phone/${id}`} className="btn-quiet">Her phone</Link>
          </div>
        </Item>
      </Stagger>
      <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.products.map((p: any) => (
          <Item key={p.id}>
            <div className="panel overflow-hidden">
              <div className="overflow-hidden"><ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="aspect-[5/4] w-full" /></div>
              <div className="p-5">
                <div className="text-[16px] font-semibold">{p.name}</div>
                <div className="mt-1 text-[15px] text-muted">{ghs(p.priceGhs)}, or {p.priceUsdc} USDC</div>
                              </div>
            </div>
          </Item>
        ))}
      </Stagger>
      <p className="text-[15px] text-muted">Agents read this catalog at <code className="font-mono text-ink">GET /api/sellers/{id}/catalog</code>. To buy as an agent, <Link className="link" href="/demo?step=2">run the demo</Link>.</p>
    </div>
  );
}
