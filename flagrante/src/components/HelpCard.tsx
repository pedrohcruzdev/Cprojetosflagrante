"use client";

import React from "react";
import { useTips } from "@/lib/tips";
import { LightbulbIcon } from "./icons";

export interface HelpContent {
  what: string;
  why: string;
  how: string;
}

interface HelpCardProps {
  what: string;
  why: string;
  how: string;
  /** "dark" = Painel do Lojista • "light" = Vitrine do Cliente */
  variant?: "dark" | "light";
  /** classes posicionais do wrapper externo (some junto com o card quando as dicas ficam ocultas) */
  className?: string;
}

/**
 * Card compacto de ajuda com 3 linhas curtas — "O que é:", "Por que ajuda sua loja:"
 * e "Como usar:" — exibido logo abaixo do título de cada função/seção.
 * Respeita o botão "Mostrar Dicas / Ocultar Dicas" do cabeçalho.
 */
export function HelpCard({ what, why, how, variant = "dark", className }: HelpCardProps) {
  const { showTips } = useTips();
  if (!showTips) return null;

  const dark = variant === "dark";
  const label = dark ? "text-[#D7FF3E]" : "text-black";
  const eyebrow = dark ? "text-[#D7FF3E]" : "text-neutral-900";

  return (
    <div className={className}>
      <div
        className={
          dark
            ? "rounded-xl border border-[#D7FF3E]/25 bg-[#D7FF3E]/[0.05] px-3.5 py-3 text-[11px] leading-relaxed text-zinc-300 sm:text-xs"
            : "rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-[11px] leading-relaxed text-neutral-600 shadow-sm sm:text-xs"
        }
      >
        <p className={`mb-1.5 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider ${eyebrow}`}>
          <LightbulbIcon className="h-3.5 w-3.5" />
          Dica rápida
        </p>
        <p>
          <b className={label}>O que é:</b> {what}
        </p>
        <p className="mt-1">
          <b className={label}>Por que ajuda sua loja:</b> {why}
        </p>
        <p className="mt-1">
          <b className={label}>Como usar:</b> {how}
        </p>
      </div>
    </div>
  );
}
