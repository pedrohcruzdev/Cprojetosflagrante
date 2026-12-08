"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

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
  // Valor inicial fixo (true) no servidor e no cliente: sem risco de mismatch de
  // hidratação. A escolha salva do lojista é aplicada logo após o mount.
  const [showTips, setShowTips] = useState<boolean>(true);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(TIPS_KEY) === "off") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setShowTips(false);
      }
    } catch {
      // armazenamento indisponível: mantém as dicas ativas
    }
  }, []);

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
