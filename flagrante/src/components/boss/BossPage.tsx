"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "../toast";
import { HelpCard } from "../HelpCard";
import { BackHome } from "../BackHome";
import { MirrorTab } from "./MirrorTab";
import { RadarTab } from "./RadarTab";
import { TeamTab } from "./TeamTab";
import { PerformanceTab } from "./PerformanceTab";
import { MerchantPanel } from "../MerchantPanel";
import { brl, round2, startOfToday } from "@/lib/format";
import { STORE_NAME, STORE_PLACE } from "@/lib/data";
import { TIP_VOLTAR } from "@/lib/tips-content";
import type { PageId } from "../NavBar";
import {
  AlertIcon,
  BoltIcon,
  ChartIcon,
  KeyIcon,
  LockIcon,
  RadarIcon,
  RefreshIcon,
  ScanBarcodeIcon,
  ShieldIcon,
  UsersIcon,
} from "../icons";

type BossTab = "espelho" | "radar" | "equipe" | "desempenho" | "estoque" | "config";

/**
 * Painel do Patrão (protegido pela Senha do Patrão): espelho unificado de
 * produtos, radar de produtos parados/acabando, promoção e divulgação por
 * produto, equipe & acessos (cadastro, metas, comissões e reinicialização),
 * desempenho geral da loja com log de mensagens, sincronização de estoque /
 * Banco de Fotos por SKU / pedidos, e configuração da senha.
 */
export function BossPage({
  onNavigate,
  onHome,
}: {
  onNavigate: (p: PageId) => void;
  onHome: () => void;
}) {
  const { state } = useStore();
  const { products, orders, employees, sales } = state;
  const [tab, setTab] = useState<BossTab>("espelho");

  /** vendas sem leitura de etiqueta HOJE aguardando a conferência do patrão */
  const auditoriaPendente = useMemo(
    () => sales.filter((s) => s.scanMode === "manual" && s.time >= startOfToday() && s.auditStatus === "pendente").length,
    [sales],
  );

  const kpis = useMemo(() => {
    const esgotados = products.filter((p) => Object.values(p.stock).reduce((a, b) => a + b, 0) === 0).length;
    const promos = products.filter((p) => p.promo?.active && p.promo.price > 0).length;
    const hoje = startOfToday();
    const vendasHoje = orders.filter((o) => o.time >= hoje).reduce((a, o) => a + o.price, 0);
    const total = orders.reduce((a, o) => a + o.price, 0);
    return { esgotados, promos, vendasHoje: round2(vendasHoje), total: round2(total) };
  }, [products, orders]);

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      {/* Cabeçalho do Painel do Patrão */}
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-16">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
                <LockIcon className="h-3.5 w-3.5" />
                Acesso administrativo desbloqueado — Senha do Patrão ok
              </p>
              <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">Painel do Patrão</h1>
              <p className="mt-1 text-xs text-zinc-400">
                {STORE_NAME} • {STORE_PLACE} — todas as configurações críticas, preços oficiais, taxas, margens,
                promoções, cadastros e conexões ficam aqui.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
              <BackHome onClick={onHome} />
              <p className="max-w-xs text-[10px] leading-snug text-zinc-500 lg:text-right">
                Terminou? Clique em voltar: sua sessão encerra e a próxima pessoa escolhe a aba dela com segurança.
              </p>
            </div>
          </div>

          {/* KPIs do momento */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            <Kpi value={brl(kpis.total)} label="Faturamento geral" />
            <Kpi value={brl(kpis.vendasHoje)} label="Vendas hoje" />
            <Kpi value={kpis.promos} label="Promoções ativas" />
            <Kpi value={kpis.esgotados} label="Produtos esgotados" warn={kpis.esgotados > 0} />
            <Kpi value={employees.length} label="Funcionários" />
          </div>

          <HelpCard {...TIP_VOLTAR} className="mt-3" />

          {/* Aviso de auditoria pendente (vendas sem leitura de etiqueta) */}
          {auditoriaPendente > 0 && (
            <button
              onClick={() => setTab("equipe")}
              className="mt-2 flex w-full items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-400/10 px-3.5 py-2.5 text-left transition-colors hover:bg-amber-400/20"
              title="Abrir Equipe & Acessos para conferir as vendas sem leitura de etiqueta"
            >
              <AlertIcon className="h-4 w-4 shrink-0 text-amber-300" />
              <p className="text-[11px] font-extrabold text-amber-200">
                {auditoriaPendente} venda(s) sem leitura de etiqueta HOJE aguardando a sua conferência — clique para
                aprovar ou contestar na aba <b className="text-amber-300">Equipe &amp; Acessos</b>.
              </p>
            </button>
          )}
        </div>
      </header>

      {/* Abas internas */}
      <div className="sticky top-14 z-40 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Tab active={tab === "espelho"} onClick={() => setTab("espelho")} icon={<ScanBarcodeIcon className="h-4 w-4" />} label="Espelho de Produtos" />
          <Tab active={tab === "radar"} onClick={() => setTab("radar")} icon={<RadarIcon className="h-4 w-4" />} label="Radar Parados & Acabando" />
          <Tab active={tab === "equipe"} onClick={() => setTab("equipe")} icon={<UsersIcon className="h-4 w-4" />} label="Equipe & Acessos" />
          <Tab active={tab === "desempenho"} onClick={() => setTab("desempenho")} icon={<ChartIcon className="h-4 w-4" />} label="Desempenho & Logs" />
          <Tab active={tab === "estoque"} onClick={() => setTab("estoque")} icon={<BoltIcon className="h-4 w-4" />} label="Estoque & Conexão" />
          <Tab active={tab === "config"} onClick={() => setTab("config")} icon={<KeyIcon className="h-4 w-4" />} label="Configuração" />
        </div>
      </div>

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-4">
        {tab === "espelho" && <MirrorTab />}
        {tab === "radar" && <RadarTab />}
        {tab === "equipe" && <TeamTab />}
        {tab === "desempenho" && <PerformanceTab />}
        {tab === "estoque" && <MerchantPanel embedded />}
        {tab === "config" && <ConfigTab onNavigate={onNavigate} />}
      </main>
    </div>
  );
}

function Kpi({ value, label, warn = false }: { value: React.ReactNode; label: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
      <p className={`truncate text-xl font-black tracking-tight ${warn ? "text-red-400" : "text-[#D7FF3E]"}`}>
        {value}
      </p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
    </div>
  );
}

function Tab({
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
        active ? "border-[#D7FF3E] text-white" : "border-transparent text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

/** Configuração: troca da Senha do Patrão, restauração da demo e atalhos */
function ConfigTab({ onNavigate }: { onNavigate: (p: PageId) => void }) {
  const { state, dispatch } = useStore();
  const { push } = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (current !== state.settings.bossPassword) {
      setError("A senha atual está incorreta.");
      return;
    }
    if (next.length < 4) {
      setError("A nova senha deve ter pelo menos 4 caracteres.");
      return;
    }
    if (next !== confirm) {
      setError("A confirmação não é igual à nova senha.");
      return;
    }
    dispatch({ type: "SETTINGS_SET", settings: { bossPassword: next } });
    push("Senha do Patrão alterada — vale para todas as áreas protegidas");
    setCurrent("");
    setNext("");
    setConfirm("");
    setError(null);
  };

  const resetDemo = () => {
    if (window.confirm("Restaurar os 6 produtos de demonstração e limpar as alterações feitas?")) {
      dispatch({ type: "RESET" });
      push("Dados de demonstração restaurados", "info");
    }
  };

  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <ShieldIcon className="h-4 w-4 text-[#D7FF3E]" />
        Configuração de Segurança do Sistema
      </h2>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <KeyIcon className="h-4 w-4 text-[#D7FF3E]" />
          Senha do Patrão (Administrador)
        </h3>
        <p className="mt-1 text-[11px] text-zinc-400">
          Protege percentuais das plataformas, margens, preços oficiais, custos, promoções, cadastros de produtos,
          conexões e o cadastro/metas/comissões dos funcionários.
        </p>
        {error && (
          <p className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
            {error}
          </p>
        )}
        <form onSubmit={save} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder="Senha atual"
            className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
          <input
            type="password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="Nova senha"
            className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirmar nova senha"
            className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#D7FF3E] px-4 py-2 text-xs font-extrabold text-black transition-all hover:brightness-110 sm:col-span-3 sm:w-auto sm:justify-self-start"
          >
            Salvar nova senha
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <RefreshIcon className="h-4 w-4 text-[#D7FF3E]" />
          Dados de demonstração
        </h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            onClick={resetDemo}
            className="flex items-center gap-2 rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
          >
            <RefreshIcon className="h-4 w-4" />
            Restaurar demo (produtos, equipe e histórico)
          </button>
          <button
            onClick={() => onNavigate("precos")}
            className="rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
          >
            Abrir Taxas &amp; Preços por Plataforma →
          </button>
          <button
            onClick={() => onNavigate("divulgacao")}
            className="rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
          >
            Abrir Divulgação &amp; Mensagens Prontas →
          </button>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
          Demonstração: a senha inicial do patrão é <b className="font-mono text-zinc-300">flagrante</b>; os PINs dos
          funcionários são 1234 (Ana) e 4321 (Bruno). Em produção, troque todos antes de usar com o time.
        </p>
      </div>
    </section>
  );
}
