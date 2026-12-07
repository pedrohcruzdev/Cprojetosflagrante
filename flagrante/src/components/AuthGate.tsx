"use client";

import React, { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { KeyIcon, ShieldIcon, AlertIcon, UsersIcon } from "./icons";

/**
 * Portões de entrada — hierarquia de senhas:
 * - BossGate: pede a "Senha do Patrão (Administrador)" antes de abrir/alterar
 *   qualquer configuração crítica (percentuais, margens, preços oficiais, custos,
 *   promoções, cadastros, conexões e contas de funcionários).
 * - EmployeeGate: seleção do funcionário (nome) + PIN individual.
 */

function GateShell({
  title,
  eyebrow,
  icon,
  children,
  error,
}: {
  title: string;
  eyebrow: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  error?: string | null;
}) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D7FF3E]/15 text-[#D7FF3E]">
            {icon}
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">{eyebrow}</p>
            <h2 className="text-lg font-black tracking-tight text-white">{title}</h2>
          </div>
        </div>
        {error && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-300">
            <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

export function BossGate({
  reason,
  onSuccess,
  onCancel,
  bossPassword,
}: {
  /** motivo exibido no aviso (ex.: qual área está protegida) */
  reason: string;
  onSuccess: () => void;
  onCancel: () => void;
  bossPassword: string;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim() === bossPassword) {
      onSuccess();
    } else {
      setError("Senha do Patrão incorreta. Peça a senha ao responsável pela loja.");
      setValue("");
      inputRef.current?.focus();
    }
  };

  return (
    <GateShell
      eyebrow="Área protegida — Hierarquia de acesso"
      title="Informe a Senha do Patrão"
      icon={<ShieldIcon className="h-5 w-5" />}
      error={error}
    >
      <p className="mt-3 text-xs leading-relaxed text-zinc-400">{reason}</p>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <div className="relative">
          <KeyIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            ref={inputRef}
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Senha do Patrão (Administrador)"
            className="w-full rounded-xl border border-zinc-700 bg-black py-2.5 pl-10 pr-4 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
          >
            Desbloquear
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
          >
            Cancelar
          </button>
        </div>
        <p className="text-[10px] leading-relaxed text-zinc-500">
          Demonstração: a senha padrão do patrão é <b className="font-mono text-zinc-300">flagrante</b> — troque na
          aba Configuração do Painel do Patrão.
        </p>
      </form>
    </GateShell>
  );
}

export function EmployeeGate({
  onSuccess,
  onCancel,
}: {
  onSuccess: (employeeId: string) => void;
  onCancel: () => void;
}) {
  const { state } = useStore();
  const { employees } = state;
  const [selectedId, setSelectedId] = useState<string>(employees[0]?.id ?? "");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selected = employees.find((e) => e.id === selectedId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) {
      setError("Selecione um funcionário na lista.");
      return;
    }
    if (pin.trim() === selected.pin) {
      onSuccess(selected.id);
    } else {
      setError(`PIN incorreto para ${selected.name}. Cada funcionário usa o próprio PIN.`);
      setPin("");
    }
  };

  return (
    <GateShell
      eyebrow="Contas dos Funcionários"
      title="Escolha seu nome e digite seu PIN"
      icon={<UsersIcon className="h-5 w-5" />}
      error={error}
    >
      <form onSubmit={submit} className="mt-3 space-y-3">
        <div className="space-y-1.5">
          {employees.length === 0 && (
            <p className="rounded-lg border border-dashed border-zinc-700 px-3 py-4 text-center text-xs text-zinc-500">
              Nenhum funcionário cadastrado — o patrão cadastra no Painel do Patrão, aba Equipe &amp; Acessos.
            </p>
          )}
          {employees.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => {
                setSelectedId(e.id);
                setError(null);
              }}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                selectedId === e.id
                  ? "border-[#D7FF3E] bg-[#D7FF3E]/10"
                  : "border-zinc-700 bg-zinc-800/60 hover:border-zinc-500"
              }`}
            >
              <span className="text-sm font-extrabold text-white">{e.name}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {selectedId === e.id ? "Selecionado" : "Selecionar"}
              </span>
            </button>
          ))}
        </div>
        <div className="relative">
          <KeyIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            placeholder={selected ? `PIN de ${selected.name}` : "PIN individual (4 dígitos)"}
            className="w-full rounded-xl border border-zinc-700 bg-black py-2.5 pl-10 pr-4 text-sm tracking-[0.4em] text-white outline-none transition-colors placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={employees.length === 0}
            className="flex-1 rounded-xl bg-[#D7FF3E] px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40"
          >
            Entrar na minha conta
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
          >
            Cancelar
          </button>
        </div>
        <p className="text-[10px] leading-relaxed text-zinc-500">
          Demonstração: Ana Souza PIN <b className="font-mono text-zinc-300">1234</b> • Bruno Lima PIN{" "}
          <b className="font-mono text-zinc-300">4321</b>.
        </p>
      </form>
    </GateShell>
  );
}
