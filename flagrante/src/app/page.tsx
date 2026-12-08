"use client";

import React, { useEffect, useState } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { TipsProvider } from "@/lib/tips";
import { NavBar, type PageId, type Role } from "@/components/NavBar";
import { Storefront } from "@/components/Storefront";
import { ChannelPage } from "@/components/ChannelPage";
import { PricesPage } from "@/components/PricesPage";
import { LowStockPage } from "@/components/LowStockPage";
import { DivulgacaoPage } from "@/components/DivulgacaoPage";
import { MainHub } from "@/components/MainHub";
import { BossPage } from "@/components/boss/BossPage";
import { EmployeePage } from "@/components/EmployeePage";
import { HelpCenterPage } from "@/components/HelpCenterPage";
import { CustomChannelPage } from "@/components/CustomChannelPage";
import { BossGate, EmployeeGate } from "@/components/AuthGate";
import { ToastProvider, useToast } from "@/components/toast";
import { customColorOf } from "@/lib/data";
import type { ChannelMode } from "@/lib/types";

const PERSISTABLE: PageId[] = [
  "home",
  "vitrine",
  "painel",
  "shopee",
  "shein",
  "ml",
  "instagram",
  "precos",
  "promocoes",
  "divulgacao",
  "ajuda",
];

/** Áreas protegidas pela Senha do Patrão (Administrador) */
const BOSS_PAGES: PageId[] = ["painel", "precos", "promocoes", "divulgacao"];

type Pending =
  | { type: "page"; page: PageId }
  | { type: "connect"; name: string; feePct: number; mode: ChannelMode };

type Gate =
  | null
  | { kind: "boss"; pending: Pending }
  | { kind: "employee" };

function App() {
  const { state, dispatch, hydrated } = useStore();
  const { push } = useToast();
  const [page, setPage] = useState<PageId>("home");
  const [customPage, setCustomPage] = useState<string | null>(null);
  const [role, setRole] = useState<Role>("none");
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [gate, setGate] = useState<Gate>(null);
  const [pageLoaded, setPageLoaded] = useState(false);

  // Restaura a última tela salva (sem sessão guardada: área protegida reabre
  // com o portão da Senha do Patrão, contas de funcionário pedem PIN de novo).
  // A leitura do localStorage precisa ser síncrona no mount para não quebrar
  // SSR — padrão intencional da demonstração (mesmo padrão do StoreProvider).
  useEffect(() => {
    const saved = window.localStorage.getItem("flagrante.page");
    if (saved) {
      if ((PERSISTABLE as string[]).includes(saved)) {
        if ((BOSS_PAGES as string[]).includes(saved)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setGate({ kind: "boss", pending: { type: "page", page: saved as PageId } });
        } else {
          setPage(saved as PageId);
        }
      }
    }
    setPageLoaded(true);
  }, []);

  useEffect(() => {
    if (!pageLoaded) return;
    if (page === "employee") return; // sessão de funcionário não persiste
    window.localStorage.setItem("flagrante.page", page);
    window.scrollTo({ top: 0 });
  }, [page, pageLoaded]);

  /** Encerra qualquer sessão e volta para a Tela Principal (hub) */
  const goHome = () => {
    setRole("none");
    setEmployeeId(null);
    setCustomPage(null);
    setGate(null);
    setPage("home");
  };

  const navigate = (p: PageId) => {
    setCustomPage(null);
    if (p === "home") {
      goHome();
      return;
    }
    if (p === "employee") {
      setGate({ kind: "employee" });
      return;
    }
    if ((BOSS_PAGES as string[]).includes(p) && role !== "boss") {
      setGate({ kind: "boss", pending: { type: "page", page: p } });
      return;
    }
    setPage(p);
  };

  const openBoss = () => {
    if (role === "boss") {
      setCustomPage(null);
      setPage("painel");
    } else {
      setGate({ kind: "boss", pending: { type: "page", page: "painel" } });
    }
  };

  const openEmployees = () => {
    setGate({ kind: "employee" });
  };

  const openCustom = (id: string) => {
    setPage("vitrine");
    setCustomPage(id);
    window.scrollTo({ top: 0 });
  };

  /** Conectar plataforma é alteração crítica: protegida pela Senha do Patrão */
  const connectPlatform = (name: string, feePct: number, mode: ChannelMode) => {
    if (role !== "boss") {
      setGate({ kind: "boss", pending: { type: "connect", name, feePct, mode } });
      return;
    }
    dispatch({
      type: "CUSTOM_PLATFORM_ADD",
      name,
      feePct,
      mode,
      color: customColorOf(state.customPlatforms.length),
    });
    push(`Plataforma "${name}" conectada — taxa ${feePct}% no modo ${mode}. Ela já aparece nas abas exclusivas e no Espelho Unificado.`);
  };

  const bossGateSuccess = () => {
    setRole("boss");
    const g = gate;
    setGate(null);
    if (g && g.kind === "boss") {
      if (g.pending.type === "page") {
        setCustomPage(null);
        setPage(g.pending.page);
      } else {
        dispatch({
          type: "CUSTOM_PLATFORM_ADD",
          name: g.pending.name,
          feePct: g.pending.feePct,
          mode: g.pending.mode,
          color: customColorOf(state.customPlatforms.length),
        });
        push(`Plataforma "${g.pending.name}" conectada — taxa ${g.pending.feePct}% no modo ${g.pending.mode}.`);
      }
    }
  };

  const employeeGateSuccess = (id: string) => {
    setRole("employee");
    setEmployeeId(id);
    setCustomPage(null);
    setGate(null);
    setPage("employee");
  };

  const employeeName = state.employees.find((e) => e.id === employeeId)?.name;

  // A UI SEMPRE renderiza (no SSR e no cliente) com os dados do seed determinístico.
  // O "Carregando vitrine..." é apenas um overlay sobre a interface: some quando o
  // StoreProvider hidrata, no timeout de 2s, ou via script de segurança do layout —
  // nunca mais trava o acesso, mesmo com JavaScript bloqueado no ambiente externo.
  return (
    <div className="relative">
      {!hydrated && (
        <div
          id="flagrante-boot"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black text-white"
        >
          <p className="text-4xl font-black uppercase tracking-tight">Flagrante</p>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#D7FF3E]">Carregando vitrine...</p>
        </div>
      )}
      <NavBar page={customPage ? "vitrine" : page} onNavigate={navigate} role={role} employeeName={employeeName} onExit={goHome} />

      {page === "home" && (
        <MainHub
          onNavigate={navigate}
          onOpenBoss={openBoss}
          onOpenEmployees={openEmployees}
          onOpenCustom={openCustom}
          onConnectPlatform={connectPlatform}
        />
      )}
      {page === "vitrine" && !customPage && <Storefront onHome={goHome} />}
      {page === "employee" && employeeId && role === "employee" && (
        <EmployeePage employeeId={employeeId} onHome={goHome} />
      )}
      {page === "painel" && role === "boss" && <BossPage onNavigate={navigate} onHome={goHome} />}
      {page === "shopee" && <ChannelPage channel="shopee" onNavigate={navigate} onHome={goHome} />}
      {page === "shein" && <ChannelPage channel="shein" onNavigate={navigate} onHome={goHome} />}
      {page === "ml" && <ChannelPage channel="ml" onNavigate={navigate} onHome={goHome} />}
      {page === "instagram" && <ChannelPage channel="instagram" onNavigate={navigate} onHome={goHome} />}
      {page === "precos" && role === "boss" && <PricesPage onHome={goHome} />}
      {page === "promocoes" && role === "boss" && <LowStockPage onNavigate={navigate} onHome={goHome} />}
      {page === "divulgacao" && role === "boss" && <DivulgacaoPage onNavigate={navigate} onHome={goHome} />}
      {page === "ajuda" && <HelpCenterPage onNavigate={navigate} onHome={goHome} />}
      {customPage && (
        <CustomChannelPage platformId={customPage} onNavigate={navigate} onHome={goHome} />
      )}

      {/* Portões de acesso (hierarquia de senhas) */}
      {gate?.kind === "boss" && (
        <BossGate
          reason={
            gate.pending.type === "connect"
              ? `Para conectar a plataforma "${gate.pending.name}" (configuração crítica), informe a Senha do Patrão.`
              : "Esta área altera percentuais das plataformas, margens, preços oficiais, custos, promoções, cadastros de produtos, conexões e contas de funcionários. Informe a Senha do Patrão para desbloquear."
          }
          bossPassword={state.settings.bossPassword}
          onSuccess={bossGateSuccess}
          onCancel={goHome}
        />
      )}
      {gate?.kind === "employee" && (
        <EmployeeGate onSuccess={employeeGateSuccess} onCancel={goHome} />
      )}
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
