"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { brl, categoryMarginOf, parsePrice, priceFromCost } from "@/lib/format";
import { CATEGORIES, makeId, normBarcode, placeholderImage, uniqueBarcode } from "@/lib/data";
import type { CategoryId, Product } from "@/lib/types";
import { HelpCard } from "./HelpCard";
import { TIP_BALCAO } from "@/lib/tips-content";
import { SkuScanEntry } from "./SkuScan";
import { MarginPreview } from "./MarginPreview";
import { DIVULGACAO_SKU_KEY } from "@/lib/divulgacao";
import type { PageId } from "./NavBar";
import { MinusIcon, PlusIcon, SearchIcon, CartIcon, BoltIcon, MegaphoneIcon } from "./icons";

export function MethodC({ onNavigate }: { onNavigate?: (p: PageId) => void }) {
  const { state, dispatch } = useStore();
  const { products } = state;
  const { push } = useToast();

  const [query, setQuery] = useState("");

  /** Abre a Central de Divulgação já com esta peça pré-selecionada */
  const divulgar = (p: Product) => {
    try {
      window.sessionStorage.setItem(DIVULGACAO_SKU_KEY, p.sku);
    } catch {
      // sessionStorage indisponível: segue sem pré-seleção
    }
    onNavigate?.("divulgacao");
  };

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
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="rounded-full bg-zinc-800 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-zinc-300">
                    {total === 0 ? "Esgotado" : total <= 2 ? "Últimas peças" : "Disponível"}
                  </span>
                  <button
                    onClick={() => divulgar(p)}
                    title="Abrir a Central de Divulgação com esta peça e o link da vitrine"
                    className="flex items-center gap-1 rounded-full border border-zinc-700 px-2 py-1 text-[10px] font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                  >
                    <MegaphoneIcon className="h-3 w-3" />
                    Divulgar
                  </button>
                </div>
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
  const { state, dispatch } = useStore();
  const { settings } = state;
  const { push } = useToast();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId>("camisetas");
  const [cost, setCost] = useState("");
  const [margin, setMargin] = useState("");
  const [sizes, setSizes] = useState("");
  const [qty, setQty] = useState(5);
  /** código de barras da etiqueta (opcional — pode ser gerado para peça sem etiqueta de fábrica) */
  const [barcode, setBarcode] = useState("");
  /** quantidade por tamanho: tamanho -> unidades (ausente = usa a quantidade padrão) */
  const [sizeQtys, setSizeQtys] = useState<Record<string, number>>({});

  /** grade digitada (tamanhos separados por vírgula) */
  const sizeList = useMemo(
    () =>
      sizes
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    [sizes],
  );

  /** margem efetiva: override individual ou padrão da categoria selecionada */
  const marginEffective = useMemo(() => {
    const parsed = Number(margin.replace(/\./g, "").replace(",", "."));
    if (margin.trim() !== "" && Number.isFinite(parsed) && parsed >= 0) return parsed;
    return categoryMarginOf(settings, category);
  }, [margin, category, settings]);

  const costValue = useMemo(() => {
    const parsed = parsePrice(cost);
    return parsed > 0 ? parsed : null;
  }, [cost]);

  const basePrice = useMemo(
    () => (costValue != null ? priceFromCost(costValue, marginEffective) : null),
    [costValue, marginEffective],
  );

  const submit = () => {
    const nameTrim = name.trim();
    if (!nameTrim) {
      push("Informe o nome da peça.", "error");
      return;
    }
    const costParsed = parsePrice(cost);
    if (costParsed <= 0) {
      push("Informe o preço de compra / custo da peça (ex.: 25,00).", "error");
      return;
    }
    const price = priceFromCost(costParsed, marginEffective);
    if (sizeList.length === 0) {
      push("Informe a grade de tamanhos (ex.: P,M,G,GG ou 38,39,40 ou Único).", "error");
      return;
    }
    const stock: Record<string, number> = {};
    sizeList.forEach((s) => (stock[s] = Math.max(0, sizeQtys[s] ?? qty)));
    const totalUnits = sizeList.reduce((a, s) => a + Math.max(0, sizeQtys[s] ?? qty), 0);
    const sku = `EXP-${makeId("x").slice(2, 8).toUpperCase()}`;
    const code = normBarcode(barcode);
    const dupe = code
      ? state.products.find((p) => p.barcode === code || normBarcode(p.sku) === code)
      : undefined;
    if (dupe) {
      push(`O código ${code} já está vinculado a ${dupe.sku} (${dupe.name}). Use outro ou gere um código novo.`, "error");
      return;
    }
    const marginIsOverride =
      margin.trim() !== "" && Number.isFinite(Number(margin.replace(/\./g, "").replace(",", ".")));
    const product: Product = {
      id: makeId("p"),
      sku,
      ...(code ? { barcode: code } : {}),
      name: nameTrim,
      category,
      price,
      cost: costParsed,
      ...(marginIsOverride ? { marginPct: marginEffective } : {}),
      image: placeholderImage(nameTrim),
      stock,
      createdAt: Date.now(),
    };
    dispatch({
      type: "PRODUCT_ADD",
      product,
      detail: `Cadastro express: ${nameTrim} (${sku}) — custo ${brl(costParsed)} + margem ${marginEffective}% = ${brl(price)}, preços dos canais calculados na hora — ${sizeList.length} tamanho(s), ${totalUnits} un. no total`,
    });
    push(
      `Produto cadastrado: ${nameTrim} — custo + margem ${marginEffective}% = ${brl(price)} na loja, canais já calculados${code ? ` • código de barras ${code} pronto para o leitor do balcão` : ""}`,
    );
    setName("");
    setCost("");
    setMargin("");
    setSizes("");
    setQty(5);
    setSizeQtys({});
    setBarcode("");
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
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">Categoria (tipo de peça)</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} — margem {categoryMarginOf(settings, c.id)}%
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">
            Preço de Compra / Custo (R$)
          </span>
          <input
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="25,00"
            inputMode="decimal"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">
            Margem % — só se quiser diferente do padrão da categoria
          </span>
          <input
            value={margin}
            onChange={(e) => setMargin(e.target.value)}
            placeholder={`${categoryMarginOf(settings, category)}% (padrão da categoria)`}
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
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">Estoque por tamanho (padrão)</span>
          <input
            type="number"
            min={0}
            max={999}
            value={qty}
            onChange={(e) => {
              setQty(Math.max(0, Math.min(999, Number(e.target.value) || 0)));
              setSizeQtys({});
            }}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-[11px] font-bold text-zinc-400">
            Código de Barras / SKU da etiqueta (opcional — usado pelo leitor do balcão)
          </span>
          <div className="flex gap-2">
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
              placeholder="Bipe ou digite o código da etiqueta (ex.: 7891234567890)"
              inputMode="text"
              className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-sm tracking-wider text-white outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
            />
            <button
              type="button"
              onClick={() => setBarcode(uniqueBarcode(state.products))}
              title="Gerar um código EAN-13 único para peça sem etiqueta de fábrica"
              className="shrink-0 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-3.5 py-2 text-xs font-extrabold text-[#D7FF3E] transition-colors hover:bg-[#D7FF3E]/20"
            >
              Gerar código
            </button>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">
            Peça sem etiqueta de fábrica? Clique em Gerar código — sai um EAN-13 único (prefixo 789) que o leitor do
            balcão e a câmera reconhecem na hora da venda.
          </p>
        </label>
      </div>

      {/* Quantidade por tamanho — ajuste individual sem refazer contas */}
      {sizeList.length > 0 && (
        <div className="mt-3 rounded-xl border border-zinc-700 bg-zinc-800/40 p-3">
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
            Quantidade por tamanho — informe quantas unidades chegaram em cada um
          </p>
          <div className="flex flex-wrap gap-2">
            {sizeList.map((s) => (
              <div
                key={s}
                className="flex items-center gap-1 rounded-lg border border-zinc-600 bg-zinc-900 py-1 pl-2 pr-1"
              >
                <span className="min-w-[22px] text-xs font-extrabold text-white">{s}</span>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={sizeQtys[s] ?? qty}
                  onChange={(e) =>
                    setSizeQtys((prev) => ({
                      ...prev,
                      [s]: Math.max(0, Math.min(999, Number(e.target.value) || 0)),
                    }))
                  }
                  aria-label={`Quantidade do tamanho ${s}`}
                  className="w-12 rounded-md border border-zinc-700 bg-black px-1.5 py-1 text-center text-xs font-bold text-[#D7FF3E] outline-none focus:border-[#D7FF3E]"
                />
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[10px] text-zinc-500">
            A grade inteira recebe a quantidade padrão; ajuste tamanho por tamanho antes de cadastrar — preço da loja e das plataformas já sai calculado.
          </p>
        </div>
      )}

      {/* Pré-visualização: margem da categoria + preços dos canais calculados na hora */}
      {basePrice != null && costValue != null && (
        <div className="mt-3">
          <MarginPreview
            category={category}
            cost={costValue}
            marginPct={marginEffective}
            basePrice={basePrice}
          />
        </div>
      )}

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
