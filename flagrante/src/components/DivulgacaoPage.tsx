"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import { TIP_DIVULGACAO } from "@/lib/tips-content";
import {
  DIVULGACAO_SKU_KEY,
  TEMPLATE_DEFAULTS,
  TEMPLATE_LIST,
  loadTemplates,
  renderTemplate,
  saveTemplates,
  templateVarsOf,
  vitrineLink,
  type TemplateId,
} from "@/lib/divulgacao";
import { buildShareWhatsAppUrl } from "@/lib/whatsapp";
import { brl, totalStock, vitrinePriceOf } from "@/lib/format";
import type { Product } from "@/lib/types";
import type { PageId } from "./NavBar";
import {
  BoltIcon,
  CopyIcon,
  LinkIcon,
  MegaphoneIcon,
  RefreshIcon,
  SearchIcon,
  WhatsAppIcon,
} from "./icons";

/** Copia o texto usando a Clipboard API com fallback antigo (mesmo padrão do resto do painel) */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

/** Legenda das variáveis usadas nos modelos editáveis */
const VARS_LEGEND: { token: string; meaning: string }[] = [
  { token: "{produto}", meaning: "Nome da peça" },
  { token: "{tamanhos}", meaning: "Tamanhos disponíveis em estoque (sem listar grade zerada)" },
  { token: "{preco}", meaning: "Preço praticado na loja agora (promocional quando há promoção)" },
  { token: "{precoAntigo}", meaning: "Preço normal da loja (tabela)" },
  { token: "{precoPromo}", meaning: "Preço promocional da loja" },
  { token: "{desconto}", meaning: "% de desconto da promoção" },
  { token: "{unidades}", meaning: "Unidades totais em estoque" },
  { token: "{link}", meaning: "Link direto da vitrine" },
  { token: "{loja}", meaning: "Nome da loja" },
  { token: "{lugar}", meaning: "Cidade/local da loja" },
];

/**
 * Página "Divulgação & Mensagens Prontas" — central de divulgação rápida:
 * escolhe a peça, escolhe um dos três modelos prontos (novidade, promoção ou
 * últimas unidades) e envia no WhatsApp (ou copia) com o link direto da vitrine.
 * Nome, tamanhos em estoque (sem grade zerada) e preço entram automaticamente.
 */
export function DivulgacaoPage({ onNavigate, onHome }: { onNavigate?: (p: PageId) => void; onHome?: () => void }) {
  const { state, dispatch } = useStore();
  const { products } = state;
  const { push } = useToast();

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    // Botões "Divulgar" de outras telas pré-selecionam a peça via sessionStorage.
    // Esta página só monta depois da hidratação, então a leitura síncrona é segura.
    if (typeof window === "undefined") return null;
    try {
      const sku = window.sessionStorage.getItem(DIVULGACAO_SKU_KEY);
      if (!sku) return null;
      window.sessionStorage.removeItem(DIVULGACAO_SKU_KEY);
      const found = state.products.find(
        (p) => p.sku.trim().toUpperCase() === sku.trim().toUpperCase(),
      );
      return found ? found.id : null;
    } catch {
      return null;
    }
  });
  const [query, setQuery] = useState("");
  const [activeTemplate, setActiveTemplate] = useState<TemplateId>("novidade");
  const [drafts, setDrafts] = useState<Record<TemplateId, string>>(
    () => loadTemplates() ?? TEMPLATE_DEFAULTS,
  );
  const [copied, setCopied] = useState<"text" | "link" | null>(null);
  // Link direto da vitrine (client-only — a vitrine é a própria raiz do app)
  const link = vitrineLink();

  const selected = useMemo(
    () => products.find((p) => p.id === selectedId) ?? null,
    [products, selectedId],
  );

  /** Giro rápido primeiro: promo ativa, depois poucas unidades, esgotadas por último */
  const sorted = useMemo(() => {
    const stockOf = (p: Product) => totalStock(p);
    return [...products].sort((a, b) => {
      const pa = a.promo?.active && a.promo.price > 0 ? 0 : 1;
      const pb = b.promo?.active && b.promo.price > 0 ? 0 : 1;
      if (pa !== pb) return pa - pb;
      const ea = stockOf(a) === 0 ? 1 : 0;
      const eb = stockOf(b) === 0 ? 1 : 0;
      if (ea !== eb) return ea - eb;
      return stockOf(a) - stockOf(b);
    });
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
    );
  }, [sorted, query]);

  const vars = useMemo(
    () => (selected ? templateVarsOf(selected, link) : null),
    [selected, link],
  );

  const promoAtiva = !!selected?.promo?.active && selected.promo.price > 0;
  const esgotado = selected != null && totalStock(selected) === 0;
  const finalText = vars ? renderTemplate(drafts[activeTemplate], vars) : "";
  const activeMeta = TEMPLATE_LIST.find((t) => t.id === activeTemplate);

  const setDraft = (id: TemplateId, text: string) => {
    const next = { ...drafts, [id]: text };
    setDrafts(next);
    saveTemplates(next);
  };

  const restoreDefaults = () => {
    if (!window.confirm("Restaurar os três modelos padrão? Suas personalizações serão perdidas.")) {
      return;
    }
    setDrafts(TEMPLATE_DEFAULTS);
    saveTemplates(TEMPLATE_DEFAULTS);
    push("Modelos padrão restaurados: novidade, promoção e últimas unidades", "info");
  };

  const copyFinal = async () => {
    if (!finalText) return;
    const ok = await copyToClipboard(finalText);
    if (ok) {
      setCopied("text");
      window.setTimeout(() => setCopied(null), 1800);
      push("Texto com o link da vitrine copiado — cole no grupo, lista ou Status do WhatsApp");
      logDivulga("Copiar (Stories/Grupos)");
    } else {
      push("Não foi possível copiar automaticamente — selecione o texto e copie manualmente.", "error");
    }
  };

  /** Registra no log do patrão toda mensagem de divulgação gerada/disparada */
  const logDivulga = (channel: string) => {
    if (!selected || !finalText) return;
    dispatch({
      type: "DIVULGA_LOG",
      entry: {
        kind: activeTemplate === "novidade" ? "novidade" : activeTemplate === "promo" ? "promocao" : "ultimas",
        productName: selected.name,
        channel,
        author: "Loja (Patrão)",
        message: finalText,
        link,
      },
    });
  };

  const copyLink = async () => {
    if (!link) return;
    const ok = await copyToClipboard(link);
    if (ok) {
      setCopied("link");
      window.setTimeout(() => setCopied(null), 1800);
      push("Link direto da vitrine copiado");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      {/* Cabeçalho da função de Divulgação / Mensagens Prontas */}
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-[72px]">
          {onHome && (
            <div className="mb-2 flex justify-end">
              <BackHome onClick={onHome} />
            </div>
          )}
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            <MegaphoneIcon className="h-3.5 w-3.5" />
            Divulgação rápida com link direto da vitrine
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Divulgação &amp; Mensagens Prontas
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Escolha a peça, escolha o modelo (novidade, promoção ou últimas unidades) e envie no WhatsApp
            com o link da vitrine pronto — nome, tamanhos disponíveis e preço entram automaticamente.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        {/* Bloco explicativo embutido logo abaixo do título da função */}
        <HelpCard {...TIP_DIVULGACAO} />

        {/* 1. Escolha a peça */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#D7FF3E] text-xs font-black text-black">
              1
            </span>
            Escolha a peça para divulgar
          </h2>

          <div className="relative mt-3">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busca por nome ou SKU (ex.: CAM-001, boné)..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-[#D7FF3E]"
            />
          </div>

          <div className="mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-zinc-700 py-8 text-center text-sm text-zinc-500">
                Nenhuma peça encontrada com &quot;{query}&quot;.
              </p>
            )}
            {filtered.map((p) => {
              const stock = totalStock(p);
              const promo = p.promo?.active && p.promo.price > 0;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                    selectedId === p.id
                      ? "border-[#D7FF3E] bg-[#D7FF3E]/10"
                      : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.image}
                    alt={`Foto da peça ${p.name}`}
                    className="h-12 w-12 shrink-0 rounded-lg border border-zinc-700 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">{p.name}</p>
                    <p className="text-[11px] text-zinc-500">
                      <span className="font-mono">{p.sku}</span> •{" "}
                      {promo ? (
                        <>
                          <span className="line-through">{brl(p.price)}</span>{" "}
                          <b className="text-[#D7FF3E]">{brl(vitrinePriceOf(p))}</b>
                        </>
                      ) : (
                        <>{brl(p.price)}</>
                      )}{" "}
                      • <b className={stock === 0 ? "text-red-400" : stock <= 2 ? "text-amber-400" : "text-zinc-400"}>{stock} un.</b>
                    </p>
                  </div>
                  {promo && (
                    <span className="shrink-0 rounded-full bg-red-500 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                      Promo ativa
                    </span>
                  )}
                  {stock > 0 && stock <= 2 && (
                    <span className="shrink-0 rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-amber-300">
                      Últimas
                    </span>
                  )}
                  {stock === 0 && (
                    <span className="shrink-0 rounded-full bg-red-500/15 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-red-300">
                      Esgotado
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Modelo + envio */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#D7FF3E] text-xs font-black text-black">
              2
            </span>
            Escolha o modelo e divulgue
          </h2>

          <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {TEMPLATE_LIST.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTemplate(t.id)}
                className={`rounded-xl border p-2.5 text-left transition-colors ${
                  activeTemplate === t.id
                    ? "border-[#D7FF3E] bg-[#D7FF3E]/10"
                    : "border-zinc-700 bg-zinc-900 hover:border-zinc-500"
                }`}
              >
                <span
                  className={`block text-xs font-black ${
                    activeTemplate === t.id ? "text-[#D7FF3E]" : "text-zinc-200"
                  }`}
                >
                  {t.label}
                </span>
                <span className="mt-0.5 block text-[10px] leading-snug text-zinc-400">{t.desc}</span>
              </button>
            ))}
          </div>

          {!selected ? (
            <p className="mt-3 rounded-xl border border-dashed border-zinc-700 px-4 py-10 text-center text-sm text-zinc-500">
              Escolha uma peça acima — a mensagem sai com nome, tamanhos disponíveis, preço (normal ou
              promocional) e o link direto da vitrine.
            </p>
          ) : (
            <>
              {/* Avisos contextuais */}
              {esgotado && (
                <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
                  Peça esgotada — repõe o estoque antes de divulgar: a vitrine esconde as peças sem
                  estoque e os anúncios saem do ar nos canais.
                </p>
              )}
              {activeTemplate === "promo" && !promoAtiva && !esgotado && (
                <div className="mt-3 flex flex-col gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-200 sm:flex-row sm:items-center sm:justify-between">
                  <p className="font-bold">
                    Esta peça não está com promoção ativa — o modelo Promoção Ativa mostra preço antigo e
                    promocional. Ative em um clique na página de Promoções.
                  </p>
                  {onNavigate && (
                    <button
                      onClick={() => onNavigate("promocoes")}
                      className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-extrabold text-black transition-all hover:brightness-110"
                    >
                      <BoltIcon className="h-3.5 w-3.5" />
                      Ativar promoção
                    </button>
                  )}
                </div>
              )}

              <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
                {/* Modelo editável */}
                <div className="rounded-xl border border-zinc-700 bg-zinc-800/40 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                      Modelo editável — {activeMeta?.label}
                    </p>
                    <button
                      onClick={restoreDefaults}
                      title="Restaurar os três modelos padrão"
                      className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-zinc-400 transition-colors hover:text-[#D7FF3E]"
                    >
                      <RefreshIcon className="h-3.5 w-3.5" />
                      Restaurar padrão
                    </button>
                  </div>
                  <textarea
                    value={drafts[activeTemplate]}
                    onChange={(e) => setDraft(activeTemplate, e.target.value)}
                    rows={13}
                    aria-label={`Modelo de mensagem ${activeMeta?.label} (editável)`}
                    className="w-full rounded-lg border border-zinc-700 bg-black p-3 text-xs leading-relaxed text-zinc-200 outline-none focus:border-[#D7FF3E]"
                  />
                  <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
                    Personalize à vontade — fica salvo neste navegador. As variáveis são preenchidas
                    automaticamente com os dados da peça escolhida:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {VARS_LEGEND.map((v) => (
                      <span
                        key={v.token}
                        title={v.meaning}
                        className="rounded-md border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#D7FF3E]"
                      >
                        {v.token}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Mensagem final + envio */}
                <div className="rounded-xl border border-[#D7FF3E]/30 bg-black p-3">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[#D7FF3E]">
                    Mensagem pronta — nome, tamanhos, preço e o link da vitrine
                  </p>
                  <pre className="max-h-[300px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 font-sans text-[11px] leading-relaxed text-zinc-200">
                    {finalText || "—"}
                  </pre>

                  <div className="mt-2 flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2">
                    <LinkIcon className="h-3.5 w-3.5 shrink-0 text-[#D7FF3E]" />
                    <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-300">
                      {link || "—"}
                    </span>
                    <button
                      onClick={copyLink}
                      className="shrink-0 rounded-md border border-zinc-700 px-2 py-1 text-[10px] font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                    >
                      {copied === "link" ? "Copiado!" : "Copiar link"}
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <a
                      href={finalText ? buildShareWhatsAppUrl(finalText) : undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => logDivulga("WhatsApp")}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.98]"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      Abrir no WhatsApp
                    </a>
                    <button
                      onClick={copyFinal}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-xs font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
                    >
                      <CopyIcon className="h-4 w-4" />
                      {copied === "text" ? "Copiado!" : "Copiar Texto / Link"}
                    </button>
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
                    &quot;Abrir no WhatsApp&quot; abre o app com o texto já preenchido — você escolhe o grupo, a
                    lista ou o Status. Prefere colar depois? Use &quot;Copiar Texto / Link&quot;.
                  </p>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
