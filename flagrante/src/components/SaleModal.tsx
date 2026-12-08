"use client";

import React, { useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { brl, parseTypedNumber, typedFromNumber } from "@/lib/format";
import type { Employee, Product, SaleOrigin, SaleScanMode } from "@/lib/types";
import { KeyIcon, BoltIcon, CheckIcon, ScanBarcodeIcon, AlertIcon } from "./icons";

/** Contexto de auditoria da entrada da peça (etiqueta lida x lançamento manual) */
export interface SaleAuditContext {
  scanMode: SaleScanMode;
  manualReason?: string;
  manualPhoto?: string;
}

/**
 * Fechamento de venda do funcionário (Balcão ou WhatsApp dele).
 * - Botão "Preço Normal": restaura/preenche o preço vigente da peça;
 * - Caixa editável ao lado: funcionário digita o valor fechado com o cliente
 *   quando der um desconto exclusivo naquela venda avulsa;
 * - A edição vale apenas para ESTA venda (não muda o preço cadastrado na
 *   vitrine ou nas plataformas) e o histórico registra Preço Normal x
 *   Desconto Manual (preço original x valor fechado);
 * - Confirmada com o PIN do funcionário: baixa no estoque unificado na hora,
 *   meta e comissão entram automaticamente e a tela permanece estável.
 */
export function SaleModal({
  product,
  size,
  origin,
  employee,
  customer,
  audit,
  onClose,
}: {
  product: Product;
  size: string;
  origin: SaleOrigin;
  employee: Employee;
  /** nome do cliente (venda no WhatsApp) */
  customer?: string;
  /** auditoria da entrada: etiqueta lida ou lançamento sem leitura (motivo/foto) */
  audit?: SaleAuditContext;
  onClose: () => void;
}) {
  const { dispatch } = useStore();
  const { push } = useToast();
  const stock = product.stock[size] ?? 0;

  /** modo de leitura: explícito pelo fluxo do balcão, ou remota (WhatsApp) = sem etiqueta física */
  const scanMode: SaleScanMode = audit?.scanMode ?? (origin === "WhatsApp" ? "manual" : "etiqueta");
  const manualReason =
    audit?.manualReason ??
    (scanMode === "manual" && origin === "WhatsApp" ? "Venda remota pelo WhatsApp (sem etiqueta física)" : undefined);
  const manualPhoto = audit?.manualPhoto;

  /** preço vigente: promocional quando a peça está em promoção na vitrine */
  const vigente = useMemo(
    () => (product.promo?.active && product.promo.price > 0 ? product.promo.price : product.price),
    [product],
  );

  const [priceInput, setPriceInput] = useState<string>(() => typedFromNumber(vigente));
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pinRef = useRef<HTMLInputElement>(null);

  const parsed = parseTypedNumber(priceInput);
  const validPrice = Number.isFinite(parsed) && parsed > 0;
  const manual = validPrice && Math.abs(parsed - vigente) > 0.009;
  const commissionPreview = validPrice ? (parsed * employee.commissionPct) / 100 : 0;

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (stock <= 0) {
      setError("Peça sem estoque neste tamanho.");
      return;
    }
    if (!validPrice) {
      setError("Digite um valor válido para fechar a venda.");
      return;
    }
    if (pin.trim() !== employee.pin) {
      setError(`PIN incorreto. Confirme a venda com o seu PIN, ${employee.name.split(" ")[0]}.`);
      setPin("");
      pinRef.current?.focus();
      return;
    }
    dispatch({
      type: "SALE_CREATE",
      productId: product.id,
      size,
      origin,
      employeeId: employee.id,
      finalPrice: Math.round(parsed * 100) / 100,
      mode: manual ? "manual" : "normal",
      customer,
      scanMode,
      ...(scanMode === "manual" ? { manualReason, ...(manualPhoto ? { manualPhoto } : {}) } : {}),
    });
    push(
      `Venda registrada (${origin}): 1x ${product.name} (${size}) por ${brl(parsed)} — ${
        manual ? "desconto manual" : "preço normal"
      } • ${scanMode === "manual" ? "Venda Sem Leitura — vai para a conferência do patrão" : "Etiqueta Lida ✓"} • estoque atualizado em todas as plataformas • comissão ${brl(commissionPreview)}`,
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
          Fechar venda • {origin}
        </p>
        <h2 className="mt-0.5 text-lg font-black tracking-tight text-white">{product.name}</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Tamanho <b className="text-white">{size}</b>
          {customer ? (
            <>
              {" "}
              • Cliente <b className="text-white">{customer}</b>
            </>
          ) : null}{" "}
          • {stock > 0 ? (
            <b className={stock <= 2 ? "text-amber-400" : "text-emerald-400"}>{stock} un. em estoque</b>
          ) : (
            <b className="text-red-400">esgotado</b>
          )}
        </p>

        {/* Selo de auditoria: como a peça entrou nesta venda */}
        {scanMode === "etiqueta" ? (
          <p className="mt-2 flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-[11px] font-extrabold text-emerald-300">
            <ScanBarcodeIcon className="h-3.5 w-3.5" />
            Etiqueta Lida — entrada confirmada pelo leitor/câmera
          </p>
        ) : (
          <div className="mt-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
              <AlertIcon className="h-3.5 w-3.5" />
              Venda Sem Leitura — vinculada ao seu PIN ({employee.name})
            </p>
            <p className="mt-0.5 text-[10px] font-bold text-amber-200/80">Motivo: {manualReason}</p>
            {manualPhoto && (
              <div className="mt-2 flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={manualPhoto}
                  alt="Foto da etiqueta/peça registrada na auditoria"
                  className="h-14 w-14 rounded-lg border border-amber-400/50 object-cover"
                />
                <p className="text-[10px] text-amber-200/80">foto da etiqueta/peça anexada à auditoria</p>
              </div>
            )}
            <p className="mt-1 text-[10px] leading-relaxed text-amber-200/70">
              A venda não trava o caixa: sai normal para o cliente e o patrão confere depois no Painel.
            </p>
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
            {error}
          </p>
        )}

        <form onSubmit={confirm} className="mt-4 space-y-3">
          {/* Preço Normal + caixa editável */}
          <div className="rounded-xl border border-zinc-700 bg-zinc-800/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                Preço Normal (vigente agora)
              </p>
              <span className="rounded-full bg-[#D7FF3E]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#D7FF3E]">
                {brl(vigente)}
              </span>
            </div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setPriceInput(typedFromNumber(vigente));
                  setError(null);
                }}
                title="Preencher/restaurar o preço vigente da peça"
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-3 py-2 text-xs font-extrabold text-[#D7FF3E] transition-all hover:brightness-110"
              >
                <BoltIcon className="h-3.5 w-3.5" />
                Preço Normal
              </button>
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-500">
                  R$
                </span>
                <input
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value.replace(/[^\d,.-]/g, ""))}
                  inputMode="decimal"
                  aria-label="Valor fechado com o cliente (editável para desconto exclusivo)"
                  className="w-full rounded-lg border border-zinc-600 bg-black py-2 pl-9 pr-3 text-sm font-extrabold text-white outline-none transition-colors focus:border-[#D7FF3E]"
                />
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
              Desconto exclusivo desta venda? Digite o valor fechado na caixa — o preço cadastrado na vitrine e nas
              plataformas não muda.
            </p>
            {validPrice && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                {manual ? (
                  <>
                    <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-amber-300">
                      Desconto Manual nesta venda
                    </span>
                    <span className="text-zinc-400">
                      original {brl(vigente)} → fechado <b className="text-white">{brl(parsed)}</b>
                    </span>
                  </>
                ) : (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-400">
                    Saiu no Preço Normal
                  </span>
                )}
                <span className="text-zinc-400">
                  • Comissão ({employee.commissionPct}%): <b className="text-[#D7FF3E]">{brl(commissionPreview)}</b>
                </span>
              </div>
            )}
          </div>

          {/* PIN do funcionário */}
          <div className="relative">
            <KeyIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              ref={pinRef}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              placeholder={`Confirme com o PIN de ${employee.name}`}
              className="w-full rounded-xl border border-zinc-700 bg-black py-2.5 pl-10 pr-4 text-sm tracking-[0.4em] text-white outline-none transition-colors placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={stock <= 0}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40"
            >
              <CheckIcon className="h-4 w-4" />
              Confirmar venda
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
            Ao confirmar: baixa no estoque unificado em todas as plataformas, venda vinculada a {employee.name} com
            origem &quot;{origin}&quot;, meta e comissão atualizadas na hora — a tela continua estável, sem sair
            automático.
          </p>
        </form>
      </div>
    </div>
  );
}
