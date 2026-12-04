"use client";
import Link from "next/link";
import { use } from "react";
import { usePoll } from "../../lib/usePoll";
import { ghs } from "../../lib/api";
import { Item, Stagger } from "../../components/Motion";
import { ProductVisual } from "../../components/ProductVisual";
import { WalletShell } from "../../components/WalletShell";

export default function SellerListing({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = usePoll<any>(`/api/sellers/${id}/catalog`, 10000);
  const { data: c } = usePoll<any>(`/api/sellers/${id}/credit`, 10000);

  return (
    <WalletShell role="seller" sellerId={id} title="Seller Catalog" subtitle="Structured product feed created from WhatsApp messages and readable by AI shopping agents.">
      {error && !data ? (
        <div className="panel p-6 text-clay">{error}</div>
      ) : !data ? (
        <div className="h-60 rounded-2xl shimmer" />
      ) : (
        <div className="space-y-8">
          <Stagger className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2">
              <Item><h2 className="headline text-[34px] sm:text-[46px]">{data.seller.name}</h2></Item>
              <Item><div className="text-[16px] text-muted">{data.seller.town}, Ghana. Paid by MTN MoMo. {data.products.length} product{data.products.length === 1 ? "" : "s"}{data.seller.active ? "" : ". Not taking orders"}.</div></Item>
            </div>
            <Item>
              <div className="flex flex-wrap gap-2">
                <Link href={`/passport/${id}`} className="btn-quiet">Credit score {c?.score ?? ""}</Link>
                <Link href={`/phone/${id}`} className="btn-quiet">Her phone</Link>
                <Link href="/shop" className="btn-primary">Buy as AI agent</Link>
              </div>
            </Item>
          </Stagger>
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.products.map((p: any) => (
              <Item key={p.id}>
                <div className="panel overflow-hidden">
                  <div className="overflow-hidden border-b-2 border-[#111]"><ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="aspect-[5/4] w-full" /></div>
                  <div className="p-5">
                    <div className="text-[16px] font-bold">{p.name}</div>
                    <div className="mt-1 text-[15px] text-muted">{ghs(p.priceGhs)}, or {p.priceUsdc} USDC</div>
                  </div>
                </div>
              </Item>
            ))}
          </Stagger>
          <p className="text-[14px] text-muted">Agents read this catalog at <code className="font-mono text-ink">GET /api/sellers/{id}/catalog</code>. To buy as an agent, open <Link className="link" href="/shop">AI Agent Shop</Link>.</p>
        </div>
      )}
    </WalletShell>
  );
}
