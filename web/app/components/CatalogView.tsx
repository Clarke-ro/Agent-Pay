"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ghs } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { ProductVisual } from "./ProductVisual";
import { useWalletApp } from "./WalletContext";

export function CatalogView({ sellerIdProp }: { sellerIdProp?: string }) {
  const { sellerId: ctxSellerId, setSelectedSeller, activeSeller, sellers } = useWalletApp();
  const sid = sellerIdProp ?? ctxSellerId;

  useEffect(() => {
    if (sellerIdProp && sellerIdProp !== ctxSellerId) {
      setSelectedSeller(sellerIdProp);
    }
  }, [sellerIdProp, ctxSellerId, setSelectedSeller]);

  const { data: catalog } = usePoll<any>(`/api/sellers/${sid}/catalog`, 8000);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#111] bg-white p-4 shadow-[0_4px_0_#111]">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-extrabold">{catalog?.seller?.name ?? activeSeller.name}</div>
          <div className="truncate text-[12.5px] text-[#57534e]">
            {catalog?.seller?.town ?? activeSeller.town}, Ghana · MTN MoMo
          </div>
        </div>
        <Link
          href="/onboard"
          className="shrink-0 rounded-full border-2 border-[#111] bg-[#d8b4fe] px-3 py-1.5 text-[12px] font-bold transition hover:brightness-95"
        >
          + Onboard
        </Link>
      </div>

      {sellers && sellers.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sellers.map((s) => (
            <Link
              key={s.id}
              href={`/sellers/${s.id}`}
              className={`shrink-0 rounded-full border px-3 py-1 text-[11.5px] font-bold transition ${
                s.id === sid ? "border-[#111] bg-[#111] text-white" : "border-[#111]/20 bg-white text-[#57534e] hover:border-[#111]"
              }`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      )}

      {!catalog ? (
        <div className="space-y-3">
          <div className="h-44 rounded-2xl shimmer" />
          <div className="h-44 rounded-2xl shimmer" />
        </div>
      ) : !catalog.products?.length ? (
        <div className="panel p-5 text-center">
          <p className="text-[14px] font-bold">No active products listed yet</p>
          <p className="mt-1 text-[12.5px] text-[#57534e]">Onboard products on WhatsApp to make this store searchable.</p>
          <Link href="/onboard" className="btn-primary mt-3">
            Open WhatsApp
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {catalog.products.map((p: any) => (
            <div key={p.id} className="panel overflow-hidden">
              <div className="border-b-2 border-[#111]">
                <ProductVisual src={p.imageUrl} seed={p.id} alt={p.name} className="aspect-[16/9] w-full" />
              </div>
              <div className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-extrabold">{p.name}</div>
                  <div className="text-[13px] font-semibold text-[#57534e]">
                    {ghs(p.priceGhs)} · {p.priceUsdc} USDC
                  </div>
                </div>
                <Link
                  href={`/shop?q=${encodeURIComponent(p.name)}`}
                  className="btn-primary shrink-0 !px-3.5 !py-1.5 !text-[12.5px]"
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
