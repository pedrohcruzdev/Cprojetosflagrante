"use client";

import React from "react";
import { useStore } from "@/lib/store";
import { brl, channelMultiplier, channelModeOf, channelPctOf } from "@/lib/format";
import { CATEGORIES, CHANNELS } from "@/lib/data";
import type { CategoryId } from "@/lib/types";

interface MarginPreviewProps {
  /** categoria identificada da peça (define a margem aplicada) */
  category: CategoryId;
  /** preço de compra / custo informado (R$) */
  cost: number;
  /** margem efetiva (override individual ou padrão da categoria) */
  marginPct: number;
  /** preço base já formado: custo × (1 + margem/100) */
  basePrice: number;
}

/**
 * Pré-visualização ao vivo do "custo + margem → Preço Base da Loja" e dos preços
 * de cada plataforma (Shopee, Shein, Mercado Livre e Instagram/WhatsApp) já
 * ajustados pela taxa/modo de cada canal. Usada no bipe de SKU novo e no
 * Cadastro Express.
 */
export function MarginPreview({ category, cost, marginPct, basePrice }: MarginPreviewProps) {
  const { state } = useStore();
  const { settings } = state;
  const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label ?? "Acessórios";

  return (
    <div className="rounded-xl border border-[#D7FF3E]/40 bg-[#D7FF3E]/[0.06] p-3">
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D7FF3E]">
        Preço formado pela margem da categoria {categoryLabel}
      </p>
      <p className="mt-1 text-sm">
        Custo <b>{brl(cost)}</b> + margem <b className="text-[#D7FF3E]">{marginPct}%</b> → Preço Base da
        Loja <b className="text-base font-extrabold text-[#D7FF3E]">{brl(basePrice)}</b>
      </p>
      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {CHANNELS.map((c) => {
          const pct = channelPctOf(settings, c.id);
          const mode = channelModeOf(settings, c.id);
          const canal = Math.round(basePrice * channelMultiplier(pct, mode) * 100) / 100;
          return (
            <div key={c.id} className="rounded-lg border border-zinc-700 bg-black/40 px-2 py-1.5">
              <p className="flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide text-zinc-400">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${c.dot}`} aria-hidden />
                {c.name}
              </p>
              <p className="text-xs font-extrabold text-white">{brl(canal)}</p>
              <p className="text-[9px] text-zinc-500">
                {pct === 0 ? "sem taxa" : `${pct}% ${mode === "compensar" ? "compensar" : "acrescentar"}`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
