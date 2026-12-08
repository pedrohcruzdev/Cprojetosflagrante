"use client";

import React, { useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "../toast";
import { HelpCard } from "../HelpCard";
import { PromoInline } from "./PromoInline";
import { CHANNELS, categoryLabel, normBarcode, uniqueBarcode } from "@/lib/data";
import { brl, parseTypedNumber, platformPriceOf, platformSpecsOf, platformStatusOf, totalStock, type PlatformSpec } from "@/lib/format";
import { TIP_ESPELHO } from "@/lib/tips-content";
import type { Product, PlatformStatus } from "@/lib/types";
import { BoltIcon, SearchIcon, ScanBarcodeIcon, AlertIcon } from "../icons";

/**
 * Espelho Unificado (Painel do Patrão): lista A–Z com o status completo e
 * simultâneo de cada produto em TODAS as plataformas conectadas — status,
 * preço praticado e % de taxa/comissão de cada canal lado a lado. Permite
 * editar o preço da loja e a taxa de cada plataforma na hora, recalculando os
 * preços nos produtos, na tabela e nas vitrines. Pesquisa unificada por bipe
 * de SKU/etiqueta (teclado do leitor) ou nome do modelo.
 */
export function MirrorTab() {
  const { state, dispatch } = useStore();
  const { products, settings, customPlatforms, orders } = state;
  const { push } = useToast();

  const [query, setQuery] = useState("");
  const [flashSku, setFlashSku] = useState<string | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [feeDrafts, setFeeDrafts] = useState<Record<string, string>>({});
  const [promoOpenId, setPromoOpenId] = useState<string | null>(null);
  /** rascunho do código de barras por produto (edição inline no espelho) */
  const [barcodeDrafts, setBarcodeDrafts] = useState<Record<string, string>>({});
  const flashTimer = useRef<number | null>(null);

  const specs = useMemo(() => platformSpecsOf(CHANNELS, customPlatforms, settings), [customPlatforms, settings]);

  const ordered = useMemo(
    () => [...products].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [ordered, query]);

  /** bipe de SKU/etiqueta: o leitor funciona como teclado e dá Enter */
  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const key = e.currentTarget.value.trim().toUpperCase();
    if (!key) return;
    const exact = products.find((p) => p.sku.trim().toUpperCase() === key);
    if (exact) {
      setQuery(exact.sku);
      setFlashSku(exact.sku);
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlashSku(null), 2500);
      push(`Espelho completo de ${exact.sku} — ${exact.name} em todas as vitrines`);
    }
  };

  const commitBasePrice = (id: string, sku: string) => {
    const raw = priceDrafts[id];
    if (raw == null) return;
    const parsed = parseTypedNumber(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      dispatch({ type: "PRICE_SET", productId: id, price: parsed });
      push(`Preço Base da Loja atualizado: ${sku} → ${brl(parsed)} — preços de todas as plataformas recalculados`);
    } else if (raw !== "") {
      push("Digite um preço válido (maior que zero).", "error");
    }
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  /** % da plataforma editável na hora: recalcula todos os produtos do canal */
  const commitFee = (spec: PlatformSpec) => {
    const raw = feeDrafts[spec.id];
    if (raw == null) return;
    const parsed = parseTypedNumber(raw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 90) {
      push("Digite uma taxa entre 0% e 90%.", "error");
      setFeeDrafts((prev) => {
        const next = { ...prev };
        delete next[spec.id];
        return next;
      });
      return;
    }
    const pct = Math.round(parsed * 100) / 100;
    if (spec.isCustom) {
      dispatch({ type: "CUSTOM_PLATFORM_UPDATE", id: spec.id, patch: { feePct: pct } });
    } else {
      dispatch({
        type: "SETTINGS_SET",
        settings: { channelPct: { ...settings.channelPct, [spec.id]: pct } },
      });
    }
    push(`Taxa de ${spec.name} atualizada para ${pct}% — preços de todos os produtos deste canal recalculados na hora`);
    setFeeDrafts((prev) => {
      const next = { ...prev };
      delete next[spec.id];
      return next;
    });
  };

  /** vincula/gera o código de barras da etiqueta usado pelo leitor do balcão */
  const commitBarcode = (id: string, sku: string, raw: string) => {
    const code = normBarcode(raw);
    if (code) {
      const dupe = products.find((p) => p.id !== id && (p.barcode === code || normBarcode(p.sku) === code));
      if (dupe) {
        push(`O código ${code} já está vinculado a ${dupe.sku} (${dupe.name}).`, "error");
        setBarcodeDrafts((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        return;
      }
      dispatch({ type: "BARCODE_SET", productId: id, barcode: code });
      push(`Código de barras de ${sku} gravado: ${code} — o leitor do balcão reconhece agora`);
    }
    setBarcodeDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const colSpan = 2 + specs.length;

  return (
    <section>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
          <ScanBarcodeIcon className="h-4 w-4 text-[#D7FF3E]" />
          Espelho Unificado de Produtos (A–Z)
        </h2>
        <p className="text-[11px] text-zinc-400">{filtered.length} de {products.length} modelo(s)</p>
      </div>
      <HelpCard {...TIP_ESPELHO} className="mt-2" />

      {/* Pesquisa unificada por bipe de SKU/etiqueta ou nome do modelo */}
      <div className="relative mt-3">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onSearchKey}
          placeholder="Bipe o código (SKU/etiqueta) ou digite o nome do modelo — ex.: CAM-001, camiseta preta…"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-[#D7FF3E]"
        />
      </div>
      <p className="mt-1.5 text-[10px] text-zinc-500">
        O leitor de código de barras funciona como teclado: bipou o SKU e deu Enter, o espelho completo da peça
        abre instantaneamente com o destaque verde.
      </p>

      {/* Tabela lado a lado — status + preço + % de cada plataforma */}
      <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
        <table className="w-full min-w-[1080px] text-left text-xs">
          <thead className="bg-zinc-800 text-zinc-300">
            <tr>
              <th className="px-3 py-2 font-bold">Produto (A–Z)</th>
              <th className="px-3 py-2 font-bold">
                Preço Base da Loja
                <span className="block text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                  Vitrine • Balcão • WhatsApp
                </span>
              </th>
              {specs.map((s) => (
                <th key={s.id} className="px-3 py-2 font-bold">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <span className="mt-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                    taxa
                    <input
                      value={feeDrafts[s.id] ?? ""}
                      onChange={(e) => setFeeDrafts((prev) => ({ ...prev, [s.id]: e.target.value.replace(/[^\d,.]/g, "") }))}
                      onBlur={() => commitFee(s)}
                      onKeyDown={(e) => e.key === "Enter" && commitFee(s)}
                      placeholder={`${s.feePct}%`}
                      inputMode="decimal"
                      aria-label={`Editar taxa/comissão da plataforma ${s.name} (%)`}
                      title={`Editar taxa/comissão da plataforma ${s.name} — recalcula todos os preços do canal`}
                      className="w-14 rounded border border-zinc-600 bg-black px-1.5 py-0.5 text-[10px] font-bold text-white outline-none focus:border-[#D7FF3E]"
                    />
                    {s.mode === "compensar" ? "comp." : "acresc."}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={colSpan} className="px-3 py-8 text-center text-sm text-zinc-500">
                  Nenhum modelo encontrado com &quot;{query}&quot;.
                </td>
              </tr>
            )}
            {filtered.map((p) => {
              const stock = totalStock(p);
              const onPromo = !!p.promo?.active && p.promo.price > 0;
              const vendas = orders.filter((o) => o.productId === p.id).length;
              return (
                <React.Fragment key={p.id}>
                  <tr
                    className={`border-t border-zinc-800/80 text-zinc-200 transition-colors ${
                      flashSku === p.sku ? "bg-[#D7FF3E]/[0.08]" : ""
                    }`}
                  >
                    <td className="max-w-[240px] px-3 py-2">
                      <p className="truncate font-bold text-white">{p.name}</p>
                      <p className="text-[10px] text-zinc-500">
                        <span className="font-mono">{p.sku}</span> • {categoryLabel(p.category)} •{" "}
                        <b className={stock === 0 ? "text-red-400" : stock <= 2 ? "text-amber-400" : "text-zinc-400"}>
                          {stock} un.
                        </b>{" "}
                        • {vendas} venda(s)
                      </p>
                      {/* Código de barras da etiqueta — editável + geração única */}
                      <div className="mt-1.5 flex items-center gap-1">
                        <input
                          value={barcodeDrafts[p.id] ?? p.barcode ?? ""}
                          onChange={(e) =>
                            setBarcodeDrafts((prev) => ({
                              ...prev,
                              [p.id]: e.target.value.toUpperCase().replace(/\s+/g, ""),
                            }))
                          }
                          onBlur={(e) => commitBarcode(p.id, p.sku, e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && commitBarcode(p.id, p.sku, e.currentTarget.value)}
                          placeholder="sem código — bipe ou gere"
                          aria-label={`Código de barras da etiqueta de ${p.name}`}
                          title="Código de barras lido pelo leitor do balcão — bipe, digite ou gere um EAN-13 único"
                          className="w-[150px] rounded border border-zinc-700 bg-black px-1.5 py-1 font-mono text-[10px] font-bold tracking-wider text-white outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-600 focus:border-[#D7FF3E]"
                        />
                        <button
                          onClick={() => commitBarcode(p.id, p.sku, uniqueBarcode(products))}
                          title="Gerar um código EAN-13 único para peça sem etiqueta de fábrica"
                          className="shrink-0 rounded border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-1.5 py-1 text-[10px] font-extrabold text-[#D7FF3E] transition-colors hover:bg-[#D7FF3E]/20"
                        >
                          Gerar
                        </button>
                      </div>
                      <button
                        onClick={() => setPromoOpenId(promoOpenId === p.id ? null : p.id)}
                        className={`mt-1.5 flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold transition-colors ${
                          onPromo
                            ? "bg-red-500/20 text-red-300 hover:bg-red-500/30"
                            : "bg-[#D7FF3E]/10 text-[#D7FF3E] hover:bg-[#D7FF3E]/20"
                        }`}
                      >
                        <BoltIcon className="h-3 w-3" />
                        {onPromo ? "Promo ativa — gerenciar" : "Promocionar esta peça"}
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={priceDrafts[p.id] ?? ""}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({ ...prev, [p.id]: e.target.value.replace(/[^\d,.]/g, "") }))
                        }
                        onBlur={() => commitBasePrice(p.id, p.sku)}
                        onKeyDown={(e) => e.key === "Enter" && commitBasePrice(p.id, p.sku)}
                        placeholder={brl(p.price)}
                        inputMode="decimal"
                        aria-label={`Editar preço base da loja de ${p.name}`}
                        title="Editar o Preço Base da Loja — recalcula os preços de todas as plataformas"
                        className={`w-24 rounded border bg-black px-2 py-1 font-bold text-white outline-none focus:border-[#D7FF3E] ${
                          priceDrafts[p.id] ? "border-[#D7FF3E]" : "border-zinc-700"
                        }`}
                      />
                      {onPromo && (
                        <span className="mt-1 block text-[10px] font-bold text-[#D7FF3E]">
                          promo: {brl(p.promo!.price)}
                        </span>
                      )}
                    </td>
                    {specs.map((s) => (
                      <MirrorCell key={s.id} p={p} spec={s} />
                    ))}
                  </tr>
                  {promoOpenId === p.id && (
                    <tr className="border-t border-zinc-800/80">
                      <td colSpan={colSpan} className="px-3 py-3">
                        <PromoInline product={p} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
        Legenda: <b className="text-emerald-400">Ativo</b> vendendo • <b className="text-amber-300">Em Promoção</b>{" "}
        promo unificada ativa • <b className="text-zinc-300">Pausado</b> abaixo do estoque mínimo de publicação •{" "}
        <b className="text-red-400">Esgotado</b> saiu do ar em todas as plataformas. Ao editar a taxa de um canal,
        os preços daquela plataforma recalculam nos produtos, nesta tabela e no espelho das vitrines na hora.
      </p>
    </section>
  );
}

/** Célula de status de uma plataforma: chip + preço praticado + % lado a lado */
function MirrorCell({ p, spec }: { p: Product; spec: PlatformSpec }) {
  const status = platformStatusOf(p, { isVitrine: spec.isVitrine, minStock: 3 });
  const price = platformPriceOf(p, spec, spec.isVitrine);
  return (
    <td className="whitespace-nowrap px-3 py-2">
      <StatusChip status={status} />
      <span className="mt-0.5 block font-bold text-white">{brl(price)}</span>
      <span className="block text-[10px] text-zinc-500">{spec.feePct}% taxa</span>
    </td>
  );
}

export function StatusChip({ status }: { status: PlatformStatus }) {
  const cls =
    status === "Ativo"
      ? "bg-emerald-500/15 text-emerald-400"
      : status === "Em Promoção"
        ? "bg-amber-400/15 text-amber-300"
        : status === "Pausado"
          ? "bg-zinc-500/15 text-zinc-300"
          : "bg-red-500/15 text-red-300";
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${cls}`}>
      {status}
    </span>
  );
}

/** Aviso reutilizável (sem uso de placeholder) */
export function NoticeWarn({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-[11px] font-bold text-amber-200">
      <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  );
}
