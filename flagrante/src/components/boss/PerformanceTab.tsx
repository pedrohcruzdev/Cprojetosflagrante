"use client";

import React, { useMemo } from "react";
import { useStore } from "@/lib/store";
import { HelpCard } from "../HelpCard";
import { brl, round2, startOfToday, timeStr } from "@/lib/format";
import { TIP_DESEMPENHO } from "@/lib/tips-content";
import type { DivulgaKind } from "@/lib/types";
import { ChartIcon, MegaphoneIcon, TargetIcon } from "../icons";

/**
 * Desempenho Geral da Loja (Painel do Patrão), atualizado em tempo real:
 * total geral vendido somando TODAS as vendas (balcão, vitrine, plataformas e
 * WhatsApp), ranking por funcionário (quanto vende agora, quanto vendeu no
 * total, meta, status Meta Batida / Em Andamento e comissão acumulada) e, logo
 * abaixo, o registro/histórico das mensagens de divulgação geradas/disparadas.
 */
export function PerformanceTab() {
  const { state } = useStore();
  const { orders, sales, employees, divulgaLog } = state;

  const today = startOfToday();

  const total = useMemo(() => round2(orders.reduce((a, o) => a + o.price, 0)), [orders]);
  const hoje = useMemo(
    () => round2(orders.filter((o) => o.time >= today).reduce((a, o) => a + o.price, 0)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orders],
  );
  const ticket = orders.length > 0 ? round2(total / orders.length) : 0;
  const comissoes = round2(sales.reduce((a, s) => a + s.commission, 0));

  const vendasHojePorFunc = useMemo(() => {
    const map = new Map<string, number>();
    sales.forEach((s) => {
      if (s.time >= today) map.set(s.employeeId, (map.get(s.employeeId) ?? 0) + s.finalPrice);
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sales]);

  const ranking = useMemo(() => [...employees].sort((a, b) => b.soldTotal - a.soldTotal), [employees]);

  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <ChartIcon className="h-4 w-4 text-[#D7FF3E]" />
        Desempenho Geral da Loja
      </h2>
      <HelpCard {...TIP_DESEMPENHO} />

      {/* KPIs gerais */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <KpiBox value={brl(total)} label="Total geral vendido" hint="balcão + vitrine + plataformas + WhatsApp" />
        <KpiBox value={brl(hoje)} label="Vendido hoje" hint="todas as origens, em tempo real" />
        <KpiBox value={brl(ticket)} label="Ticket médio" hint={`${orders.length} venda(s) registrada(s)`} />
        <KpiBox value={brl(comissoes)} label="Comissões pagas (acum.)" hint="soma de todas as contas" />
      </div>

      {/* Ranking por funcionário */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <TargetIcon className="h-4 w-4 text-[#D7FF3E]" />
          Vendas por Funcionário — ranking atualizado na hora
        </h3>
        <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="bg-zinc-800 text-zinc-300">
              <tr>
                <th className="px-3 py-2 font-bold">Funcionário</th>
                <th className="px-3 py-2 font-bold">Vendendo agora (hoje)</th>
                <th className="px-3 py-2 font-bold">Total vendido</th>
                <th className="px-3 py-2 font-bold">Meta</th>
                <th className="px-3 py-2 font-bold">Status</th>
                <th className="px-3 py-2 font-bold">Comissão acumulada</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((emp) => {
                const batida = emp.meta > 0 && emp.soldTotal >= emp.meta;
                const pct = emp.meta > 0 ? Math.min(100, Math.round((emp.soldTotal / emp.meta) * 100)) : 0;
                return (
                  <tr key={emp.id} className="border-t border-zinc-800/80 text-zinc-200">
                    <td className="px-3 py-2 font-bold text-white">{emp.name}</td>
                    <td className="px-3 py-2">{brl(vendasHojePorFunc.get(emp.id) ?? 0)}</td>
                    <td className="px-3 py-2">
                      {brl(emp.soldTotal)}
                      <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className={`h-full rounded-full ${batida ? "bg-emerald-400" : "bg-[#D7FF3E]"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2">{emp.meta > 0 ? brl(emp.meta) : "—"}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                          batida ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-400/15 text-amber-300"
                        }`}
                      >
                        {batida ? "Meta Batida" : "Em Andamento"}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-bold text-[#D7FF3E]">
                      {brl(emp.commissionTotal)}{" "}
                      <span className="text-[10px] font-bold text-zinc-500">({emp.commissionPct}%)</span>
                    </td>
                  </tr>
                );
              })}
              {ranking.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-sm text-zinc-500">
                    Nenhum funcionário cadastrado ainda — cadastre na aba Equipe &amp; Acessos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
          Cada venda fechada por um funcionário (balcão ou WhatsApp dele, com PIN) entra automaticamente aqui:
          soma na meta individual, calcula a comissão pelo % configurado e atualiza o status da meta.
        </p>
      </div>

      {/* Log de mensagens de divulgação */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <MegaphoneIcon className="h-4 w-4 text-[#D7FF3E]" />
          Log de Mensagens de Divulgação ({divulgaLog.length})
        </h3>
        <p className="mt-1 text-[11px] text-zinc-400">
          Registro de tudo o que foi gerado/disparado — novidade, promoção ou últimas unidades, com o link da vitrine.
        </p>
        <div className="mt-3 max-h-[320px] space-y-2 overflow-y-auto pr-1">
          {divulgaLog.length === 0 && (
            <p className="rounded-xl border border-dashed border-zinc-700 px-4 py-6 text-center text-sm text-zinc-500">
              Nenhuma divulgação registrada ainda — elas aparecem aqui automaticamente ao enviar/copiar mensagens.
            </p>
          )}
          {divulgaLog.map((d) => (
            <div key={d.id} className="rounded-xl border border-zinc-800 bg-black/40 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-zinc-500">{timeStr(d.time)}</span>
                <KindChip kind={d.kind} />
                <span className="text-[10px] font-bold text-zinc-300">{d.productName}</span>
                <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-zinc-400">
                  {d.channel}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wide text-zinc-600">por {d.author}</span>
              </div>
              <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-400">
                {d.message}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function KpiBox({ value, label, hint }: { value: string; label: string; hint: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
      <p className="truncate text-xl font-black tracking-tight text-[#D7FF3E]">{value}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
      <p className="text-[9px] text-zinc-500">{hint}</p>
    </div>
  );
}

function KindChip({ kind }: { kind: DivulgaKind }) {
  const map: Record<DivulgaKind, { label: string; cls: string }> = {
    novidade: { label: "Novidade", cls: "bg-emerald-500/15 text-emerald-400" },
    promocao: { label: "Promoção", cls: "bg-red-500/15 text-red-300" },
    ultimas: { label: "Últimas unidades", cls: "bg-amber-400/15 text-amber-300" },
    produto: { label: "Produto", cls: "bg-zinc-500/15 text-zinc-300" },
  };
  const it = map[kind];
  return (
    <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${it.cls}`}>
      {it.label}
    </span>
  );
}
