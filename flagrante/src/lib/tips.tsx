"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

const TIPS_KEY = "flagrante.tips.v1";

interface TipsContextValue {
  /** true = cards de ajuda ("dicas") visíveis em toda a plataforma */
  showTips: boolean;
  toggleTips: () => void;
}

const TipsContext = createContext<TipsContextValue | null>(null);

/**
 * Controla a visibilidade dos blocos explicativos (dicas) da plataforma.
 * Inicia ATIVO na demonstração e a escolha do lojista fica salva no navegador.
 */
export function TipsProvider({ children }: { children: React.ReactNode }) {
  // Leitura síncrona na inicialização: a UI real só aparece depois da hidratação do
  // StoreProvider (tela de carregamento), então não há risco de mismatch no SSR.
  const [showTips, setShowTips] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem(TIPS_KEY) !== "off";
    } catch {
      // armazenamento indisponível: segue com as dicas ativas
      return true;
    }
  });

  const toggleTips = useCallback(() => {
    setShowTips((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(TIPS_KEY, next ? "on" : "off");
      } catch {
        // segue em memória
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ showTips, toggleTips }), [showTips, toggleTips]);

  return <TipsContext.Provider value={value}>{children}</TipsContext.Provider>;
}

export function useTips(): TipsContextValue {
  const ctx = useContext(TipsContext);
  if (!ctx) throw new Error("useTips deve ser usado dentro de TipsProvider");
  return ctx;
}
