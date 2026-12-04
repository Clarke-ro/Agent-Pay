"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ghs } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { ProductVisual } from "./ProductVisual";
import { useWalletApp } from "./WalletContext";
import { Item, Stagger } from "./Motion";

export function CatalogView({ sellerIdProp }: { sellerIdProp?: string }) {
  const { sellerId: ctxSellerId, setSelectedSeller, sellers } = useWalletApp();
  const sid = sellerIdProp ?? ctxSellerId;

  useEffect(() => {
    if (sellerIdProp && sellerIdProp !== ctxSellerId) {
      setSelectedSeller(sellerIdProp);
    }
  }, [sellerIdProp, ctxSellerId, setSelectedSeller]);

  const { data: catalog } = usePoll<any>(`/api/sellers/${sid}/catalog`, 8000);

  return (
    <div className="space-y-5">
      {sellers && sellers.length > 1 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          {sellers.map((s) => (
            <Link key={s.id} href={`/sellers/${s.id}`} data-active={s.id === sid} className="chip">
              {s.name}
            </Link>
          ))}
        </div>
      )}

      {!catalog ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="aspect-[4/5] rounded-[20px] shimmer" />)}
        </div>
      ) : !catalog.products?.length ? (
        <div className="card p-8 text-center">
          <p className="title-3">No products listed yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[14px] text-muted">Send products on WhatsApp to make this shop searchable by AI agents.</p>
          <Link href="/onboard" className="btn-primary mt-5">Open WhatsApp</Link>
        </div>
      ) : (
        <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" gap={0.04}>
          {catalog.products.map((p: any) => (
            <Item key={p.id} className="h-full">
              <div className="card-interactive group flex h-full flex-col overflow-hidden">
                <div className="aspect-square w-full overflow-hidden bg-soft">
                  <ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="h-full w-full" imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
                  <div className="min-w-0">
                    <div className="line-clamp-2 text-[14.5px] font-medium leading-snug">{p.name}</div>
                    <div className="num mt-1 text-[14px] font-semibold">
                      {p.priceUsdc} USDC <span className="font-normal text-muted">· {ghs(p.priceGhs)}</span>
                    </div>
                  </div>
                  <Link href={`/shop?q=${encodeURIComponent(p.name)}`} className="btn-quiet btn-sm w-full !text-accent">
                    Buy with agent
                  </Link>
                </div>
              </div>
            </Item>
          ))}
        </Stagger>
      )}
    </div>
  );
}
