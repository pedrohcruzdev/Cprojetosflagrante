"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { STORE_NAME, STORE_PLACE } from "@/lib/data";
import { totalStock } from "@/lib/format";
import { MethodA } from "./MethodA";
import { MethodB } from "./MethodB";
import { MethodC } from "./MethodC";
import { OrdersFeed } from "./OrdersFeed";
import { PhotoBankTab } from "./PhotoBankTab";
import { HelpCard } from "./HelpCard";
import { TIP_CONEXAO_GERAL } from "@/lib/tips-content";
import { RefreshIcon, StoreIcon, CartIcon, PackageXIcon, BoltIcon, CameraIcon } from "./icons";
import type { PageId } from "./NavBar";

type Tab = "conectar" | "fotos" | "pedidos";

/**
 * Central de Sincronização Universal de Estoque (Conectar Sistema da Loja A/B/C,
 * Banco de Fotos por SKU e Pedidos & Feed Unificado). Usado como página própria
 * e embutido no Painel do Patrão (aba Estoque & Conexão) via `embedded`.
 */
export function MerchantPanel({
  onNavigate,
  embedded = false,
}: {
  onNavigate?: (p: PageId) => void;
  /** true: renderiza apenas KPIs + abas + conteúdo, sem o cabeçalho de página */
  embedded?: boolean;
}) {
  const { state, dispatch } = useStore();
  const { products, settings, orders } = state;
  const { push } = useToast();
  const [tab, setTab] = useState<Tab>("conectar");

  const kpis = useMemo(() => {
    const pieces = products.reduce((acc, p) => acc + totalStock(p), 0);
    const lastUnits = products.filter((p) => totalStock(p) > 0 && totalStock(p) <= 2).length;
    const soldOut = products.filter((p) => totalStock(p) === 0).length;
    const active = products.filter((p) => totalStock(p) > 0).length;
    const openOrders = orders.filter((o) => o.status !== "Entregue").length;
    return { pieces, lastUnits, soldOut, active, openOrders };
  }, [products, orders]);

  const resetDemo = () => {
    if (window.confirm("Restaurar os 6 produtos de demonstração e limpar as alterações feitas?")) {
      dispatch({ type: "RESET" });
      push("Dados de demonstração restaurados", "info");
    }
  };

  return (
    <div className={embedded ? "space-y-4" : "min-h-screen bg-zinc-950 pb-16 text-white"}>
      {/* Cabeçalho do painel (oculto quando embutido no Painel do Patrão) */}
      {embedded ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            <BoltIcon className="h-3.5 w-3.5" />
            Central de Sincronização Universal de Estoque
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {STORE_NAME} • {STORE_PLACE} — estoque único sincronizado com vitrine, balcão e canais
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            <KpiCard value={kpis.pieces} label="Peças em estoque" />
            <KpiCard value={kpis.active} label="Produtos ativos" />
            <KpiCard value={kpis.lastUnits} label="Últimas peças (≤ 2)" />
            <KpiCard value={kpis.soldOut} label="Produtos esgotados" warn={kpis.soldOut > 0} />
            <KpiCard value={kpis.openOrders} label="Pedidos em aberto" warn={kpis.openOrders > 0} />
          </div>
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-bold text-zinc-300">
              Produtos esgotados na vitrine do cliente:
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-zinc-700 bg-zinc-900 p-1">
              <button
                onClick={() => dispatch({ type: "SETTINGS_SET", settings: { hideSoldOut: true } })}
                className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  settings.hideSoldOut ? "bg-[#D7FF3E] text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                <PackageXIcon className="h-3.5 w-3.5" />
                Ocultar automaticamente
              </button>
              <button
                onClick={() => dispatch({ type: "SETTINGS_SET", settings: { hideSoldOut: false } })}
                className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  !settings.hideSoldOut ? "bg-[#D7FF3E] text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                <StoreIcon className="h-3.5 w-3.5" />
                Marcar como Esgotado
              </button>
            </div>
          </div>
        </div>
      ) : (
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
                <BoltIcon className="h-3.5 w-3.5" />
                Central de Sincronização Universal de Estoque
              </p>
              <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
                Painel Central &amp; Estoque
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                {STORE_NAME} • {STORE_PLACE} — estoque único sincronizado com vitrine, balcão e canais
              </p>
            </div>
            <button
              onClick={resetDemo}
              className="flex items-center gap-2 self-start rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
            >
              <RefreshIcon className="h-4 w-4" />
              Restaurar demo
            </button>
          </div>

          {/* KPIs */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            <KpiCard value={kpis.pieces} label="Peças em estoque" />
            <KpiCard value={kpis.active} label="Produtos ativos" />
            <KpiCard value={kpis.lastUnits} label="Últimas peças (≤ 2)" />
            <KpiCard value={kpis.soldOut} label="Produtos esgotados" warn={kpis.soldOut > 0} />
            <KpiCard value={kpis.openOrders} label="Pedidos em aberto" warn={kpis.openOrders > 0} />
          </div>

          {/* Configuração da vitrine */}
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-bold text-zinc-300">
              Produtos esgotados na vitrine do cliente:
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-zinc-700 bg-zinc-900 p-1">
              <button
                onClick={() => dispatch({ type: "SETTINGS_SET", settings: { hideSoldOut: true } })}
                className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  settings.hideSoldOut ? "bg-[#D7FF3E] text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                <PackageXIcon className="h-3.5 w-3.5" />
                Ocultar automaticamente
              </button>
              <button
                onClick={() => dispatch({ type: "SETTINGS_SET", settings: { hideSoldOut: false } })}
                className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  !settings.hideSoldOut ? "bg-[#D7FF3E] text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                <StoreIcon className="h-3.5 w-3.5" />
                Marcar como Esgotado
              </button>
            </div>
          </div>
        </div>
      </header>
      )}

      {/* Abas */}
      <div className={embedded ? "border-b border-zinc-800" : "sticky top-14 z-40 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur"}>
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabButton active={tab === "conectar"} onClick={() => setTab("conectar")} icon={<StoreIcon className="h-4 w-4" />} label="Conectar Sistema da Loja" />
          <TabButton active={tab === "fotos"} onClick={() => setTab("fotos")} icon={<CameraIcon className="h-4 w-4" />} label="Banco de Fotos por SKU" />
          <TabButton active={tab === "pedidos"} onClick={() => setTab("pedidos")} icon={<CartIcon className="h-4 w-4" />} label="Pedidos & Feed Unificado" />
        </div>
      </div>

      {/* Conteúdo */}
      <main className={embedded ? "space-y-4" : "mx-auto max-w-5xl space-y-4 px-4 pt-4"}>
        {tab === "conectar" ? (
          <>
            <HelpCard {...TIP_CONEXAO_GERAL} />
            <MethodA />
            <MethodB />
            <MethodC onNavigate={onNavigate} />
          </>
        ) : tab === "fotos" ? (
          <PhotoBankTab />
        ) : (
          <OrdersFeed />
        )}
      </main>
    </div>
  );
}

function KpiCard({ value, label, warn = false }: { value: number; label: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
      <p className={`text-2xl font-black tracking-tight ${warn ? "text-red-400" : "text-[#D7FF3E]"}`}>
        {value}
      </p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-xs font-extrabold transition-colors sm:text-sm ${
        active
          ? "border-[#D7FF3E] text-white"
          : "border-transparent text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
