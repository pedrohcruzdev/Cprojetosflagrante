"use client";

import React, { useMemo } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { BackHome } from "./BackHome";
import { brl } from "@/lib/format";
import type { PageId } from "./NavBar";
import { PlugIcon } from "./icons";

/**
 * Aba exclusiva de uma plataforma extra conectada pelo patrão (ex.: TikTok
 * Shop, Amazon…): visualização dedicada com a taxa/modo do canal, espelho de
 * variantes do estoque único e botão de desconexão (protegido pela Senha do
 * Patrão via gate do App).
 */
export function CustomChannelPage({
  platformId,
  onNavigate,
  onHome,
}: {
  platformId: string;
  onNavigate: (p: PageId) => void;
  onHome: () => void;
}) {
  const { state, dispatch } = useStore();
  const { products, customPlatforms, settings } = state;
  const { push } = useToast();
  const plat = customPlatforms.find((c) => c.id === platformId);

  const variants = useMemo(() => {
    if (!plat) return [];
    return products.flatMap((p) =>
      Object.entries(p.stock).map(([size, qty]) => {
        const manual = p.channelPrices?.[plat.id];
        const base =
          typeof manual === "number" && manual > 0
            ? manual
            : brlRound(p.price * (plat.mode === "compensar" && plat.feePct < 100 ? 1 / (1 - plat.feePct / 100) : 1 + plat.feePct / 100));
        const promoFactor =
          p.promo?.active && p.promo.price > 0 && p.price > 0 ? p.promo.price / p.price : null;
        const selling = promoFactor != null ? brlRound(base * promoFactor) : base;
        return { sku: p.sku, name: p.name, size, qty, base: selling, original: base, onPromo: promoFactor != null };
      }),
    );
  }, [products, plat]);

  if (!plat) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-zinc-950 px-4 text-white">
        <p className="text-center text-sm font-bold">Plataforma não encontrada — ela foi desconectada.</p>
        <BackHome onClick={onHome} />
      </div>
    );
  }

  const apto = variants.filter((v) => v.qty >= settings.marketplaceMinStock);
  const pausados = variants.filter((v) => v.qty > 0 && v.qty < settings.marketplaceMinStock);
  const esgotados = variants.filter((v) => v.qty === 0);
  const onPromo = variants.filter((v) => v.onPromo && v.qty > 0).length;

  const syncNow = () => {
    dispatch({
      type: "LOG_ADD",
      entry: {
        origin: plat.name,
        updated: apto.length,
        paused: pausados.length + esgotados.length,
        detail: `Sincronização manual ${plat.name}: ${apto.length} anúncio(s) ativo(s), ${pausados.length + esgotados.length} pausado(s) — espelho do estoque único`,
      },
    });
    push(`${plat.name} sincronizada: ${apto.length} anúncio(s) ativo(s), ${pausados.length + esgotados.length} pausado(s)`);
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-black text-white"
                style={{ backgroundColor: plat.color }}
              >
                {plat.name.slice(0, 2).toUpperCase()}
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
                  <PlugIcon className="h-3.5 w-3.5" />
                  Plataforma extra conectada • taxa {plat.feePct}% ({plat.mode})
                </p>
                <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">Operação {plat.name}</h1>
                <p className="mt-1 text-xs text-zinc-400">
                  Mesmo estoque da Vitrine Online e do balcão — preços calculados a partir do Preço Base da Loja com a
                  taxa de {plat.feePct}% no modo {plat.mode}.
                </p>
              </div>
            </div>
            <BackHome onClick={onHome} className="shrink-0" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            <Kpi value={apto.length} label="Anúncios ativos" />
            <Kpi value={pausados.length} label="Abaixo do mínimo" warn={pausados.length > 0} />
            <Kpi value={esgotados.length} label="Esgotados (pausados)" warn={esgotados.length > 0} />
            <Kpi value={onPromo} label="Em promoção agora" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-white">Espelho de variantes em {plat.name}</h2>
          <div className="mt-3 max-h-[380px] overflow-y-auto rounded-xl border border-zinc-800">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="sticky top-0 bg-zinc-800 text-zinc-300">
                <tr>
                  <th className="px-3 py-2 font-bold">Produto</th>
                  <th className="px-3 py-2 font-bold">Tam.</th>
                  <th className="px-3 py-2 font-bold">Estoque</th>
                  <th className="px-3 py-2 font-bold">Preço no canal</th>
                  <th className="px-3 py-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v, i) => {
                  const status = v.qty === 0 ? "ESGOTADO" : v.qty < settings.marketplaceMinStock ? "PAUSADO" : "ATIVO";
                  const cls =
                    v.qty === 0
                      ? "bg-red-500/15 text-red-300"
                      : v.qty < settings.marketplaceMinStock
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-emerald-500/15 text-emerald-400";
                  return (
                    <tr key={`${v.sku}-${v.size}-${i}`} className="border-t border-zinc-800/80 text-zinc-200">
                      <td className="max-w-[240px] truncate px-3 py-2">
                        {v.name} <span className="ml-1 font-mono text-[10px] text-zinc-500">{v.sku}</span>
                      </td>
                      <td className="px-3 py-2 font-bold">{v.size}</td>
                      <td className="px-3 py-2">{v.qty} un.</td>
                      <td className="px-3 py-2">
                        {v.onPromo ? (
                          <>
                            <span className="text-zinc-500 line-through">{brl(v.original)}</span>{" "}
                            <b className="text-[#D7FF3E]">{brl(v.base)}</b>
                          </>
                        ) : (
                          brl(v.base)
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${cls}`}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {variants.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-sm text-zinc-500">
                      Nenhuma variante cadastrada ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <button
            onClick={syncNow}
            className="mt-3 rounded-xl px-5 py-2.5 text-sm font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.98]"
            style={{ backgroundColor: plat.color }}
          >
            Sincronizar agora
          </button>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-xs text-zinc-400">
          <span>Quer ajustar a taxa/mode desta plataforma ou desconectá-la?</span>
          <button
            onClick={() => onNavigate("painel")}
            className="font-extrabold text-[#D7FF3E] underline-offset-2 hover:underline"
          >
            Ajustar no Espelho Unificado do Painel do Patrão →
          </button>
        </div>
      </main>
    </div>
  );
}

function brlRound(n: number): number {
  return Math.round(n * 100) / 100;
}

function Kpi({ value, label, warn = false }: { value: number; label: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
      <p className={`text-2xl font-black tracking-tight ${warn ? "text-red-400" : "text-[#D7FF3E]"}`}>{value}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
    </div>
  );
}
