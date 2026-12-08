"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  ChannelId,
  CustomPlatform,
  DivulgaEntry,
  Employee,
  Order,
  OrderChannel,
  Product,
  Sale,
  StoreAction,
  StoreState,
  SyncLogEntry,
  SyncOrigin,
  ImportRow,
  Settings,
  WhatsAppChat,
  WhatsAppMsg,
} from "./types";
import {
  INSTAGRAM_DEMO_URL,
  WHATSAPP_DEMO_NUMBER,
  CHANNELS,
  makeId,
  normBarcode,
  placeholderImage,
  randomCredentials,
  seedChats,
  seedDivulgaLog,
  seedEmployees,
  seedLog,
  seedOrders,
  seedProducts,
  seedSales,
} from "./data";
import {
  brl,
  categoryMarginOf,
  channelPriceOf,
  channelPromoPriceOf,
  DEFAULT_CATEGORY_MARGIN,
  priceFromCost,
  productMarginOf,
  promoDiscountPctOf,
  round2,
  vitrinePriceOf,
} from "./format";

const STORAGE_KEY = "flagrante.store.v2";

/**
 * Base de tempo determinística do seed: meio-dia UTC do dia atual.
 * Servidor (SSR) e navegador calculam o mesmo valor dentro do mesmo dia UTC,
 * então o HTML inicial e a primeira renderização do cliente são idênticos —
 * a vitrine abre com dados completos no HTML, mesmo que o JavaScript do
 * ambiente externo demore ou seja bloqueado.
 */
const DEMO_BASE_TS = Math.floor(Date.now() / 86_400_000) * 86_400_000 + 12 * 3_600_000;

/** Senha do Patrão padrão da demonstração (trocável na aba Configuração do Painel do Patrão) */
export const DEFAULT_BOSS_PASSWORD = "flagrante";

/** % de taxa padrão por canal (editável na aba Taxas & Preços por Plataforma) */
const DEFAULT_CHANNEL_PCT = Object.fromEntries(
  CHANNELS.map((c) => [c.id, c.feePct]),
) as Record<ChannelId, number>;

/** Modo de cálculo padrão: acrescentar % sobre o preço da loja */
const DEFAULT_CHANNEL_MODE = Object.fromEntries(
  CHANNELS.map((c) => [c.id, "acrescentar"]),
) as Record<ChannelId, "acrescentar">;

const DEFAULT_SETTINGS: Settings = {
  bossPassword: DEFAULT_BOSS_PASSWORD,
  hideSoldOut: true,
  marketplaceMinStock: 3,
  channelPct: DEFAULT_CHANNEL_PCT,
  channelMode: DEFAULT_CHANNEL_MODE,
  categoryMarginPct: DEFAULT_CATEGORY_MARGIN,
  whatsappNumber: WHATSAPP_DEMO_NUMBER,
  instagramUrl: INSTAGRAM_DEMO_URL,
  lowStockThreshold: 2,
  promoDiscountPct: 20,
};

/** Estado vazio e determinístico usado apenas na renderização inicial (pré-render). */
function emptyState(): StoreState {
  return {
    products: [],
    orders: [],
    log: [],
    settings: DEFAULT_SETTINGS,
    credentials: {
      webhookId: "000000000000",
      token: "flg_sk_000000000000000000000000",
    },
    employees: [],
    sales: [],
    chats: {},
    divulgaLog: [],
    customPlatforms: [],
  };
}

/** Normaliza produtos vindos de versões anteriores da demo */
function normalizeProduct(p: Product): Product {
  return {
    ...p,
    channelPrices: p.channelPrices ?? {},
    promo: p.promo?.active
      ? {
          ...p.promo,
          kind: p.promo.kind ?? "price",
          value: p.promo.value ?? p.promo.price,
        }
      : undefined,
  };
}

/** Estado completo da demonstração. Com `now` determinístico, SSR e cliente
 *  produzem o mesmo estado na primeira renderização (sem mismatch). */
function initialState(now: number = DEMO_BASE_TS): StoreState {
  const employees = seedEmployees(now);
  const sales = seedSales(now);
  // Demonstra a auditoria antifraude: a primeira venda do balcão entra como
  // "Venda Sem Leitura" pendente de conferência do patrão.
  const salesWithAudit: Sale[] = sales.map((s, i) =>
    i === 0
      ? {
          ...s,
          scanMode: "manual",
          manualReason: "Etiqueta rasgada",
          auditStatus: "pendente" as const,
        }
      : { ...s, scanMode: "etiqueta" },
  );
  // Totais acumulados de cada funcionário saem das vendas semeadas
  const withTotals = employees.map((e) => {
    const own = salesWithAudit.filter((s) => s.employeeId === e.id);
    return {
      ...e,
      soldTotal: Math.round(own.reduce((a, s) => a + s.finalPrice, 0) * 100) / 100,
      commissionTotal: Math.round(own.reduce((a, s) => a + s.commission, 0) * 100) / 100,
    };
  });
  // Cada venda semeada do time também vira pedido (origem Balcão/WhatsApp),
  // para o faturamento geral, o radar e o feed enxergarem as vendas do posto.
  const saleOrders: Order[] = salesWithAudit.map((s, i) => ({
    id: `ped-venda-${i + 1}`,
    channel: s.origin,
    productId: s.productId,
    sku: s.sku,
    productName: s.productName,
    size: s.size,
    qty: 1,
    price: s.finalPrice,
    time: s.time,
    status: "Aguardando envio",
    note: "estoque atualizado em todas as plataformas",
    employeeId: s.employeeId,
    employeeName: s.employeeName,
    customer: s.customer,
    saleMode: s.mode,
    listPrice: s.listPrice,
  }));
  return {
    products: seedProducts(now),
    orders: [...saleOrders, ...seedOrders(now)],
    log: seedLog(now),
    settings: DEFAULT_SETTINGS,
    credentials: randomCredentials(),
    employees: withTotals,
    sales: salesWithAudit,
    chats: seedChats(now),
    divulgaLog: seedDivulgaLog(now),
    customPlatforms: [],
  };
}

function logEntry(origin: SyncLogEntry["origin"], updated: number, paused: number, detail: string): SyncLogEntry {
  return { id: makeId("log"), time: Date.now(), origin, updated, paused, detail };
}

function originOfChannel(channel: OrderChannel): SyncOrigin {
  return channel;
}

/** Canal → id interno para cálculo do preço de venda do canal (plataformas extras usam o fallback da vitrine) */
const CHANNEL_ID_OF_ORDER: Record<string, ChannelId> = {
  Shopee: "shopee",
  Shein: "shein",
  "Mercado Livre": "ml",
  Instagram: "instagram",
};

/** Aplica as linhas da planilha: atualiza existentes, cria novos e zera o que saiu */
function applyImport(products: Product[], rows: ImportRow[], zeroMissing: boolean): Product[] {
  const bySku = new Map<string, ImportRow[]>();
  rows.forEach((r) => {
    const key = r.sku.trim().toUpperCase();
    if (!key) return;
    const list = bySku.get(key) ?? [];
    list.push(r);
    bySku.set(key, list);
  });

  const result = products.map((p) => {
    const key = p.sku.trim().toUpperCase();
    if (!bySku.has(key)) {
      if (!zeroMissing) return p;
      const allZero = Object.values(p.stock).every((v) => v === 0);
      if (allZero) return p;
      const zeroed: Record<string, number> = {};
      Object.keys(p.stock).forEach((k) => (zeroed[k] = 0));
      return { ...p, stock: zeroed };
    }
    const incoming = bySku.get(key)!;
    const nextStock: Record<string, number> = { ...p.stock };
    if (zeroMissing) {
      Object.keys(nextStock).forEach((k) => (nextStock[k] = 0));
    }
    incoming.forEach((r) => {
      nextStock[r.size] = r.qty;
    });
    return {
      ...p,
      price: incoming[0] && incoming[0].price > 0 ? incoming[0].price : p.price,
      name: incoming[0] && incoming[0].name.trim() ? incoming[0].name.trim() : p.name,
      stock: nextStock,
    };
  });

  const existingSkus = new Set(result.map((p) => p.sku.trim().toUpperCase()));
  bySku.forEach((list, key) => {
    if (existingSkus.has(key)) return;
    const first = list[0];
    const sizes: Record<string, number> = {};
    list.forEach((r) => (sizes[r.size] = r.qty));
    result.unshift({
      id: makeId("p"),
      sku: key,
      name: first.name.trim() || `Produto ${key}`,
      category: first.category,
      price: first.price > 0 ? first.price : 0,
      image: placeholderImage(first.name.trim() || key),
      stock: sizes,
      createdAt: Date.now(),
    });
    existingSkus.add(key);
  });

  return result;
}

function reducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "STOCK_ADJUST": {
      const target = state.products.find((p) => p.id === action.productId);
      if (!target) return state;
      const current = target.stock[action.size] ?? 0;
      const next = Math.max(0, current + action.delta);
      if (next === current) return state;
      const products = state.products.map((p) =>
        p.id === action.productId ? { ...p, stock: { ...p.stock, [action.size]: next } } : p,
      );
      const entry = logEntry(action.origin, next > 0 ? 1 : 0, next === 0 ? 1 : 0, action.detail);
      return { ...state, products, log: [entry, ...state.log] };
    }
    case "PRODUCT_ADD": {
      const entry = logEntry(action.origin ?? "Balcão", 1, 0, action.detail);
      return { ...state, products: [action.product, ...state.products], log: [entry, ...state.log] };
    }
    case "PHOTO_SET": {
      const key = action.sku.trim().toUpperCase();
      const targets = state.products.filter((p) => p.sku.trim().toUpperCase() === key);
      if (targets.length === 0) return state;
      const products = state.products.map((p) =>
        p.sku.trim().toUpperCase() === key ? { ...p, image: action.image } : p,
      );
      const entry = logEntry(
        "Sistema",
        targets.length,
        0,
        action.detail ??
          `Banco de Fotos: foto do modelo ${key} trocada — ${targets.length} produto(s) atualizado(s) na vitrine e marketplaces`,
      );
      return { ...state, products, log: [entry, ...state.log] };
    }
    case "IMPORT": {
      const entry = logEntry(
        "Planilha",
        action.summary.novos + action.summary.atualizados,
        action.summary.zerados,
        `Importação de planilha: ${action.summary.novos} produto(s) novo(s), ${action.summary.atualizados} variante(s) atualizada(s), ${action.summary.zerados} zerada(s)`,
      );
      return {
        ...state,
        products: applyImport(state.products, action.rows, action.zeroMissing),
        log: [entry, ...state.log],
      };
    }
    case "ORDER_CREATE": {
      const target = state.products.find((p) => p.id === action.productId);
      if (!target) return state;
      const current = target.stock[action.size] ?? 0;
      if (current <= 0) return state;
      const next = current - 1;
      const products = state.products.map((p) =>
        p.id === target.id ? { ...p, stock: { ...p.stock, [action.size]: next } } : p,
      );
      let price: number;
      if (action.channel === "Balcão") {
        price = vitrinePriceOf(target);
      } else {
        const chId = CHANNEL_ID_OF_ORDER[action.channel];
        if (chId) {
          const pct = state.settings.channelPct?.[chId] ?? 0;
          const mode = state.settings.channelMode?.[chId] ?? "acrescentar";
          const promoPrice = channelPromoPriceOf(target, chId, pct, mode);
          price = promoPrice ?? channelPriceOf(target, chId, pct, mode);
        } else {
          price = vitrinePriceOf(target);
        }
      }
      const note =
        next === 0
          ? "esgotou — promoção encerrada e anúncios ocultos/pausados em todas as plataformas"
          : "estoque atualizado em todos os canais";
      const products2 =
        next === 0
          ? products.map((p) => {
              if (p.id !== target.id || !p.promo) return p;
              const { promo, ...rest } = p;
              void promo;
              return rest;
            })
          : products;
      const order: Order = {
        id: makeId("ped"),
        channel: action.channel,
        productId: target.id,
        sku: target.sku,
        productName: target.name,
        size: action.size,
        qty: 1,
        price,
        time: Date.now(),
        status: "Aguardando envio",
        note,
      };
      const entry = logEntry(
        originOfChannel(action.channel),
        0,
        next === 0 ? 1 : 0,
        `Pedido ${action.channel}: saiu 1x ${target.sku} tamanho ${action.size} — ${note}`,
      );
      return { ...state, products: products2, orders: [order, ...state.orders], log: [entry, ...state.log] };
    }
    case "SALE_CREATE": {
      const target = state.products.find((p) => p.id === action.productId);
      const emp = state.employees.find((e) => e.id === action.employeeId);
      if (!target || !emp) return state;
      const current = target.stock[action.size] ?? 0;
      if (current <= 0) return state;
      const next = current - 1;
      const finalPrice = Math.max(0.1, action.finalPrice);
      const commission = round2((finalPrice * emp.commissionPct) / 100);
      let products = state.products.map((p) =>
        p.id === target.id ? { ...p, stock: { ...p.stock, [action.size]: next } } : p,
      );
      // estoque zerou: promoção sai de todas as plataformas automaticamente
      if (next === 0) {
        products = products.map((p) => {
          if (p.id !== target.id || !p.promo) return p;
          const { promo, ...rest } = p;
          void promo;
          return rest;
        });
      }
      const note =
        next === 0
          ? "esgotou — promoção encerrada e anúncios ocultos/pausados em todas as plataformas"
          : "estoque atualizado em todas as plataformas";
      const order: Order = {
        id: makeId("ped"),
        channel: action.origin,
        productId: target.id,
        sku: target.sku,
        productName: target.name,
        size: action.size,
        qty: 1,
        price: finalPrice,
        time: Date.now(),
        status: "Aguardando envio",
        note,
        employeeId: emp.id,
        employeeName: emp.name,
        customer: action.customer,
        saleMode: action.mode,
        listPrice: action.mode === "manual" ? vitrinePriceOf(target) : finalPrice,
      };
      const sale: Sale = {
        id: makeId("vda"),
        time: order.time,
        employeeId: emp.id,
        employeeName: emp.name,
        origin: action.origin,
        productId: target.id,
        sku: target.sku,
        productName: target.name,
        size: action.size,
        qty: 1,
        listPrice: order.listPrice ?? finalPrice,
        finalPrice,
        mode: action.mode,
        commission,
        customer: action.customer,
        scanMode: action.scanMode ?? "etiqueta",
        ...(action.scanMode === "manual"
          ? {
              manualReason: action.manualReason ?? "Peça sem etiqueta",
              ...(action.manualPhoto ? { manualPhoto: action.manualPhoto } : {}),
              auditStatus: "pendente" as const,
            }
          : {}),
      };
      const employees = state.employees.map((e) =>
        e.id === emp.id
          ? {
              ...e,
              soldTotal: round2(e.soldTotal + finalPrice),
              commissionTotal: round2(e.commissionTotal + commission),
            }
          : e,
      );
      const entry = logEntry(
        action.origin,
        0,
        next === 0 ? 1 : 0,
        `Venda ${action.origin} — ${emp.name}: 1x ${target.sku} (${action.size}) ${
          action.mode === "normal"
            ? `no Preço Normal ${brl(finalPrice)}`
            : `com Desconto Manual: tabela ${brl(order.listPrice ?? finalPrice)} → fechado ${brl(finalPrice)}`
        } — ${action.scanMode === "manual" ? `Venda Sem Leitura (${action.manualReason ?? "Peça sem etiqueta"})` : "Etiqueta Lida"} — baixa no estoque unificado, ${note}${action.customer ? ` • cliente: ${action.customer}` : ""}`,
      );
      return {
        ...state,
        products,
        orders: [order, ...state.orders],
        sales: [sale, ...state.sales],
        employees,
        log: [entry, ...state.log],
      };
    }
    case "SALE_AUDIT": {
      const sales = state.sales.map((s) =>
        s.id === action.saleId
          ? { ...s, auditStatus: action.status, ...(action.note ? { auditNote: action.note } : {}) }
          : s,
      );
      const target = state.sales.find((s) => s.id === action.saleId);
      const entry = logEntry(
        "Sistema",
        0,
        0,
        `Auditoria do Patrão: venda ${target ? `${target.sku} (${target.size})` : action.saleId} de ${
          target?.employeeName ?? "funcionário"
        } ${action.status === "aprovada" ? "APROVADA" : `CONTESTADA${action.note ? ` — ${action.note}` : ""}`}`,
      );
      return { ...state, sales, log: [entry, ...state.log] };
    }
    case "BARCODE_SET": {
      const code = normBarcode(action.barcode);
      const products = state.products.map((p) =>
        p.id === action.productId ? { ...p, ...(code ? { barcode: code } : { barcode: undefined }) } : p,
      );
      const target = state.products.find((p) => p.id === action.productId);
      const entry = logEntry(
        "Sistema",
        0,
        0,
        code
          ? `Código de barras vinculado: ${target?.sku ?? ""} → ${code}${
              target?.barcode && target.barcode !== code ? ` (antes: ${target.barcode})` : " — gerado/gravado pelo patrão"
            }`
          : `Código de barras removido de ${target?.sku ?? ""}`,
      );
      return { ...state, products, log: [entry, ...state.log] };
    }
    case "EMPLOYEE_ADD": {
      const fresh: Employee = {
        id: makeId("emp"),
        name: action.name.trim() || "Novo vendedor",
        pin: action.pin,
        meta: Math.max(0, action.meta),
        commissionPct: Math.max(0, Math.min(90, action.commissionPct)),
        soldTotal: 0,
        commissionTotal: 0,
        createdAt: Date.now(),
      };
      const entry = logEntry(
        "Sistema",
        0,
        0,
        `Novo funcionário cadastrado: ${fresh.name} — meta ${brl(fresh.meta)}, comissão ${fresh.commissionPct}%`,
      );
      return {
        ...state,
        employees: [...state.employees, fresh],
        chats: { ...state.chats, [fresh.id]: [] },
        log: [entry, ...state.log],
      };
    }
    case "EMPLOYEE_UPDATE": {
      const employees = state.employees.map((e) => {
        if (e.id !== action.employeeId) return e;
        const patch = { ...action.patch };
        if (patch.name != null && !patch.name.trim()) delete patch.name;
        if (patch.meta != null) patch.meta = Math.max(0, patch.meta);
        if (patch.commissionPct != null)
          patch.commissionPct = Math.max(0, Math.min(90, patch.commissionPct));
        return { ...e, ...patch };
      });
      return { ...state, employees };
    }
    case "EMPLOYEE_RESET": {
      const old = state.employees.find((e) => e.id === action.employeeId);
      if (!old) return state;
      const fresh: Employee = {
        id: makeId("emp"),
        name: action.name.trim() || "Novo vendedor",
        pin: action.pin,
        meta: Math.max(0, action.meta),
        commissionPct: Math.max(0, Math.min(90, action.commissionPct)),
        soldTotal: 0,
        commissionTotal: 0,
        createdAt: Date.now(),
      };
      const chats: Record<string, WhatsAppChat[]> = { ...state.chats };
      delete chats[old.id];
      chats[fresh.id] = [];
      const entry = logEntry(
        "Sistema",
        0,
        0,
        `Troca/Reinicialização de conta: ${old.name} → ${fresh.name} — histórico individual, vendas acumuladas, meta, comissão e conversas do WhatsApp apagados; faturamento histórico geral da loja preservado`,
      );
      return {
        ...state,
        employees: state.employees.map((e) => (e.id === action.employeeId ? fresh : e)),
        sales: state.sales.filter((s) => s.employeeId !== action.employeeId),
        chats,
        log: [entry, ...state.log],
      };
    }
    case "CHAT_SEND": {
      const list = state.chats[action.employeeId] ?? [];
      const msg: WhatsAppMsg = { id: makeId("msg"), from: action.from, text: action.text, time: Date.now() };
      const nextList: WhatsAppChat[] = list.map((c) =>
        c.id === action.chatId ? { ...c, messages: [...c.messages, msg], updatedAt: msg.time } : c,
      );
      return { ...state, chats: { ...state.chats, [action.employeeId]: nextList } };
    }
    case "CHAT_NEW": {
      const list = state.chats[action.employeeId] ?? [];
      const chat: WhatsAppChat = {
        id: makeId("chat"),
        customer: action.customer.trim() || "Novo cliente",
        phone: action.phone.replace(/\D/g, ""),
        messages: [],
        updatedAt: Date.now(),
      };
      return { ...state, chats: { ...state.chats, [action.employeeId]: [chat, ...list] } };
    }
    case "DIVULGA_LOG": {
      const entry: DivulgaEntry = { id: makeId("div"), time: Date.now(), ...action.entry };
      return { ...state, divulgaLog: [entry, ...state.divulgaLog] };
    }
    case "CUSTOM_PLATFORM_ADD": {
      const plat: CustomPlatform = {
        id: makeId("plat"),
        name: action.name.trim() || "Nova plataforma",
        feePct: Math.max(0, Math.min(90, action.feePct)),
        mode: action.mode,
        color: action.color,
        createdAt: Date.now(),
      };
      const entry = logEntry(
        "Sistema",
        0,
        0,
        `Nova plataforma conectada: ${plat.name} — taxa ${plat.feePct}% no modo ${plat.mode}, já incluída no Espelho Unificado e no cálculo de preços`,
      );
      return { ...state, customPlatforms: [...state.customPlatforms, plat], log: [entry, ...state.log] };
    }
    case "CUSTOM_PLATFORM_UPDATE": {
      const customPlatforms = state.customPlatforms.map((c) => {
        if (c.id !== action.id) return c;
        const patch = { ...action.patch };
        if (patch.feePct != null) patch.feePct = Math.max(0, Math.min(90, patch.feePct));
        if (patch.name != null && !patch.name.trim()) delete patch.name;
        return { ...c, ...patch };
      });
      return { ...state, customPlatforms };
    }
    case "CUSTOM_PLATFORM_REMOVE": {
      const target = state.customPlatforms.find((c) => c.id === action.id);
      if (!target) return state;
      const products = state.products.map((p) => {
        if (!p.channelPrices?.[action.id]) return p;
        const channelPrices = { ...p.channelPrices };
        delete channelPrices[action.id];
        return { ...p, channelPrices };
      });
      const entry = logEntry(
        "Sistema",
        0,
        0,
        `Plataforma desconectada: ${target.name} — removida do Espelho Unificado`,
      );
      return {
        ...state,
        customPlatforms: state.customPlatforms.filter((c) => c.id !== action.id),
        products,
        log: [entry, ...state.log],
      };
    }
    case "ORDER_STATUS": {
      const orders = state.orders.map((o) =>
        o.id === action.orderId ? { ...o, status: action.status } : o,
      );
      return { ...state, orders };
    }
    case "PRICE_SET": {
      const products = state.products.map((p) =>
        p.id === action.productId ? { ...p, price: Math.max(0, action.price) } : p,
      );
      return { ...state, products };
    }
    case "COST_SET": {
      const target = state.products.find((p) => p.id === action.productId);
      if (!target) return state;
      const cost = Math.max(0, action.cost);
      const margin = productMarginOf(target, state.settings);
      const products = state.products.map((p) => {
        if (p.id !== action.productId) return p;
        const nextPrice = cost > 0 ? priceFromCost(cost, margin) : p.price;
        return { ...p, cost: cost > 0 ? cost : undefined, price: nextPrice };
      });
      const entry = logEntry(
        "Sistema",
        1,
        0,
        cost > 0
          ? `Custo lançado: ${target.sku} — ${brl(cost)} + margem ${margin}% = preço base ${brl(
              priceFromCost(cost, margin),
            )} — preços dos canais recalculados na hora`
          : `Custo removido: ${target.sku} — preço base mantido em ${brl(target.price)}`,
      );
      return { ...state, products, log: [entry, ...state.log] };
    }
    case "MARGIN_OVERRIDE_SET": {
      const target = state.products.find((p) => p.id === action.productId);
      if (!target) return state;
      const catMargin = categoryMarginOf(state.settings, target.category);
      const pct = action.pct != null && action.pct >= 0 ? action.pct : null;
      const margin = pct ?? catMargin;
      const products = state.products.map((p) => {
        if (p.id !== action.productId) return p;
        const { marginPct, ...rest } = p;
        void marginPct;
        const nextPrice = (p.cost ?? 0) > 0 ? priceFromCost(p.cost!, margin) : p.price;
        return pct != null ? { ...p, marginPct: pct, price: nextPrice } : { ...rest, price: nextPrice };
      });
      const entry = logEntry(
        "Sistema",
        1,
        0,
        pct != null
          ? `Margem individual do produto: ${target.sku} — ${pct}% (categoria usa ${catMargin}%)${
              (target.cost ?? 0) > 0 ? ` — preço base recalculado para ${brl(priceFromCost(target.cost!, margin))}` : ""
            }`
          : `Margem individual removida: ${target.sku} — volta a usar a margem da categoria (${catMargin}%)`,
      );
      return { ...state, products, log: [entry, ...state.log] };
    }
    case "CHANNEL_PRICE_SET": {
      const products = state.products.map((p) => {
        if (p.id !== action.productId) return p;
        const channelPrices = { ...(p.channelPrices ?? {}) };
        if (action.value === null) delete channelPrices[action.channel];
        else channelPrices[action.channel] = Math.max(0, action.value);
        return { ...p, channelPrices };
      });
      return { ...state, products };
    }
    case "PROMO_SET": {
      const target = state.products.find((p) => p.id === action.productId);
      const products: Product[] = state.products.map((p) => {
        if (p.id !== action.productId) return p;
        if (!action.active) {
          const { promo, ...rest } = p;
          void promo;
          return rest;
        }
        const kind = action.kind ?? "price";
        const rawValue =
          action.value ??
          (action.price ?? (kind === "percent" ? state.settings.promoDiscountPct : p.price));
        const promoPrice =
          kind === "percent"
            ? round2(p.price * (1 - Math.max(0, Math.min(90, rawValue)) / 100))
            : Math.max(0.1, rawValue);
        return {
          ...p,
          promo: { active: true, price: Math.max(0.1, promoPrice), kind, value: rawValue },
        };
      });
      const activated = products.find((p) => p.id === action.productId);
      const entry = logEntry(
        "Sistema",
        action.active ? 1 : 0,
        0,
        action.active
          ? `Promoção unificada ativada: ${target?.sku ?? "produto"} — loja ${brl(
              activated?.promo?.price ?? 0,
            )} (−${promoDiscountPctOf(activated ?? { price: 1, promo: undefined })}%) replicada em Shopee, Shein, Mercado Livre e Instagram com proteção de margem`
          : `Promoção unificada desativada: ${target?.sku ?? "produto"} — preço de tabela restaurado em todos os canais`,
      );
      return { ...state, products, log: [entry, ...state.log] };
    }
    case "SETTINGS_SET":
      return { ...state, settings: { ...state.settings, ...action.settings } };
    case "LOG_ADD":
      return { ...state, log: [logEntry(action.entry.origin, action.entry.updated, action.entry.paused, action.entry.detail), ...state.log] };
    case "LOG_CLEAR":
      return { ...state, log: [] };
    case "RESET":
      return initialState(Date.now());
    default:
      return state;
  }
}

interface StoreContextValue {
  state: StoreState;
  hydrated: boolean;
  dispatch: React.Dispatch<StoreAction>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  // Estado inicial determinístico já na primeira renderização: o SSR entrega a
  // vitrine populada e o cliente reproduz exatamente o mesmo estado — sem tela
  // de carregamento bloqueando e sem erro de hidratação.
  const [state, setState] = useState<StoreState>(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Fallback imediato com os dados mockados da demonstração: a vitrine nunca
    // depende de localStorage, requisições externas ou APIs para abrir.
    let next: StoreState;
    try {
      next = initialState(Date.now());
    } catch {
      next = emptyState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        if (parsed && Array.isArray(parsed.products)) {
          const s = parsed.settings ?? ({} as Partial<Settings>);
          const seeded = initialState(Date.now());
          next = {
            ...seeded,
            ...parsed,
            products: parsed.products.map(normalizeProduct),
            orders: Array.isArray(parsed.orders) ? parsed.orders : [],
            employees: Array.isArray(parsed.employees) ? parsed.employees : seeded.employees,
            sales: Array.isArray(parsed.sales) ? parsed.sales : [],
            chats: parsed.chats && typeof parsed.chats === "object" ? parsed.chats : {},
            divulgaLog: Array.isArray(parsed.divulgaLog) ? parsed.divulgaLog : [],
            customPlatforms: Array.isArray(parsed.customPlatforms) ? parsed.customPlatforms : [],
            settings: {
              ...DEFAULT_SETTINGS,
              ...s,
              channelPct: { ...DEFAULT_CHANNEL_PCT, ...(s.channelPct ?? {}) },
              channelMode: { ...DEFAULT_CHANNEL_MODE, ...(s.channelMode ?? {}) },
              categoryMarginPct: { ...DEFAULT_CATEGORY_MARGIN, ...(s.categoryMarginPct ?? {}) },
            },
          };
        }
      }
    } catch {
      // localStorage indisponível, bloqueado ou corrompido: mantém o fallback mockado
    }
    // Hidratação a partir do localStorage precisa ser síncrona no mount para
    // evitar mismatch de SSR — padrão intencional da demonstração.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(next);
    setHydrated(true);
    // Sinaliza ao script de segurança do layout que a hidratação concluiu.
    (window as Window & { __FLAGRANTE_HYDRATED__?: boolean }).__FLAGRANTE_HYDRATED__ = true;
  }, []);

  // Rede de segurança: encerra o "Carregando vitrine..." em no máximo 2 segundos,
  // mesmo que qualquer requisição externa, API ou acesso a storage falhe ou trave.
  useEffect(() => {
    const timer = window.setTimeout(() => setHydrated(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // armazenamento indisponível: segue em memória
    }
  }, [state, hydrated]);

  const dispatch = useCallback<React.Dispatch<StoreAction>>((action) => {
    setState((s) => reducer(s, action));
  }, []);

  const value = useMemo(
    () => ({ state, hydrated, dispatch }),
    [state, hydrated, dispatch],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore deve ser usado dentro de StoreProvider");
  return ctx;
}
