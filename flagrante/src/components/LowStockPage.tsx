"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import { TIP_PROMOCOES, TIP_PROMO_UNIFICADA } from "@/lib/tips-content";
import { CHANNELS } from "@/lib/data";
import {
  brl,
  channelModeOf,
  channelNetOf,
  channelPctOf,
  channelPriceOf,
  channelPromoPriceOf,
  promoDiscountPctOf,
  round2,
  totalStock,
} from "@/lib/format";
import { buildPromoMessage, buildShareWhatsAppUrl } from "@/lib/whatsapp";
import { DIVULGACAO_SKU_KEY, vitrineLink } from "@/lib/divulgacao";
import type { Product } from "@/lib/types";
import type { PageId } from "./NavBar";
import { BoltIcon, WhatsAppIcon, InstagramIcon, CheckIcon, MegaphoneIcon } from "./icons";

const CHIP_DESCONTOS = [10, 20, 30, 40];

/**
 * Página "Promoção Unificada & Poucas Unidades" — um clique ativa a promoção na loja
 * e replica nas plataformas com proteção de margem; desligar na loja (ou esgotar o
 * estoque) desativa em todos os canais automaticamente.
 */
export function LowStockPage({
  onNavigate,
  onHome,
}: {
  onNavigate?: (p: PageId) => void;
  onHome?: () => void;
}) {
  const { state, dispatch } = useStore();
  const { products, settings } = state;
  const { push } = useToast();
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const limite = settings.lowStockThreshold;
  const desconto = settings.promoDiscountPct;

  const low = products
    .filter((p) => totalStock(p) > 0 && totalStock(p) <= limite)
    .sort((a, b) => totalStock(a) - totalStock(b));

  const unified = [...products]
    .sort((a, b) => {
      const aActive = a.promo?.active ? 0 : 1;
      const bActive = b.promo?.active ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      const aLow = totalStock(a) > 0 && totalStock(a) <= limite ? 0 : 1;
      const bLow = totalStock(b) > 0 && totalStock(b) <= limite ? 0 : 1;
      if (aLow !== bLow) return aLow - bLow;
      return totalStock(a) - totalStock(b);
    });

  const setLimite = (n: number) =>
    dispatch({ type: "SETTINGS_SET", settings: { lowStockThreshold: Math.max(1, Math.min(10, n || 1)) } });

  const setDesconto = (n: number) =>
    dispatch({ type: "SETTINGS_SET", settings: { promoDiscountPct: Math.max(5, Math.min(70, n || 20)) } });

  const activatePct = (p: Product, d: number) => {
    dispatch({ type: "PROMO_SET", productId: p.id, active: true, kind: "percent", value: d });
    push(
      `Promoção ativada: ${p.name} — −${d}% na loja (${brl(round2(p.price * (1 - d / 100)))}) replicada em Shopee, Shein, Mercado Livre e Instagram com proteção de margem`,
    );
  };

  const activatePrice = (p: Product, v: number) => {
    dispatch({ type: "PROMO_SET", productId: p.id, active: true, kind: "price", value: v });
    push(`Promoção ativada: ${p.name} — preço promocional ${brl(v)} na loja e nos canais com taxa corrigida`);
  };

  const deactivate = (p: Product) => {
    dispatch({ type: "PROMO_SET", productId: p.id, active: false });
    push(`Promoção desativada em todos os canais: ${p.name} voltou ao preço de ${brl(p.price)}`);
  };

  const commitPriceDraft = (p: Product) => {
    const raw = priceDrafts[p.id];
    if (!raw) return;
    const parsed = Number(raw.replace(/\./g, "").replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0 && parsed < p.price) {
      activatePrice(p, round2(parsed));
    } else {
      push("Digite um preço promocional menor que o preço original da loja.", "error");
    }
    setPriceDrafts((prev) => ({ ...prev, [p.id]: "" }));
  };

  /** Abre a Central de Divulgação já com esta peça pré-selecionada */
  const divulgar = (p: Product) => {
    try {
      window.sessionStorage.setItem(DIVULGACAO_SKU_KEY, p.sku);
    } catch {
      // sessionStorage indisponível: segue sem pré-seleção
    }
    onNavigate?.("divulgacao");
  };

  const copyCaption = async (p: Product) => {
    const sizes = sizesLeft(p);
    const msg = promoMessage(p, sizes);
    try {
      await navigator.clipboard.writeText(msg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = msg;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    push("Legenda copiada — cole nos Stories ou no post do Instagram");
    dispatch({
      type: "DIVULGA_LOG",
      entry: {
        kind: "ultimas",
        productName: p.name,
        channel: "Copiar (Stories/Grupos)",
        author: "Loja (Patrão)",
        message: msg,
        link: vitrineLink(),
      },
    });
  };

  const sizesLeft = (p: Product) =>
    Object.entries(p.stock)
      .filter(([, qty]) => qty > 0)
      .map(([size, qty]) => `${size} (${qty} un.)`)
      .join(", ");

  const promoMessage = (p: Product, sizes: string) => {
    // mensagem com o LINK DIRETO DA VITRINE (não tenta anexar foto via link do WhatsApp)
    const link = vitrineLink();
    return buildPromoMessage(p.name, sizes, p.price, p.promo?.active && p.promo.price > 0 ? p.promo.price : promoPriceOf(p), totalStock(p), link);
  };

  const promoPriceOf = (p: Product) => round2(p.price * (1 - desconto / 100));

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-[72px]">
          {onHome && (
            <div className="mb-2 flex justify-end">
              <BackHome onClick={onHome} />
            </div>
          )}
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            <BoltIcon className="h-3.5 w-3.5" />
            Ativação automática com proteção de margem
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Promoção Unificada &amp; Poucas Unidades
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Um clique ativa a promoção na loja e replica nas plataformas com o preço corrigido pela taxa de
            cada canal — desligou na loja ou esgotou, sai de todos os canais automaticamente.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        {/* Controles gerais */}
        <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-zinc-300">Considerar acabando quando restarem até</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setLimite(limite - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
              >
                −
              </button>
              <span className="w-10 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 py-1 text-center text-sm font-extrabold text-[#D7FF3E]">
                {limite}
              </span>
              <button
                onClick={() => setLimite(limite + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
              >
                +
              </button>
              <span className="text-xs font-bold text-zinc-300">unidade(s)</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-zinc-300">Desconto padrão do botão promocional:</span>
            <div className="flex gap-1">
              {[10, 20, 30, 40].map((d) => (
                <button
                  key={d}
                  onClick={() => setDesconto(d)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold transition-colors ${
                    desconto === d
                      ? "border-[#D7FF3E] bg-[#D7FF3E] text-black"
                      : "border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                  }`}
                >
                  {d}%
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Bloco explicativo logo abaixo da função */}
        <HelpCard {...TIP_PROMO_UNIFICADA} />

        {/* 1) Promoção Unificada — todos os produtos */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <BoltIcon className="h-4 w-4 text-[#D7FF3E]" />
            Promoção Unificada — loja + plataformas lado a lado
          </h2>

          {unified.map((p) => {
            const active = p.promo?.active && p.promo.price > 0;
            const storePromo = active ? p.promo!.price : 0;
            const discount = promoDiscountPctOf(p);
            const stock = totalStock(p);
            const isLow = stock > 0 && stock <= limite;
            const waMsg = promoMessage(p, sizesLeft(p));
            const waUrl = buildShareWhatsAppUrl(waMsg);
            const draft = priceDrafts[p.id] ?? "";

            return (
              <section key={p.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-white">{p.name}</h3>
                      {active ? (
                        <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                          Promo ativa em todos os canais
                        </span>
                      ) : (
                        <span className="rounded-full bg-zinc-700 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-zinc-300">
                          Sem promoção
                        </span>
                      )}
                      {isLow && (
                        <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                          Poucas unidades — {stock} restante(s)
                        </span>
                      )}
                      {stock === 0 && (
                        <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-red-300">
                          Esgotado — promoção fora do ar nos canais
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      <span className="font-mono">{p.sku}</span> • Preço Original{" "}
                      <b className="text-zinc-200">{brl(p.price)}</b> • restam{" "}
                      <b className={stock === 1 ? "text-red-400" : "text-amber-300"}>{stock} unidade(s)</b>
                    </p>
                    {active && (
                      <p className="mt-1 text-xs text-zinc-300">
                        Promoção definida por{" "}
                        <b className="text-[#D7FF3E]">
                          {p.promo!.kind === "percent"
                            ? `${p.promo!.value}% de desconto`
                            : `preço promocional ${brl(p.promo!.value)}`}
                        </b>{" "}
                        — loja vende a <b className="text-[#D7FF3E]">{brl(storePromo)}</b> (−{discount}%)
                      </p>
                    )}
                  </div>

                  {/* Controles de ativação */}
                  <div className="flex shrink-0 flex-col gap-2 lg:items-end">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        % desconto:
                      </span>
                      {CHIP_DESCONTOS.map((d) => (
                        <button
                          key={d}
                          onClick={() => activatePct(p, d)}
                          title={`Ativar promoção com ${d}% de desconto na loja e nos canais`}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                            active && p.promo!.kind === "percent" && p.promo!.value === d
                              ? "border-[#D7FF3E] bg-[#D7FF3E] text-black"
                              : "border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                          }`}
                        >
                          {d}%
                        </button>
                      ))}
                      <div className="flex items-center gap-1">
                        <input
                          value={draft}
                          onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitPriceDraft(p);
                          }}
                          onBlur={() => commitPriceDraft(p)}
                          placeholder="R$ preço"
                          inputMode="decimal"
                          className="w-20 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs font-bold text-white outline-none focus:border-[#D7FF3E]"
                          aria-label={`Preço promocional fixo para ${p.name}`}
                        />
                        <span className="text-[10px] text-zinc-500">⏎</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {active && (
                        <>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 rounded-xl bg-[#25D366] px-3.5 py-2 text-xs font-extrabold text-white transition-all hover:brightness-110"
                          >
                            <WhatsAppIcon className="h-4 w-4" />
                            Disparar no WhatsApp
                          </a>
                          <button
                            onClick={() => copyCaption(p)}
                            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E1306C] to-[#F77737] px-3.5 py-2 text-xs font-extrabold text-white transition-all hover:brightness-110"
                          >
                            <InstagramIcon className="h-4 w-4" />
                            Copiar para Stories
                          </button>
                          <button
                            onClick={() => divulgar(p)}
                            title="Abrir a Central de Divulgação com esta peça e o link da vitrine"
                            className="flex items-center gap-2 rounded-xl border border-zinc-600 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                          >
                            <MegaphoneIcon className="h-4 w-4" />
                            Divulgar
                          </button>
                          <button
                            onClick={() => deactivate(p)}
                            className="flex items-center gap-2 rounded-xl border border-zinc-600 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors hover:border-red-400/60 hover:text-red-300"
                          >
                            <CheckIcon className="h-4 w-4" />
                            Desativar em todos os canais
                          </button>
                        </>
                      )}
                      {!active && stock > 0 && (
                        <>
                          <button
                            onClick={() => activatePct(p, desconto)}
                            className="flex items-center gap-2 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
                          >
                            <BoltIcon className="h-4 w-4" />
                            Ativar com {desconto}% OFF (1 clique)
                          </button>
                          <button
                            onClick={() => divulgar(p)}
                            title="Abrir a Central de Divulgação com esta peça e o link da vitrine"
                            className="flex items-center gap-2 rounded-xl border border-zinc-600 px-3.5 py-2.5 text-xs font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                          >
                            <MegaphoneIcon className="h-4 w-4" />
                            Divulgar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Preços lado a lado */}
                {active ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    <PromoPriceCell
                      label="Na Loja (Vitrine/Balcão)"
                      dot="bg-[#D7FF3E]"
                      original={p.price}
                      promo={storePromo}
                      net={storePromo}
                      protected_={true}
                      note="sem taxa de canal"
                    />
                    {CHANNELS.map((c) => {
                      const pct = channelPctOf(settings, c.id);
                      const mode = channelModeOf(settings, c.id);
                      const origCanal = channelPriceOf(p, c.id, pct, mode);
                      const promoCanal = channelPromoPriceOf(p, c.id, pct, mode) ?? origCanal;
                      const net = channelNetOf(promoCanal, storePromo, pct, mode);
                      const protegido = net >= storePromo - 0.01;
                      return (
                        <PromoPriceCell
                          key={c.id}
                          label={c.name}
                          dot={c.dot}
                          original={origCanal}
                          promo={promoCanal}
                          net={net}
                          protected_={protegido}
                          note={pct === 0 ? "canal direto (sem taxa)" : `líquido após ${pct}% (${mode})`}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg border border-dashed border-zinc-700 px-3 py-2 text-[11px] text-zinc-500">
                    Ative com um clique (chips de % ou preço fixo) para publicar o desconto na vitrine e nos
                    canais — os preços de cada plataforma aparecem aqui lado a lado.
                  </p>
                )}
              </section>
            );
          })}
        </section>

        {/* 2) Fila de Poucas Unidades (queima rápida com disparo) */}
        <section className="space-y-3 pt-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <BoltIcon className="h-4 w-4 text-[#D7FF3E]" />
            Fila de Poucas Unidades — disparo relâmpago
          </h2>
          <HelpCard {...TIP_PROMOCOES} />

          {low.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-zinc-700 py-10 text-center text-sm text-zinc-500">
              Nada acabando agora — estoque saudável em todas as peças. Aumente o limite acima para ver mais itens.
            </p>
          ) : (
            <div className="space-y-3">
              {low.map((p) => {
                const sizes = sizesLeft(p);
                const active = p.promo?.active && p.promo.price > 0;
                const currentPromo = active ? p.promo!.price : promoPriceOf(p);
                const msg = promoMessage(p, sizes);
                const waUrl = buildShareWhatsAppUrl(msg);
                return (
                  <section key={p.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-white">{p.name}</h3>
                          {active ? (
                            <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                              Queima ativa
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                              Sem promoção
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-zinc-400">
                          <span className="font-mono">{p.sku}</span> • restam{" "}
                          <b className={totalStock(p) === 1 ? "text-red-400" : "text-amber-300"}>
                            {totalStock(p)} unidade(s)
                          </b>{" "}
                          — {sizes}
                        </p>
                        <p className="mt-1 text-sm">
                          {active ? (
                            <>
                              <span className="text-zinc-500 line-through">{brl(p.price)}</span>{" "}
                              <b className="text-[#D7FF3E]">{brl(p.promo!.price)}</b>{" "}
                              <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-extrabold text-red-300">
                                QUEIMA / ÚLTIMAS UNIDADES na vitrine
                              </span>
                            </>
                          ) : (
                            <>
                              Preço atual <b>{brl(p.price)}</b> → com {desconto}% OFF fica{" "}
                              <b className="text-[#D7FF3E]">{brl(currentPromo)}</b>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                        {!active ? (
                          <button
                            onClick={() => activatePct(p, desconto)}
                            className="flex items-center justify-center gap-2 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
                          >
                            <BoltIcon className="h-4 w-4" />
                            Ativar Preço Promocional
                          </button>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-extrabold text-white transition-all hover:brightness-110"
                            >
                              <WhatsAppIcon className="h-4 w-4" />
                              Disparar no WhatsApp (Lista VIP)
                            </a>
                            <button
                              onClick={() => copyCaption(p)}
                              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E1306C] to-[#F77737] px-4 py-2.5 text-xs font-extrabold text-white transition-all hover:brightness-110"
                            >
                              <InstagramIcon className="h-4 w-4" />
                              Copiar para Stories
                            </button>
                            <button
                              onClick={() => divulgar(p)}
                              title="Abrir a Central de Divulgação com esta peça e o link da vitrine"
                              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-600 px-4 py-2.5 text-xs font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                            >
                              <MegaphoneIcon className="h-4 w-4" />
                              Divulgar
                            </button>
                            <button
                              onClick={() => deactivate(p)}
                              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-600 px-4 py-2.5 text-xs font-bold text-zinc-300 transition-colors hover:border-red-400/60 hover:text-red-300"
                            >
                              <CheckIcon className="h-4 w-4" />
                              Desativar promoção
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Mensagem pronta */}
                    <div className="mt-3 rounded-lg border border-zinc-700/60 bg-black p-3">
                      <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Mensagem pronta de oferta relâmpago (WhatsApp Lista VIP / Stories)
                      </p>
                      <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-zinc-300">{msg}</pre>
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

/** Célula de preço lado a lado: original → promocional + líquido estimado + selo de margem */
function PromoPriceCell({
  label,
  dot,
  original,
  promo,
  net,
  protected_,
  note,
}: {
  label: string;
  dot: string;
  original: number;
  promo: number;
  net: number;
  protected_: boolean;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-black/40 p-2.5">
      <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-zinc-400">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden />
        {label}
      </p>
      <p className="mt-1 text-[11px] text-zinc-500">
        <span className="line-through">{brl(original)}</span>
      </p>
      <p className="text-sm font-extrabold text-[#D7FF3E]">{brl(promo)}</p>
      <p className="mt-0.5 text-[10px] text-zinc-500">{note}</p>
      <p
        className={`mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
          protected_ ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-300"
        }`}
      >
        {protected_ ? "margem protegida" : "líquido abaixo da loja"}
      </p>
      <p className="text-[10px] text-zinc-500">líquido ≈ {brl(net)}</p>
    </div>
  );
}
