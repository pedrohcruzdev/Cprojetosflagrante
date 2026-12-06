"use client";

import type { ReactNode } from "react";
import { useTips } from "@/lib/tips";
import {
  StoreIcon,
  DashboardIcon,
  CartIcon,
  TagIcon,
  BoltIcon,
  InstagramIcon,
  LightbulbIcon,
  PercentIcon,
  MegaphoneIcon,
} from "./icons";

export type PageId =
  | "vitrine"
  | "painel"
  | "shopee"
  | "shein"
  | "ml"
  | "instagram"
  | "precos"
  | "promocoes"
  | "divulgacao";

interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: ReactNode;
  dot?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: "vitrine", label: "Vitrine Online", shortLabel: "Vitrine", icon: <StoreIcon className="h-3.5 w-3.5 shrink-0" /> },
  { id: "painel", label: "Painel Central & Estoque", shortLabel: "Painel Central", icon: <DashboardIcon className="h-3.5 w-3.5 shrink-0" /> },
  { id: "shopee", label: "Shopee", shortLabel: "Shopee", icon: <CartIcon className="h-3.5 w-3.5 shrink-0" />, dot: "bg-[#EE4D2D]" },
  { id: "shein", label: "Shein", shortLabel: "Shein", icon: <TagIcon className="h-3.5 w-3.5 shrink-0" />, dot: "bg-white" },
  { id: "ml", label: "Mercado Livre", shortLabel: "Mercado Livre", icon: <BoltIcon className="h-3.5 w-3.5 shrink-0" />, dot: "bg-[#FFE600]" },
  { id: "instagram", label: "Instagram / WhatsApp Shop", shortLabel: "Insta / Whats", icon: <InstagramIcon className="h-3.5 w-3.5 shrink-0" />, dot: "bg-[#E1306C]" },
  { id: "precos", label: "Taxas & Preços por Plataforma", shortLabel: "Taxas & Preços", icon: <PercentIcon className="h-3.5 w-3.5 shrink-0" /> },
  { id: "promocoes", label: "Promoção Unificada & Poucas Unidades", shortLabel: "Promoções", icon: <BoltIcon className="h-3.5 w-3.5 shrink-0" /> },
  { id: "divulgacao", label: "Divulgação & Mensagens Prontas", shortLabel: "Divulgação", icon: <MegaphoneIcon className="h-3.5 w-3.5 shrink-0" /> },
];

interface NavBarProps {
  page: PageId;
  onChange: (p: PageId) => void;
}

/**
 * Barra de navegação superior fixa: uma página exclusiva por canal/função,
 * todas consumindo o mesmo estoque unificado. Inclui o interruptor de dicas.
 */
export function NavBar({ page, onChange }: NavBarProps) {
  const { showTips, toggleTips } = useTips();

  return (
    <nav className="fixed inset-x-0 top-0 z-[100] h-14 border-b border-white/10 bg-black/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-7xl items-center gap-2 px-3">
        <button
          onClick={() => onChange("vitrine")}
          className="shrink-0 text-lg font-black uppercase leading-none tracking-tight text-[#D7FF3E]"
          title="Ir para a Vitrine Online"
        >
          FLAGRANTE
        </button>

        <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChange(item.id)}
                aria-current={active ? "page" : undefined}
                title={item.label}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
                  active
                    ? "bg-[#D7FF3E] text-black shadow"
                    : "text-zinc-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.dot ? (
                  <span className={`h-2 w-2 shrink-0 rounded-full ${active ? "bg-black" : item.dot}`} aria-hidden />
                ) : (
                  item.icon
                )}
                <span className="whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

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
