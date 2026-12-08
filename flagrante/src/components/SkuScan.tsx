"use client";

import React, { useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import {
  brl,
  categoryMarginOf,
  parsePrice,
  priceFromCost,
  totalStock,
} from "@/lib/format";
import { CATEGORIES, guessCategoryFromSku, makeId, normBarcode, uniqueBarcode } from "@/lib/data";
import { photoModeLabel, resolvePhoto, type PhotoChoice } from "@/lib/photo";
import type { CategoryId, Product } from "@/lib/types";
import { PhotoPicker } from "./PhotoPicker";
import { MarginPreview } from "./MarginPreview";
import {
  CheckIcon,
  ImageIcon,
  MinusIcon,
  PlusIcon,
  ScanBarcodeIcon,
} from "./icons";

function normCode(s: string): string {
  return s.trim().toUpperCase().replace(/\s+/g, "");
}

function defaultSizesFor(category: CategoryId): string {
  if (category === "tenis") return "38,39,40,41,42,43";
  if (category === "bones") return "Único";
  return "P,M,G,GG";
}

const DESTINATIONS = ["Vitrine Online", "Fila Shopee", "Fila Shein"];

/**
 * Campo destacado "Bipar Código de Barras ou Digitar SKU" + reconhecimento
 * automático do modelo no Banco de Fotos (leitor de código de barras funciona
 * como teclado: digita o código e dá Enter).
 *
 * - SKU já cadastrado: preenche nome, categoria e puxa a foto vinculada,
 *   lançando a entrada direto na Vitrine e nas filas Shopee/Shein.
 * - SKU novo: cadastro com foto reserva (iniciais), foto padrão da categoria
 *   ou upload — nunca trava a publicação.
 */
export function SkuScanEntry({ className = "" }: { className?: string }) {
  const { state, dispatch } = useStore();
  const { products, settings } = state;
  const { push } = useToast();

  const [code, setCode] = useState("");
  const [recognizedId, setRecognizedId] = useState<string | null>(null);
  const [unknownSku, setUnknownSku] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const inputRef = useRef<HTMLInputElement>(null);

  // Cadastro do SKU novo
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<CategoryId>("camisetas");
  const [newCost, setNewCost] = useState("");
  const [newMargin, setNewMargin] = useState("");
  const [newSizes, setNewSizes] = useState("P,M,G,GG");
  const [newQty, setNewQty] = useState(1);
  /** código de barras da etiqueta (opcional — pode ser gerado para peça sem etiqueta de fábrica) */
  const [newBarcode, setNewBarcode] = useState("");
  /** quantidade por tamanho: tamanho -> unidades (ausente = usa a quantidade padrão) */
  const [sizeQtys, setSizeQtys] = useState<Record<string, number>>({});
  const [photo, setPhoto] = useState<PhotoChoice>({ mode: "reserva" });

  /** grade digitada no cadastro (tamanhos separados por vírgula) */
  const newSizeList = useMemo(
    () =>
      newSizes
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    [newSizes],
  );

  /** margem efetiva do cadastro: override individual ou padrão da categoria identificada */
  const newMarginEffective = useMemo(() => {
    const parsed = Number(newMargin.replace(/\./g, "").replace(",", "."));
    if (newMargin.trim() !== "" && Number.isFinite(parsed) && parsed >= 0) return parsed;
    return categoryMarginOf(settings, newCategory);
  }, [newMargin, newCategory, settings]);

  const newCostValue = useMemo(() => {
    const parsed = parsePrice(newCost);
    return parsed > 0 ? parsed : null;
  }, [newCost]);

  const newBasePrice = useMemo(
    () => (newCostValue != null ? priceFromCost(newCostValue, newMarginEffective) : null),
    [newCostValue, newMarginEffective],
  );

  const recognized = useMemo(
    () => (recognizedId ? (products.find((p) => p.id === recognizedId) ?? null) : null),
    [products, recognizedId],
  );

  const findProduct = (raw: string): Product | undefined => {
    const key = normCode(raw);
    if (!key) return undefined;
    return products.find((p) => p.sku.trim().toUpperCase() === key);
  };

  const reset = () => {
    setCode("");
    setRecognizedId(null);
    setUnknownSku(null);
    setSize(null);
    setQty(1);
  };

  const resetNewForm = () => {
    setNewName("");
    setNewCost("");
    setNewMargin("");
    setNewQty(1);
    setNewSizes("P,M,G,GG");
    setSizeQtys({});
    setNewCategory("camisetas");
    setNewBarcode("");
    setPhoto({ mode: "reserva" });
  };

  /** Enter / botão: SKU conhecido abre o modelo; SKU novo abre o cadastro */
  const recognize = (raw: string) => {
    const key = normCode(raw);
    if (!key) return;
    const found = findProduct(key);
    if (found) {
      setRecognizedId(found.id);
      setUnknownSku(null);
      setSize(Object.keys(found.stock)[0] ?? null);
      setQty(1);
    } else {
      const guessed = guessCategoryFromSku(key) ?? "camisetas";
      setUnknownSku(key);
      setRecognizedId(null);
      setNewCategory(guessed);
      setNewSizes(defaultSizesFor(guessed));
      setPhoto({ mode: "reserva" });
    }
  };

  /** Reconhecimento imediato enquanto o código é digitado/bipado */
  const onInputChange = (value: string) => {
    setCode(value);
    const found = findProduct(value);
    if (found) {
      setRecognizedId(found.id);
      setUnknownSku(null);
      setSize(Object.keys(found.stock)[0] ?? null);
      setQty(1);
    } else if (recognizedId) {
      setRecognizedId(null);
      setSize(null);
    }
  };

  const launch = () => {
    if (!recognized || !size) return;
    const p = recognized;
    dispatch({
      type: "STOCK_ADJUST",
      productId: p.id,
      size,
      delta: qty,
      origin: "Bipe",
      detail: `Bipe de entrada: +${qty} ${p.sku} tamanho ${size} (${p.name}) — foto do modelo vinculada automaticamente`,
    });
    push(
      `Reconhecido: ${p.sku} — +${qty} un. tamanho ${size} lançadas na vitrine e filas Shopee/Shein (foto do modelo puxada do Banco de Fotos)`,
    );
    reset();
    inputRef.current?.focus();
  };

  const createNew = () => {
    if (!unknownSku) return;
    const nameTrim = newName.trim();
    if (!nameTrim) {
      push("Informe o nome da peça para o SKU novo.", "error");
      return;
    }
    const cost = parsePrice(newCost);
    if (cost <= 0) {
      push("Informe o preço de compra / custo da peça (ex.: 25,00).", "error");
      return;
    }
    const price = priceFromCost(cost, newMarginEffective);
    const sizeList = newSizeList;
    if (sizeList.length === 0) {
      push("Informe a grade de tamanhos (ex.: P,M,G,GG ou 38,39,40 ou Único).", "error");
      return;
    }
    const stock: Record<string, number> = {};
    sizeList.forEach((s) => (stock[s] = Math.max(0, sizeQtys[s] ?? newQty)));
    const totalUnits = sizeList.reduce((a, s) => a + Math.max(0, sizeQtys[s] ?? newQty), 0);
    const code = normBarcode(newBarcode);
    const dupe = code
      ? products.find((p) => p.barcode === code || normBarcode(p.sku) === code)
      : undefined;
    if (dupe) {
      push(`O código ${code} já está vinculado a ${dupe.sku} (${dupe.name}). Use outro ou gere um código novo.`, "error");
      return;
    }
    const marginIsOverride =
      newMargin.trim() !== "" &&
      Number.isFinite(Number(newMargin.replace(/\./g, "").replace(",", ".")));
    const product: Product = {
      id: makeId("p"),
      sku: unknownSku,
      ...(code ? { barcode: code } : {}),
      name: nameTrim,
      category: newCategory,
      price,
      cost,
      ...(marginIsOverride ? { marginPct: newMarginEffective } : {}),
      image: resolvePhoto(photo, nameTrim, unknownSku, newCategory),
      stock,
      createdAt: Date.now(),
    };
    dispatch({
      type: "PRODUCT_ADD",
      product,
      origin: "Bipe",
      detail: `Bipe — SKU novo: ${unknownSku} (${nameTrim}) — custo ${brl(cost)} + margem ${newMarginEffective}% = ${brl(price)}, preços dos canais calculados na hora — ${sizeList.length} tamanho(s), ${totalUnits} un. no total — foto ${photoModeLabel(photo)} vinculada`,
    });
    push(
      `SKU novo cadastrado: ${unknownSku} — custo ${brl(cost)} + margem ${newMarginEffective}% = ${brl(price)} na loja, canais já calculados${code ? ` • código de barras ${code} pronto para o leitor do balcão` : ""}`,
    );
    reset();
    resetNewForm();
    inputRef.current?.focus();
  };

  return (
    <section className={className}>
      {/* Campo destacado de bipe / SKU */}
      <div className="rounded-2xl border-2 border-[#D7FF3E]/60 bg-[#D7FF3E]/[0.07] p-3.5 shadow-[0_0_28px_rgba(215,255,62,0.10)]">
        <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D7FF3E]">
          <ScanBarcodeIcon className="h-4 w-4" />
          Bipar Código de Barras ou Digitar SKU
        </p>
        <div className="relative">
          <ScanBarcodeIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
          <input
            ref={inputRef}
            value={code}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                recognize(code);
              }
            }}
            placeholder="Bipe o leitor ou digite o SKU (ex.: CAM-001) e dê Enter"
            className="w-full rounded-xl border border-zinc-600 bg-black py-3 pl-11 pr-3 font-mono text-sm uppercase tracking-wider text-white outline-none transition-colors placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
        </div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] leading-relaxed text-zinc-400">
            Reconhecimento imediato: SKU conhecido abre o modelo com a foto vinculada; SKU novo abre o cadastro com foto reserva.
          </p>
          <button
            onClick={() => recognize(code)}
            className="shrink-0 rounded-xl border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-3.5 py-2 text-xs font-extrabold text-[#D7FF3E] transition-colors hover:bg-[#D7FF3E]/20"
          >
            Reconhecer SKU
          </button>
        </div>
      </div>

      {/* SKU reconhecido — entrada rápida com a foto do modelo */}
      {recognized && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-emerald-500/40 bg-zinc-900">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-emerald-500/10 px-3.5 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
              <CheckIcon className="h-3.5 w-3.5" />
              Modelo reconhecido no Banco de Fotos
            </p>
            <span className="rounded-full bg-black/50 px-2 py-0.5 font-mono text-[11px] font-bold text-[#D7FF3E]">
              {recognized.sku}
            </span>
          </div>
          <div className="flex gap-3 p-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={recognized.image}
              alt={`Foto vinculada do modelo ${recognized.sku}`}
              className="h-24 w-24 shrink-0 rounded-xl border border-zinc-700 bg-white object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{recognized.name}</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                {recognized.category === "camisetas"
                  ? "Camisetas"
                  : recognized.category === "tenis"
                    ? "Tênis"
                    : recognized.category === "conjuntos"
                      ? "Conjuntos"
                      : "Bonés/Acessórios"}{" "}
                • {brl(recognized.price)} • {totalStock(recognized)} un. em estoque
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                Nome, categoria e foto puxados automaticamente do Banco de Fotos — sem tirar foto nova.
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {DESTINATIONS.map((d) => (
                  <span
                    key={d}
                    className="rounded-full border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-300"
                  >
                    → {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t border-zinc-800 px-3.5 py-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Tamanho da entrada
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(recognized.stock).map(([s, sQty]) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                    size === s
                      ? "border-[#D7FF3E] bg-[#D7FF3E] text-black"
                      : "border-zinc-700 bg-zinc-800 text-zinc-200 hover:border-zinc-500"
                  }`}
                  title={`${sQty} unidade(s) em estoque`}
                >
                  {s} <span className="opacity-60">({sQty})</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-1 self-start rounded-xl border border-zinc-700 bg-zinc-900 p-1">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  title="Menos 1 unidade"
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-800 text-zinc-300 transition-colors hover:bg-zinc-700"
                >
                  <MinusIcon />
                </button>
                <span className="min-w-[36px] text-center text-sm font-black text-white">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(999, q + 1))}
                  title="Mais 1 unidade"
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-800 text-zinc-300 transition-colors hover:bg-zinc-700"
                >
                  <PlusIcon />
                </button>
              </div>
              <button
                onClick={launch}
                disabled={!size}
                className="flex-1 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lançar {qty} un. tamanho {size ?? "—"} na Vitrine
              </button>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
              A foto vinculada ao SKU vai junto — a peça entra na vitrine e nas filas da Shopee/Shein sem precisar tirar foto nova.
            </p>
          </div>
        </div>
      )}

      {/* SKU novo — cadastro com foto reserva / padrão / upload */}
      {unknownSku && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-amber-400/40 bg-zinc-900">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-amber-400/10 px-3.5 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              <ImageIcon className="h-3.5 w-3.5" />
              SKU novo — sem foto vinculada ainda
            </p>
            <span className="rounded-full bg-black/50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
              {unknownSku}
            </span>
          </div>
          <div className="p-3.5">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-bold text-zinc-400">Nome da peça</span>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex.: Camiseta Estampada Garavelo — Verde"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-zinc-400">Categoria</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as CategoryId)}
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
                <span className="mb-1 block text-[11px] font-bold text-zinc-400">
                  Preço de Compra / Custo (R$)
                </span>
                <input
                  value={newCost}
                  onChange={(e) => setNewCost(e.target.value)}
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
                  value={newMargin}
                  onChange={(e) => setNewMargin(e.target.value)}
                  placeholder={`${categoryMarginOf(settings, newCategory)}% (padrão da categoria)`}
                  inputMode="decimal"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-zinc-400">Grade de tamanhos (separados por vírgula)</span>
                <input
                  value={newSizes}
                  onChange={(e) => setNewSizes(e.target.value)}
                  placeholder="P,M,G,GG  •  ou  38,39,40  •  ou  Único"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-zinc-400">Estoque por tamanho (padrão)</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={newQty}
                  onChange={(e) => {
                    setNewQty(Math.max(1, Math.min(999, Number(e.target.value) || 1)));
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
                    value={newBarcode}
                    onChange={(e) => setNewBarcode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    placeholder="Bipe ou digite o código da etiqueta (ex.: 7891234567890)"
                    inputMode="text"
                    className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-sm tracking-wider text-white outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
                  />
                  <button
                    type="button"
                    onClick={() => setNewBarcode(uniqueBarcode(products))}
                    title="Gerar um código EAN-13 único para peça sem etiqueta de fábrica"
                    className="shrink-0 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-3.5 py-2 text-xs font-extrabold text-[#D7FF3E] transition-colors hover:bg-[#D7FF3E]/20"
                  >
                    Gerar código
                  </button>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">
                  Peça sem etiqueta de fábrica? Gere um EAN-13 único (prefixo 789), imprima na etiqueta própria e o
                  leitor do balcão reconhece na hora da venda.
                </p>
              </label>
            </div>

            {/* Quantidade por tamanho — ajuste individual na entrada da peça */}
            {newSizeList.length > 0 && (
              <div className="mt-3 rounded-xl border border-zinc-700 bg-zinc-800/40 p-3">
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                  Quantidade por tamanho — informe quantas unidades chegaram em cada um
                </p>
                <div className="flex flex-wrap gap-2">
                  {newSizeList.map((s) => (
                    <div
                      key={s}
                      className="flex items-center gap-1 rounded-lg border border-zinc-600 bg-zinc-900 py-1 pl-2 pr-1"
                    >
                      <span className="min-w-[22px] text-xs font-extrabold text-white">{s}</span>
                      <input
                        type="number"
                        min={0}
                        max={999}
                        value={sizeQtys[s] ?? newQty}
                        onChange={(e) =>
                          setSizeQtys((prev) => ({
                            ...prev,
                            [s]: Math.max(0, Math.min(999, Number(e.target.value) || 0)),
                          }))
                        }
                        aria-label={`Quantidade do tamanho ${s} para ${unknownSku}`}
                        className="w-12 rounded-md border border-zinc-700 bg-black px-1.5 py-1 text-center text-xs font-bold text-[#D7FF3E] outline-none focus:border-[#D7FF3E]"
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-[10px] text-zinc-500">
                  A grade inteira recebe a quantidade padrão; ajuste tamanho por tamanho — preço da loja e das plataformas sai calculado na hora.
                </p>
              </div>
            )}

            {/* Pré-visualização: margem da categoria + preços dos canais calculados na hora */}
            {newBasePrice != null && newCostValue != null && (
              <div className="mt-3">
                <MarginPreview
                  category={newCategory}
                  cost={newCostValue}
                  marginPct={newMarginEffective}
                  basePrice={newBasePrice}
                />
              </div>
            )}

            <div className="mt-3 rounded-xl border border-zinc-700 bg-zinc-800/40 p-3">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                Foto do modelo {unknownSku}
              </p>
              <PhotoPicker
                name={newName}
                sku={unknownSku}
                category={newCategory}
                value={photo}
                onChange={setPhoto}
              />
            </div>

            <div className="mt-3 flex gap-2">
              <button
                onClick={createNew}
                className="flex-1 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
              >
                Cadastrar e Publicar na Vitrine
              </button>
              <button
                onClick={() => {
                  setUnknownSku(null);
                  resetNewForm();
                }}
                className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-bold text-zinc-300 transition-colors hover:text-white"
              >
                Cancelar
              </button>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
              Não trava a publicação: sem foto agora, o SKU entra com imagem reserva ou padrão da categoria — e você vincula a foto oficial depois, na lista do Banco de Fotos.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
