"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { autoMap, downloadCsv, parseDelimited, sampleCsv, FIELD_LABELS } from "@/lib/csv";
import type { TargetField } from "@/lib/csv";
import { parsePrice, parseQty, normalizeSize, normalizeCategory, brl } from "@/lib/format";
import type { ImportRow, ImportSummary, Product } from "@/lib/types";
import { UploadIcon, SheetIcon, DownloadIcon, CheckIcon } from "./icons";

type Mapping = Record<TargetField, number | null>;

interface Parsed {
  headers: string[];
  data: string[][];
  fileName: string;
}

function computeSummary(products: Product[], rows: ImportRow[], zeroMissing: boolean): ImportSummary {
  const bySku = new Map<string, ImportRow[]>();
  rows.forEach((r) => {
    const key = r.sku.trim().toUpperCase();
    if (!key) return;
    const list = bySku.get(key) ?? [];
    list.push(r);
    bySku.set(key, list);
  });
  let novos = 0;
  let atualizados = 0;
  let zerados = 0;
  const existing = new Map(products.map((p) => [p.sku.trim().toUpperCase(), p]));

  bySku.forEach((list, key) => {
    const p = existing.get(key);
    if (!p) {
      novos++;
      return;
    }
    list.forEach((r) => {
      if ((p.stock[r.size] ?? 0) !== r.qty) atualizados++;
    });
    if (zeroMissing) {
      Object.keys(p.stock).forEach((k) => {
        const inFile = list.some((r) => r.size === k);
        if (!inFile && (p.stock[k] ?? 0) > 0) zerados++;
      });
    }
  });

  if (zeroMissing) {
    products.forEach((p) => {
      const key = p.sku.trim().toUpperCase();
      if (!bySku.has(key) && Object.values(p.stock).some((v) => v > 0)) zerados++;
    });
  }
  return { novos, atualizados, zerados };
}

export function MethodB() {
  const { state, dispatch } = useStore();
  const { products } = state;
  const { push } = useToast();

  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [mapping, setMapping] = useState<Mapping>({ sku: null, nome: null, categoria: null, tamanho: null, preco: null, qtd: null });
  const [zeroMissing, setZeroMissing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportSummary | null>(null);

  const rowsFromFile = useMemo(() => {
    if (!parsed) return [];
    const m = mapping;
    return parsed.data
      .map((r) => {
        const sku = m.sku !== null ? String(r[m.sku] ?? "").trim() : "";
        const name = m.nome !== null ? String(r[m.nome] ?? "").trim() : "";
        const cat = m.categoria !== null ? String(r[m.categoria] ?? "") : "";
        const sizeRaw = m.tamanho !== null ? String(r[m.tamanho] ?? "") : "";
        const priceRaw = m.preco !== null ? String(r[m.preco] ?? "") : "";
        const qtyRaw = m.qtd !== null ? String(r[m.qtd] ?? "") : "";
        return {
          sku,
          name,
          category: normalizeCategory(cat),
          price: parsePrice(priceRaw),
          size: normalizeSize(sizeRaw),
          qty: parseQty(qtyRaw),
        } satisfies ImportRow;
      })
      .filter((r) => r.sku !== "");
  }, [parsed, mapping]);

  const handleFile = async (file: File) => {
    setLoading(true);
    setResult(null);
    try {
      let rows: string[][];
      if (/\.(xlsx|xls)$/i.test(file.name)) {
        const XLSX = await import("xlsx");
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        rows = (XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" }) as unknown[][]).map(
          (r) => r.map((c) => (c === undefined || c === null ? "" : String(c))),
        );
      } else {
        rows = parseDelimited(await file.text());
      }
      if (rows.length < 2) {
        push("A planilha precisa ter uma linha de cabeçalho e ao menos uma linha de produto.", "error");
        setLoading(false);
        return;
      }
      const [headers, ...data] = rows;
      setParsed({ headers, data, fileName: file.name });
      setMapping(autoMap(headers));
      push(`Planilha lida: ${data.length} linha(s), ${headers.length} coluna(s). Mapeamento automático aplicado.`);
    } catch {
      push("Não foi possível ler o arquivo. Teste com um CSV separado por vírgula ou ponto e vírgula.", "error");
    }
    setLoading(false);
  };

  const apply = () => {
    if (!parsed || rowsFromFile.length === 0) return;
    if (mapping.sku === null || mapping.qtd === null) {
      push("Confirme o mapeamento das colunas Código/SKU e Quantidade antes de aplicar.", "error");
      return;
    }
    const summary = computeSummary(products, rowsFromFile, zeroMissing);
    dispatch({ type: "IMPORT", rows: rowsFromFile, zeroMissing, summary });
    setResult(summary);
    push(
      `Importação aplicada: ${summary.novos} novo(s) • ${summary.atualizados} atualizado(s) • ${summary.zerados} zerado(s) — vitrine atualizada`,
    );
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
      <header className="mb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D7FF3E] text-base font-black text-black">
            B
          </span>
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">
              Importação Universal de Planilha do Sistema (CSV / Excel)
            </h3>
            <p className="text-xs text-zinc-400">
              Aceita qualquer exportação de caixa/estoque. O sistema detecta as colunas automaticamente,
              atualiza o que existe, adiciona o que é novo e zera o que saiu.
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-600 bg-zinc-800/60 px-5 py-3.5 text-sm font-bold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-white">
          <UploadIcon className="h-4 w-4 text-[#D7FF3E]" />
          {loading ? "Lendo arquivo..." : "Selecionar planilha (.csv, .xlsx, .xls)"}
          <input
            type="file"
            accept=".csv,.txt,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </label>
        <button
          onClick={() => downloadCsv("modelo-importacao-flagrante.csv", sampleCsv())}
          className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 py-3.5 text-xs font-bold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white"
        >
          <DownloadIcon className="h-4 w-4" />
          Baixar modelo .csv
        </button>
        {parsed && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <CheckIcon className="h-4 w-4" />
            {parsed.fileName} — {parsed.data.length} linha(s)
          </span>
        )}
      </div>

      {parsed && (
        <div className="mt-4 space-y-4">
          {/* Mapeamento */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D7FF3E]">
              <SheetIcon className="h-4 w-4" />
              Mapeamento automático de colunas
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(FIELD_LABELS) as TargetField[]).map((field) => (
                <label key={field} className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-zinc-400">
                    {FIELD_LABELS[field]}
                  </span>
                  <select
                    value={mapping[field] ?? ""}
                    onChange={(e) =>
                      setMapping((prev) => ({
                        ...prev,
                        [field]: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-white outline-none focus:border-[#D7FF3E]"
                  >
                    <option value="">— não usar —</option>
                    {parsed.headers.map((h, i) => (
                      <option key={i} value={i}>
                        Coluna {i + 1}: {h || "(sem título)"}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>

          {/* Prévia */}
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
              Prévia das primeiras linhas mapeadas
            </p>
            <div className="overflow-x-auto rounded-xl border border-zinc-700">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead>
                  <tr className="bg-zinc-800 text-zinc-300">
                    <th className="px-3 py-2 font-bold">SKU</th>
                    <th className="px-3 py-2 font-bold">Nome</th>
                    <th className="px-3 py-2 font-bold">Categoria</th>
                    <th className="px-3 py-2 font-bold">Tamanho</th>
                    <th className="px-3 py-2 font-bold">Preço</th>
                    <th className="px-3 py-2 font-bold">Qtd</th>
                  </tr>
                </thead>
                <tbody>
                  {rowsFromFile.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-t border-zinc-800 text-zinc-200">
                      <td className="px-3 py-2 font-mono">{r.sku || "—"}</td>
                      <td className="max-w-[180px] truncate px-3 py-2">{r.name || "—"}</td>
                      <td className="px-3 py-2">{r.category}</td>
                      <td className="px-3 py-2">{r.size}</td>
                      <td className="px-3 py-2">{r.price > 0 ? brl(r.price) : "—"}</td>
                      <td className="px-3 py-2">{r.qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Opções e aplicar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-300">
              <input
                type="checkbox"
                checked={zeroMissing}
                onChange={(e) => setZeroMissing(e.target.checked)}
                className="h-4 w-4 accent-[#D7FF3E]"
              />
              Zerar estoque dos itens que não estão na planilha (baixa automática do que saiu)
            </label>
            <button
              onClick={apply}
              disabled={rowsFromFile.length === 0}
              className="rounded-xl bg-[#D7FF3E] px-5 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Aplicar Importação na Vitrine
            </button>
          </div>

          {result && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
              Importação concluída: {result.novos} produto(s) novo(s) • {result.atualizados} variante(s) atualizada(s) •{" "}
              {result.zerados} zerada(s). O registro entrou no Log de Sincronização.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
