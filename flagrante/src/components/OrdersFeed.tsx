"use client";

import React from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { OrderList } from "./OrderList";
import { SyncLog } from "./SyncLog";
import { HelpCard } from "./HelpCard";
import { TIP_PEDIDOS } from "@/lib/tips-content";
import { randomAvailableVariant } from "@/lib/format";
import type { Order, OrderChannel, OrderStatus } from "@/lib/types";
import { BoltIcon } from "./icons";

const SIM_BUTTONS: { channel: OrderChannel; label: string; cls: string }[] = [
  { channel: "Shopee", label: "Novo Pedido na Shopee", cls: "bg-[#EE4D2D] text-white hover:brightness-110" },
  { channel: "Shein", label: "Novo Pedido na Shein", cls: "bg-white text-black hover:bg-zinc-200" },
  { channel: "Mercado Livre", label: "Novo Pedido no Mercado Livre", cls: "bg-[#FFE600] text-black hover:brightness-95" },
  { channel: "Balcão", label: "Venda no Balcão", cls: "bg-emerald-500 text-black hover:brightness-110" },
];

export function OrdersFeed() {
  const { state, dispatch } = useStore();
  const { products, orders } = state;
  const { push } = useToast();

  const simulate = (channel: OrderChannel) => {
    const pick = randomAvailableVariant(products);
    if (!pick) {
      push("Nenhum produto com estoque disponível para simular pedido.", "error");
      return;
    }
    const target = products.find((p) => p.id === pick.productId)!;
    dispatch({ type: "ORDER_CREATE", channel, productId: pick.productId, size: pick.size });
    push(
      `Pedido ${channel}: 1x ${target.name} (${pick.size}) — estoque caiu em todas as páginas no mesmo segundo`,
    );
  };

  const advance = (orderId: string, next: OrderStatus) => {
    dispatch({ type: "ORDER_STATUS", orderId, status: next });
    push(`Pedido atualizado: agora está "${next}"`);
  };

  const pending = orders.filter((o) => o.status !== "Entregue");

  return (
    <div className="space-y-4">
      {/* Simulador de pedidos de todos os canais */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
        <header className="mb-1">
          <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">
            <BoltIcon className="h-4 w-4 text-[#D7FF3E]" />
            Simulador de Pedidos — Todos os Canais
          </h3>
        </header>

        <HelpCard className="mb-4 mt-2" {...TIP_PEDIDOS} />

        <p className="mb-3 text-xs text-zinc-400">
          Cada pedido simulado (ou venda real futura) <b className="text-zinc-200">tira 1 unidade do estoque único</b> e
          atualiza a Vitrine Online, a Shopee, a Shein, o Mercado Livre e o Instagram/WhatsApp no mesmo segundo.
        </p>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SIM_BUTTONS.map((b) => (
            <button
              key={b.channel}
              onClick={() => simulate(b.channel)}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold transition-all active:scale-[0.98] ${b.cls}`}
            >
              <BoltIcon className="h-4 w-4" />
              {b.label}
            </button>
          ))}
        </div>
      </section>

      {/* Fila de separação/envio */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
        <h3 className="mb-1 text-sm font-extrabold uppercase tracking-wide text-white">
          Fila de Separação e Envio
        </h3>
        <p className="mb-3 text-xs text-zinc-400">
          Pedidos que ainda não foram entregues — avance o status conforme separa e despacha.
        </p>
        <OrderList
          orders={pending}
          emptyText="Nenhum pedido em aberto. Tudo entregue — ou nenhum pedido simulado ainda."
          onAdvance={advance}
        />
      </section>

      {/* Feed Unificado de Saídas e Entregas */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
        <h3 className="mb-1 text-sm font-extrabold uppercase tracking-wide text-white">
          Feed Unificado de Saídas e Entregas
        </h3>
        <p className="mb-3 text-xs text-zinc-400">
          Em tempo real, de onde saiu cada peça — loja física, Shopee, Shein, Mercado Livre ou Instagram/WhatsApp —
          e o efeito no estoque de todos os canais.
        </p>
        <OrderList orders={orders} emptyText="Nenhuma saída registrada ainda." />
      </section>

      <SyncLog />
    </div>
  );
}
