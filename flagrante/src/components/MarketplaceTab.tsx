"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { brl } from "@/lib/format";
import { downloadCsv, exportFilename, shopeeCsv, sheinCsv } from "@/lib/csv";
import type { ExportVariant } from "@/lib/csv";
import { categoryLabel } from "@/lib/data";
import type { SyncOrigin } from "@/lib/types";
import { DownloadIcon, ClockIcon, TrashIcon, CartIcon, PackageXIcon } from "./icons";

const ORIGIN_STYLES: Record<SyncOrigin, string> = {
  API: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  Planilha: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  Balcão: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  Marketplace: "border-orange-400/40 bg-orange-400/10 text-orange-300",
  Sistema: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
};

export function MarketplaceTab() {
  const { state, dispatch } = useStore();
  const { products, settings, log } = state;
  const { push } = useToast();

  const [minStock, setMinStock] = useState(settings.marketplaceMinStock);

  const variants = useMemo(() => {
    return products.flatMap((p) =>
      Object.entries(p.stock).map(([size, qty]) => ({
        sku: p.sku,
        name: p.name,
        category: categoryLabel(p.category),
        size,
        price: p.price,
        qty,
      })),
    );
  }, [products]);

  const eligible = useMemo(() => variants.filter((v) => v.qty >= minStock), [variants, minStock]);
  const paused = useMemo(() => variants.filter((v) => v.qty < minStock), [variants, minStock]);

  const setMin = (n: number) => {
    const v = Math.max(1, Math.min(50, n || 1));
    setMinStock(v);
    dispatch({ type: "SETTINGS_SET", settings: { marketplaceMinStock: v } });
  };

  const exportMarketplace = (platform: "shopee" | "shein") => {
    const exp: ExportVariant[] = eligible.map((v) => ({ ...v }));
    const csv = platform === "shopee" ? shopeeCsv(exp) : sheinCsv(exp);
    downloadCsv(exportFilename(platform), csv);
    dispatch({
      type: "LOG_ADD",
      entry: {
        origin: "Marketplace",
        updated: exp.length,
        paused: paused.length,
        detail: `Arquivo em lote ${platform === "shopee" ? "Shopee" : "Shein"} gerado: ${exp.length} variante(s) para publicar, ${paused.length} pausada(s) (abaixo do mínimo de ${minStock} un.)`,
      },
    });
    push(
      `Arquivo ${platform === "shopee" ? "Shopee" : "Shein"} gerado com ${exp.length} variante(s) — pronto para subir no portal`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Publicação em lote */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
        <header className="mb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-black">
              <CartIcon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">
                Publicação em Lote — Shopee &amp; Shein
              </h3>
              <p className="text-xs text-zinc-400">
                Exporte somente peças com grade de verdade: evite publicar peça única de balcão no marketplace.
              </p>
            </div>
          </div>
        </header>

        {/* Filtro de estoque mínimo */}
        <div className="rounded-xl border border-zinc-700 bg-zinc-800/40 p-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-zinc-300">
                Publicar somente variantes com estoque a partir de
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setMin(minStock - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                >
                  −
                </button>
                <span className="w-10 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 py-1 text-center text-sm font-extrabold text-[#D7FF3E]">
                  {minStock}
                </span>
                <button
                  onClick={() => setMin(minStock + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                >
                  +
                </button>
              </div>
              <span className="text-xs font-bold text-zinc-300">unidade(s)</span>
            </div>
            <div className="flex gap-2 text-[11px] font-bold">
              <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1 text-emerald-300">
                {eligible.length} prontas para publicar
              </span>
              <span className="flex items-center gap-1 rounded-full border border-zinc-600 bg-zinc-800 px-2.5 py-1 text-zinc-400">
                <PackageXIcon className="h-3.5 w-3.5" />
                {paused.length} pausadas
              </span>
            </div>
          </div>
        </div>

        {/* Lista de variantes */}
        <div className="mt-3 max-h-[260px] overflow-y-auto rounded-xl border border-zinc-800">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="sticky top-0 bg-zinc-800 text-zinc-300">
              <tr>
                <th className="px-3 py-2 font-bold">Produto</th>
                <th className="px-3 py-2 font-bold">Tam.</th>
                <th className="px-3 py-2 font-bold">Estoque</th>
                <th className="px-3 py-2 font-bold">Preço</th>
                <th className="px-3 py-2 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v, i) => {
                const ok = v.qty >= minStock;
                return (
                  <tr key={`${v.sku}-${v.size}-${i}`} className="border-t border-zinc-800/80 text-zinc-200">
                    <td className="max-w-[240px] truncate px-3 py-2">{v.name}</td>
                    <td className="px-3 py-2 font-bold">{v.size}</td>
                    <td className="px-3 py-2">{v.qty} un.</td>
                    <td className="px-3 py-2">{brl(v.price)}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          ok ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-700/60 text-zinc-400"
                        }`}
                      >
                        {ok ? "APTO" : "PAUSADO"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Botões de exportação */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            onClick={() => exportMarketplace("shopee")}
            disabled={eligible.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#EE4D2D] px-5 py-3.5 text-sm font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <DownloadIcon className="h-4 w-4" />
            Gerar Arquivo em Lote Shopee (.CSV)
          </button>
          <button
            onClick={() => exportMarketplace("shein")}
            disabled={eligible.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-black transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <DownloadIcon className="h-4 w-4" />
            Gerar Arquivo em Lote Shein (.CSV)
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-zinc-500">
          Os arquivos saem com colunas no modelo de upload em lote de cada portal, separados por ponto e vírgula e com acentuação correta para o Excel.
        </p>
      </section>

      {/* Log de sincronização */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <ClockIcon className="h-4 w-4 text-[#D7FF3E]" />
            Log de Sincronização
          </h3>
          {log.length > 0 && (
            <button
              onClick={() => dispatch({ type: "LOG_CLEAR" })}
              className="flex items-center gap-1.5 rounded-lg border border-zinc-700 px-2.5 py-1 text-[11px] font-bold text-zinc-400 transition-colors hover:border-red-400/60 hover:text-red-300"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Limpar
            </button>
          )}
        </div>

        {log.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-700 py-8 text-center text-sm text-zinc-500">
            Nenhuma sincronização ainda. Eventos de API, planilha, balcão e marketplace aparecem aqui.
          </p>
        ) : (
          <ul className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
            {log.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3"
              >
                <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                  {new Date(entry.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </span>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${ORIGIN_STYLES[entry.origin]}`}
                >
                  {entry.origin}
                </span>
                <span className="min-w-0 flex-1 text-xs text-zinc-300">{entry.detail}</span>
                <span className="shrink-0 text-[11px] font-bold text-emerald-400">
                  {entry.updated > 0 && `+${entry.updated} atualizado(s)`}
                  {entry.updated > 0 && entry.paused > 0 && " • "}
                  {entry.paused > 0 && `${entry.paused} pausado(s)`}
                  {entry.updated === 0 && entry.paused === 0 && "sem alterações"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
