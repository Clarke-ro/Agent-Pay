"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ghs } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { ProductVisual } from "./ProductVisual";
import { useWalletApp } from "./WalletContext";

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
    <div className="space-y-4">
      {sellers && sellers.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sellers.map((s) => (
            <Link
              key={s.id}
              href={`/sellers/${s.id}`}
              className={`shrink-0 rounded-full border px-3 py-1 text-[12px] font-bold transition ${
                s.id === sid
                  ? "border-[#111] bg-[#111] text-white"
                  : "border-[#111]/15 bg-white text-[#57534e] hover:border-[#111]/35"
              }`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      )}

      {!catalog ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
          <div className="aspect-square rounded-2xl shimmer" />
          <div className="aspect-square rounded-2xl shimmer" />
        </div>
      ) : !catalog.products?.length ? (
        <div className="rounded-2xl border border-[#111]/12 bg-white p-6 text-center">
          <p className="text-[14px] font-bold">No active products listed yet</p>
          <p className="mt-1 text-[12.5px] text-[#57534e]">Onboard products on WhatsApp to make this store searchable.</p>
          <Link href="/onboard" className="btn-primary mt-3 inline-flex">
            Open WhatsApp
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
          {catalog.products.map((p: any) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#111]/12 bg-white">
              <div className="aspect-square w-full overflow-hidden border-b border-[#111]/10 bg-[#f5f4f0]">
                <ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="h-full w-full" />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                <div className="min-w-0">
                  <div className="line-clamp-2 text-[13.5px] font-extrabold leading-snug text-[#111]">{p.name}</div>
                  <div className="mt-1 text-[12px] font-bold text-[#0f766e]">
                    {ghs(p.priceGhs)} · {p.priceUsdc} USDC
                  </div>
                </div>
                <Link
                  href={`/shop?q=${encodeURIComponent(p.name)}`}
                  className="inline-flex w-full items-center justify-center rounded-full bg-[#f4741c] py-1.5 text-[12px] font-extrabold text-[#111] transition hover:bg-[#ff862e]"
                >
                  AI Buy
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
