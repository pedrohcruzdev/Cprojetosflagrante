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
  Order,
  OrderChannel,
  Product,
  StoreAction,
  StoreState,
  SyncLogEntry,
  SyncOrigin,
  ImportRow,
  Settings,
} from "./types";
import {
  INSTAGRAM_DEMO_URL,
  WHATSAPP_DEMO_NUMBER,
  CHANNELS,
  makeId,
  placeholderImage,
  randomCredentials,
  seedLog,
  seedOrders,
  seedProducts,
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

/** % de taxa padrão por canal (editável na aba Taxas & Preços por Plataforma) */
const DEFAULT_CHANNEL_PCT = Object.fromEntries(
  CHANNELS.map((c) => [c.id, c.feePct]),
) as Record<ChannelId, number>;

/** Modo de cálculo padrão: acrescentar % sobre o preço da loja */
const DEFAULT_CHANNEL_MODE = Object.fromEntries(
  CHANNELS.map((c) => [c.id, "acrescentar"]),
) as Record<ChannelId, "acrescentar">;

const DEFAULT_SETTINGS: Settings = {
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

/** Estado completo da demonstração — só é chamado no cliente (efeito/handler). */
function initialState(): StoreState {
  const now = Date.now();
  return {
    products: seedProducts(now),
    orders: seedOrders(now),
    log: seedLog(now),
    settings: DEFAULT_SETTINGS,
    credentials: randomCredentials(),
  };
}

function logEntry(origin: SyncLogEntry["origin"], updated: number, paused: number, detail: string): SyncLogEntry {
  return { id: makeId("log"), time: Date.now(), origin, updated, paused, detail };
}

function originOfChannel(channel: OrderChannel): SyncOrigin {
  return channel;
}

const CHANNEL_ID_OF_ORDER: Record<Exclude<OrderChannel, "Balcão">, ChannelId> = {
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
        const pct = state.settings.channelPct?.[chId] ?? 0;
        const mode = state.settings.channelMode?.[chId] ?? "acrescentar";
        const promoPrice = channelPromoPriceOf(target, chId, pct, mode);
        price = promoPrice ?? channelPriceOf(target, chId, pct, mode);
      }
      const note =
        next === 0
          ? "esgotou — promoção encerrada e anúncios ocultos/pausados em todas as plataformas"
          : "estoque atualizado em todos os canais";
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
      return { ...state, products, orders: [order, ...state.orders], log: [entry, ...state.log] };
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
      return initialState();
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
  const [state, setState] = useState<StoreState>(emptyState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let next: StoreState = initialState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoreState;
        if (parsed && Array.isArray(parsed.products)) {
          const s = parsed.settings ?? {};
          next = {
            ...initialState(),
            ...parsed,
            products: parsed.products.map(normalizeProduct),
            orders: Array.isArray(parsed.orders) ? parsed.orders : [],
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
      // ignora dados corrompidos e usa a demonstração padrão
    }
    // Hidratação a partir do localStorage precisa ser síncrona no mount para
    // evitar mismatch de SSR — padrão intencional da demonstração.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(next);
    setHydrated(true);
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
