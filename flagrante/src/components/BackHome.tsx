"use client";

import React from "react";
import { HomeIcon } from "./icons";

/**
 * Botão "Voltar para a Tela Principal" — presente em TODAS as abas internas
 * (Painel do Patrão, contas dos funcionários, abas das plataformas e demais
 * seções). Quem termina o que está fazendo, clica em voltar e encerra a própria
 * sessão; a próxima pessoa escolhe a sua aba com segurança a partir do hub.
 */
export function BackHome({
  onClick,
  className = "",
  dark = true,
}: {
  onClick: () => void;
  className?: string;
  /** false = fundo claro (vitrine do cliente) */
  dark?: boolean;
}) {
  const base =
    "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all active:scale-[0.98]";
  const skin = dark
    ? "border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 text-[#D7FF3E] hover:brightness-110"
    : "border border-neutral-300 bg-white text-neutral-800 shadow-sm hover:bg-neutral-100";
  return (
    <button onClick={onClick} className={`${base} ${skin} ${className}`} title="Encerrar esta seção e voltar para a Tela Principal">
      <HomeIcon className="h-4 w-4 shrink-0" />
      <span className="whitespace-nowrap">Voltar para a Tela Principal</span>
    </button>
  );
}
