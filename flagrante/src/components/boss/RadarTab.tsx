"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "../toast";
import { HelpCard } from "../HelpCard";
import { PromoInline } from "./PromoInline";
import { brl, parseTypedNumber, round2, totalStock } from "@/lib/format";
import { TIP_RADAR } from "@/lib/tips-content";
import type { Product } from "@/lib/types";
import { BoltIcon, RadarIcon, PackageXIcon } from "../icons";

const DIAS_PARADO = 7;

/**
 * Radar de Produtos Parados (não estão vendendo há 7 dias ou nunca venderam) e
 * Produtos Acabando (estoque no limite). Cada linha tem campo LIVRE para o
 * patrão digitar o preço promocional que quiser e ativar a promoção na hora —
 * respeitando as taxas das plataformas (proteção de margem do cálculo por
 * canal) — além da divulgação imediata com o link da vitrine.
 */
export function RadarTab() {
  const { state, dispatch } = useStore();
  const { products, settings, orders } = state;
  const { push } = useToast();
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const limite = settings.lowStockThreshold;

  /** última venda do produto em qualquer canal (pedidos) */
  const lastSaleOf = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) => {
      const cur = map.get(o.productId);
      if (cur == null || o.time > cur) map.set(o.productId, o.time);
    });
    return map;
  }, [orders]);

  /** referência de "agora" capturada uma única vez (evita impureza na renderização) */
  const [nowTs] = useState(() => Date.now());

  const diasSemVenda = (p: Product): number | null => {
    const last = lastSaleOf.get(p.id);
    const ref = last ?? p.createdAt;
    const dias = Math.floor((nowTs - ref) / 86400000);
    return last ? dias : null; // null = nunca vendeu desde o cadastro
  };

  const parados = useMemo(
    () =>
      products
        .filter((p) => totalStock(p) > 0)
        .filter((p) => {
          const dias = diasSemVenda(p);
          return dias == null || dias >= DIAS_PARADO;
        })
        .sort((a, b) => (diasSemVenda(b) ?? 9999) - (diasSemVenda(a) ?? 9999)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, orders],
  );

  const acabando = useMemo(
    () =>
      products
        .filter((p) => totalStock(p) > 0 && totalStock(p) <= limite)
        .sort((a, b) => totalStock(a) - totalStock(b)),
    [products, limite],
  );

  const setLimite = (n: number) =>
    dispatch({ type: "SETTINGS_SET", settings: { lowStockThreshold: Math.max(1, Math.min(10, n || 1)) } });

  const commit = (p: Product) => {
    const raw = priceDrafts[p.id];
    if (raw == null) return;
    const parsed = parseTypedNumber(raw);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= p.price) {
      push("Digite um preço promocional livre (menor que o preço original da loja).", "error");
      return;
    }
    dispatch({ type: "PROMO_SET", productId: p.id, active: true, kind: "price", value: round2(parsed) });
    push(
      `Promoção ativada na hora: ${p.name} — preço livre ${brl(parsed)} na loja e nas plataformas com as taxas corrigidas`,
    );
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[p.id];
      return next;
    });
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
          <RadarIcon className="h-4 w-4 text-[#D7FF3E]" />
          Radar de Produtos Parados e Acabando
        </h2>
        <HelpCard {...TIP_RADAR} className="mt-2" />
      </div>

      {/* Parados */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <PackageXIcon className="h-4 w-4 text-amber-400" />
          Produtos Parados — sem venda há {DIAS_PARADO} dias ou nunca venderam ({parados.length})
        </h3>
        {parados.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-zinc-700 px-4 py-6 text-center text-sm text-zinc-500">
            Nenhuma peça parada no momento — bom giro!
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {parados.map((p) => (
              <RadarRow key={p.id} p={p} priceDrafts={priceDrafts} setPriceDrafts={setPriceDrafts} commit={commit} dias={diasSemVenda(p)} />
            ))}
          </div>
        )}
      </div>

      {/* Acabando */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
            <BoltIcon className="h-4 w-4 text-[#D7FF3E]" />
            Produtos Acabando — no limite do estoque ({acabando.length})
          </h3>
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
            limite:
            <button
              onClick={() => setLimite(limite - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-600 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
            >
              −
            </button>
            <span className="rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-2 py-0.5 text-[#D7FF3E]">{limite}</span>
            <button
              onClick={() => setLimite(limite + 1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-600 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
            >
              +
            </button>
            un.
          </div>
        </div>
        {acabando.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-zinc-700 px-4 py-6 text-center text-sm text-zinc-500">
            Nenhuma peça no limite com o limite atual.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {acabando.map((p) => (
              <RadarRow key={p.id} p={p} priceDrafts={priceDrafts} setPriceDrafts={setPriceDrafts} commit={commit} dias={diasSemVenda(p)} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function RadarRow({
  p,
  priceDrafts,
  setPriceDrafts,
  commit,
  dias,
}: {
  p: Product;
  priceDrafts: Record<string, string>;
  setPriceDrafts: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  commit: (p: Product) => void;
  dias: number | null;
}) {
  const [open, setOpen] = useState(false);
  const stock = totalStock(p);
  const onPromo = !!p.promo?.active && p.promo.price > 0;
  return (
    <div className="rounded-xl border border-zinc-800 bg-black/40 p-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-white">{p.name}</p>
          <p className="text-[10px] text-zinc-500">
            <span className="font-mono">{p.sku}</span> • {brl(p.price)} •{" "}
            <b className={stock <= 2 ? "text-amber-400" : "text-zinc-300"}>{stock} un.</b> •{" "}
            {dias == null ? (
              <b className="text-amber-300">nunca vendeu desde o cadastro</b>
            ) : (
              <b className="text-amber-300">sem venda há {dias} dia(s)</b>
            )}
            {onPromo && <b className="text-[#D7FF3E]"> • promo ativa: {brl(p.promo!.price)}</b>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="relative">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-zinc-500">
              R$
            </span>
            <input
              value={priceDrafts[p.id] ?? ""}
              onChange={(e) =>
                setPriceDrafts((prev) => ({ ...prev, [p.id]: e.target.value.replace(/[^\d,.]/g, "") }))
              }
              onKeyDown={(e) => e.key === "Enter" && commit(p)}
              placeholder="preço promocional livre"
              inputMode="decimal"
              aria-label={`Preço promocional livre para ${p.name}`}
              className="w-40 rounded-lg border border-zinc-600 bg-black py-1.5 pl-8 pr-2 text-[11px] font-extrabold text-white outline-none focus:border-[#D7FF3E]"
            />
          </div>
          <button
            onClick={() => commit(p)}
            className="rounded-lg bg-[#D7FF3E] px-3 py-1.5 text-[11px] font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
          >
            Ativar promoção na hora
          </button>
          <button
            onClick={() => setOpen(!open)}
            className="rounded-lg border border-zinc-600 px-3 py-1.5 text-[11px] font-extrabold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
          >
            {open ? "Fechar divulgação" : "Promoção & divulgação"}
          </button>
        </div>
      </div>
      {open && (
        <div className="mt-2.5">
          <PromoInline product={p} />
        </div>
      )}
    </div>
  );
}
