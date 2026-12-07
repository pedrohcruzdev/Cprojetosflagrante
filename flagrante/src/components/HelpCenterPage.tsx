"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import { totalStock } from "@/lib/format";
import { TIP_CENTRAL_AJUDA } from "@/lib/tips-content";
import type { PageId } from "./NavBar";
import { BoltIcon, ChartIcon, HelpCircleIcon, MegaphoneIcon, SendIcon } from "./icons";

type Section = "ia" | "manual" | "plano";

/**
 * Central de Ajuda / IA de Perguntas + restante das abas do sistema:
 * Manual Resumido com atalhos "Testar Agora" (abrem cada função na prática) e
 * Plano Recorrente da plataforma. Acessível pela Tela Principal.
 */
export function HelpCenterPage({
  onNavigate,
  onHome,
  initialSection = "ia",
}: {
  onNavigate: (p: PageId) => void;
  onHome: () => void;
  initialSection?: Section;
}) {
  const [section, setSection] = useState<Section>(initialSection);

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
                <HelpCircleIcon className="h-3.5 w-3.5" />
                IA de Perguntas • Manual Resumido • Plano Recorrente
              </p>
              <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">Central de Ajuda</h1>
              <p className="mt-1 text-xs text-zinc-400">
                Tire dúvidas do time, aprenda o fluxo do dia a dia e acompanhe o plano da loja — sem sair do sistema.
              </p>
            </div>
            <div className="shrink-0">
              <BackHome onClick={onHome} />
            </div>
          </div>
          <HelpCard {...TIP_CENTRAL_AJUDA} className="mt-3" />
        </div>
      </header>

      {/* Abas */}
      <div className="sticky top-14 z-40 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Tab active={section === "ia"} onClick={() => setSection("ia")} icon={<HelpCircleIcon className="h-4 w-4" />} label="IA de Perguntas" />
          <Tab active={section === "manual"} onClick={() => setSection("manual")} icon={<ChartIcon className="h-4 w-4" />} label="Manual Resumido" />
          <Tab active={section === "plano"} onClick={() => setSection("plano")} icon={<MegaphoneIcon className="h-4 w-4" />} label="Plano Recorrente" />
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        {section === "ia" && <IaSection onNavigate={onNavigate} />}
        {section === "manual" && <ManualSection onNavigate={onNavigate} />}
        {section === "plano" && <PlanoSection />}
      </main>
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

/* ===================== IA de Perguntas ===================== */

interface KbItem {
  keywords: string[];
  answer: string;
  action?: PageId;
  actionLabel?: string;
}

const KB: KbItem[] = [
  {
    keywords: ["estoque", "sincroniza", "atualiza", "vendeu", "baixa", "acabou", "esgotou"],
    answer:
      "O estoque é único: quando uma peça sai no balcão, na vitrine, no WhatsApp ou em qualquer plataforma, ela cai em TODAS as páginas no mesmo segundo. Ao esgotar, os anúncios pausam/saem do ar sozinhos e a promoção é encerrada em todos os canais.",
    action: "painel",
    actionLabel: "Abrir o Estoque & Conexão no Painel do Patrão",
  },
  {
    keywords: ["taxa", "comissão", "porcentagem", "plataforma", "shopee", "shein", "mercado livre", "%"],
    answer:
      "Você define o preço da loja uma vez e cada canal soma/compensa a taxa configurada. A taxa de qualquer plataforma pode ser editada a qualquer momento no Espelho Unificado (Painel do Patrão) ou na página Taxas & Preços — todos os preços daquele canal recalculam na hora.",
    action: "precos",
    actionLabel: "Abrir Taxas & Preços por Plataforma",
  },
  {
    keywords: ["promoção", "promocao", "desconto", "queima", "últimas", "ultimas", "preço promocional"],
    answer:
      "Promoções: geral (Página Promoção Unificada), por produto específico (Espelho/Radar, botão Promocionar esta peça) e campo livre de preço no Radar. Ao ativar, o desconto replica nas plataformas com proteção de margem; desligar na loja (ou esgotar o estoque) apaga de todos os canais.",
    action: "promocoes",
    actionLabel: "Abrir Promoção Unificada & Poucas Unidades",
  },
  {
    keywords: ["funcionário", "funcionario", "vendedor", "pin", "senha", "conta", "equipe", "reiniciar", "trocar"],
    answer:
      "Funcionários têm conta própria: nome + PIN individual. Eles fecham vendas (balcão e WhatsApp), acompanham meta/comissão e NÃO alteram preços oficiais nem configurações — isso só abre com a Senha do Patrão. Para trocar de vendedor, use Trocar/Reiniciar Funcionário (Equipe & Acessos ou dentro da conta).",
    action: "painel",
    actionLabel: "Abrir Equipe & Acessos no Painel do Patrão",
  },
  {
    keywords: ["whatsapp", "conversa", "cliente", "atendimento", "mensagem"],
    answer:
      "Cada funcionário tem a aba WhatsApp do Funcionário com conversas próprias (histórico separado). Dá para puxar dados/link da peça com um toque e fechar a venda da conversa com o botão Fechar Venda desta Conversa + PIN — o estoque cai em todas as plataformas e a comissão entra na hora.",
    action: "painel",
    actionLabel: "Acessar a conta do funcionário pela Tela Principal",
  },
  {
    keywords: ["divulga", "divulgação", "divulgacao", "mensagem pronta", "link", "vitrine", "stories"],
    answer:
      "A Central de Divulgação gera mensagens prontas (novidade, promoção e últimas unidades) com nome, tamanhos, preço e o LINK direto da vitrine — envie pelo WhatsApp ou copie para os Stories. Tudo que for disparado aparece no Log de Mensagens do Painel do Patrão.",
    action: "divulgacao",
    actionLabel: "Abrir Divulgação & Mensagens Prontas",
  },
  {
    keywords: ["meta", "comissão acumulada", "desempenho", "ranking", "vendeu quanto"],
    answer:
      "No Painel do Patrão, aba Desempenho & Logs: total geral vendido (balcão + vitrine + plataformas + WhatsApp), ranking por funcionário com vendas de hoje, total, meta, status Meta Batida / Em Andamento e comissão acumulada — tudo em tempo real.",
    action: "painel",
    actionLabel: "Abrir Desempenho & Logs",
  },
  {
    keywords: ["foto", "fotos", "banco", "sku", "código", "codigo", "bipe", "código de barras"],
    answer:
      "O Banco de Fotos por SKU liga cada código de barras à foto oficial do modelo: bipou na entrada, a foto certa vai sozinha para a vitrine e para os marketplaces. Fica no Painel do Patrão, aba Estoque & Conexão.",
    action: "painel",
    actionLabel: "Abrir o Banco de Fotos por SKU",
  },
  {
    keywords: ["plano", "recorrente", "assinatura", "preço do sistema", "quanto custa"],
    answer:
      "O Plano Recorrente fica nesta aba: o Plano Essencial (demonstração) já cobre vitrine + sincronização; Plus e Turbo liberam integrações extras e IA avançada. O plano atual aparece destacado nos cartões abaixo.",
  },
  {
    keywords: ["vitrine", "cliente", "catálogo", "catalogo", "site"],
    answer:
      "A Vitrine Online é o catálogo do cliente: estoque ao vivo, tamanhos disponíveis, selo Últimas peças e botão direto pro WhatsApp. Esgotados ficam ocultos (ou marcados) conforme a configuração do patrão.",
    action: "vitrine",
    actionLabel: "Abrir a Vitrine da Loja",
  },
];

const SUGESTOES = [
  "Como o estoque sincroniza?",
  "Como mudo a taxa da Shopee?",
  "Como ativar uma promoção de um produto só?",
  "Como funciona o PIN do funcionário?",
  "Como fechar venda no WhatsApp?",
  "Onde vejo a meta e a comissão?",
];

function IaSection({ onNavigate }: { onNavigate: (p: PageId) => void }) {
  const [q, setQ] = useState("");
  const [sent, setSent] = useState<string | null>(null);

  const best = useMemo(() => {
    const text = (sent ?? "").toLowerCase();
    if (!text.trim()) return null;
    let bestItem: KbItem | null = null;
    let bestScore = 0;
    for (const item of KB) {
      let score = 0;
      item.keywords.forEach((k) => {
        if (text.includes(k)) score += k.length;
      });
      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }
    return bestItem;
  }, [sent]);

  const ask = (text: string) => {
    setSent(text);
    setQ(text);
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <HelpCircleIcon className="h-4 w-4 text-[#D7FF3E]" />
        IA de Perguntas — pergunte sobre o sistema
      </h2>
      <div className="mt-3 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ask(q)}
          placeholder="Ex.: como mudo a taxa da Shopee? como reinicio a conta do vendedor?"
          className="flex-1 rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
        />
        <button
          onClick={() => ask(q)}
          disabled={!q.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D7FF3E] text-black transition-all hover:brightness-110 disabled:opacity-40"
          title="Perguntar"
        >
          <SendIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SUGESTOES.map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className="rounded-full border border-zinc-700 px-3 py-1 text-[10px] font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
          >
            {s}
          </button>
        ))}
      </div>

      {sent && best && (
        <div className="mt-3 rounded-xl border border-[#D7FF3E]/30 bg-[#D7FF3E]/[0.05] p-3.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D7FF3E]">
            Resposta para: “{sent}”
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{best.answer}</p>
          {best.action && best.actionLabel && (
            <button
              onClick={() => onNavigate(best.action!)}
              className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-[#D7FF3E] px-3 py-1.5 text-[11px] font-extrabold text-black transition-all hover:brightness-110"
            >
              <BoltIcon className="h-3.5 w-3.5" />
              Testar Agora — {best.actionLabel}
            </button>
          )}
        </div>
      )}
      {sent && !best && (
        <p className="mt-3 rounded-xl border border-dashed border-zinc-700 px-4 py-5 text-center text-sm text-zinc-500">
          Não encontrei uma resposta para “{sent}”. Tente perguntar sobre estoque, taxas, promoções, funcionários,
          WhatsApp, divulgação ou plano.
        </p>
      )}
    </section>
  );
}

/* ===================== Manual Resumido ===================== */

const MANUAL: { title: string; steps: string[]; action: PageId; actionLabel: string }[] = [
  {
    title: "1. Manter o estoque vivo (giro rápido)",
    steps: [
      "Chegou reposição: conecte o sistema (A), importe a planilha (B) ou lance no balcão (C).",
      "Vendeu: a baixa cai em vitrine, plataformas e WhatsApp no mesmo segundo.",
      "Peça acabando: o Radar avisa — crie a promoção e divulgue com o link.",
    ],
    action: "painel",
    actionLabel: "Abrir Estoque & Conexão",
  },
  {
    title: "2. Ajustar preços e taxas",
    steps: [
      "Defina o Preço Base da Loja uma vez (Espelho de Produtos).",
      "Ajuste o % de cada plataforma na frente da tabela — tudo recalcula na hora.",
      "Confira o preço praticado e o líquido em cada canal antes de publicar.",
    ],
    action: "precos",
    actionLabel: "Abrir Taxas & Preços",
  },
  {
    title: "3. Rodar promoção e divulgar",
    steps: [
      "Geral: página Promoção Unificada (um clique replica nos canais).",
      "Por produto: Espelho/Radar → Promocionar esta peça → escolher % ou preço livre.",
      "Divulgação: WhatsApp/Copiar com o link da vitrine — o log registra tudo.",
    ],
    action: "promocoes",
    actionLabel: "Abrir Promoções",
  },
  {
    title: "4. Atender e vender (funcionários)",
    steps: [
      "Entrar na conta: Tela Principal → Contas dos Funcionários → nome + PIN.",
      "Balcão: escolher peça/tamanho → Preço Normal ou desconto manual → PIN.",
      "WhatsApp: puxar dados da peça, responder o cliente e Fechar Venda desta Conversa.",
    ],
    action: "painel",
    actionLabel: "Ir para a Tela Principal (Contas dos Funcionários)",
  },
  {
    title: "5. Acompanhar resultados",
    steps: [
      "Total geral vendido e vendas de hoje no topo do Painel do Patrão.",
      "Ranking por funcionário com meta, status e comissão acumulada.",
      "Log de mensagens: tudo o que foi divulgado fica registrado.",
    ],
    action: "painel",
    actionLabel: "Abrir Desempenho & Logs",
  },
];

function ManualSection({ onNavigate }: { onNavigate: (p: PageId) => void }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <ChartIcon className="h-4 w-4 text-[#D7FF3E]" />
        Manual Resumido — o fluxo do dia a dia com atalhos &quot;Testar Agora&quot;
      </h2>
      {MANUAL.map((m) => (
        <div key={m.title} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">{m.title}</h3>
          <ol className="mt-2 space-y-1 text-xs leading-relaxed text-zinc-300">
            {m.steps.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#D7FF3E]/15 text-[9px] font-black text-[#D7FF3E]">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
          <button
            onClick={() => onNavigate(m.action)}
            className="mt-3 flex items-center gap-1.5 rounded-lg bg-[#D7FF3E] px-3 py-1.5 text-[11px] font-extrabold text-black transition-all hover:brightness-110"
          >
            <BoltIcon className="h-3.5 w-3.5" />
            Testar Agora — {m.actionLabel}
          </button>
        </div>
      ))}
    </section>
  );
}

/* ===================== Plano Recorrente ===================== */

const PLANOS = [
  {
    name: "Essencial",
    price: "Grátis (demonstração)",
    features: [
      "Vitrine Online + estoque unificado",
      "Sincronização A (webhook), B (planilha) e C (balcão)",
      "Abas Shopee, Shein, Mercado Livre e Instagram",
      "Painel do Patrão completo desta demonstração",
    ],
    current: true,
  },
  {
    name: "Plus",
    price: "R$ 49,90/mês",
    features: [
      "Tudo do Essencial",
      "Integrações reais com Bling/Tiny e marketplaces",
      "Relatórios semanais por e-mail para o patrão",
      "Backup automático na nuvem",
    ],
    current: false,
  },
  {
    name: "Turbo",
    price: "R$ 99,90/mês",
    features: [
      "Tudo do Plus",
      "IA avançada de precificação e recomendações",
      "Multi-loja com equipe ilimitada",
      "Suporte prioritário com atendimento em 1h",
    ],
    current: false,
  },
];

function PlanoSection() {
  const { state } = useStore();
  const { push } = useToast();
  const pieces = state.products.reduce((a, p) => a + totalStock(p), 0);
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <MegaphoneIcon className="h-4 w-4 text-[#D7FF3E]" />
        Plano Recorrente da plataforma
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {PLANOS.map((p) => (
          <div
            key={p.name}
            className={`rounded-2xl border p-4 ${
              p.current ? "border-[#D7FF3E]/60 bg-[#D7FF3E]/[0.05]" : "border-zinc-800 bg-zinc-900/60"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wide text-white">{p.name}</h3>
              {p.current && (
                <span className="rounded-full bg-[#D7FF3E] px-2 py-0.5 text-[9px] font-extrabold uppercase text-black">
                  Plano atual
                </span>
              )}
            </div>
            <p className="mt-1 text-lg font-black text-[#D7FF3E]">{p.price}</p>
            <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-zinc-300">
              {p.features.map((f, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-[#D7FF3E]">•</span>
                  {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() =>
                push(
                  p.current
                    ? `Plano ${p.name} ativo na demonstração — estoque ${pieces} peças sincronizadas`
                    : `Demonstração: troca para o plano ${p.name} seria feita pelo gateway de pagamento`,
                  "info",
                )
              }
              className={`mt-3 w-full rounded-xl px-3 py-2 text-xs font-extrabold transition-all ${
                p.current
                  ? "border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 text-[#D7FF3E]"
                  : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              }`}
            >
              {p.current ? "Plano ativo" : `Assinar ${p.name}`}
            </button>
          </div>
        ))}
      </div>
      <p className="text-[10px] leading-relaxed text-zinc-500">
        Os planos são ilustrativos desta demonstração. Em produção, conecte o gateway de pagamento da loja para
        ativar a cobrança recorrente.
      </p>
    </section>
  );
}
