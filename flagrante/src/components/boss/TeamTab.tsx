"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "../toast";
import { HelpCard } from "../HelpCard";
import { AuditCard } from "./AuditCard";
import { brl, parseTypedNumber, startOfToday } from "@/lib/format";
import { TIP_EQUIPE, TIP_TROCAR_FUNCIONARIO } from "@/lib/tips-content";
import type { Employee } from "@/lib/types";
import { EditIcon, EyeIcon, KeyIcon, PlusIcon, RefreshIcon, UsersIcon } from "../icons";

/**
 * Equipe & Acessos (Painel do Patrão): cadastro/metas/comissões dos
 * funcionários — protegido pela Senha do Patrão (esta área só abre com a senha)
 * — com o botão "Trocar / Reiniciar Funcionário" para quando sai um vendedor e
 * entra outro: o sistema apaga histórico individual, vendas acumuladas, meta,
 * comissão e conversas do antigo, preservando o faturamento histórico geral da
 * loja, e abre o formulário do novo na hora.
 */
export function TeamTab() {
  const { state, dispatch } = useStore();
  const { employees, sales, orders } = state;
  const { push } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<Employee | null>(null);
  const [showPin, setShowPin] = useState<Record<string, boolean>>({});

  const today = startOfToday();
  const ranking = useMemo(
    () => [...employees].sort((a, b) => b.soldTotal - a.soldTotal),
    [employees],
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
          <UsersIcon className="h-4 w-4 text-[#D7FF3E]" />
          Equipe &amp; Acessos (Funcionários)
        </h2>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 self-start rounded-xl bg-[#D7FF3E] px-4 py-2 text-xs font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          Adicionar Funcionário
        </button>
      </div>
      <HelpCard {...TIP_EQUIPE} />

      {/* Auditoria antifraude: vendas lançadas sem leitura de etiqueta (por funcionário) */}
      <AuditCard />

      {addOpen && (
        <EmployeeForm
          title="Cadastrar novo funcionário"
          confirmLabel="Cadastrar conta"
          onCancel={() => setAddOpen(false)}
          onSubmit={({ name, pin, meta, commissionPct }) => {
            dispatch({ type: "EMPLOYEE_ADD", name, pin, meta, commissionPct });
            push(`Funcionário ${name} cadastrado — conta própria com PIN ${pin}, meta ${brl(meta)} e comissão ${commissionPct}%`);
            setAddOpen(false);
          }}
        />
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {ranking.map((emp) => {
          const vendasHoje = sales
            .filter((s) => s.employeeId === emp.id && s.time >= today)
            .reduce((a, s) => a + s.finalPrice, 0);
          const pctMeta = emp.meta > 0 ? Math.min(100, Math.round((emp.soldTotal / emp.meta) * 100)) : 0;
          const batida = emp.meta > 0 && emp.soldTotal >= emp.meta;
          return (
            <div key={emp.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              {editId === emp.id ? (
                <EmployeeForm
                  title={`Editar conta — ${emp.name}`}
                  confirmLabel="Salvar alterações"
                  initial={{ name: emp.name, pin: emp.pin, meta: String(emp.meta), commissionPct: String(emp.commissionPct) }}
                  onCancel={() => setEditId(null)}
                  onSubmit={({ name, pin, meta, commissionPct }) => {
                    dispatch({ type: "EMPLOYEE_UPDATE", employeeId: emp.id, patch: { name, pin, meta, commissionPct } });
                    push(`Conta de ${name} atualizada (PIN, meta e comissão)`);
                    setEditId(null);
                  }}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-white">{emp.name}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-zinc-500">
                        PIN
                        <span className="rounded border border-zinc-700 bg-black px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-300">
                          {showPin[emp.id] ? emp.pin : "••••"}
                        </span>
                        <button
                          onClick={() => setShowPin((prev) => ({ ...prev, [emp.id]: !prev[emp.id] }))}
                          title="Mostrar/ocultar PIN"
                          className="text-zinc-500 transition-colors hover:text-[#D7FF3E]"
                        >
                          <EyeIcon className="h-3 w-3" />
                        </button>
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                        batida ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-400/15 text-amber-300"
                      }`}
                    >
                      {batida ? "Meta Batida" : "Em Andamento"}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                    <MiniStat value={brl(vendasHoje)} label="Vendido hoje" />
                    <MiniStat value={brl(emp.soldTotal)} label="Total vendido" />
                    <MiniStat value={brl(emp.commissionTotal)} label={`Comissão (${emp.commissionPct}%)`} />
                  </div>

                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400">
                      <span>
                        Meta {brl(emp.meta)} — {pctMeta}% alcançada
                      </span>
                      <span>
                        {emp.soldTotal}/{emp.meta > 0 ? emp.meta : "—"}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className={`h-full rounded-full ${batida ? "bg-emerald-400" : "bg-[#D7FF3E]"}`}
                        style={{ width: `${pctMeta}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => setEditId(emp.id)}
                      className="flex items-center gap-1.5 rounded-lg border border-zinc-600 px-3 py-1.5 text-[11px] font-extrabold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                      Editar
                    </button>
                    <button
                      onClick={() => setResetTarget(emp)}
                      className="flex items-center gap-1.5 rounded-lg border border-red-400/50 bg-red-400/10 px-3 py-1.5 text-[11px] font-extrabold text-red-300 transition-colors hover:bg-red-400/20"
                    >
                      <RefreshIcon className="h-3.5 w-3.5" />
                      Trocar / Reiniciar Funcionário
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
        {employees.length === 0 && (
          <p className="rounded-2xl border border-dashed border-zinc-700 px-4 py-8 text-center text-sm text-zinc-500 lg:col-span-2">
            Nenhum funcionário cadastrado — clique em Adicionar Funcionário para criar a primeira conta.
          </p>
        )}
      </div>

      <HelpCard {...TIP_TROCAR_FUNCIONARIO} />

      {resetTarget && (
        <ResetEmployeeModal
          employee={resetTarget}
          totalOrders={orders.filter((o) => o.employeeId === resetTarget.id).length}
          onClose={() => setResetTarget(null)}
        />
      )}
    </section>
  );
}

function MiniStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-black/40 px-2 py-1.5">
      <p className="truncate text-[13px] font-black text-[#D7FF3E]">{value}</p>
      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">{label}</p>
    </div>
  );
}

/** Formulário compartilhado de cadastro/edição (nome, PIN, meta, comissão) */
function EmployeeForm({
  title,
  confirmLabel,
  initial,
  onSubmit,
  onCancel,
}: {
  title: string;
  confirmLabel: string;
  initial?: { name: string; pin: string; meta: string; commissionPct: string };
  onSubmit: (v: { name: string; pin: string; meta: number; commissionPct: number }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [pin, setPin] = useState(initial?.pin ?? "");
  const [meta, setMeta] = useState(initial?.meta ?? "2000");
  const [pct, setPct] = useState(initial?.commissionPct ?? "5");
  const [error, setError] = useState<string | null>(null);

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Digite o nome do funcionário.");
      return;
    }
    if (!/^\d{4}$/.test(pin.trim())) {
      setError("O PIN deve ter exatamente 4 dígitos numéricos.");
      return;
    }
    const m = parseTypedNumber(meta);
    const p = parseTypedNumber(pct);
    if (!Number.isFinite(m) || m < 0) {
      setError("Digite uma meta válida em R$.");
      return;
    }
    if (!Number.isFinite(p) || p < 0 || p > 90) {
      setError("Digite uma comissão entre 0% e 90%.");
      return;
    }
    onSubmit({ name: name.trim(), pin: pin.trim(), meta: m, commissionPct: p });
  };

  return (
    <form onSubmit={confirm} className="rounded-2xl border border-[#D7FF3E]/30 bg-[#D7FF3E]/[0.04] p-4">
      <p className="text-xs font-extrabold uppercase tracking-wide text-[#D7FF3E]">{title}</p>
      {error && (
        <p className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
          {error}
        </p>
      )}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome do funcionário"
          className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
        />
        <div className="relative">
          <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            placeholder="PIN individual (4 dígitos)"
            className="w-full rounded-lg border border-zinc-700 bg-black py-2 pl-9 pr-3 text-sm tracking-[0.3em] text-white outline-none placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
        </div>
        <input
          value={meta}
          onChange={(e) => setMeta(e.target.value.replace(/[^\d,.]/g, ""))}
          inputMode="decimal"
          placeholder="Meta de vendas (R$)"
          className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
        />
        <div className="relative">
          <input
            value={pct}
            onChange={(e) => setPct(e.target.value.replace(/[^\d,.]/g, ""))}
            inputMode="decimal"
            placeholder="Comissão (%)"
            className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 pr-10 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-500">%</span>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="submit" className="rounded-lg bg-[#D7FF3E] px-4 py-2 text-xs font-extrabold text-black transition-all hover:brightness-110">
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-zinc-600 px-4 py-2 text-xs font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white">
          Cancelar
        </button>
      </div>
    </form>
  );
}

/** Modal "Trocar / Reiniciar Funcionário": autorização + cadastro do substituto (usado no Painel do Patrão e na conta do funcionário) */
export function ResetEmployeeModal({
  employee,
  totalOrders,
  onClose,
}: {
  employee: Employee;
  totalOrders: number;
  onClose: () => void;
}) {
  const { state, dispatch } = useStore();
  const { push } = useToast();
  const [step, setStep] = useState<"auth" | "form">("auth");
  const [authMode, setAuthMode] = useState<"pin" | "boss">("pin");
  const [pin, setPin] = useState("");
  const [bossPassword, setBossPassword] = useState("");
  const [name, setName] = useState("");
  const [newPin, setNewPin] = useState("");
  const [meta, setMeta] = useState("2000");
  const [pct, setPct] = useState("5");
  const [error, setError] = useState<string | null>(null);

  const authorize = (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === "pin") {
      if (pin.trim() === employee.pin) setStep("form");
      else setError("PIN incorreto — digite o PIN do funcionário atual para autorizar a reinicialização.");
    } else {
      if (bossPassword.trim() === state.settings.bossPassword) setStep("form");
      else setError("Senha do Patrão incorreta.");
    }
  };

  const confirmReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Digite o nome do novo funcionário.");
      return;
    }
    if (!/^\d{4}$/.test(newPin.trim())) {
      setError("O PIN do novo funcionário deve ter 4 dígitos numéricos.");
      return;
    }
    const m = parseTypedNumber(meta);
    const p = parseTypedNumber(pct);
    if (!Number.isFinite(m) || m < 0) {
      setError("Digite uma meta válida.");
      return;
    }
    if (!Number.isFinite(p) || p < 0 || p > 90) {
      setError("Digite uma comissão entre 0% e 90%.");
      return;
    }
    dispatch({
      type: "EMPLOYEE_RESET",
      employeeId: employee.id,
      name: name.trim(),
      pin: newPin.trim(),
      meta: m,
      commissionPct: p,
    });
    push(
      `Conta reinicializada: ${employee.name} saiu — histórico, vendas, meta, comissão e conversas apagados; ${name.trim()} cadastrado(a) no posto`,
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
          <RefreshIcon className="h-3.5 w-3.5" />
          Trocar / Reiniciar Funcionário
        </p>
        <h2 className="mt-0.5 text-lg font-black tracking-tight text-white">
          Posto de {employee.name}
        </h2>

        {error && (
          <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
            {error}
          </p>
        )}

        {step === "auth" ? (
          <form onSubmit={authorize} className="mt-3 space-y-3">
            <p className="text-xs leading-relaxed text-zinc-400">
              Vai sair um vendedor e entrar outro? A reinicialização apaga o histórico individual, vendas acumuladas,
              meta, comissão e as conversas de WhatsApp de <b className="text-white">{employee.name}</b> (
              {totalOrders} venda(s) no posto) e mantém o faturamento histórico geral da loja intacto.
            </p>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setAuthMode("pin")}
                className={`rounded-md px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                  authMode === "pin" ? "bg-[#D7FF3E] text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                PIN do funcionário
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("boss")}
                className={`rounded-md px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                  authMode === "boss" ? "bg-[#D7FF3E] text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                Senha do Patrão
              </button>
            </div>
            {authMode === "pin" ? (
              <input
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder={`PIN de ${employee.name}`}
                className="w-full rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm tracking-[0.4em] text-white outline-none placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
              />
            ) : (
              <input
                type="password"
                value={bossPassword}
                onChange={(e) => setBossPassword(e.target.value)}
                placeholder="Senha do Patrão (Administrador)"
                className="w-full rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
              />
            )}
            <div className="flex gap-2">
              <button type="submit" className="flex-1 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110">
                Autorizar reinicialização
              </button>
              <button type="button" onClick={onClose} className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white">
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={confirmReset} className="mt-3 space-y-3">
            <p className="text-xs font-bold text-amber-300">
              Conta autorizada — cadastre agora o nome e o PIN do novo funcionário:
            </p>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do novo funcionário"
              className="w-full rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
            />
            <input
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              placeholder="Novo PIN (4 dígitos)"
              className="w-full rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm tracking-[0.4em] text-white outline-none placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={meta}
                onChange={(e) => setMeta(e.target.value.replace(/[^\d,.]/g, ""))}
                inputMode="decimal"
                placeholder="Meta (R$)"
                className="rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
              />
              <input
                value={pct}
                onChange={(e) => setPct(e.target.value.replace(/[^\d,.]/g, ""))}
                inputMode="decimal"
                placeholder="Comissão (%)"
                className="rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-extrabold text-white transition-all hover:brightness-110">
                Apagar dados antigos e cadastrar novo
              </button>
              <button type="button" onClick={onClose} className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white">
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
