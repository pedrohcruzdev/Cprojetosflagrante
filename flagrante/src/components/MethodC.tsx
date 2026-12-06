"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { brl, parsePrice } from "@/lib/format";
import { CATEGORIES, makeId, placeholderImage } from "@/lib/data";
import type { CategoryId, Product } from "@/lib/types";
import { HelpCard } from "./HelpCard";
import { TIP_BALCAO } from "@/lib/tips-content";
import { SkuScanEntry } from "./SkuScan";
import { MinusIcon, PlusIcon, SearchIcon, CartIcon, BoltIcon } from "./icons";

export function MethodC() {
  const { state, dispatch } = useStore();
  const { products } = state;
  const { push } = useToast();

  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        Object.keys(p.stock).some((s) => s.toLowerCase() === q),
    );
  }, [products, query]);

  const adjust = (p: Product, size: string, delta: number) => {
    const current = p.stock[size] ?? 0;
    if (delta < 0 && current === 0) {
      push(`${p.name} (${size}) já está zerado.`, "error");
      return;
    }
    dispatch({
      type: "STOCK_ADJUST",
      productId: p.id,
      size,
      delta,
      origin: "Balcão",
      detail:
        delta < 0
          ? `Baixa rápida de balcão: −1 ${p.sku} tamanho ${size} (${p.name})`
          : `Reposição rápida: +1 ${p.sku} tamanho ${size} (${p.name})`,
    });
    push(
      delta < 0
        ? `Venda baixada: ${p.name} (${size}) — vitrine atualizada na hora`
        : `Reposição lançada: ${p.name} (${size}) — vitrine atualizada na hora`,
    );
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
      <header className="mb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D7FF3E] text-base font-black text-black">
            C
          </span>
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">
              Baixa Rápida de Balcão / Cadastro Express
            </h3>
          </div>
        </div>
      </header>

      <HelpCard className="mb-4" {...TIP_BALCAO} />

      {/* Entrada rápida por bipe / SKU — reconhecimento automático no Banco de Fotos */}
      <SkuScanEntry className="mb-4" />

      <div className="relative mb-4">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busca instantânea por nome, código ou tamanho (ex.: TEN-002, boné, 41)..."
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-[#D7FF3E]"
        />
      </div>

      <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
        {filtered.length === 0 && (
          <p className="rounded-xl border border-dashed border-zinc-700 py-8 text-center text-sm text-zinc-500">
            Nenhum produto encontrado com &quot;{query}&quot;.
          </p>
        )}
        {filtered.map((p) => {
          const total = Object.values(p.stock).reduce((a, b) => a + b, 0);
          return (
            <div key={p.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{p.name}</p>
                  <p className="text-[11px] text-zinc-500">
                    <span className="font-mono">{p.sku}</span> • {brl(p.price)} • total{" "}
                    <b className={total === 0 ? "text-red-400" : total <= 2 ? "text-amber-400" : "text-emerald-400"}>
                      {total} un.
                    </b>
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-zinc-300">
                  {total === 0 ? "Esgotado" : total <= 2 ? "Últimas peças" : "Disponível"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(p.stock).map(([size, qty]) => (
                  <div
                    key={size}
                    className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 pl-2 pr-1 py-1"
                  >
                    <span className="min-w-[22px] text-xs font-extrabold text-white">{size}</span>
                    <span className="min-w-[26px] rounded-md bg-black/60 px-1.5 py-0.5 text-center text-xs font-bold text-[#D7FF3E]">
                      {qty}
                    </span>
                    <button
                      onClick={() => adjust(p, size, -1)}
                      title={`-1 Venda no tamanho ${size}`}
                      className="flex h-7 w-7 items-center justify-center rounded-md bg-red-500/15 text-red-400 transition-colors hover:bg-red-500 hover:text-white"
                    >
                      <MinusIcon />
                    </button>
                    <button
                      onClick={() => adjust(p, size, 1)}
                      title={`+1 Reposição no tamanho ${size}`}
                      className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-400 transition-colors hover:bg-emerald-500 hover:text-white"
                    >
                      <PlusIcon />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <QuickAdd />
    </section>
  );
}

function QuickAdd() {
  const { dispatch } = useStore();
  const { push } = useToast();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId>("camisetas");
  const [price, setPrice] = useState("");
  const [sizes, setSizes] = useState("");
  const [qty, setQty] = useState(5);

  const submit = () => {
    const nameTrim = name.trim();
    if (!nameTrim) {
      push("Informe o nome da peça.", "error");
      return;
    }
    const parsedPrice = parsePrice(price);
    if (parsedPrice <= 0) {
      push("Informe um preço válido (ex.: 59,90).", "error");
      return;
    }
    const sizeList = sizes
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (sizeList.length === 0) {
      push("Informe a grade de tamanhos (ex.: P,M,G,GG ou 38,39,40 ou Único).", "error");
      return;
    }
    const stock: Record<string, number> = {};
    sizeList.forEach((s) => (stock[s] = qty));
    const sku = `EXP-${makeId("x").slice(2, 8).toUpperCase()}`;
    const product: Product = {
      id: makeId("p"),
      sku,
      name: nameTrim,
      category,
      price: parsedPrice,
      image: placeholderImage(nameTrim),
      stock,
      createdAt: Date.now(),
    };
    dispatch({
      type: "PRODUCT_ADD",
      product,
      detail: `Cadastro express: ${nameTrim} (${sku}) — ${sizeList.length} tamanho(s), ${qty} un. cada`,
    });
    push(`Produto cadastrado: ${nameTrim} — já está na vitrine`);
    setName("");
    setPrice("");
    setSizes("");
    setQty(5);
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-4 py-3 text-sm font-extrabold text-[#D7FF3E] transition-colors hover:bg-[#D7FF3E]/20"
      >
        <BoltIcon className="h-4 w-4" />
        Cadastro Express: nova peça em segundos
      </button>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-zinc-700 bg-zinc-800/50 p-3 sm:p-4">
      <p className="mb-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D7FF3E]">
        <CartIcon className="h-4 w-4" />
        Cadastro Express
      </p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">Nome da peça</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Camiseta Estampada Garavelo — Verde"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">Categoria</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">Preço (R$)</span>
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="59,90"
            inputMode="decimal"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">Grade de tamanhos (separados por vírgula)</span>
          <input
            value={sizes}
            onChange={(e) => setSizes(e.target.value)}
            placeholder="P,M,G,GG  •  ou  38,39,40  •  ou  Único"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">Estoque por tamanho</span>
          <input
            type="number"
            min={0}
            max={999}
            value={qty}
            onChange={(e) => setQty(Math.max(0, Math.min(999, Number(e.target.value) || 0)))}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          />
        </label>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          onClick={submit}
          className="flex-1 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
        >
          Cadastrar e Publicar na Vitrine
        </button>
        <button
          onClick={() => setOpen(false)}
          className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-bold text-zinc-300 transition-colors hover:text-white"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
