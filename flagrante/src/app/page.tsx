"use client";

import React, { useEffect, useState } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { TipsProvider } from "@/lib/tips";
import { NavBar, type PageId } from "@/components/NavBar";
import { Storefront } from "@/components/Storefront";
import { MerchantPanel } from "@/components/MerchantPanel";
import { ChannelPage } from "@/components/ChannelPage";
import { PricesPage } from "@/components/PricesPage";
import { LowStockPage } from "@/components/LowStockPage";
import { DivulgacaoPage } from "@/components/DivulgacaoPage";
import { ToastProvider } from "@/components/toast";

const PAGES: PageId[] = ["vitrine", "painel", "shopee", "shein", "ml", "instagram", "precos", "promocoes", "divulgacao"];

function App() {
  const { hydrated } = useStore();
  const [page, setPage] = useState<PageId>("vitrine");
  // Só escreve no storage depois que a página salva foi restaurada —
  // evita a corrida do StrictMode (write antes do read) que resetava para "vitrine".
  const [pageLoaded, setPageLoaded] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("flagrante.page");
    // Leitura do localStorage precisa ser síncrona no mount para não quebrar SSR —
    // padrão intencional da demonstração (mesmo padrão do StoreProvider).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved && (PAGES as string[]).includes(saved)) setPage(saved as PageId);
    setPageLoaded(true);
  }, []);

  useEffect(() => {
    if (!pageLoaded) return;
    window.localStorage.setItem("flagrante.page", page);
    window.scrollTo({ top: 0 });
  }, [page, pageLoaded]);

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
      <NavBar page={page} onChange={setPage} />
      {page === "vitrine" && <Storefront />}
      {page === "painel" && <MerchantPanel onNavigate={setPage} />}
      {page === "shopee" && <ChannelPage channel="shopee" onNavigate={setPage} />}
      {page === "shein" && <ChannelPage channel="shein" onNavigate={setPage} />}
      {page === "ml" && <ChannelPage channel="ml" onNavigate={setPage} />}
      {page === "instagram" && <ChannelPage channel="instagram" onNavigate={setPage} />}
      {page === "precos" && <PricesPage />}
      {page === "promocoes" && <LowStockPage onNavigate={setPage} />}
      {page === "divulgacao" && <DivulgacaoPage onNavigate={setPage} />}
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
