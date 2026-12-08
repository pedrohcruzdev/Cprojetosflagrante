"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { CATEGORIES, STORE_NAME, STORE_SEAL, STORE_PLACE } from "@/lib/data";
import { totalStock } from "@/lib/format";
import { ProductCard } from "./ProductCard";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import { TIP_VITRINE } from "@/lib/tips-content";
import { buildGeneralWhatsAppUrl } from "@/lib/whatsapp";
import { SearchIcon, MapPinIcon, ZapLiveIcon, WhatsAppIcon, InstagramIcon } from "./icons";

export function Storefront({ onHome }: { onHome?: () => void }) {
  const { state } = useStore();
  const { products, settings } = state;

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("todos");

  const visibleProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = products.filter((p) => {
      const total = totalStock(p);
      if (settings.hideSoldOut && total === 0) return false;
      if (category !== "todos" && p.category !== category) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
    // Destaque automático: peças em promoção/queima aparecem primeiro
    const isPromo = (p: (typeof products)[number]) => !!p.promo?.active && p.promo.price > 0;
    return [...filtered].sort((a, b) => Number(isPromo(b)) - Number(isPromo(a)));
  }, [products, query, category, settings.hideSoldOut]);

  const availablePieces = useMemo(
    () =>
      products
        .filter((p) => !(settings.hideSoldOut && totalStock(p) === 0))
        .reduce((acc, p) => acc + totalStock(p), 0),
    [products, settings.hideSoldOut],
  );

  return (
    <div className="min-h-screen bg-neutral-50 pb-14">
      {/* Cabeçalho da loja */}
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 pb-5 pt-16 text-center">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D7FF3E] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D7FF3E]" />
            </span>
            Estoque ao vivo com o balcão
          </div>
          <h1 className="text-5xl font-black uppercase leading-none tracking-tight sm:text-6xl">
            {STORE_NAME}
          </h1>
          <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-[#D7FF3E]/40 bg-[#D7FF3E]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D7FF3E] sm:text-xs">
            {STORE_SEAL}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
            <MapPinIcon className="h-3.5 w-3.5" />
            {STORE_PLACE}
          </div>
          {onHome && <BackHome onClick={onHome} />}
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
            <a
              href={buildGeneralWhatsAppUrl(settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-xs font-extrabold text-white shadow transition-all hover:brightness-110 active:scale-[0.98]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Falar no WhatsApp da Flagrante
            </a>
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full border-2 border-[#E1306C] bg-white px-5 py-2.5 text-xs font-extrabold text-[#E1306C] transition-all hover:bg-[#E1306C] hover:text-white active:scale-[0.98]"
            >
              <InstagramIcon className="h-4 w-4" />
              Instagram oficial da loja
            </a>
          </div>
        </div>
      </header>

      {/* Marquee urbano */}
      <div className="overflow-hidden border-y border-black/10 bg-[#D7FF3E] py-1.5">
        <div className="marquee whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[0.25em] text-black">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="mx-4">
              Novidades todo dia <span className="mx-2">•</span> Preço acessível <span className="mx-2">•</span> Garavelo <span className="mx-2">•</span> Roupas, tênis &amp; acessórios <span className="mx-2">•</span>
            </span>
          ))}
        </div>
      </div>

      {/* Dica: Vitrine Online */}
      <HelpCard variant="light" className="mx-auto max-w-6xl px-4 pt-4" {...TIP_VITRINE} />

      {/* Busca e filtros */}
      <div className="sticky top-14 z-40 mt-3 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar peça, tênis, boné ou código..."
              className="w-full rounded-full border border-neutral-200 bg-neutral-100 py-2.5 pl-10 pr-4 text-sm font-medium text-neutral-900 outline-none transition-all placeholder:text-neutral-400 focus:border-black focus:bg-white"
            />
          </div>
          <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
            <FilterChip active={category === "todos"} onClick={() => setCategory("todos")} label="Todos" />
            {CATEGORIES.map((c) => (
              <FilterChip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)} label={c.label} />
            ))}
          </div>
        </div>
      </div>

      {/* Grade de produtos */}
      <main className="mx-auto max-w-6xl px-4 pt-4">
        <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
          <span>
            {visibleProducts.length} {visibleProducts.length === 1 ? "produto" : "produtos"} • {availablePieces} peças disponíveis
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <ZapLiveIcon className="h-3.5 w-3.5 text-emerald-600" />
            Sincronizado em tempo real
          </span>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-neutral-300 bg-white py-16 text-center">
            <SearchIcon className="h-8 w-8 text-neutral-300" />
            <p className="text-sm font-semibold text-neutral-500">
              Nada encontrado por aqui.
            </p>
            <p className="text-xs text-neutral-400">
              Ajuste a busca ou escolha outra categoria — novidades chegam todo dia.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {visibleProducts.map((p) => (
              <ProductCard key={p.id} product={p} whatsappNumber={settings.whatsappNumber} />
            ))}
          </div>
        )}
      </main>

      {/* Rodapé */}
      <footer className="mt-12 bg-black text-zinc-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-8 text-center">
          <p className="text-lg font-black uppercase tracking-widest text-white">{STORE_NAME}</p>
          <p className="text-xs">
            Roupas, calçados e acessórios de giro rápido • {STORE_PLACE}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <a
              href={buildGeneralWhatsAppUrl(settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-xs font-extrabold text-white transition-all hover:brightness-110"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp da Flagrante
            </a>
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full border-2 border-[#E1306C] px-5 py-2.5 text-xs font-extrabold text-[#ff8ab5] transition-all hover:bg-[#E1306C] hover:text-white"
            >
              <InstagramIcon className="h-4 w-4" />
              Instagram oficial da loja
            </a>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
            <WhatsAppIcon className="h-3 w-3 text-[#25D366]" />
            Pedidos direto pelo WhatsApp — o estoque aqui é o mesmo do balcão e dos marketplaces.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FilterChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
        active
          ? "border-black bg-black text-white"
          : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"
      }`}
    >
      {label}
    </button>
  );
}
