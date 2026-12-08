"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "../toast";
import { brl, startOfToday, timeStr } from "@/lib/format";
import { AlertIcon, CheckIcon, ScanBarcodeIcon } from "../icons";
import type { Sale } from "@/lib/types";

/**
 * "Vendas Sem Leitura de Etiqueta" (Painel do Patrão): card de auditoria
 * antifraude. Mostra, por funcionário, quantas vendas manuais cada um lançou
 * HOJE, com hora, peça, tamanho, motivo, foto anexada (quando houver) e os
 * botões Aprovar / Contestar — sem travar o caixa na hora da venda.
 */
export function AuditCard() {
  const { state, dispatch } = useStore();
  const { sales, employees } = state;
  const { push } = useToast();
  const [photoOpen, setPhotoOpen] = useState<string | null>(null);
  const [contesting, setContesting] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const today = startOfToday();

  /** vendas sem leitura de hoje: pendentes primeiro, depois contestadas/aprovadas */
  const manualHoje = useMemo(
    () =>
      sales
        .filter((s) => s.scanMode === "manual" && s.time >= today)
        .sort((a, b) => {
          const rank = (s: Sale) => (s.auditStatus === "pendente" ? 0 : s.auditStatus === "contestada" ? 1 : 2);
          return rank(a) - rank(b) || b.time - a.time;
        }),
    [sales, today],
  );

  /** contagem por funcionário (vendas sem leitura de hoje) */
  const porFuncionario = useMemo(() => {
    const map = new Map<string, { nome: string; qtde: number; total: number; pendentes: number }>();
    manualHoje.forEach((s) => {
      const cur = map.get(s.employeeId) ?? { nome: s.employeeName, qtde: 0, total: 0, pendentes: 0 };
      cur.qtde += 1;
      cur.total += s.finalPrice;
      if (s.auditStatus === "pendente") cur.pendentes += 1;
      map.set(s.employeeId, cur);
    });
    return [...map.entries()].sort((a, b) => b[1].pendentes - a[1].pendentes || b[1].qtde - a[1].qtde);
  }, [manualHoje]);

  const pendentes = manualHoje.filter((s) => s.auditStatus === "pendente").length;

  const aprovar = (s: Sale) => {
    dispatch({ type: "SALE_AUDIT", saleId: s.id, status: "aprovada" });
    push(
      `Auditoria: venda ${s.sku} (${s.size}) de ${s.employeeName} APROVADA — registrada no histórico da equipe`,
    );
  };

  const contestar = (s: Sale) => {
    dispatch({ type: "SALE_AUDIT", saleId: s.id, status: "contestada", ...(note.trim() ? { note: note.trim() } : {}) });
    push(
      `Auditoria: venda ${s.sku} de ${s.employeeName} CONTESTADA${note.trim() ? ` — "${note.trim()}"` : ""}. Converse com o funcionário no fechamento do dia.`,
      "error",
    );
    setContesting(null);
    setNote("");
  };

  return (
    <section className="overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-amber-400/[0.06] shadow-[0_0_28px_rgba(251,191,36,0.10)]">
      <div className="flex flex-col gap-2 border-b border-amber-400/30 bg-amber-400/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
          <AlertIcon className="h-4 w-4" />
          Vendas Sem Leitura de Etiqueta
        </p>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
            pendentes > 0 ? "bg-amber-400 text-black" : "bg-emerald-500/20 text-emerald-300"
          }`}
        >
          {pendentes > 0 ? `${pendentes} pendente(s) de conferência` : "tudo conferido hoje"}
        </span>
      </div>

      <div className="p-4">
        <p className="text-[11px] leading-relaxed text-zinc-400">
          Lançamentos feitos pelo botão <b className="text-amber-300">Lançar Sem Etiqueta (Auditoria)</b> — a venda saiu
          normal no caixa, mas ficou marcada com o nome e o PIN do funcionário. Confira antes de fechar o dia:{" "}
          <b className="text-emerald-300">Aprovar</b> registra o ok, <b className="text-red-300">Contestar</b> deixa a
          marcação para conversar com o vendedor.
        </p>

        {/* Resumo por funcionário */}
        {porFuncionario.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {porFuncionario.map(([empId, r]) => (
              <span
                key={empId}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                  r.pendentes > 0
                    ? "border-amber-400/60 bg-amber-400/10 text-amber-200"
                    : "border-zinc-700 bg-zinc-800/70 text-zinc-300"
                }`}
              >
                {r.nome}
                {r.pendentes > 0 ? ` — ${r.pendentes} pendente(s)` : ` — ${r.qtde} venda(s)`}
                <span className="font-bold text-[#D7FF3E]">{brl(r.total)}</span>
              </span>
            ))}
          </div>
        )}

        {/* Lista das vendas sem leitura de hoje */}
        {manualHoje.length > 0 ? (
          <div className="mt-3 space-y-2.5">
            {manualHoje.map((s) => {
              const emp = employees.find((e) => e.id === s.employeeId);
              return (
                <div
                  key={s.id}
                  className={`rounded-xl border p-3 ${
                    s.auditStatus === "pendente"
                      ? "border-amber-400/40 bg-zinc-900"
                      : s.auditStatus === "contestada"
                        ? "border-red-400/40 bg-zinc-900"
                        : "border-emerald-500/40 bg-zinc-900"
                  }`}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                          <ScanBarcodeIcon className="h-3 w-3" />
                          {timeStr(s.time)}
                        </span>
                        <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-extrabold text-white">
                          {s.employeeName}
                          {emp ? <span className="ml-1 font-mono text-[9px] text-zinc-400">PIN ••••</span> : null}
                        </span>
                        <span className="rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] font-bold text-[#D7FF3E]">
                          {s.sku} • {s.size}
                        </span>
                        {s.auditStatus === "pendente" && (
                          <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-black">
                            Pendente
                          </span>
                        )}
                        {s.auditStatus === "aprovada" && (
                          <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                            <CheckIcon className="h-3 w-3" />
                            Aprovada
                          </span>
                        )}
                        {s.auditStatus === "contestada" && (
                          <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-extrabold text-red-300">
                            Contestada
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 truncate text-sm font-bold text-white">{s.productName}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        Motivo: <b className="text-amber-200">{s.manualReason ?? "—"}</b> • valor {brl(s.finalPrice)} •{" "}
                        {s.origin}
                      </p>
                      {s.auditNote && (
                        <p className="mt-1 text-[11px] font-bold text-red-300">Observação do patrão: {s.auditNote}</p>
                      )}
                    </div>

                    {s.manualPhoto && (
                      <button
                        onClick={() => setPhotoOpen(photoOpen === s.id ? null : s.id)}
                        className="shrink-0 self-start"
                        title="Ampliar/recolher a foto da auditoria"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={s.manualPhoto}
                          alt="Foto da etiqueta/peça anexada na auditoria"
                          className={`rounded-lg border border-amber-400/50 object-cover transition-all ${
                            photoOpen === s.id ? "h-40 w-40" : "h-14 w-14"
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Ações do patrão */}
                  {s.auditStatus === "pendente" && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => aprovar(s)}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
                      >
                        <CheckIcon className="h-3.5 w-3.5" />
                        Aprovar
                      </button>
                      {contesting === s.id ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <input
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            autoFocus
                            placeholder="Motivo da contestação (opcional) — ex.: peça conferida no estoque e não bate"
                            className="min-w-[200px] flex-1 rounded-lg border border-red-400/50 bg-black px-3 py-1.5 text-[11px] text-white outline-none placeholder:text-zinc-500 focus:border-red-400"
                          />
                          <button
                            onClick={() => contestar(s)}
                            className="rounded-lg bg-red-500 px-3 py-1.5 text-[11px] font-extrabold text-white transition-all hover:brightness-110"
                          >
                            Confirmar contestação
                          </button>
                          <button
                            onClick={() => {
                              setContesting(null);
                              setNote("");
                            }}
                            className="rounded-lg border border-zinc-600 px-3 py-1.5 text-[11px] font-extrabold text-zinc-300 transition-colors hover:text-white"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setContesting(s.id)}
                          className="rounded-lg border border-red-400/50 bg-red-400/10 px-3 py-1.5 text-[11px] font-extrabold text-red-300 transition-colors hover:bg-red-400/20"
                        >
                          Contestar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-amber-400/30 px-4 py-6 text-center text-xs text-zinc-400">
            Nenhuma venda sem leitura de etiqueta hoje — todas as peças saíram por leitura de etiqueta ou venda remota
            registrada. O lançamento manual do time aparece aqui na hora, com motivo e foto.
          </p>
        )}
      </div>
    </section>
  );
}
