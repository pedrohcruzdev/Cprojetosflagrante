"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import {
  STORE_NAME,
  STORE_PLACE,
  CHANNELS,
} from "@/lib/data";
import { brl, parseTypedNumber, startOfToday } from "@/lib/format";
import {
  TIP_TELA_PRINCIPAL,
  TIP_SENHA_PATRAO,
  TIP_CONECTAR_PLATAFORMA,
  TIP_CENTRAL_AJUDA,
} from "@/lib/tips-content";
import type { ChannelMode } from "@/lib/types";
import type { PageId } from "./NavBar";
import {
  LockIcon,
  UsersIcon,
  StoreIcon,
  CartIcon,
  TagIcon,
  BoltIcon,
  InstagramIcon,
  HelpCircleIcon,
  ChartIcon,
  PlugIcon,
  MegaphoneIcon,
  ShieldIcon,
  WhatsAppIcon,
} from "./icons";

interface MainHubProps {
  onNavigate: (p: PageId) => void;
  /** pede a Senha do Patrão e abre o Painel do Patrão */
  onOpenBoss: () => void;
  /** abre o portão de contas dos funcionários (nome + PIN) */
  onOpenEmployees: () => void;
  /** abre a aba exclusiva de uma plataforma extra conectada pelo patrão */
  onOpenCustom: (id: string) => void;
  /** conectar nova plataforma (o App protege com a Senha do Patrão antes de salvar) */
  onConnectPlatform: (name: string, feePct: number, mode: ChannelMode) => void;
}

/**
 * Tela Principal — Central de Acesso Única do sistema: reúne os acessos
 * organizados para o Painel do Patrão (senha própria), contas dos funcionários
 * (nome + PIN), abas exclusivas de cada plataforma (Vitrine da Loja, Shopee,
 * Shein, Mercado Livre e conectar nova), Central de Ajuda/IA, Manual Resumido e
 * Plano Recorrente. Nada fica espalhado em abas/janelas soltas do navegador.
 */
export function MainHub({ onNavigate, onOpenBoss, onOpenEmployees, onOpenCustom, onConnectPlatform }: MainHubProps) {
  const { state } = useStore();
  const { products, orders, sales, employees, customPlatforms } = state;
  const [connectOpen, setConnectOpen] = useState(false);

  const resumo = useMemo(() => {
    const pieces = products.reduce((acc, p) => acc + Object.values(p.stock).reduce((a, b) => a + b, 0), 0);
    const promos = products.filter((p) => p.promo?.active && p.promo.price > 0).length;
    const today = startOfToday();
    const vendasHoje = sales.filter((s) => s.time >= today).reduce((a, s) => a + s.finalPrice, 0);
    const totalGeral = orders.reduce((a, o) => a + o.price, 0);
    return { pieces, promos, vendasHoje, totalGeral };
  }, [products, sales, orders]);

  const connectPlat = (name: string, feePct: number, mode: ChannelMode) => {
    onConnectPlatform(name, feePct, mode);
    setConnectOpen(false);
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      {/* Cabeçalho da Tela Principal */}
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
                <StoreIcon className="h-3.5 w-3.5" />
                Tela Principal — Central de Acesso Única
              </p>
              <h1 className="mt-1 text-3xl font-black uppercase tracking-tight sm:text-4xl">{STORE_NAME}</h1>
              <p className="mt-1 text-xs text-zinc-400">
                {STORE_PLACE} — escolha sua aba abaixo. Todo o sistema funciona a partir daqui, sem janelas soltas.
              </p>
            </div>
            <div className="shrink-0">
              <BackHome onClick={() => onNavigate("home")} />
            </div>
          </div>

          {/* Resumo rápido do momento da loja */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            <MiniKpi value={resumo.pieces} label="Peças em estoque" />
            <MiniKpi value={resumo.promos} label="Promoções ativas" />
            <MiniKpi value={brl(resumo.vendasHoje)} label="Vendas de hoje (equipe)" />
            <MiniKpi value={brl(resumo.totalGeral)} label="Faturamento geral" />
          </div>

          <HelpCard {...TIP_TELA_PRINCIPAL} className="mt-3" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-5">
        {/* ===== Acesso restrito ===== */}
        <section>
          <SectionTitle icon={<ShieldIcon className="h-4 w-4" />} title="Acesso restrito" />
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <HubCard
              title="Painel do Patrão"
              desc="Espelho unificado de status, radar de produtos, equipe, desempenho e configurações críticas."
              icon={<LockIcon className="h-5 w-5" />}
              badge="Senha do Patrão"
              badgeClass="border-red-400/40 bg-red-400/10 text-red-300"
              onClick={onOpenBoss}
            />
            <HubCard
              title="Contas dos Funcionários"
              desc={`Seleção de nome + PIN individual (${employees.length} conta(s) cadastrada(s)). Venda no balcão, WhatsApp próprio, meta e comissão.`}
              icon={<UsersIcon className="h-5 w-5" />}
              badge="PIN individual"
              badgeClass="border-[#D7FF3E]/40 bg-[#D7FF3E]/10 text-[#D7FF3E]"
              onClick={onOpenEmployees}
            />
          </div>
          <HelpCard {...TIP_SENHA_PATRAO} className="mt-2.5" />
        </section>

        {/* ===== Plataformas conectadas ===== */}
        <section>
          <SectionTitle icon={<CartIcon className="h-4 w-4" />} title="Plataformas de marketplace" />
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <HubCard
              title="Vitrine da Loja"
              desc="Catálogo do cliente com estoque ao vivo, WhatsApp e link para divulgação."
              icon={<StoreIcon className="h-5 w-5" />}
              badge="Canal próprio"
              badgeClass="border-[#D7FF3E]/40 bg-[#D7FF3E]/10 text-[#D7FF3E]"
              onClick={() => onNavigate("vitrine")}
            />
            <HubCard
              title="Shopee"
              desc="Aba exclusiva da operação Shopee: exportação em lote, pedidos e promoções do canal."
              icon={<CartIcon className="h-5 w-5" />}
              badge={`Taxa ${CHANNELS[0].feePct}%`}
              badgeClass="border-zinc-600 text-zinc-300"
              dot="#EE4D2D"
              onClick={() => onNavigate("shopee")}
            />
            <HubCard
              title="Shein"
              desc="Aba exclusiva da operação Shein com o mesmo estoque único sincronizado."
              icon={<TagIcon className="h-5 w-5" />}
              badge={`Taxa ${CHANNELS[1].feePct}%`}
              badgeClass="border-zinc-600 text-zinc-300"
              dot="#ffffff"
              onClick={() => onNavigate("shein")}
            />
            <HubCard
              title="Mercado Livre"
              desc="Aba exclusiva da operação Mercado Livre com preços ajustados pela taxa do canal."
              icon={<BoltIcon className="h-5 w-5" />}
              badge={`Taxa ${CHANNELS[2].feePct}%`}
              badgeClass="border-zinc-600 text-zinc-300"
              dot="#FFE600"
              onClick={() => onNavigate("ml")}
            />
            <HubCard
              title="Instagram / WhatsApp Shop"
              desc="Vendas diretas pelo perfil e pelo WhatsApp da loja, com lista de postagem pronta."
              icon={<InstagramIcon className="h-5 w-5" />}
              badge="Sem taxa"
              badgeClass="border-zinc-600 text-zinc-300"
              dot="#E1306C"
              onClick={() => onNavigate("instagram")}
            />
            {customPlatforms.map((c) => (
              <HubCard
                key={c.id}
                title={c.name}
                desc="Plataforma extra conectada pelo patrão — aba exclusiva com taxa e modo de cálculo próprios."
                icon={<PlugIcon className="h-5 w-5" />}
                badge={`Taxa ${c.feePct}%`}
                badgeClass="border-zinc-600 text-zinc-300"
                dot={c.color}
                onClick={() => onOpenCustom(c.id)}
              />
            ))}
            <button
              onClick={() => setConnectOpen(true)}
              className="flex min-h-[112px] flex-col items-start justify-center gap-2 rounded-2xl border border-dashed border-[#D7FF3E]/40 bg-[#D7FF3E]/[0.04] p-4 text-left transition-all hover:border-[#D7FF3E] hover:bg-[#D7FF3E]/10 active:scale-[0.99]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D7FF3E]/15 text-[#D7FF3E]">
                <PlugIcon className="h-5 w-5" />
              </span>
              <span className="text-sm font-extrabold text-[#D7FF3E]">Conectar nova plataforma</span>
              <span className="text-[11px] leading-snug text-zinc-400">
                Informe nome e taxa % — ela entra nas abas exclusivas e no espelho de status automaticamente.
              </span>
            </button>
          </div>
          <HelpCard {...TIP_CONECTAR_PLATAFORMA} className="mt-2.5" />
        </section>

        {/* ===== Ajuda & Sistema ===== */}
        <section>
          <SectionTitle icon={<HelpCircleIcon className="h-4 w-4" />} title="Ajuda, manual e plano" />
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <HubCard
              title="Central de Ajuda / IA"
              desc="Pergunte o que quiser sobre o sistema e receba a resposta na hora com atalho para testar."
              icon={<HelpCircleIcon className="h-5 w-5" />}
              badge="IA de Perguntas"
              badgeClass="border-[#D7FF3E]/40 bg-[#D7FF3E]/10 text-[#D7FF3E]"
              onClick={() => onNavigate("ajuda")}
            />
            <HubCard
              title="Manual Resumido"
              desc="Passo a passo do dia a dia com botões 'Testar Agora' que abrem cada função na prática."
              icon={<ChartIcon className="h-5 w-5" />}
              badge="Testar Agora"
              badgeClass="border-zinc-600 text-zinc-300"
              onClick={() => onNavigate("ajuda")}
            />
            <HubCard
              title="Plano Recorrente"
              desc="Planos da plataforma, o plano ativo da loja e o que cada um libera."
              icon={<MegaphoneIcon className="h-5 w-5" />}
              badge="Assinatura"
              badgeClass="border-zinc-600 text-zinc-300"
              onClick={() => onNavigate("ajuda")}
            />
          </div>
          <HelpCard {...TIP_CENTRAL_AJUDA} className="mt-2.5" />
        </section>
      </main>

      {connectOpen && <ConnectPlatformModal onClose={() => setConnectOpen(false)} onConfirm={connectPlat} />}
    </div>
  );
}

function MiniKpi({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
      <p className="truncate text-xl font-black tracking-tight text-[#D7FF3E]">{value}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#D7FF3E] text-black">{icon}</span>
      {title}
    </h2>
  );
}

function HubCard({
  title,
  desc,
  icon,
  badge,
  badgeClass,
  dot,
  onClick,
}: {
  title: string;
  desc: string;
  icon: React.ReactNode;
  badge: string;
  badgeClass: string;
  dot?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex min-h-[112px] flex-col gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-left transition-all hover:border-[#D7FF3E]/60 hover:bg-zinc-900 active:scale-[0.99]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-100 transition-colors group-hover:text-[#D7FF3E]">
          {icon}
        </span>
        <span
          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${badgeClass}`}
        >
          {dot && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dot }} />}
          {badge}
        </span>
      </div>
      <span className="mt-0.5 text-sm font-extrabold text-white">{title}</span>
      <span className="text-[11px] leading-snug text-zinc-400">{desc}</span>
    </button>
  );
}

/** Modal "Conectar nova plataforma" — nome, taxa % e modo de cálculo */
function ConnectPlatformModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (name: string, feePct: number, mode: ChannelMode) => void;
}) {
  const [name, setName] = useState("");
  const [fee, setFee] = useState("10");
  const [mode, setMode] = useState<ChannelMode>("acrescentar");
  const [error, setError] = useState<string | null>(null);
  const { state } = useStore();
  const duplicate = state.customPlatforms.some((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase());

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Digite o nome da plataforma (ex.: TikTok Shop, Amazon…).");
      return;
    }
    if (duplicate) {
      setError("Já existe uma plataforma conectada com esse nome.");
      return;
    }
    const parsed = parseTypedNumber(fee);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 90) {
      setError("Digite uma taxa entre 0% e 90%.");
      return;
    }
    onConfirm(name.trim(), Math.round(parsed * 100) / 100, mode);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
          <PlugIcon className="h-3.5 w-3.5" />
          Conectar nova plataforma
        </p>
        <h2 className="mt-0.5 text-lg font-black tracking-tight text-white">Canal extra da loja</h2>
        {error && (
          <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
            {error}
          </p>
        )}
        <form onSubmit={confirm} className="mt-3 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome da plataforma (ex.: TikTok Shop)"
            className="w-full rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                value={fee}
                onChange={(e) => setFee(e.target.value.replace(/[^\d,.]/g, ""))}
                inputMode="decimal"
                aria-label="Taxa/comissão da plataforma (%)"
                className="w-full rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#D7FF3E]"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-500">
                % taxa
              </span>
            </div>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value === "compensar" ? "compensar" : "acrescentar")}
              aria-label="Modo de cálculo da taxa"
              className="flex-1 rounded-xl border border-zinc-700 bg-black px-3 py-2.5 text-sm text-white outline-none focus:border-[#D7FF3E]"
            >
              <option value="acrescentar">Acrescentar %</option>
              <option value="compensar">Compensar taxa</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
            >
              <WhatsAppIcon className="hidden h-4 w-4" />
              Conectar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
            >
              Cancelar
            </button>
          </div>
          <p className="text-[10px] leading-relaxed text-zinc-500">
            A plataforma entra nas abas exclusivas, no Espelho Unificado do Painel do Patrão e no cálculo de preços
            com a taxa informada. Para conectar, confirme com a Senha do Patrão quando o sistema pedir.
          </p>
        </form>
      </div>
    </div>
  );
}
