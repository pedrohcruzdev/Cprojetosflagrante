"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "../toast";
import { brl, round2, totalStock, vitrinePriceOf } from "@/lib/format";
import { renderTemplate, TEMPLATE_DEFAULTS, templateVarsOf, vitrineLink, type TemplateId } from "@/lib/divulgacao";
import { buildShareWhatsAppUrl } from "@/lib/whatsapp";
import type { DivulgaKind, Product } from "@/lib/types";
import { BoltIcon, CopyIcon, MegaphoneIcon, WhatsAppIcon } from "../icons";

const CHIPS = [10, 20, 30, 40];

/** Copia o texto usando a Clipboard API com fallback antigo (mesmo padrão do painel) */
export async function copyToClipboard(text: string): Promise<boolean> {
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

/** Tipo de mensagem por modelo usado no log de divulgação do patrão */
export function kindOfTemplate(t: TemplateId): DivulgaKind {
  return t === "novidade" ? "novidade" : t === "promo" ? "promocao" : "ultimas";
}

/**
 * Painel inline de promoção e divulgação INDIVIDUAL de um produto específico:
 * desconto % ou preço promocional livre, ativação em um clique (replicada nas
 * plataformas com proteção de margem pelas taxas de cada canal) e disparo
 * imediato da divulgação com o link direto da vitrine — tudo registrado no log
 * de mensagens do patrão.
 */
export function PromoInline({ product }: { product: Product }) {
  const { dispatch } = useStore();
  const { push } = useToast();
  const [price, setPrice] = useState("");

  const onPromo = !!product.promo?.active && product.promo.price > 0;
  const esgotado = totalStock(product) === 0;
  const link = vitrineLink();

  const message = (template: TemplateId) =>
    renderTemplate(
      TEMPLATE_DEFAULTS[template],
      templateVarsOf(product, link),
    );

  const logDivulga = (template: TemplateId, channel: string) => {
    dispatch({
      type: "DIVULGA_LOG",
      entry: {
        kind: kindOfTemplate(template),
        productName: product.name,
        channel,
        author: "Patrão",
        message: message(template),
        link,
      },
    });
  };

  const activatePct = (d: number) => {
    dispatch({ type: "PROMO_SET", productId: product.id, active: true, kind: "percent", value: d });
    push(
      `Promoção individual ativada: ${product.name} — −${d}% na loja (${brl(round2(product.price * (1 - d / 100)))}) replicada nas plataformas com proteção de margem`,
    );
  };

  const activatePrice = (v: number) => {
    dispatch({ type: "PROMO_SET", productId: product.id, active: true, kind: "price", value: v });
    push(`Promoção individual ativada: ${product.name} — preço promocional ${brl(v)} na loja e nos canais com taxa corrigida`);
  };

  const deactivate = () => {
    dispatch({ type: "PROMO_SET", productId: product.id, active: false });
    push(`Promoção desativada em todas as plataformas: ${product.name} voltou ao preço de ${brl(product.price)}`);
  };

  const commitPrice = () => {
    const parsed = Number(price.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= product.price) {
      push("Digite um preço promocional menor que o preço original da loja.", "error");
      return;
    }
    activatePrice(round2(parsed));
    setPrice("");
  };

  const divulgarWhatsApp = (template: TemplateId) => {
    logDivulga(template, "WhatsApp");
    push("Divulgação registrada no log do patrão — o WhatsApp abre com o texto e o link da vitrine");
  };

  const divulgarCopy = async (template: TemplateId) => {
    const ok = await copyToClipboard(message(template));
    if (ok) {
      logDivulga(template, "Copiar (Stories/Grupos)");
      push("Texto com o link da vitrine copiado e registrado no log");
    } else {
      push("Não foi possível copiar automaticamente — selecione e copie manualmente.", "error");
    }
  };

  return (
    <div className="rounded-xl border border-[#D7FF3E]/25 bg-black/60 p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#D7FF3E]">
        <BoltIcon className="h-3.5 w-3.5" />
        Promoção e divulgação desta peça específica
      </p>
      {esgotado && (
        <p className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
          Peça esgotada — repõe o estoque antes de promocionar (a vitrine esconde e os anúncios saem do ar sozinhos).
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {CHIPS.map((d) => (
          <button
            key={d}
            onClick={() => activatePct(d)}
            disabled={esgotado}
            className="rounded-lg border border-zinc-600 px-2.5 py-1.5 text-[11px] font-extrabold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E] disabled:opacity-40"
          >
            −{d}%
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-zinc-700" aria-hidden />
        <div className="flex items-center gap-1">
          <div className="relative">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-zinc-500">
              R$
            </span>
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^\d,.]/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && commitPrice()}
              placeholder="preço livre"
              inputMode="decimal"
              aria-label="Preço promocional livre para esta peça"
              className="w-28 rounded-lg border border-zinc-600 bg-black py-1.5 pl-8 pr-2 text-[11px] font-extrabold text-white outline-none focus:border-[#D7FF3E]"
            />
          </div>
          <button
            onClick={commitPrice}
            disabled={esgotado}
            className="rounded-lg bg-[#D7FF3E] px-2.5 py-1.5 text-[11px] font-extrabold text-black transition-all hover:brightness-110 disabled:opacity-40"
          >
            Ativar
          </button>
        </div>
        {onPromo && (
          <button
            onClick={deactivate}
            className="rounded-lg border border-red-400/50 bg-red-400/10 px-2.5 py-1.5 text-[11px] font-extrabold text-red-300 transition-colors hover:bg-red-400/20"
          >
            Desativar promoção
          </button>
        )}
      </div>

      {onPromo && (
        <p className="mt-2 text-[11px] font-bold text-zinc-300">
          Promo ativa: vitrine {brl(vitrinePriceOf(product))} • replicada nas plataformas com a taxa corrigida de
          cada canal — proteção de margem aplicada.
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <a
          href={buildShareWhatsAppUrl(message(onPromo ? "promo" : "novidade"))}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => divulgarWhatsApp(onPromo ? "promo" : "novidade")}
          className="flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-[11px] font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.98]"
        >
          <WhatsAppIcon className="h-3.5 w-3.5" />
          Divulgar no WhatsApp
        </a>
        <button
          onClick={() => divulgarCopy(onPromo ? "promo" : "novidade")}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-600 px-3 py-1.5 text-[11px] font-extrabold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
        >
          <CopyIcon className="h-3.5 w-3.5" />
          Copiar p/ Stories
        </button>
        <span className="flex items-center gap-1 text-[10px] text-zinc-500">
          <MegaphoneIcon className="h-3 w-3" />
          mensagem com nome, preço e o link direto da vitrine
        </span>
      </div>
    </div>
  );
}
