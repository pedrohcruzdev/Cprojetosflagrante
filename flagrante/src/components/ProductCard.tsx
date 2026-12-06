"use client";

import React, { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { brl, totalStock, vitrinePriceOf } from "@/lib/format";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./icons";

interface ProductCardProps {
  product: Product;
  whatsappNumber: string;
}

export function ProductCard({ product, whatsappNumber }: ProductCardProps) {
  const total = totalStock(product);

  const firstAvailable = useMemo(() => {
    const entry = Object.entries(product.stock).find(([, qty]) => qty > 0);
    return entry ? entry[0] : null;
  }, [product.stock]);

  const [selectedSize, setSelectedSize] = useState<string | null>(firstAvailable);

  const soldOut = total === 0;
  const promoActive = !!product.promo?.active && product.promo.price > 0;
  const promoPrice = promoActive ? product.promo!.price : 0;
  const promoPct = promoActive ? Math.round((1 - promoPrice / product.price) * 100) : 0;
  const sellingPrice = vitrinePriceOf(product);
  const almostGone = !promoActive && total > 0 && total <= 2;

  const handleWhatsApp = () => {
    const size = selectedSize ?? firstAvailable ?? "a combinar";
    const text = buildWhatsAppMessage(product.name, size, sellingPrice);
    window.open(buildWhatsAppUrl(whatsappNumber, text), "_blank", "noopener,noreferrer");
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
      <div className="relative aspect-square w-full overflow-hidden bg-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${soldOut ? "opacity-60 grayscale" : ""}`}
        />
        {promoActive && !soldOut && (
          <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-red-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white shadow">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            Queima / Últimas unidades
          </span>
        )}
        {almostGone && !soldOut && (
          <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-[#D7FF3E] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-black shadow">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-black opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-black" />
            </span>
            Últimas peças
          </span>
        )}
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/55 backdrop-blur-[1px]">
            <span className="rounded-full bg-black px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-widest text-white">
              Esgotado
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-neutral-900">
            {product.name}
          </h3>
          {promoActive ? (
            <p className="mt-1 flex flex-wrap items-baseline gap-1.5">
              <span className="text-xs font-semibold text-neutral-400 line-through">{brl(product.price)}</span>
              <span className="text-base font-extrabold tracking-tight text-red-600">{brl(promoPrice)}</span>
              <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                -{promoPct}%
              </span>
            </p>
          ) : (
            <p className="mt-1 text-base font-extrabold tracking-tight text-black">{brl(product.price)}</p>
          )}
        </div>

        <div className="mt-auto">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Tamanho
          </p>
          <div className="flex flex-wrap gap-1">
            {Object.entries(product.stock).map(([size, qty]) => {
              const unavailable = qty <= 0;
              const active = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={unavailable || soldOut}
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[34px] rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                    unavailable
                      ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through"
                      : active
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-neutral-800 hover:border-black"
                  }`}
                  title={unavailable ? `Sem estoque no tamanho ${size}` : `${qty} unidade(s) no tamanho ${size}`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleWhatsApp}
          disabled={soldOut}
          className={`mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white transition-all ${
            soldOut
              ? "cursor-not-allowed bg-neutral-300 text-neutral-500"
              : "bg-[#25D366] hover:bg-[#1fb757] active:scale-[0.98]"
          }`}
        >
          <WhatsAppIcon className="h-4.5 w-4.5" />
          {soldOut ? "Produto esgotado" : "Pedir no WhatsApp"}
        </button>
      </div>
    </article>
  );
}
