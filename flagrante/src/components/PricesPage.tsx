"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import { TIP_MARGEM_CATEGORIA, TIP_TAXAS_PLATAFORMA } from "@/lib/tips-content";
import { CATEGORIES, CHANNELS } from "@/lib/data";
import {
  brl,
  categoryMarginOf,
  channelModeOf,
  channelNetOf,
  channelPctOf,
  channelPriceOf,
  isManualChannelPrice,
  marginOfPrice,
  nextCharm90,
  promoDiscountPctOf,
  round2,
} from "@/lib/format";
import type { CategoryId, ChannelId, ChannelMode, Product } from "@/lib/types";
import { PercentIcon, BoltIcon } from "./icons";

const MODE_LABEL: Record<ChannelMode, string> = {
  acrescentar: "Acrescentar % sobre o preço da loja",
  compensar: "Compensar taxa para manter o valor líquido da loja",
};

const MODE_SHORT: Record<ChannelMode, string> = {
  acrescentar: "acrescentar",
  compensar: "compensar",
};

/**
 * Página "Taxas & Preços por Plataforma" — margem de lucro por tipo de peça
 * (com ajuste individual por produto), taxas por plataforma e tabela
 * comparativa gerada a partir do Preço Base da Loja.
 */
export function PricesPage({ onHome }: { onHome?: () => void }) {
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

  const setCategoryMargin = (cat: CategoryId, pct: number) =>
    dispatch({
      type: "SETTINGS_SET",
      settings: {
        categoryMarginPct: { ...settings.categoryMarginPct, [cat]: Math.max(0, Math.min(1000, pct)) },
      },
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
          {onHome && (
            <div className="mb-2 flex justify-end">
              <BackHome onClick={onHome} />
            </div>
          )}
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            <PercentIcon className="h-3.5 w-3.5" />
            Margem por tipo de peça • A partir do Preço Base da Loja
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Taxas &amp; Preços por Plataforma
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Defina a margem de lucro de cada tipo de peça uma única vez, lance o preço de compra e o sistema
            forma o Preço Base da Loja e o preço de cada plataforma sozinho — com ajuste individual por produto.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-4">
        {/* 1) Margem Padrão por Tipo de Peça */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <BoltIcon className="h-4 w-4 text-[#D7FF3E]" />
            Margem Padrão por Tipo de Peça
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Configure a porcentagem de lucro de cada categoria uma única vez. Ao bipar ou digitar o SKU e
            informar o preço de compra, a margem do tipo da peça forma o Preço Base da Loja — e os preços de
            cada plataforma saem calculados na hora.
          </p>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((c) => (
              <div key={c.id} className="rounded-xl border border-zinc-800 bg-black/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">{c.label}</span>
                  <div className="flex items-center gap-1">
                    <MarginInput
                      value={categoryMarginOf(settings, c.id)}
                      onCommit={(v) => {
                        if (v != null) setCategoryMargin(c.id, v);
                      }}
                      label={`Margem padrão da categoria ${c.label}`}
                    />
                    <span className="text-xs font-extrabold text-[#D7FF3E]">%</span>
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-500">
                  Ex.: custo R$ 25,00 → loja{" "}
                  <b className="text-zinc-300">{brl(round2(25 * (1 + categoryMarginOf(settings, c.id) / 100)))}</b>
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
            A % vale para as próximas peças lançadas pelo bipe ou pelo Cadastro Express. Para reaplicar numa
            peça já lançada, confirme o custo dela na tabela abaixo — ou use a margem individual da coluna
            Margem para um valor diferente só naquela peça.
          </p>
        </section>

        {/* Bloco explicativo logo abaixo da função */}
        <HelpCard {...TIP_MARGEM_CATEGORIA} />

        {/* 2) Taxa e modo de cálculo por plataforma */}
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

        {/* 3) Tabela comparativa por produto */}
        <section className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full min-w-[1080px] text-left text-xs">
            <thead>
              <tr className="bg-zinc-800 text-zinc-300">
                <th className="px-3 py-2.5 font-bold">Produto</th>
                <th className="px-3 py-2.5 font-bold">
                  Custo
                  <span className="ml-1 font-normal text-zinc-500">(compra)</span>
                </th>
                <th className="px-3 py-2.5 font-bold">
                  Margem
                  <span className="ml-1 font-normal text-zinc-500">(lucro)</span>
                </th>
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
                      {" • "}
                      {CATEGORIES.find((c) => c.id === p.category)?.label ?? "Acessórios"}
                      {p.promo?.active && (
                        <span className="ml-2 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-red-300">
                          Promo −{promoDiscountPctOf(p)}% ativa
                        </span>
                      )}
                    </p>
                  </td>
                  <td className="px-3 py-2">
                    <CostInput
                      value={p.cost}
                      onCommit={(v) => dispatch({ type: "COST_SET", productId: p.id, cost: v })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <MarginCell product={p} categoryMargin={categoryMarginOf(settings, p.category)} />
                  </td>
                  <td className="px-3 py-2">
                    <BasePriceCell product={p} />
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
          <b className="text-zinc-200">Como funciona:</b> lance o <b>custo</b> da peça — o sistema aplica a{" "}
          <b>margem do tipo dela</b> (Camisetas, Tênis, Conjuntos, Bonés/Acessórios) e forma o Preço Base da
          Loja; os preços de Shopee, Shein, Mercado Livre e Instagram/WhatsApp saem na hora com a taxa de cada
          canal. Para uma peça com margem diferente, digite a % na coluna Margem (vale só para aquele produto) e
          use <b>⇢,90</b> para arredondar. No modo <b>Acrescentar</b>, o canal soma a % configurada sobre o
          preço da loja; no modo <b>Compensar</b>, o preço sobe o necessário para o líquido ficar igual ao da
          loja. Toda alteração sobe imediatamente para a vitrine e para as páginas dos canais.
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

/** Input de % (aceita vírgula) que confirma ao sair do campo ou pressionar Enter */
function MarginInput({
  value,
  onCommit,
  label,
  placeholder,
}: {
  value?: number;
  onCommit: (v: number | null) => void;
  label: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value != null ? String(value).replace(".", ",") : "");
  return (
    <input
      value={display}
      placeholder={placeholder ?? ""}
      inputMode="decimal"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null) {
          const raw = draft.trim();
          if (raw === "") {
            if (value != null) onCommit(null);
          } else {
            const parsed = Number(raw.replace(/\./g, "").replace(",", "."));
            if (Number.isFinite(parsed) && parsed >= 0) onCommit(parsed);
          }
          setDraft(null);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className="w-16 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-right text-xs font-bold text-white outline-none focus:border-[#D7FF3E]"
      aria-label={label}
    />
  );
}

/** Input de custo (aceita vírgula) que confirma ao sair do campo ou pressionar Enter */
function CostInput({ value, onCommit }: { value?: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value != null ? String(value).replace(".", ",") : "");
  return (
    <input
      value={display}
      placeholder="—"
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
      className="w-20 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs font-bold text-white outline-none focus:border-[#D7FF3E]"
      aria-label="Preço de compra / custo"
    />
  );
}

/** Célula de margem: padrão da categoria como base, com override individual por produto */
function MarginCell({ product, categoryMargin }: { product: Product; categoryMargin: number }) {
  const { dispatch } = useStore();
  const override = typeof product.marginPct === "number" && product.marginPct >= 0;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <MarginInput
          key={override ? `ov-${product.marginPct}` : "cat"}
          value={override ? product.marginPct : undefined}
          placeholder={String(categoryMargin).replace(".", ",")}
          label={`Margem de lucro de ${product.name}`}
          onCommit={(v) =>
            dispatch({ type: "MARGIN_OVERRIDE_SET", productId: product.id, pct: v })
          }
        />
        <span className="text-xs font-extrabold text-[#D7FF3E]">%</span>
      </div>
      <p className="flex items-center gap-1 text-[10px] text-zinc-500">
        <span className="rounded-full bg-zinc-700 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-zinc-300">
          {override ? "produto" : "categoria"}
        </span>
        {override ? (
          <button
            onClick={() => dispatch({ type: "MARGIN_OVERRIDE_SET", productId: product.id, pct: null })}
            title="Voltar a usar a margem padrão da categoria"
            className="font-bold text-zinc-400 hover:text-red-300"
          >
            voltar à categoria
          </button>
        ) : (
          <span>padrão do tipo de peça</span>
        )}
      </p>
    </div>
  );
}

/** Célula do Preço Base da Loja: input manual + arredondar + margem real embutida */
function BasePriceCell({ product }: { product: Product }) {
  const { dispatch } = useStore();
  const realMargin = marginOfPrice(product.price, product.cost ?? 0);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <PriceInput
          value={product.price}
          onCommit={(v) => dispatch({ type: "PRICE_SET", productId: product.id, price: v })}
        />
        <button
          onClick={() =>
            dispatch({ type: "PRICE_SET", productId: product.id, price: nextCharm90(product.price) })
          }
          title="Arredondar o preço final para cima até terminar em ,90"
          className="rounded-md border border-zinc-600 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
        >
          ⇢,90
        </button>
      </div>
      {realMargin != null && (
        <p className="text-[10px] text-zinc-500">
          margem real: <b className="text-zinc-300">{realMargin}%</b>
        </p>
      )}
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
