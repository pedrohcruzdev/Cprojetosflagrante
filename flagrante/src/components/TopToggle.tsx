"use client";

import { StoreIcon, DashboardIcon, LightbulbIcon } from "./icons";
import { useTips } from "@/lib/tips";

export type ViewMode = "vitrine" | "painel";

interface TopToggleProps {
  view: ViewMode;
  onChange: (v: ViewMode) => void;
}

/**
 * Botão fixo no topo para alternar entre Vitrine (Cliente) e Painel do Lojista,
 * com o interruptor "Mostrar Dicas / Ocultar Dicas" ao lado (inicia ativo).
 */
export function TopToggle({ view, onChange }: TopToggleProps) {
  const { showTips, toggleTips } = useTips();

  return (
    <div className="fixed left-1/2 top-2.5 z-[100] w-max max-w-[calc(100vw-16px)] -translate-x-1/2">
      <div className="flex items-center rounded-full border border-white/15 bg-black/90 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur">
        <button
          onClick={() => onChange("vitrine")}
          aria-pressed={view === "vitrine"}
          className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold transition-all sm:px-4 sm:text-xs ${
            view === "vitrine"
              ? "bg-[#D7FF3E] text-black shadow"
              : "text-zinc-300 hover:text-white"
          }`}
        >
          <StoreIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">Ver Vitrine da Loja (Cliente)</span>
          <span className="hidden sm:inline md:hidden">Vitrine da Loja</span>
          <span className="sm:hidden">Vitrine</span>
        </button>
        <button
          onClick={() => onChange("painel")}
          aria-pressed={view === "painel"}
          className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold transition-all sm:px-4 sm:text-xs ${
            view === "painel"
              ? "bg-[#D7FF3E] text-black shadow"
              : "text-zinc-300 hover:text-white"
          }`}
        >
          <DashboardIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">Painel do Lojista &amp; Integrações</span>
          <span className="hidden sm:inline md:hidden">Painel do Lojista</span>
          <span className="sm:hidden">Painel</span>
        </button>

        <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-white/15" />

        <button
          onClick={toggleTips}
          aria-pressed={showTips}
          title={showTips ? "Ocultar os blocos de ajuda da tela" : "Exibir os blocos de ajuda na tela"}
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-bold transition-all sm:px-3 sm:text-xs ${
            showTips
              ? "border-[#D7FF3E]/50 bg-[#D7FF3E]/10 text-[#D7FF3E]"
              : "border-white/10 text-zinc-400 hover:text-white"
          }`}
        >
          <LightbulbIcon className={`h-3.5 w-3.5 shrink-0 ${showTips ? "" : "opacity-70"}`} />
          <span className="hidden sm:inline">{showTips ? "Ocultar Dicas" : "Mostrar Dicas"}</span>
          <span className="sm:hidden">Dicas</span>
        </button>
      </div>
    </div>
  );
}
