"use client";

import { useTips } from "@/lib/tips";
import { HomeIcon, LightbulbIcon, LogOutIcon, StoreIcon } from "./icons";

/**
 * Identificador de página/tela do sistema. A navegação parte da Tela Principal
 * (Central de Acesso Única): as abas internas usam o botão "Voltar para a Tela
 * Principal". "painel", "precos", "promocoes" e "divulgacao" são áreas
 * protegidas pela Senha do Patrão.
 */
export type PageId =
  | "home"
  | "vitrine"
  | "painel"
  | "shopee"
  | "shein"
  | "ml"
  | "instagram"
  | "precos"
  | "promocoes"
  | "divulgacao"
  | "ajuda"
  | "employee";

export type Role = "none" | "boss" | "employee";

interface NavBarProps {
  page: PageId;
  onNavigate: (p: PageId) => void;
  role: Role;
  /** nome do funcionário com sessão aberta (badge) */
  employeeName?: string;
  /** encerra a sessão e volta para a Tela Principal */
  onExit: () => void;
}

/**
 * Barra superior enxuta: logo (→ Tela Principal), botão "Tela Principal",
 * badge da sessão ativa (Patrão / Funcionário) e o interruptor de dicas.
 * O acesso às funções fica nos cartões da Tela Principal — nada espalhado em
 * abas soltas.
 */
export function NavBar({ page, onNavigate, role, employeeName, onExit }: NavBarProps) {
  const { showTips, toggleTips } = useTips();

  const pageLabel =
    page === "home"
      ? "Tela Principal"
      : page === "vitrine"
        ? "Vitrine Online"
        : page === "painel"
          ? "Painel do Patrão"
          : page === "shopee"
            ? "Shopee"
            : page === "shein"
              ? "Shein"
              : page === "ml"
                ? "Mercado Livre"
                : page === "instagram"
                  ? "Instagram / WhatsApp"
                  : page === "precos"
                    ? "Taxas & Preços"
                    : page === "promocoes"
                      ? "Promoções"
                      : page === "divulgacao"
                        ? "Divulgação"
                        : page === "ajuda"
                          ? "Central de Ajuda"
                          : "Conta do Funcionário";

  return (
    <nav className="fixed inset-x-0 top-0 z-[100] h-14 border-b border-white/10 bg-black/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-7xl items-center gap-2 px-3">
        <button
          onClick={() => onNavigate("home")}
          className="shrink-0 text-lg font-black uppercase leading-none tracking-tight text-[#D7FF3E]"
          title="Ir para a Tela Principal (Central de Acesso Única)"
        >
          FLAGRANTE
        </button>

        <button
          onClick={() => onNavigate("home")}
          title="Central de Acesso Única do sistema"
          className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
            page === "home"
              ? "bg-[#D7FF3E] text-black shadow"
              : "text-zinc-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <HomeIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">Tela Principal</span>
        </button>

        {/* Indicador da seção atual (sem links soltos — navegação pelo hub e botões Voltar) */}
        {page !== "home" && (
          <span className="hidden min-w-0 items-center gap-1.5 truncate rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-bold text-zinc-400 sm:flex">
            <StoreIcon className="h-3 w-3 shrink-0 text-zinc-500" />
            <span className="truncate">{pageLabel}</span>
          </span>
        )}

        <div className="flex-1" />

        {/* Sessão ativa: Patrão / Funcionário com botão de sair seguro */}
        {role !== "none" && (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#D7FF3E]/40 bg-[#D7FF3E]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#D7FF3E]">
            {role === "boss" ? "Patrão" : `Funcionário: ${employeeName ?? ""}`}
            <button
              onClick={onExit}
              title="Encerrar esta sessão e voltar para a Tela Principal"
              className="flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-extrabold text-[#D7FF3E] transition-colors hover:bg-black/50"
            >
              <LogOutIcon className="h-3 w-3" />
              Sair
            </button>
          </span>
        )}

        <button
          onClick={toggleTips}
          aria-pressed={showTips}
          title={showTips ? "Ocultar os blocos de ajuda da tela" : "Exibir os blocos de ajuda na tela"}
          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-bold transition-all sm:px-3 ${
            showTips
              ? "border-[#D7FF3E]/50 bg-[#D7FF3E]/10 text-[#D7FF3E]"
              : "border-white/15 text-zinc-400 hover:text-white"
          }`}
        >
          <LightbulbIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">{showTips ? "Ocultar Dicas" : "Mostrar Dicas"}</span>
          <span className="md:hidden">Dicas</span>
        </button>
      </div>
    </nav>
  );
}
