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
  Product,
  StoreAction,
  StoreState,
  SyncLogEntry,
  ImportRow,
} from "./types";
import { makeId, placeholderImage, randomCredentials, seedLog, seedProducts } from "./data";

const STORAGE_KEY = "flagrante.store.v1";

const DEFAULT_SETTINGS: StoreState["settings"] = {
  hideSoldOut: true,
  marketplaceMinStock: 3,
  whatsappNumber: "5562999990000",
};

/** Estado vazio e determinístico usado apenas na renderização inicial (pré-render). */
function emptyState(): StoreState {
  return {
    products: [],
    log: [],
    settings: DEFAULT_SETTINGS,
    credentials: {
      webhookId: "000000000000",
      token: "flg_sk_000000000000000000000000",
    },
  };
}

/** Estado completo da demonstração — só é chamado no cliente (efeito/handler). */
function initialState(): StoreState {
  const now = Date.now();
  return {
    products: seedProducts(now),
    log: seedLog(now),
    settings: DEFAULT_SETTINGS,
    credentials: randomCredentials(),
  };
}

function logEntry(origin: SyncLogEntry["origin"], updated: number, paused: number, detail: string): SyncLogEntry {
  return { id: makeId("log"), time: Date.now(), origin, updated, paused, detail };
}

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
      const entry = logEntry("Balcão", 1, 0, action.detail);
      return { ...state, products: [action.product, ...state.products], log: [entry, ...state.log] };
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
          next = {
            ...initialState(),
            ...parsed,
            settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
          };
        }
      }
    } catch {
      // ignora dados corrompidos e usa a demonstração padrão
    }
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
