"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { HelpCard } from "./HelpCard";
import { TIP_PRECOS } from "@/lib/tips-content";
import { CHANNELS } from "@/lib/data";
import { brl, channelPriceOf, isManualChannelPrice, round2 } from "@/lib/format";
import type { ChannelId, Product } from "@/lib/types";

/** Página "Preços & Margem" — preço padrão + preço por canal (auto/manual) */
export function PricesPage() {
  const { state, dispatch } = useStore();
  const { products, settings } = state;
  const [editing, setEditing] = useState<Set<string>>(new Set());

  const key = (pid: string, ch: ChannelId) => `${pid}:${ch}`;
  const startEdit = (pid: string, ch: ChannelId) =>
    setEditing((prev) => new Set(prev).add(key(pid, ch)));
  const cancelEdit = (pid: string, ch: ChannelId) =>
    setEditing((prev) => {
      const next = new Set(prev);
      next.delete(key(pid, ch));
      return next;
    });

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-[72px]">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            Precificação por canal
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">Preços &amp; Margem</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Defina o preço de cada peça na vitrine/balcão e ajuste por canal para compensar as taxas —
            reflete na hora na vitrine e nas páginas dos canais.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-4">
        <HelpCard {...TIP_PRECOS} />

        {/* Legenda de taxas */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3">
          <span className="text-xs font-bold text-zinc-300">Taxa média por canal:</span>
          {CHANNELS.map((c) => (
            <span
              key={c.id}
              className="flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-[11px] font-bold text-zinc-200"
            >
              <span className={`h-2 w-2 rounded-full ${c.dot}`} aria-hidden />
              {c.name}: {c.feePct === 0 ? "sem taxa (venda direta)" : `${c.feePct}%`}
            </span>
          ))}
          <span className="text-[11px] text-zinc-500">
            Ajuste automático = preço da vitrine + taxa do canal. Preço manual compensa manualmente.
          </span>
        </div>

        {/* Tabela editável */}
        <section className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead>
              <tr className="bg-zinc-800 text-zinc-300">
                <th className="px-3 py-2.5 font-bold">Produto</th>
                <th className="px-3 py-2.5 font-bold">Vitrine / Balcão</th>
                {CHANNELS.map((c) => (
                  <th key={c.id} className="px-3 py-2.5 font-bold">
                    {c.name}
                    <span className="ml-1 font-normal text-zinc-500">
                      ({c.feePct === 0 ? "sem taxa" : `+${c.feePct}%`})
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-zinc-800/80 align-middle">
                  <td className="px-3 py-2">
                    <p className="font-bold text-white">{p.name}</p>
                    <p className="text-[11px] text-zinc-500">
                      <span className="font-mono">{p.sku}</span>
                      {p.promo?.active && (
                        <span className="ml-2 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-red-300">
                          Queima -{settings.promoDiscountPct}% ativa
                        </span>
                      )}
                    </p>
                  </td>
                  <td className="px-3 py-2">
                    <PriceInput
                      value={p.price}
                      onCommit={(v) => dispatch({ type: "PRICE_SET", productId: p.id, price: v })}
                    />
                  </td>
                  {CHANNELS.map((c) => (
                    <td key={c.id} className="px-3 py-2">
                      <ChannelPriceCell
                        product={p}
                        channel={c.id}
                        feePct={c.feePct}
                        editing={editing.has(key(p.id, c.id))}
                        onStartEdit={() => startEdit(p.id, c.id)}
                        onCancel={() => cancelEdit(p.id, c.id)}
                        onCommit={(v) =>
                          dispatch({ type: "CHANNEL_PRICE_SET", productId: p.id, channel: c.id, value: v })
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <p className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-xs leading-relaxed text-zinc-400">
          <b className="text-zinc-200">Como funciona:</b> o preço da Vitrine/Balcão é o preço padrão da peça
          (aplicado também ao Instagram/WhatsApp quando não há preço manual). Os canais de marketplace somam a
          taxa média de comissão automaticamente para proteger a margem. Digite um preço manual para sobrescrever
          o cálculo e use o botão de voltar ao automático quando quiser. Toda alteração sobe imediatamente para a
          vitrine e para as páginas Shopee, Shein, Mercado Livre e Instagram/WhatsApp.
        </p>
      </main>
    </div>
  );
}

/** Input de preço (aceita vírgula) que confirma ao sair do campo ou pressionar Enter */
function PriceInput({ value, onCommit }: { value: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? String(value).replace(".", ",");
  return (
    <input
      value={display}
      inputMode="decimal"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null) {
          const parsed = Number(draft.replace(/\./g, "").replace(",", "."));
          if (Number.isFinite(parsed) && parsed > 0) onCommit(round2(parsed));
          setDraft(null);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className="w-24 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs font-bold text-white outline-none focus:border-[#D7FF3E]"
      aria-label="Preço padrão"
    />
  );
}

interface ChannelPriceCellProps {
  product: Product;
  channel: ChannelId;
  feePct: number;
  editing: boolean;
  onStartEdit: () => void;
  onCancel: () => void;
  onCommit: (v: number | null) => void;
}

function ChannelPriceCell({ product, channel, feePct, editing, onStartEdit, onCancel, onCommit }: ChannelPriceCellProps) {
  const auto = channelPriceOf(product, channel, feePct);
  const manual = isManualChannelPrice(product, channel);
  const manualValue = product.channelPrices?.[channel];

  if (editing) {
    return (
      <div className="flex items-center gap-1.5">
        <input
          autoFocus
          defaultValue={manualValue != null ? String(manualValue).replace(".", ",") : ""}
          placeholder={String(auto).replace(".", ",")}
          inputMode="decimal"
          onBlur={(e) => {
            const raw = e.target.value.trim();
            if (raw === "") onCommit(null);
            else {
              const parsed = Number(raw.replace(/\./g, "").replace(",", "."));
              onCommit(Number.isFinite(parsed) && parsed > 0 ? round2(parsed) : null);
            }
            onCancel();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") onCancel();
          }}
          className="w-24 rounded-lg border border-[#D7FF3E]/60 bg-zinc-900 px-2 py-1.5 text-xs font-bold text-white outline-none"
          aria-label="Preço manual do canal"
        />
        <button
          onClick={onCancel}
          className="text-[10px] font-bold text-zinc-400 hover:text-white"
          title="Cancelar edição"
        >
          esc
        </button>
      </div>
    );
  }

  if (manual) {
    return (
      <div className="flex items-center gap-1.5">
        <span className="rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-2 py-1 text-xs font-extrabold text-[#D7FF3E]">
          {brl(manualValue ?? 0)}
        </span>
        <span className="rounded-full bg-zinc-700 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-zinc-300">
          manual
        </span>
        <button
          onClick={() => onCommit(null)}
          title="Voltar ao ajuste automático"
          className="rounded-md border border-zinc-600 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-red-400/60 hover:text-red-300"
        >
          ×
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs font-bold text-zinc-200">{brl(auto)}</span>
      <span className="rounded-full bg-zinc-700 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-zinc-300">
        auto
      </span>
      <button
        onClick={onStartEdit}
        title="Definir preço manual para este canal"
        className="rounded-md border border-zinc-600 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
      >
        editar
      </button>
    </div>
  );
}
