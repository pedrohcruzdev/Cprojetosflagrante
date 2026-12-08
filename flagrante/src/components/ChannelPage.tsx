"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { OrderList } from "./OrderList";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import type { PageId } from "./NavBar";
import { channelConfig, categoryLabel } from "@/lib/data";
import {
  brl,
  channelModeOf,
  channelNetOf,
  channelPctOf,
  channelPriceOf,
  channelPromoPriceOf,
  channelSellingPriceOf,
  promoDiscountPctOf,
  randomAvailableVariant,
  totalStock,
} from "@/lib/format";
import { downloadCsv, exportFilename, shopeeCsv, sheinCsv, mlCsv, instaCsv, promoCsv, promoFilename } from "@/lib/csv";
import type { ExportVariant, PromoExportRow } from "@/lib/csv";
import type { ChannelId, OrderChannel, OrderStatus } from "@/lib/types";
import { TIP_SHOPEE, TIP_SHEIN, TIP_ML, TIP_INSTAGRAM, tipPromoCanal } from "@/lib/tips-content";
import type { HelpContent } from "./HelpCard";
import { DownloadIcon, BoltIcon, RefreshIcon, StoreIcon, WhatsAppIcon, InstagramIcon } from "./icons";

const TIP_BY_CHANNEL: Record<ChannelId, HelpContent> = {
  shopee: TIP_SHOPEE,
  shein: TIP_SHEIN,
  ml: TIP_ML,
  instagram: TIP_INSTAGRAM,
};

interface ChannelPageProps {
  channel: ChannelId;
  onNavigate: (p: PageId) => void;
  onHome?: () => void;
}

export function ChannelPage({ channel, onNavigate, onHome }: ChannelPageProps) {
  const { state, dispatch } = useStore();
  const { products, orders, settings } = state;
  const { push } = useToast();
  const cfg = channelConfig(channel);
  const tip = TIP_BY_CHANNEL[channel];
  const pct = channelPctOf(settings, channel);
  const mode = channelModeOf(settings, channel);

  const [minStock, setMinStock] = useState(settings.marketplaceMinStock);

  const variants = useMemo(
    () =>
      products.flatMap((p) => {
        const selling = channelSellingPriceOf(p, channel, pct, mode);
        return Object.entries(p.stock).map(([size, qty]) => ({
          sku: p.sku,
          name: p.name,
          category: categoryLabel(p.category),
          size,
          price: selling.price,
          original: selling.original,
          onPromo: selling.onPromo,
          qty,
        }));
      }),
    [products, channel, pct, mode],
  );

  const apto = variants.filter((v) => v.qty >= minStock);
  const belowMin = variants.filter((v) => v.qty > 0 && v.qty < minStock);
  const soldOut = variants.filter((v) => v.qty === 0);
  const channelOrders = orders.filter((o) => o.channel === orderChannelOf(channel));

  /** Produtos com a Promoção Unificada ativa e com estoque — prontos para sincronizar/exportar */
  const promoProducts = products.filter((p) => p.promo?.active && p.promo.price > 0 && totalStock(p) > 0);

  const exportPromoCsv = () => {
    const rows: PromoExportRow[] = promoProducts.flatMap((p) => {
      const origCanal = channelPriceOf(p, channel, pct, mode);
      const promoCanal = channelPromoPriceOf(p, channel, pct, mode) ?? origCanal;
      const net = channelNetOf(promoCanal, p.promo!.price, pct, mode);
      return Object.entries(p.stock)
        .filter(([, qty]) => qty > 0)
        .map(([size, qty]) => ({
          sku: p.sku,
          name: p.name,
          size,
          original: origCanal,
          promo: promoCanal,
          discountPct: promoDiscountPctOf(p),
          qty,
          net,
        }));
    });
    downloadCsv(promoFilename(channel), promoCsv(cfg.name, rows));
    dispatch({
      type: "LOG_ADD",
      entry: {
        origin: channel === "instagram" ? "Instagram" : channelOriginLabel(channel),
        updated: rows.length,
        paused: 0,
        detail: `Planilha de promoções ${cfg.name} gerada: ${rows.length} variante(s) com preço promocional protegido por margem`,
      },
    });
    push(`Planilha de promoções ${cfg.name} gerada com ${rows.length} variante(s) — pronta para subir no portal`);
  };

  const setMin = (n: number) => setMinStock(Math.max(1, Math.min(50, n || 1)));

  const syncNow = () => {
    dispatch({
      type: "LOG_ADD",
      entry: {
        origin: channel === "instagram" ? "Instagram" : channelOriginLabel(channel),
        updated: apto.length,
        paused: belowMin.length + soldOut.length,
        detail: `Sincronização manual ${cfg.name}: ${apto.length} anúncio(s) ativo(s), ${belowMin.length} abaixo do mínimo, ${soldOut.length} esgotado(s) — estoque único aplicado ao canal`,
      },
    });
    push(
      `${cfg.name} sincronizada: ${apto.length} anúncio(s) ativo(s), ${belowMin.length + soldOut.length} pausado(s) — espelho do estoque único`,
    );
  };

  const exportCsv = () => {
    const exp: ExportVariant[] = apto.map((v) => ({ ...v }));
    const csv =
      channel === "shopee" ? shopeeCsv(exp)
      : channel === "shein" ? sheinCsv(exp)
      : channel === "ml" ? mlCsv(exp)
      : instaCsv(exp);
    downloadCsv(exportFilename(channel), csv);
    dispatch({
      type: "LOG_ADD",
      entry: {
        origin: channel === "instagram" ? "Instagram" : channelOriginLabel(channel),
        updated: exp.length,
        paused: belowMin.length + soldOut.length,
        detail: `Arquivo em lote ${cfg.name} gerado: ${exp.length} variante(s) para publicar, ${belowMin.length + soldOut.length} pausada(s)`,
      },
    });
    push(`Arquivo ${cfg.name} gerado com ${exp.length} variante(s) — pronto para subir no portal`);
  };

  const simulateOrder = () => {
    const pick = randomAvailableVariant(products);
    if (!pick) {
      push("Nenhum produto com estoque disponível para simular pedido.", "error");
      return;
    }
    const target = products.find((p) => p.id === pick.productId)!;
    dispatch({
      type: "ORDER_CREATE",
      channel: orderChannelOf(channel),
      productId: pick.productId,
      size: pick.size,
    });
    push(
      `Pedido ${cfg.name}: 1x ${target.name} (${pick.size}) — estoque caiu em todas as páginas no mesmo segundo`,
    );
  };

  const advance = (orderId: string, next: OrderStatus) => {
    dispatch({ type: "ORDER_STATUS", orderId, status: next });
    push(`Pedido atualizado: agora está "${next}"`);
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      {/* Cabeçalho do canal */}
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-[72px]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-black"
                style={badgeStyle(channel)}
              >
                {badgeLetter(channel)}
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  Conexão ativa • Sincronizada em tempo real
                </p>
                <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
                  Operação {cfg.name}
                </h1>
                <p className="mt-1 text-xs text-zinc-400">
                  Mesmo estoque da Vitrine Online e do balcão — a peça que sai em qualquer canal atualiza todos no mesmo segundo.
                </p>
              </div>
            </div>
            {channel === "instagram" && (
              <div className="flex shrink-0 flex-wrap gap-2">
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E1306C] to-[#F77737] px-4 py-2 text-xs font-extrabold text-white transition-all hover:brightness-110"
                >
                  <InstagramIcon className="h-4 w-4" />
                  Abrir Instagram da Flagrante
                </a>
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-extrabold text-white transition-all hover:brightness-110"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  WhatsApp da loja
                </a>
              </div>
            )}
            {onHome && <BackHome onClick={onHome} className="shrink-0" />}
          </div>

          {/* KPIs do canal */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
            <Kpi value={apto.length} label="Anúncios ativos" />
            <Kpi value={belowMin.length} label="Abaixo do mínimo" warn={belowMin.length > 0} />
            <Kpi value={soldOut.length} label="Esgotados (pausados)" warn={soldOut.length > 0} />
            <Kpi value={promoProducts.length} label="Em promoção agora" />
            <Kpi value={channelOrders.length} label={`Pedidos no ${cfg.name === "Instagram / WhatsApp" ? "canal" : cfg.name}`} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        <HelpCard {...tip} />

        {/* Controles do canal */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-zinc-300">Publicar somente com estoque a partir de</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setMin(minStock - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                >
                  −
                </button>
                <span className="w-10 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 py-1 text-center text-sm font-extrabold text-[#D7FF3E]">
                  {minStock}
                </span>
                <button
                  onClick={() => setMin(minStock + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-600 text-zinc-300 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                >
                  +
                </button>
                <span className="text-xs font-bold text-zinc-300">unidade(s)</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={syncNow}
                className="flex items-center gap-2 rounded-xl border border-zinc-600 px-4 py-2.5 text-xs font-extrabold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
              >
                <RefreshIcon className="h-4 w-4" />
                Sincronizar agora
              </button>
              <button
                onClick={exportCsv}
                disabled={apto.length === 0}
                className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                style={exportBtnStyle(channel)}
              >
                <DownloadIcon className="h-4 w-4" />
                {exportLabel(channel)}
              </button>
            </div>
          </div>

          {/* Tabela de variantes */}
          <div className="mt-3 max-h-[280px] overflow-y-auto rounded-xl border border-zinc-800">
            <table className="w-full min-w-[520px] text-left text-xs">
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
                  const status =
                    v.qty === 0 ? "ESGOTADO" : v.qty < minStock ? "ABAIXO DO MÍNIMO" : "APTO";
                  const statusCls =
                    v.qty === 0
                      ? "bg-red-500/15 text-red-300"
                      : v.qty < minStock
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-emerald-500/15 text-emerald-400";
                  return (
                    <tr key={`${v.sku}-${v.size}-${i}`} className="border-t border-zinc-800/80 text-zinc-200">
                      <td className="max-w-[240px] truncate px-3 py-2">{v.name}</td>
                      <td className="px-3 py-2 font-bold">{v.size}</td>
                      <td className="px-3 py-2">{v.qty} un.</td>
                      <td className="px-3 py-2">
                        {v.onPromo ? (
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="text-zinc-500 line-through">{brl(v.original)}</span>
                            <b className="text-[#D7FF3E]">{brl(v.price)}</b>
                            <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-red-300">
                              promo
                            </span>
                          </span>
                        ) : (
                          brl(v.price)
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${statusCls}`}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">
            Preço do canal calculado a partir do Preço Base da Loja com {pct}% no modo {mode === "acrescentar" ? "acrescentar" : "compensar"} —
            ajuste fino na página <b className="text-zinc-300">Taxas &amp; Preços por Plataforma</b>. Quando a Promoção
            Unificada está ativa, o preço promocional protegido entra no lugar automaticamente. Variantes abaixo do
            mínimo ficam pausadas para não anunciar peça única de balcão; esgotadas saem do arquivo automaticamente.
          </p>
        </section>

        {/* Promoções da Plataforma — só o que está em promoção neste canal */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <BoltIcon className="h-4 w-4 text-[#D7FF3E]" />
            Promoções da Plataforma
          </h3>
          <p className="mb-2 text-xs text-zinc-400">
            Lista apenas os itens com promoção unificada ativa neste canal, já com o preço promocional corrigido
            pela taxa — prontos para sincronizar e exportar.
          </p>
          <HelpCard {...tipPromoCanal(cfg.name)} className="mb-3" />

          {promoProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-700 px-4 py-6 text-center">
              <p className="text-sm text-zinc-500">Nenhuma promoção ativa neste canal agora.</p>
              <button
                onClick={() => onNavigate("promocoes")}
                className="mt-2 text-xs font-extrabold text-[#D7FF3E] underline-offset-2 hover:underline"
              >
                Ativar promoção na página Promoção Unificada →
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="bg-zinc-800 text-zinc-300">
                    <tr>
                      <th className="px-3 py-2 font-bold">Produto</th>
                      <th className="px-3 py-2 font-bold">Estoque</th>
                      <th className="px-3 py-2 font-bold">Preço Original</th>
                      <th className="px-3 py-2 font-bold">Preço Promocional</th>
                      <th className="px-3 py-2 font-bold">Líquido após taxa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {promoProducts.map((p) => {
                      const origCanal = channelPriceOf(p, channel, pct, mode);
                      const promoCanal = channelPromoPriceOf(p, channel, pct, mode) ?? origCanal;
                      const net = channelNetOf(promoCanal, p.promo!.price, pct, mode);
                      const protegido = net >= p.promo!.price - 0.01;
                      return (
                        <tr key={p.id} className="border-t border-zinc-800/80 text-zinc-200">
                          <td className="max-w-[220px] truncate px-3 py-2">
                            {p.name}
                            <span className="ml-1.5 font-mono text-[10px] text-zinc-500">{p.sku}</span>
                          </td>
                          <td className="px-3 py-2">{totalStock(p)} un.</td>
                          <td className="px-3 py-2">
                            <span className="text-zinc-500 line-through">{brl(origCanal)}</span>
                          </td>
                          <td className="px-3 py-2">
                            <b className="text-[#D7FF3E]">{brl(promoCanal)}</b>
                            <span className="ml-1.5 rounded-full bg-red-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-red-300">
                              −{promoDiscountPctOf(p)}%
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {brl(net)}{" "}
                            <span
                              className={`ml-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                                protegido ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-300"
                              }`}
                            >
                              {protegido ? "margem protegida" : "abaixo da loja"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-zinc-500">
                  Desligou na loja ou zerou o estoque? A promoção sai deste canal automaticamente — a lista é ao vivo.
                </p>
                <button
                  onClick={exportPromoCsv}
                  className="flex items-center gap-2 rounded-xl border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-4 py-2 text-xs font-extrabold text-[#D7FF3E] transition-all hover:brightness-110 active:scale-[0.98]"
                >
                  <DownloadIcon className="h-4 w-4" />
                  Exportar Promoções {cfg.name} (.CSV)
                </button>
              </div>
            </>
          )}
        </section>

        {/* Simulador e fila do canal */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
            <BoltIcon className="h-4 w-4 text-[#D7FF3E]" />
            Simulador e Fila de Pedidos do Canal
          </h3>
          <p className="mb-3 text-xs text-zinc-400">
            Simule um pedido pago no {cfg.name}: a peça sai do estoque único e some/pausa em todas as páginas no
            mesmo segundo — vitrine, balcão e demais marketplaces.
          </p>
          <button
            onClick={simulateOrder}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.98] sm:w-auto"
            style={{ backgroundColor: cfg.id === "shein" ? "#333333" : cfg.color }}
          >
            <StoreIcon className="h-4 w-4" />
            {channel === "instagram" ? "Novo Pedido via Instagram/WhatsApp" : `Novo Pedido Recebido na ${cfg.name}`}
          </button>

          <h4 className="mb-2 mt-4 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Pedidos do canal
          </h4>
          <OrderList
            orders={channelOrders}
            emptyText={`Nenhum pedido no ${cfg.name} ainda — simule o primeiro acima.`}
            onAdvance={advance}
          />
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-xs text-zinc-400">
          <span>Quer ajustar taxas, preços e arredondamento deste canal?</span>
          <button
            onClick={() => onNavigate("precos")}
            className="font-extrabold text-[#D7FF3E] underline-offset-2 hover:underline"
          >
            Ir para Taxas &amp; Preços por Plataforma →
          </button>
        </div>
      </main>
    </div>
  );
}

function orderChannelOf(channel: ChannelId): OrderChannel {
  if (channel === "ml") return "Mercado Livre";
  if (channel === "instagram") return "Instagram";
  return channel === "shopee" ? "Shopee" : "Shein";
}

function channelOriginLabel(channel: ChannelId): "Shopee" | "Shein" | "Mercado Livre" {
  if (channel === "shopee") return "Shopee";
  if (channel === "shein") return "Shein";
  return "Mercado Livre";
}

function badgeLetter(channel: ChannelId): string {
  if (channel === "shopee") return "S";
  if (channel === "shein") return "SH";
  if (channel === "ml") return "ML";
  return "IW";
}

function badgeStyle(channel: ChannelId): React.CSSProperties {
  if (channel === "shopee") return { backgroundColor: "#EE4D2D", color: "#fff" };
  if (channel === "shein") return { backgroundColor: "#ffffff", color: "#111111" };
  if (channel === "ml") return { backgroundColor: "#FFE600", color: "#111111" };
  return { background: "linear-gradient(135deg, #E1306C, #F77737)", color: "#fff" };
}

function exportBtnStyle(channel: ChannelId): React.CSSProperties {
  if (channel === "shein") return { backgroundColor: "#ffffff", color: "#111111" };
  return { backgroundColor: channelConfig(channel).color, color: channel === "ml" ? "#111111" : "#ffffff" };
}

function exportLabel(channel: ChannelId): string {
  if (channel === "shopee") return "Gerar Arquivo em Lote Shopee (.CSV)";
  if (channel === "shein") return "Gerar Arquivo em Lote Shein (.CSV)";
  if (channel === "ml") return "Gerar Arquivo em Lote Mercado Livre (.CSV)";
  return "Gerar Lista de Postagem (.CSV)";
}

function Kpi({ value, label, warn = false }: { value: number; label: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
      <p className={`text-2xl font-black tracking-tight ${warn ? "text-red-400" : "text-[#D7FF3E]"}`}>{value}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
    </div>
  );
}
