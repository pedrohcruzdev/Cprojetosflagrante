"use client";

import React from "react";
import { useStore } from "@/lib/store";
import { ClockIcon, TrashIcon } from "./icons";

const ORIGIN_STYLES: Record<string, string> = {
  API: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  Planilha: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  Balcão: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  Bipe: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
  Marketplace: "border-orange-400/40 bg-orange-400/10 text-orange-300",
  Sistema: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
  Shopee: "border-[#EE4D2D]/40 bg-[#EE4D2D]/10 text-[#ffa07a]",
  Shein: "border-white/40 bg-white/10 text-white",
  "Mercado Livre": "border-[#FFE600]/40 bg-[#FFE600]/10 text-[#FFE600]",
  Instagram: "border-[#E1306C]/40 bg-[#E1306C]/10 text-[#ff8ab5]",
  WhatsApp: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
};

/** Log técnico de sincronização (API, planilha, balcão, canais e sistema) */
export function SyncLog() {
  const { state, dispatch } = useStore();
  const { log } = state;

  return (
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
          Nenhuma sincronização ainda. Eventos de API, planilha, balcão e marketplaces aparecem aqui.
        </p>
      ) : (
        <ul className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
          {log.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3"
            >
              <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                {new Date(entry.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "America/Sao_Paulo" })}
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
  );
}
