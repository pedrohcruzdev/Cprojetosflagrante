"use client";

import React, { useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import { SaleModal, type SaleAuditContext } from "./SaleModal";
import { BarcodeScannerModal, playScanBeep } from "./BarcodeScanner";
import { ResetEmployeeModal } from "./boss/TeamTab";
import { brl, startOfToday, timeStr, vitrinePriceOf } from "@/lib/format";
import { templateVarsOf, renderTemplate, vitrineLink } from "@/lib/divulgacao";
import { TIP_FUNCIONARIO_VENDA, TIP_FUNCIONARIO_WHATS, TIP_FUNCIONARIO_META } from "@/lib/tips-content";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { normBarcode } from "@/lib/data";
import { fileToSquareDataUrl } from "@/lib/photo";
import type { Product, Sale } from "@/lib/types";
import { MANUAL_SALE_REASONS } from "@/lib/types";
import {
  AlertIcon,
  BoltIcon,
  CameraIcon,
  ChartIcon,
  ChatIcon,
  CheckIcon,
  HomeIcon,
  PlusIcon,
  RefreshIcon,
  ScanBarcodeIcon,
  SearchIcon,
  SendIcon,
  StoreIcon,
  TargetIcon,
  WhatsAppIcon,
} from "./icons";

type EmpTab = "balcao" | "whatsapp" | "meta";

/**
 * Conta / aba de um funcionário (acessada com nome + PIN individual):
 * - Venda no Balcão com botão "Preço Normal" e caixa de preço editável;
 * - WhatsApp do Funcionário: conversas próprias, atalho de produto/link e
 *   "Fechar Venda desta Conversa";
 * - Minha Meta & Comissão com atualização automática a cada venda (PIN) e a
 *   opção "Trocar / Reiniciar Funcionário".
 * A tela nunca força saída: cada venda é confirmada e a tela segue estável.
 */
export function EmployeePage({ employeeId, onHome }: { employeeId: string; onHome: () => void }) {
  const { state } = useStore();
  const { employees } = state;
  const employee = employees.find((e) => e.id === employeeId);
  const [tab, setTab] = useState<EmpTab>("balcao");
  const [resetOpen, setResetOpen] = useState(false);

  if (!employee) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-zinc-950 px-4 text-white">
        <RefreshIcon className="h-8 w-8 text-[#D7FF3E]" />
        <p className="text-center text-sm font-bold text-white">
          Conta reinicializada — esta sessão de funcionário foi encerrada.
        </p>
        <p className="max-w-sm text-center text-xs text-zinc-400">
          O histórico individual, vendas, meta, comissão e conversas deste posto foram apagados e o novo vendedor já
          foi cadastrado. Volte para a Tela Principal e entre com o novo PIN.
        </p>
        <BackHome onClick={onHome} />
      </div>
    );
  }

  const today = startOfToday();

  return (
    <div className="min-h-screen bg-zinc-950 pb-16 text-white">
      {/* Cabeçalho da conta do funcionário */}
      <header className="border-b border-zinc-800 bg-black">
        <div className="mx-auto max-w-5xl px-4 pb-5 pt-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">
                <ChatIcon className="h-3.5 w-3.5" />
                Conta do Funcionário — sessão ativa com seu PIN
              </p>
              <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">{employee.name}</h1>
              <p className="mt-1 text-xs text-zinc-400">
                Você registra e fecha vendas, acompanha a sua meta/comissão e atende no seu WhatsApp — sem alterar
                preços oficiais nem configurações do patrão.
              </p>
            </div>
            <div className="shrink-0">
              <BackHome onClick={onHome} />
            </div>
          </div>

          {/* KPIs do funcionário */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            <Kpi value={brl(state.sales.filter((s) => s.employeeId === employee.id && s.time >= today).reduce((a, s) => a + s.finalPrice, 0))} label="Vendido hoje" />
            <Kpi value={brl(employee.soldTotal)} label="Total vendido" />
            <Kpi value={brl(employee.commissionTotal)} label={`Comissão (${employee.commissionPct}%)`} />
            <Kpi
              value={employee.meta > 0 && employee.soldTotal >= employee.meta ? "Meta Batida" : "Em Andamento"}
              label={`Meta ${employee.meta > 0 ? brl(employee.meta) : "—"}`}
              warn={!(employee.meta > 0 && employee.soldTotal >= employee.meta)}
            />
          </div>
        </div>
      </header>

      {/* Abas */}
      <div className="sticky top-14 z-40 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Tab active={tab === "balcao"} onClick={() => setTab("balcao")} icon={<StoreIcon className="h-4 w-4" />} label="Venda no Balcão" />
          <Tab active={tab === "whatsapp"} onClick={() => setTab("whatsapp")} icon={<WhatsAppIcon className="h-4 w-4" />} label="WhatsApp do Funcionário" />
          <Tab active={tab === "meta"} onClick={() => setTab("meta")} icon={<TargetIcon className="h-4 w-4" />} label="Minha Meta & Comissão" />
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        {tab === "balcao" && <BalcaoTab employeeId={employeeId} />}
        {tab === "whatsapp" && <WhatsAppTab employeeId={employeeId} employeeName={employee.name} />}
        {tab === "meta" && <MetaTab employeeId={employeeId} onOpenReset={() => setResetOpen(true)} />}
      </main>

      {resetOpen && (
        <ResetEmployeeModal
          employee={employee}
          totalOrders={state.orders.filter((o) => o.employeeId === employee.id).length}
          onClose={() => setResetOpen(false)}
        />
      )}
    </div>
  );
}

function Kpi({ value, label, warn = false }: { value: React.ReactNode; label: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-3">
      <p className={`truncate text-lg font-black tracking-tight ${warn ? "text-amber-300" : "text-[#D7FF3E]"}`}>
        {value}
      </p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
    </div>
  );
}

function Tab({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-xs font-extrabold transition-colors sm:text-sm ${
        active ? "border-[#D7FF3E] text-white" : "border-transparent text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

/* ===================== Venda no Balcão ===================== */

/** Venda em aberto: peça + tamanho + contexto de auditoria (etiqueta lida x manual) */
type PendingSale = { product: Product; size: string; audit?: SaleAuditContext };

/** Fluxo de venda em aberto do balcão — lançamento SOMENTE por leitura ou auditoria */
function BalcaoTab({ employeeId }: { employeeId: string }) {
  const { state } = useStore();
  const { push } = useToast();
  const { products } = state;
  const [sale, setSale] = useState<PendingSale | null>(null);
  const [query, setQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [sizePick, setSizePick] = useState<{ product: Product; audit?: SaleAuditContext } | null>(null);
  /** peça recém-lida: destaque verde + selo "Etiqueta Lida" no card por alguns segundos */
  const [lastMatch, setLastMatch] = useState<{ productId: string; at: number } | null>(null);
  const [usb, setUsb] = useState("");
  const usbRef = useRef<HTMLInputElement>(null);

  const ordered = useMemo(
    () => [...products].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [products],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered.filter(
      (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.barcode ?? "").includes(q),
    );
  }, [ordered, query]);

  const employee = state.employees.find((e) => e.id === employeeId);
  if (!employee) return null;

  /** Encontra a peça pelo código da etiqueta (barcode) ou pelo SKU impresso na etiqueta */
  const findProductByCode = (raw: string): Product | undefined => {
    const key = normBarcode(raw);
    if (!key) return undefined;
    return products.find((p) => p.barcode === key) ?? products.find((p) => normBarcode(p.sku) === key);
  };

  /** Entrada após leitura: 1 tamanho disponível abre a venda direto; vários pedem o tamanho */
  const startSaleFromScan = (product: Product) => {
    const available = Object.entries(product.stock).filter(([, qty]) => qty > 0);
    if (available.length === 0) {
      push(`Etiqueta lida: ${product.sku} — mas o modelo está esgotado em todos os tamanhos.`, "error");
      return;
    }
    const audit: SaleAuditContext = { scanMode: "etiqueta" };
    if (available.length === 1) {
      setSale({ product, size: available[0][0], audit });
    } else {
      setSizePick({ product, audit });
    }
  };

  /** Código lido por câmera, leitor USB ou digitação no campo de bipe */
  const handleCode = (raw: string) => {
    const code = normBarcode(raw);
    if (!code) return;
    setUsb("");
    const found = findProductByCode(code);
    if (!found) {
      playScanBeep(false);
      push(
        `Código "${code}" não corresponde a nenhuma peça do estoque. Confira a etiqueta ou lance como Sem Etiqueta (Auditoria).`,
        "error",
      );
      usbRef.current?.focus();
      return;
    }
    playScanBeep(true);
    setLastMatch({ productId: found.id, at: Date.now() });
    window.setTimeout(() => setLastMatch((prev) => (prev?.productId === found.id ? null : prev)), 6000);
    push(`Etiqueta Lida ✓ ${found.sku} — ${found.name} • escolha o tamanho e confirme com seu PIN`);
    startSaleFromScan(found);
    usbRef.current?.focus();
  };

  return (
    <section>
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <StoreIcon className="h-4 w-4 text-[#D7FF3E]" />
        Venda no Balcão
      </h2>
      <HelpCard {...TIP_FUNCIONARIO_VENDA} className="mt-2" />

      {/* BARRA DE LEITURA: câmera do celular + leitor USB de balcão */}
      <div className="mt-3 rounded-2xl border-2 border-[#D7FF3E]/60 bg-[#D7FF3E]/[0.07] p-3.5 shadow-[0_0_28px_rgba(215,255,62,0.10)]">
        <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D7FF3E]">
          <ScanBarcodeIcon className="h-4 w-4" />
          Lançamento da venda — leia a etiqueta da peça
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={() => setScannerOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#D7FF3E] px-4 py-3 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
            title="Abrir a câmera do dispositivo e ler o código de barras ou QR Code da etiqueta"
          >
            <CameraIcon className="h-4 w-4" />
            Ler Etiqueta / Código de Barras
          </button>
          <button
            onClick={() => setManualOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/60 bg-amber-400/10 px-4 py-3 text-sm font-extrabold text-amber-300 transition-all hover:bg-amber-400/20 active:scale-[0.98]"
            title="Etiqueta rasgada, peça sem etiqueta ou câmera indisponível: lança com motivo e vai para a auditoria do patrão"
          >
            <AlertIcon className="h-4 w-4" />
            Lançar Sem Etiqueta (Auditoria)
          </button>
        </div>
        {/* Campo focado para o leitor USB de balcão (funciona como teclado: lê e dá Enter) */}
        <div className="relative mt-2">
          <ScanBarcodeIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            ref={usbRef}
            value={usb}
            onChange={(e) => setUsb(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleCode(usb);
              }
            }}
            autoFocus
            aria-label="Campo do leitor USB de código de barras (bipe a etiqueta e dê Enter)"
            placeholder="Leitor USB de balcão: bip a etiqueta aqui (envia Enter) — ou digite o código"
            className="w-full rounded-xl border border-zinc-600 bg-black py-3 pl-11 pr-3 font-mono text-sm uppercase tracking-wider text-white outline-none transition-colors placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-400">
          O leitor USB funciona como teclado: o campo já nasce focado e cada leitura adiciona a peça com o selo verde
          <b className="text-emerald-400"> Etiqueta Lida</b> + bipe de confirmação. Lançamento clicando na lista não é
          mais permitido — etiqueta rasgada/ausente usa o botão amarelo de auditoria.
        </p>
      </div>

      <div className="relative mt-3">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Consultar peça por nome, SKU ou código de etiqueta (apenas consulta)…"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-[#D7FF3E]"
        />
      </div>

      {/* Lista de peças: apenas consulta — venda entra pelo leitor ou pela auditoria */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => {
          const total = Object.values(p.stock).reduce((a, b) => a + b, 0);
          const vigente = vitrinePriceOf(p);
          const onPromo = !!p.promo?.active && p.promo.price > 0;
          const matched = lastMatch?.productId === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-xl border p-3 transition-colors ${
                matched ? "border-emerald-500 bg-emerald-500/[0.08]" : "border-zinc-800 bg-zinc-900/60"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.image}
                  alt={p.name}
                  className="h-11 w-11 shrink-0 rounded-lg border border-zinc-700 bg-white object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white">{p.name}</p>
                  <p className="text-[10px] text-zinc-500">
                    <span className="font-mono">{p.sku}</span>
                    {p.barcode ? (
                      <>
                        {" "}
                        • <span className="font-mono">{p.barcode}</span>
                      </>
                    ) : (
                      " • sem etiqueta de fábrica"
                    )}
                    {" "}
                    •{" "}
                    {onPromo ? (
                      <>
                        <span className="line-through">{brl(p.price)}</span>{" "}
                        <b className="text-[#D7FF3E]">{brl(vigente)}</b>
                      </>
                    ) : (
                      brl(vigente)
                    )}{" "}
                    • <b className={total === 0 ? "text-red-400" : total <= 2 ? "text-amber-400" : "text-zinc-400"}>{total} un.</b>
                  </p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {/* Tamanhos apenas informativos: o lançamento é pelo leitor/auditoria */}
                {Object.entries(p.stock).map(([size, qty]) => (
                  <span
                    key={size}
                    title={qty <= 0 ? "Sem estoque neste tamanho" : `${qty} un. em estoque`}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${
                      qty <= 0 ? "border-zinc-800 text-zinc-600 line-through" : "border-zinc-700 text-zinc-300"
                    }`}
                  >
                    {size}
                  </span>
                ))}
                {matched && (
                  <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-black">
                    <CheckIcon className="h-3 w-3" />
                    Etiqueta Lida
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="rounded-xl border border-dashed border-zinc-700 px-4 py-8 text-center text-sm text-zinc-500 sm:col-span-2 lg:col-span-3">
            Nenhuma peça encontrada com &quot;{query}&quot;.
          </p>
        )}
      </div>

      {sale && (
        <SaleModal
          product={sale.product}
          size={sale.size}
          origin="Balcão"
          employee={employee}
          audit={sale.audit}
          onClose={() => {
            setSale(null);
            usbRef.current?.focus();
          }}
        />
      )}

      {/* Escolha de tamanho quando a etiqueta lida tem vários tamanhos em estoque */}
      {sizePick && (
        <SizePickModal
          product={sizePick.product}
          onClose={() => setSizePick(null)}
          onPick={(size) => {
            setSale({ product: sizePick.product, size, audit: sizePick.audit });
            setSizePick(null);
          }}
        />
      )}

      <BarcodeScannerModal
        open={scannerOpen}
        title="Ler Etiqueta / Código de Barras"
        onClose={() => {
          setScannerOpen(false);
          usbRef.current?.focus();
        }}
        onDetected={(code) => {
          setScannerOpen(false);
          handleCode(code);
        }}
      />

      {manualOpen && (
        <ManualSaleModal
          onClose={() => {
            setManualOpen(false);
            usbRef.current?.focus();
          }}
          onConfirm={(product, size, reason, photo) => {
            setManualOpen(false);
            setSale({
              product,
              size,
              audit: {
                scanMode: "manual",
                manualReason: reason,
                ...(photo ? { manualPhoto: photo } : {}),
              },
            });
          }}
        />
      )}
    </section>
  );
}

/** Escolha de tamanho após a leitura da etiqueta (vários tamanhos em estoque) */
function SizePickModal({
  product,
  onClose,
  onPick,
}: {
  product: Product;
  onClose: () => void;
  onPick: (size: string) => void;
}) {
  const available = Object.entries(product.stock).filter(([, qty]) => qty > 0);
  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-emerald-500/40 bg-zinc-900 p-5 shadow-2xl">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
          <CheckIcon className="h-3.5 w-3.5" />
          Etiqueta Lida — {product.sku}
        </p>
        <h2 className="mt-0.5 text-lg font-black tracking-tight text-white">Escolha o tamanho vendido</h2>
        <p className="mt-1 text-xs text-zinc-400">{product.name}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {available.map(([size, qty]) => (
            <button
              key={size}
              onClick={() => onPick(size)}
              title={`${qty} un. em estoque`}
              className="rounded-xl border border-zinc-600 bg-zinc-800 px-3 py-3 text-center transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
            >
              <span className="block text-sm font-black text-white">{size}</span>
              <span className="block text-[10px] font-bold text-zinc-500">{qty} un.</span>
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="mt-3 w-full rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

/**
 * Lançamento Sem Etiqueta (Auditoria): o funcionário escolhe a peça/tamanho,
 * informa o motivo obrigatório e pode anexar foto da etiqueta/peça. A venda
 * segue normalmente pelo SaleModal (não trava o caixa), mas fica marcada como
 * "Venda Sem Leitura" vinculada ao PIN/nome dele para conferência do patrão.
 */
function ManualSaleModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (product: Product, size: string, reason: string, photo?: string) => void;
}) {
  const { state } = useStore();
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Product | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [reason, setReason] = useState<string>("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const ordered = useMemo(
    () => [...state.products].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [state.products],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered.filter(
      (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.barcode ?? "").includes(q),
    );
  }, [ordered, query]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await fileToSquareDataUrl(file);
      setPhoto(dataUrl);
      push("Foto da etiqueta/peça anexada à auditoria");
    } catch (e) {
      push(`Falha ao ler a foto: ${(e as Error).message}`, "error");
    } finally {
      setPhotoBusy(false);
    }
  };

  const confirm = () => {
    if (!picked) {
      push("Escolha a peça que está sendo vendida.", "error");
      return;
    }
    if (!size) {
      push("Escolha o tamanho vendido.", "error");
      return;
    }
    if (!reason) {
      push("Escolha o motivo do lançamento sem etiqueta — obrigatório para a auditoria.", "error");
      return;
    }
    onConfirm(picked, size, reason, photo ?? undefined);
  };

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-amber-400/50 bg-zinc-900 p-5 shadow-2xl">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
          <AlertIcon className="h-3.5 w-3.5" />
          Lançar Sem Etiqueta (Auditoria)
        </p>
        <h2 className="mt-0.5 text-lg font-black tracking-tight text-white">Venda sem leitura de etiqueta</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
          O cliente não espera: a venda fecha normalmente com o seu PIN — mas fica marcada como
          <b className="text-amber-300"> Venda Sem Leitura</b> vinculada ao seu PIN e nome, para o patrão conferir no
          fechamento do dia.
        </p>

        {/* Passo 1: escolher a peça */}
        <div className="mt-3">
          <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">1. Peça vendida</p>
          {!picked ? (
            <>
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoFocus
                  placeholder="Buscar peça por nome ou SKU…"
                  className="w-full rounded-xl border border-zinc-700 bg-black py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
                />
              </div>
              <div className="mt-2 max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
                {filtered.map((p) => {
                  const total = Object.values(p.stock).reduce((a, b) => a + b, 0);
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setPicked(p);
                        setSize(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-zinc-800 bg-black/40 p-2.5 text-left transition-colors hover:border-[#D7FF3E]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.image}
                        alt={p.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-zinc-700 bg-white object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-white">{p.name}</span>
                        <span className="block text-[10px] text-zinc-500">
                          <span className="font-mono">{p.sku}</span> • {brl(vitrinePriceOf(p))} •{" "}
                          <b className={total === 0 ? "text-red-400" : "text-zinc-400"}>{total} un.</b>
                        </span>
                      </span>
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="rounded-xl border border-dashed border-zinc-700 px-4 py-6 text-center text-xs text-zinc-500">
                    Nenhuma peça encontrada com &quot;{query}&quot;.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[#D7FF3E]/40 bg-[#D7FF3E]/[0.06] p-3">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={picked.image}
                  alt={picked.name}
                  className="h-11 w-11 shrink-0 rounded-lg border border-zinc-700 bg-white object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white">{picked.name}</p>
                  <p className="text-[10px] text-zinc-500">
                    <span className="font-mono">{picked.sku}</span> • {brl(vitrinePriceOf(picked))} vigente
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPicked(null);
                    setSize(null);
                  }}
                  className="shrink-0 rounded-lg border border-zinc-600 px-2.5 py-1.5 text-[10px] font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
                >
                  Trocar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Passo 2: tamanho */}
        {picked && (
          <div className="mt-3">
            <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">2. Tamanho vendido</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(picked.stock).map(([s, qty]) => (
                <button
                  key={s}
                  disabled={qty <= 0}
                  onClick={() => setSize(s)}
                  title={qty <= 0 ? "Sem estoque neste tamanho" : `${qty} un. em estoque`}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold transition-colors ${
                    qty <= 0
                      ? "cursor-not-allowed border-zinc-800 text-zinc-600 line-through"
                      : size === s
                        ? "border-[#D7FF3E] bg-[#D7FF3E] text-black"
                        : "border-zinc-600 bg-zinc-800 text-zinc-200 hover:border-[#D7FF3E]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Passo 3: motivo obrigatório */}
        <div className="mt-3">
          <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
            3. Motivo (obrigatório — fica registrado para o patrão)
          </p>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {MANUAL_SALE_REASONS.map((r) => (
              <button
                key={r}
                onClick={() => setReason(r)}
                className={`rounded-xl border px-3 py-2.5 text-[11px] font-extrabold transition-colors ${
                  reason === r
                    ? "border-amber-400 bg-amber-400 text-black"
                    : "border-zinc-600 bg-zinc-800 text-zinc-200 hover:border-amber-400/60"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Passo 4: foto opcional */}
        <div className="mt-3 rounded-xl border border-zinc-700 bg-zinc-800/40 p-3">
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
            4. Foto da etiqueta/peça (opcional — ajuda o patrão a conferir)
          </p>
          {photo ? (
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo}
                alt="Foto anexada da etiqueta/peça"
                className="h-16 w-16 rounded-lg border border-amber-400/50 object-cover"
              />
              <button
                onClick={() => setPhoto(null)}
                className="rounded-lg border border-zinc-600 px-2.5 py-1.5 text-[10px] font-extrabold text-zinc-300 transition-colors hover:border-red-400 hover:text-red-300"
              >
                Remover foto
              </button>
            </div>
          ) : (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={photoBusy}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-600 px-3.5 py-2 text-xs font-extrabold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E] disabled:opacity-50"
              >
                <CameraIcon className="h-3.5 w-3.5" />
                {photoBusy ? "Processando foto…" : "Tirar foto rápida da etiqueta/peça"}
              </button>
            </>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={confirm}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <AlertIcon className="h-4 w-4" />
            Ir para o fechamento (com auditoria)
          </button>
          <button
            onClick={onClose}
            className="rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===================== WhatsApp do Funcionário ===================== */

function WhatsAppTab({ employeeId, employeeName }: { employeeId: string; employeeName: string }) {
  const { state, dispatch } = useStore();
  const { push } = useToast();
  const chats = useMemo(() => state.chats[employeeId] ?? [], [state.chats, employeeId]);
  const [selectedId, setSelectedId] = useState<string | null>(chats[0]?.id ?? null);
  const [draft, setDraft] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [salePick, setSalePick] = useState<{ product: Product; size: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saleCustomer, setSaleCustomer] = useState<string | undefined>(undefined);
  const bottomRef = useRef<HTMLDivElement>(null);

  const selected = chats.find((c) => c.id === selectedId) ?? null;
  const orderedChats = useMemo(() => [...chats].sort((a, b) => b.updatedAt - a.updatedAt), [chats]);

  const send = () => {
    if (!draft.trim() || !selected) return;
    dispatch({ type: "CHAT_SEND", employeeId, chatId: selected.id, from: "employee", text: draft.trim() });
    setDraft("");
    window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
  };

  /** Atalho rápido: puxa nome, tamanhos, preço e o link da vitrine da peça */
  const puxarProduto = (p: Product) => {
    const vars = templateVarsOf(p, vitrineLink());
    const text = renderTemplate(
      [
        "{produto} — {preco}",
        "Tamanhos disponíveis: {tamanhos}",
        "Veja a peça na vitrine online: {link}",
        "Posso separar pra você?",
      ].join("\n"),
      vars,
    );
    setDraft((prev) => (prev.trim() ? `${prev}\n\n${text}` : text));
    push(`Dados de ${p.sku} puxados para a mensagem — ajuste e envie`);
  };

  const startSale = (customer?: string) => {
    setSaleCustomer(customer);
    setPickerOpen(true);
  };

  const openNewChat = () => {
    if (!newName.trim()) {
      push("Digite o nome do cliente.", "error");
      return;
    }
    dispatch({ type: "CHAT_NEW", employeeId, customer: newName.trim(), phone: newPhone });
    push(`Nova conversa iniciada com ${newName.trim()} — histórico separado da sua conta`);
    setNewOpen(false);
    setNewName("");
    setNewPhone("");
  };

  const employee = state.employees.find((e) => e.id === employeeId);
  if (!employee) return null;

  return (
    <section>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
          <WhatsAppIcon className="h-4 w-4 text-[#D7FF3E]" />
          WhatsApp do Funcionário — atendimento de {employeeName}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => startSale(selected?.customer)}
            disabled={!selected}
            className="flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-2 text-xs font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40"
            title="Escolher a peça e fechar a venda desta conversa (com PIN)"
          >
            <BoltIcon className="h-3.5 w-3.5" />
            Fechar Venda desta Conversa
          </button>
          <button
            onClick={() => setNewOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-zinc-600 px-3.5 py-2 text-xs font-extrabold text-zinc-200 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Nova conversa
          </button>
        </div>
      </div>
      <HelpCard {...TIP_FUNCIONARIO_WHATS} className="mt-2" />

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[280px_1fr]">
        {/* Lista de conversas */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
            Conversas ({orderedChats.length}) — histórico só da sua conta
          </p>
          <div className="max-h-[440px] space-y-1.5 overflow-y-auto pr-0.5">
            {orderedChats.map((c) => {
              const last = c.messages[c.messages.length - 1];
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                    selectedId === c.id ? "border-[#D7FF3E] bg-[#D7FF3E]/10" : "border-zinc-800 bg-black/40 hover:border-zinc-600"
                  }`}
                >
                  <p className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-extrabold text-white">{c.customer}</span>
                    {last && <span className="shrink-0 text-[9px] font-bold text-zinc-500">{timeStr(last.time)}</span>}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-zinc-500">
                    {last ? `${last.from === "employee" ? "Você" : c.customer.split(" ")[0]}: ${last.text}` : "Conversa nova — envie a primeira mensagem"}
                  </p>
                </button>
              );
            })}
            {orderedChats.length === 0 && (
              <p className="rounded-xl border border-dashed border-zinc-700 px-3 py-6 text-center text-[11px] text-zinc-500">
                Nenhuma conversa ainda — clique em Nova conversa.
              </p>
            )}
          </div>

          {newOpen && (
            <div className="mt-3 space-y-2 rounded-xl border border-[#D7FF3E]/30 bg-black/60 p-3">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome do cliente"
                className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
              />
              <input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="Telefone (opcional, ex.: 5562…)"
                className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
              />
              <div className="flex gap-2">
                <button onClick={openNewChat} className="rounded-lg bg-[#D7FF3E] px-3 py-1.5 text-[11px] font-extrabold text-black">
                  Abrir conversa
                </button>
                <button onClick={() => setNewOpen(false)} className="rounded-lg border border-zinc-600 px-3 py-1.5 text-[11px] font-extrabold text-zinc-300">
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Conversa aberta */}
        <div className="flex min-h-[420px] flex-col rounded-2xl border border-zinc-800 bg-zinc-900/60">
          {!selected ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
              <ChatIcon className="h-8 w-8 text-zinc-600" />
              <p className="text-sm text-zinc-500">Selecione uma conversa à esquerda para atender o cliente.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-white">{selected.customer}</p>
                  <p className="text-[10px] text-zinc-500">
                    {selected.phone ? `${selected.phone} • ` : ""}atendendo como {employeeName}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {selected.phone && (
                    <a
                      href={buildWhatsAppUrl(selected.phone, `Olá ${selected.customer.split(" ")[0]}! Aqui é ${employeeName} da Flagrante.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Abrir no WhatsApp real do celular"
                      className="flex items-center gap-1 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-[10px] font-extrabold text-white hover:brightness-110"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      Abrir no app
                    </a>
                  )}
                  <button
                    onClick={() => startSale(selected.customer)}
                    className="flex items-center gap-1 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-2.5 py-1.5 text-[10px] font-extrabold text-[#D7FF3E] hover:brightness-110"
                  >
                    <BoltIcon className="h-3 w-3" />
                    Fechar venda
                  </button>
                </div>
              </div>

              {/* Mensagens */}
              <div className="flex-1 space-y-2 overflow-y-auto p-4" style={{ maxHeight: 360 }}>
                {selected.messages.map((m) => (
                  <div key={m.id} className={`flex ${m.from === "employee" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        m.from === "employee"
                          ? "rounded-br-sm bg-[#1a3d2c] text-emerald-50"
                          : "rounded-bl-sm bg-zinc-800 text-zinc-100"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      <p className="mt-1 text-right text-[9px] font-bold text-zinc-500">{timeStr(m.time)}</p>
                    </div>
                  </div>
                ))}
                {selected.messages.length === 0 && (
                  <p className="py-10 text-center text-xs text-zinc-500">
                    Conversa nova — use os atalhos de produto abaixo para puxar link e dados da peça.
                  </p>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Atalhos de produto (puxar link/dados da vitrine) */}
              <div className="border-t border-zinc-800 px-3 pt-2">
                <p className="mb-1.5 text-[9px] font-extrabold uppercase tracking-wider text-zinc-500">
                  Atalho: puxar link/dados de um produto da loja
                </p>
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-2">
                  {state.products.slice(0, 8).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => puxarProduto(p)}
                      title={`Puxar dados e link da vitrine de ${p.name}`}
                      className="shrink-0 rounded-lg border border-zinc-700 bg-black/60 px-2.5 py-1.5 text-[10px] font-bold text-zinc-300 transition-colors hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                    >
                      {p.sku}
                    </button>
                  ))}
                </div>
              </div>

              {/* Entrada de mensagem */}
              <div className="flex items-end gap-2 border-t border-zinc-800 p-3">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  rows={2}
                  placeholder={`Responder ${selected.customer.split(" ")[0]}… (Enter envia)`}
                  className="flex-1 resize-none rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-xs text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
                />
                <button
                  onClick={send}
                  disabled={!draft.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#25D366] text-white transition-all hover:brightness-110 disabled:opacity-40"
                  title="Enviar mensagem"
                >
                  <SendIcon className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Seletor de peça para fechar a venda desta conversa */}
      {pickerOpen && (
        <ProductPickerModal
          onClose={() => setPickerOpen(false)}
          onPick={(product, size) => {
            setPickerOpen(false);
            setSalePick({ product, size });
          }}
        />
      )}

      {salePick && (
        <SaleModal
          product={salePick.product}
          size={salePick.size}
          origin="WhatsApp"
          employee={employee}
          customer={saleCustomer}
          onClose={() => setSalePick(null)}
        />
      )}
    </section>
  );
}

/** Seletor de peça + tamanho (usado antes do fechamento de venda) */
function ProductPickerModal({
  onClose,
  onPick,
}: {
  onClose: () => void;
  onPick: (p: Product, size: string) => void;
}) {
  const { state } = useStore();
  const [query, setQuery] = useState("");
  const ordered = useMemo(
    () => [...state.products].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [state.products],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [ordered, query]);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7FF3E]">Fechar venda</p>
        <h2 className="mt-0.5 text-lg font-black tracking-tight text-white">Escolha a peça e o tamanho</h2>
        <div className="relative mt-3">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            placeholder="Bipe o SKU ou digite o nome da peça…"
            className="w-full rounded-xl border border-zinc-700 bg-black py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[#D7FF3E]"
          />
        </div>
        <div className="mt-3 max-h-[46vh] space-y-2 overflow-y-auto pr-1">
          {filtered.map((p) => (
            <div key={p.id} className="rounded-xl border border-zinc-800 bg-black/40 p-2.5">
              <p className="text-xs font-bold text-white">{p.name}</p>
              <p className="text-[10px] text-zinc-500">
                <span className="font-mono">{p.sku}</span> • {brl(vitrinePriceOf(p))} vigente
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {Object.entries(p.stock).map(([size, qty]) => (
                  <button
                    key={size}
                    disabled={qty <= 0}
                    onClick={() => onPick(p, size)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${
                      qty <= 0
                        ? "cursor-not-allowed border-zinc-800 text-zinc-600 line-through"
                        : "border-zinc-600 text-zinc-200 hover:border-[#D7FF3E] hover:text-[#D7FF3E]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="rounded-xl border border-dashed border-zinc-700 px-4 py-6 text-center text-sm text-zinc-500">
              Nenhuma peça encontrada com &quot;{query}&quot;.
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="mt-3 w-full rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

/* ===================== Minha Meta & Comissão ===================== */

function MetaTab({ employeeId, onOpenReset }: { employeeId: string; onOpenReset: () => void }) {
  const { state } = useStore();
  const employee = state.employees.find((e) => e.id === employeeId);
  if (!employee) return null;

  const today = startOfToday();
  const mySales: Sale[] = state.sales.filter((s) => s.employeeId === employeeId);
  const hoje = mySales.filter((s) => s.time >= today);
  const pct = employee.meta > 0 ? Math.min(100, Math.round((employee.soldTotal / employee.meta) * 100)) : 0;
  const batida = employee.meta > 0 && employee.soldTotal >= employee.meta;

  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <TargetIcon className="h-4 w-4 text-[#D7FF3E]" />
        Minha Meta &amp; Comissão
      </h2>
      <HelpCard {...TIP_FUNCIONARIO_META} />

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-extrabold text-white">
            Meta do período: {employee.meta > 0 ? brl(employee.meta) : "não definida pelo patrão"}
          </p>
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
              batida ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-400/15 text-amber-300"
            }`}
          >
            {batida ? "Meta Batida" : "Em Andamento"}
          </span>
        </div>
        <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-zinc-800">
          <div className={`h-full rounded-full ${batida ? "bg-emerald-400" : "bg-[#D7FF3E]"}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MiniStat value={brl(hoje.reduce((a, s) => a + s.finalPrice, 0))} label="Vendido hoje" sub={`${hoje.length} venda(s)`} />
          <MiniStat value={brl(employee.soldTotal)} label="Total vendido" sub={`${pct}% da meta`} />
          <MiniStat value={brl(employee.commissionTotal)} label="Comissão acumulada" sub={`${employee.commissionPct}% por venda`} />
          <MiniStat value={String(mySales.length)} label="Vendas no posto" sub="balcão + WhatsApp" />
        </div>
      </div>

      {/* Minhas vendas */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <ChartIcon className="h-4 w-4 text-[#D7FF3E]" />
          Minhas vendas registradas ({mySales.length})
        </h3>
        <div className="mt-3 max-h-[260px] space-y-2 overflow-y-auto pr-1">
          {mySales.slice(0, 20).map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-black/40 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">{s.productName}</p>
                <p className="text-[10px] text-zinc-500">
                  <span className="font-mono">{s.sku}</span> • tam. {s.size} • {timeStr(s.time)} •{" "}
                  <b className={s.origin === "WhatsApp" ? "text-emerald-400" : "text-amber-300"}>{s.origin}</b>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-black text-white">
                  {brl(s.finalPrice)}{" "}
                  {s.mode === "manual" && (
                    <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-300">
                      Desconto Manual (de {brl(s.listPrice)})
                    </span>
                  )}
                  {s.mode === "normal" && (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-400">
                      Preço Normal
                    </span>
                  )}
                </p>
                {s.customer && <p className="text-[9px] text-zinc-500">cliente: {s.customer}</p>}
              </div>
            </div>
          ))}
          {mySales.length === 0 && (
            <p className="rounded-xl border border-dashed border-zinc-700 px-4 py-6 text-center text-sm text-zinc-500">
              Nenhuma venda registrada ainda nesta conta — feche a primeira no balcão ou no WhatsApp.
            </p>
          )}
        </div>
      </div>

      {/* Trocar / Reiniciar */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <RefreshIcon className="h-4 w-4 text-[#D7FF3E]" />
          Trocar / Reiniciar Funcionário
        </h3>
        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
          Sai um vendedor e entra outro? Confirme com o seu PIN (ou o patrão com a Senha do Patrão): o sistema apaga o
          histórico individual, vendas acumuladas, meta, comissão e conversas de WhatsApp deste posto — o faturamento
          histórico geral da loja fica preservado no Painel do Patrão — e abre na hora o cadastro do novo funcionário.
        </p>
        <button
          onClick={onOpenReset}
          className="mt-3 flex items-center gap-2 rounded-xl border border-red-400/50 bg-red-400/10 px-4 py-2 text-xs font-extrabold text-red-300 transition-colors hover:bg-red-400/20"
        >
          <HomeIcon className="h-4 w-4" />
          Trocar / Reiniciar minha conta
        </button>
      </div>
    </section>
  );
}

function MiniStat({ value, label, sub }: { value: string; label: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-black/40 px-2.5 py-2">
      <p className="truncate text-sm font-black text-[#D7FF3E]">{value}</p>
      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">{label}</p>
      {sub && <p className="text-[9px] text-zinc-600">{sub}</p>}
    </div>
  );
}
