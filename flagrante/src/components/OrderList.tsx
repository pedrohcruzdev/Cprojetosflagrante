"use client";

import type { Order, OrderStatus } from "@/lib/types";
import { TruckIcon } from "./icons";

export const CHANNEL_BADGE: Record<string, string> = {
  Shopee: "border-[#EE4D2D]/40 bg-[#EE4D2D]/10 text-[#ffa07a]",
  Shein: "border-white/40 bg-white/10 text-white",
  "Mercado Livre": "border-[#FFE600]/40 bg-[#FFE600]/10 text-[#FFE600]",
  Instagram: "border-[#E1306C]/40 bg-[#E1306C]/10 text-[#ff8ab5]",
  Balcão: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  WhatsApp: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
};

export const STATUS_STYLE: Record<OrderStatus, string> = {
  "Aguardando envio": "border-amber-400/40 bg-amber-400/10 text-amber-300",
  "Em rota": "border-sky-400/40 bg-sky-400/10 text-sky-300",
  Entregue: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
};

export function nextStatus(s: OrderStatus): OrderStatus | null {
  if (s === "Aguardando envio") return "Em rota";
  if (s === "Em rota") return "Entregue";
  return null;
}

interface OrderListProps {
  orders: Order[];
  emptyText: string;
  /** botão de avanço de status (fila de separação/envio) */
  onAdvance?: (orderId: string, next: OrderStatus) => void;
}

/**
 * Lista de pedidos — usada como fila de separação/envio e como
 * Feed Unificado de Saídas e Entregas em todas as páginas.
 */
export function OrderList({ orders, emptyText, onAdvance }: OrderListProps) {
  if (orders.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-700 py-8 text-center text-sm text-zinc-500">
        {emptyText}
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {orders.map((o) => {
        const next = nextStatus(o.status);
        return (
          <li
            key={o.id}
            className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 lg:flex-row lg:items-center lg:gap-3"
          >
            <span className="shrink-0 font-mono text-[11px] text-zinc-500">
              {new Date(o.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}
            </span>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${CHANNEL_BADGE[o.channel]}`}
            >
              {o.channel}
            </span>
            <span className="min-w-0 flex-1 text-xs text-zinc-200">
              Saiu {o.qty} {o.productName} <b className="text-zinc-400">({o.size})</b> na{" "}
              <b>{o.channel === "Balcão" ? "loja física (balcão)" : o.channel}</b> → {o.note}.
              <span className="ml-1 text-zinc-500">• {o.sku}</span>
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${STATUS_STYLE[o.status]}`}>
                {o.status}
              </span>
              {onAdvance && next && (
                <button
                  onClick={() => onAdvance(o.id, next)}
                  title={`Avançar pedido para "${next}"`}
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-700 px-2 py-1 text-[10px] font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                >
                  <TruckIcon className="h-3.5 w-3.5" />
                  {next === "Em rota" ? "Em rota" : "Entregue"}
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
