"use client";

import React, { useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { HelpCard } from "./HelpCard";
import { BackHome } from "./BackHome";
import { SaleModal } from "./SaleModal";
import { ResetEmployeeModal } from "./boss/TeamTab";
import { brl, startOfToday, timeStr, vitrinePriceOf } from "@/lib/format";
import { templateVarsOf, renderTemplate, vitrineLink } from "@/lib/divulgacao";
import { TIP_FUNCIONARIO_VENDA, TIP_FUNCIONARIO_WHATS, TIP_FUNCIONARIO_META } from "@/lib/tips-content";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { Product, Sale } from "@/lib/types";
import {
  BoltIcon,
  ChartIcon,
  ChatIcon,
  HomeIcon,
  PlusIcon,
  RefreshIcon,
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

/** Fluxo de venda em aberto: peça + tamanho escolhidos → modal de fechamento */
function BalcaoTab({ employeeId }: { employeeId: string }) {
  const { state } = useStore();
  const { products } = state;
  const [sale, setSale] = useState<{ product: Product; size: string } | null>(null);
  const [query, setQuery] = useState("");

  const ordered = useMemo(
    () => [...products].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [products],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [ordered, query]);

  const employee = state.employees.find((e) => e.id === employeeId);
  if (!employee) return null;

  return (
    <section>
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-white">
        <StoreIcon className="h-4 w-4 text-[#D7FF3E]" />
        Venda no Balcão
      </h2>
      <HelpCard {...TIP_FUNCIONARIO_VENDA} className="mt-2" />

      <div className="relative mt-3">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar peça por nome ou SKU (o bipe do código também preenche aqui)…"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-[#D7FF3E]"
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => {
          const total = Object.values(p.stock).reduce((a, b) => a + b, 0);
          const vigente = vitrinePriceOf(p);
          const onPromo = !!p.promo?.active && p.promo.price > 0;
          return (
            <div key={p.id} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt={p.name} className="h-11 w-11 shrink-0 rounded-lg border border-zinc-700 bg-white object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white">{p.name}</p>
                  <p className="text-[10px] text-zinc-500">
                    <span className="font-mono">{p.sku}</span> •{" "}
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
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(p.stock).map(([size, qty]) => (
                  <button
                    key={size}
                    disabled={qty <= 0}
                    onClick={() => setSale({ product: p, size })}
                    title={qty <= 0 ? "Sem estoque neste tamanho" : `Fechar venda ${p.sku} tamanho ${size}`}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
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
          onClose={() => setSale(null)}
        />
      )}
    </section>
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
