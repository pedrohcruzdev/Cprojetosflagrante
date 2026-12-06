"use client";

import React from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { HelpCard } from "./HelpCard";
import { TIP_PROMOCOES } from "@/lib/tips-content";
import { brl, round2, totalStock } from "@/lib/format";
import { buildPromoMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import type { Product } from "@/lib/types";
import { BoltIcon, WhatsAppIcon, InstagramIcon, CheckIcon } from "./icons";

/** Página "Poucas Unidades & Promoções" — queima de estoque baixo com disparo */
export function LowStockPage() {
  const { state, dispatch } = useStore();
  const { products, settings } = state;
  const { push } = useToast();

  const limite = settings.lowStockThreshold;
  const desconto = settings.promoDiscountPct;

  const low = products
    .filter((p) => totalStock(p) > 0 && totalStock(p) <= limite)
    .sort((a, b) => totalStock(a) - totalStock(b));

  const setLimite = (n: number) =>
    dispatch({ type: "SETTINGS_SET", settings: { lowStockThreshold: Math.max(1, Math.min(10, n || 1)) } });

  const setDesconto = (n: number) =>
    dispatch({ type: "SETTINGS_SET", settings: { promoDiscountPct: Math.max(5, Math.min(70, n || 20)) } });

  const promoPriceOf = (p: Product) => round2(p.price * (1 - desconto / 100));

  const activate = (p: Product) => {
    const promo = promoPriceOf(p);
    dispatch({ type: "PROMO_SET", productId: p.id, active: true, price: promo });
    push(`Promoção ativada: ${p.name} — de ${brl(p.price)} por ${brl(promo)} na vitrine, com selo QUEIMA / ÚLTIMAS UNIDADES`);
  };

  const deactivate = (p: Product) => {
    dispatch({ type: "PROMO_SET", productId: p.id, active: false });
    push(`Promoção desativada: ${p.name} voltou ao preço de ${brl(p.price)}`);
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
  };

  const sizesLeft = (p: Product) =>
    Object.entries(p.stock)
      .filter(([, qty]) => qty > 0)
      .map(([size, qty]) => `${size} (${qty} un.)`)
      .join(", ");

  const promoMessage = (p: Product, sizes: string) => {
    const waLink = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`;
    return buildPromoMessage(p.name, sizes, p.price, p.promo?.active && p.promo.price > 0 ? p.promo.price : promoPriceOf(p), totalStock(p), waLink);
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-[72px]">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
            <BoltIcon className="h-3.5 w-3.5" />
            Queima de estoque baixo
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Poucas Unidades &amp; Promoções
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Tudo que está acabando aparece aqui automaticamente — ative preço promocional e dispare a oferta
            relâmpago com dois cliques.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        <HelpCard {...TIP_PROMOCOES} />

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
            <span className="text-xs font-bold text-zinc-300">Desconto do botão promocional:</span>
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

        {/* Lista de acabando */}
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
              const waUrl = buildWhatsAppUrl(settings.whatsappNumber, msg);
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
                          onClick={() => activate(p)}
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
      </main>
    </div>
  );
}
