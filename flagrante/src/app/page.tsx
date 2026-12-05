"use client";

import React, { useEffect, useState } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { TipsProvider } from "@/lib/tips";
import { TopToggle, type ViewMode } from "@/components/TopToggle";
import { Storefront } from "@/components/Storefront";
import { MerchantPanel } from "@/components/MerchantPanel";
import { ToastProvider } from "@/components/toast";

function App() {
  const { hydrated } = useStore();
  const [view, setView] = useState<ViewMode>("vitrine");

  useEffect(() => {
    const saved = window.localStorage.getItem("flagrante.view");
    if (saved === "painel" || saved === "vitrine") setView(saved);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("flagrante.view", view);
    window.scrollTo({ top: 0 });
  }, [view]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-black text-white">
        <p className="text-4xl font-black uppercase tracking-tight">Flagrante</p>
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#D7FF3E]">Carregando vitrine...</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <TopToggle view={view} onChange={setView} />
      {view === "vitrine" ? <Storefront /> : <MerchantPanel />}
    </div>
  );
}

export default function Home() {
  return (
    <StoreProvider>
      <ToastProvider>
        <TipsProvider>
          <App />
        </TipsProvider>
      </ToastProvider>
    </StoreProvider>
  );
}
