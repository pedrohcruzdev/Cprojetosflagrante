"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { HelpCard } from "./HelpCard";
import { TIP_TAXAS_PLATAFORMA } from "@/lib/tips-content";
import { CHANNELS } from "@/lib/data";
import {
  brl,
  channelModeOf,
  channelNetOf,
  channelPctOf,
  channelPriceOf,
  isManualChannelPrice,
  nextCharm90,
  promoDiscountPctOf,
  round2,
} from "@/lib/format";
import type { ChannelId, ChannelMode, Product } from "@/lib/types";
import { PercentIcon } from "./icons";

const MODE_LABEL: Record<ChannelMode, string> = {
  acrescentar: "Acrescentar % sobre o preço da loja",
  compensar: "Compensar taxa para manter o valor líquido da loja",
};

const MODE_SHORT: Record<ChannelMode, string> = {
  acrescentar: "acrescentar",
  compensar: "compensar",
};

/**
 * Página "Taxas & Preços por Plataforma" — o lojista define o Preço Base da Loja
 * uma única vez, configura % e modo de cálculo de cada canal e confere a tabela
 * comparativa com ajuste manual pontual (arredondar).
 */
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

  const setPct = (ch: ChannelId, pct: number) =>
    dispatch({
      type: "SETTINGS_SET",
      settings: { channelPct: { ...settings.channelPct, [ch]: Math.max(0, Math.min(90, pct)) } },
    });

  const setMode = (ch: ChannelId, mode: ChannelMode) =>
    dispatch({
      type: "SETTINGS_SET",
      settings: { channelMode: { ...settings.channelMode, [ch]: mode } },
    });

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-[72px]">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            <PercentIcon className="h-3.5 w-3.5" />
            A partir do Preço Base da Loja
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Taxas &amp; Preços por Plataforma
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Defina o Preço Base da Loja de cada produto uma única vez, configure o % de cada plataforma e
            escolha como o preço do canal é calculado — a tabela comparativa mostra tudo lado a lado.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-4">
        {/* 1) Preço Base da Loja + taxas por plataforma */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <PercentIcon className="h-4 w-4 text-[#D7FF3E]" />
            Taxa e Modo de Cálculo por Plataforma
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            O preço de cada canal nasce do Preço Base da Loja. Escolha se a % é{" "}
            <b className="text-zinc-200">acrescentada</b> sobre o preço da loja ou se o preço do canal{" "}
            <b className="text-zinc-200">compensa a taxa</b> para o líquido ficar igual ao da loja.
          </p>

          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {CHANNELS.map((c) => {
              const pct = channelPctOf(settings, c.id);
              const mode = channelModeOf(settings, c.id);
              return (
                <div key={c.id} className="rounded-xl border border-zinc-800 bg-black/40 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-extrabold text-white">
                      <span className={`h-2 w-2 rounded-full ${c.dot}`} aria-hidden />
                      {c.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        defaultValue={String(pct).replace(".", ",")}
                        key={`${c.id}-${pct}`}
                        inputMode="decimal"
                        onBlur={(e) => {
                          const parsed = Number(e.target.value.replace(/\./g, "").replace(",", "."));
                          if (Number.isFinite(parsed) && parsed >= 0) setPct(c.id, parsed);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        }}
                        className="w-14 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-right text-xs font-bold text-white outline-none focus:border-[#D7FF3E]"
                        aria-label={`Porcentagem da plataforma ${c.name}`}
                      />
                      <span className="text-xs font-extrabold text-[#D7FF3E]">%</span>
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-1 gap-1">
                    <ModeButton
                      active={mode === "acrescentar"}
                      onClick={() => setMode(c.id, "acrescentar")}
                      label={MODE_LABEL.acrescentar}
                      hint="preço da loja + % configurado"
                    />
                    <ModeButton
                      active={mode === "compensar"}
                      onClick={() => setMode(c.id, "compensar")}
                      label={MODE_LABEL.compensar}
                      hint="absorve a taxa sem perder margem"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bloco explicativo logo abaixo da função */}
        <HelpCard {...TIP_TAXAS_PLATAFORMA} />

        {/* 2) Tabela comparativa por produto */}
        <section className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead>
              <tr className="bg-zinc-800 text-zinc-300">
                <th className="px-3 py-2.5 font-bold">Produto</th>
                <th className="px-3 py-2.5 font-bold">Preço Base da Loja</th>
                {CHANNELS.map((c) => {
                  const pct = channelPctOf(settings, c.id);
                  const mode = channelModeOf(settings, c.id);
                  return (
                    <th key={c.id} className="px-3 py-2.5 font-bold">
                      {c.name}
                      <span className="ml-1 font-normal text-zinc-500">
                        ({pct === 0 ? "sem taxa" : `${pct}%`} • {MODE_SHORT[mode]})
                      </span>
                    </th>
                  );
                })}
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
                          Promo −{promoDiscountPctOf(p)}% ativa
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
                        pct={channelPctOf(settings, c.id)}
                        mode={channelModeOf(settings, c.id)}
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
          <b className="text-zinc-200">Como funciona:</b> no modo <b>Acrescentar</b>, o canal soma a %
          configurada sobre o Preço Base da Loja (a taxa incide sobre o preço da loja). No modo{" "}
          <b>Compensar</b>, o preço do canal sobe o necessário para absorver a taxa cobrada sobre o valor
          final — o líquido que cai na conta fica igual ao da loja. Use <b>⇢,90</b> para arredondar o preço
          calculado para um valor de prateleira ou digite um preço manual; a revisão vale para a vitrine e
          para as páginas Shopee, Shein, Mercado Livre e Instagram/WhatsApp na hora.
        </p>
      </main>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  hint: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition-colors ${
        active
          ? "border-[#D7FF3E]/60 bg-[#D7FF3E]/10 text-[#D7FF3E]"
          : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
      }`}
    >
      {label}
      <span className="block text-[10px] font-normal text-zinc-500">{hint}</span>
    </button>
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
      aria-label="Preço base da loja"
    />
  );
}

interface ChannelPriceCellProps {
  product: Product;
  channel: ChannelId;
  pct: number;
  mode: ChannelMode;
  editing: boolean;
  onStartEdit: () => void;
  onCancel: () => void;
  onCommit: (v: number | null) => void;
}

function ChannelPriceCell({
  product,
  channel,
  pct,
  mode,
  editing,
  onStartEdit,
  onCancel,
  onCommit,
}: ChannelPriceCellProps) {
  const price = channelPriceOf(product, channel, pct, mode);
  const manual = isManualChannelPrice(product, channel);
  const manualValue = product.channelPrices?.[channel];
  const net = channelNetOf(price, product.price, pct, mode);

  if (editing) {
    return (
      <div className="flex items-center gap-1.5">
        <input
          autoFocus
          defaultValue={manualValue != null ? String(manualValue).replace(".", ",") : ""}
          placeholder={String(price).replace(".", ",")}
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

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <span
          className={`rounded-lg px-2 py-1 text-xs font-extrabold ${
            manual ? "border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 text-[#D7FF3E]" : "text-zinc-200"
          }`}
        >
          {brl(price)}
        </span>
        <span className="rounded-full bg-zinc-700 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-zinc-300">
          {manual ? "manual" : "auto"}
        </span>
      </div>
      <p className="text-[10px] text-zinc-500">líquido ≈ {brl(net)}</p>
      <div className="flex items-center gap-1">
        {manual ? (
          <button
            onClick={() => onCommit(null)}
            title="Voltar ao ajuste automático"
            className="rounded-md border border-zinc-600 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-red-400/60 hover:text-red-300"
          >
            voltar ao auto
          </button>
        ) : (
          <button
            onClick={onStartEdit}
            title="Definir preço manual para este canal"
            className="rounded-md border border-zinc-600 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
          >
            editar
          </button>
        )}
        <button
          onClick={() => onCommit(nextCharm90(price))}
          title="Arredondar para cima até terminar em ,90"
          className="rounded-md border border-zinc-600 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
        >
          ⇢,90
        </button>
      </div>
    </div>
  );
}
