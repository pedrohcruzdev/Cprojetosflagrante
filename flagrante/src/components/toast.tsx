"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckIcon } from "./icons";

type ToastKind = "success" | "info" | "error";
interface ToastItem {
  id: number;
  kind: ToastKind;
  text: string;
}

const ToastContext = createContext<{ push: (text: string, kind?: ToastKind) => void } | null>(null);

let counter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((text: string, kind: ToastKind = "success") => {
    const id = ++counter;
    setItems((prev) => [...prev.slice(-3), { id, kind, text }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[200] flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex max-w-full items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur transition-all ${
              t.kind === "success"
                ? "border-emerald-300/60 bg-emerald-950/90 text-emerald-200"
                : t.kind === "error"
                  ? "border-red-300/60 bg-red-950/90 text-red-200"
                  : "border-zinc-600 bg-zinc-900/95 text-zinc-100"
            }`}
            role="status"
          >
            {t.kind === "success" && <CheckIcon className="h-4 w-4 shrink-0 text-emerald-400" />}
            <span className="line-clamp-2">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  return ctx ?? { push: () => {} };
}
