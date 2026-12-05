export type CategoryId = "camisetas" | "tenis" | "conjuntos" | "bones";

export interface Category {
  id: CategoryId;
  label: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: CategoryId;
  price: number;
  image: string;
  /** tamanho -> quantidade em estoque */
  stock: Record<string, number>;
  createdAt: number;
}

export type SyncOrigin = "API" | "Planilha" | "Balcão" | "Marketplace" | "Sistema";

export interface SyncLogEntry {
  id: string;
  time: number;
  origin: SyncOrigin;
  /** itens atualizados / incluídos */
  updated: number;
  /** itens pausados / zerados */
  paused: number;
  detail: string;
}

export interface Settings {
  /** true = esconder produtos esgotados da vitrine; false = exibir marcados como Esgotado */
  hideSoldOut: boolean;
  /** estoque mínimo por variante para publicar em marketplace */
  marketplaceMinStock: number;
  /** número do WhatsApp da loja em formato internacional, ex: 5562999990000 */
  whatsappNumber: string;
}

export interface Credentials {
  webhookId: string;
  token: string;
}

export interface StoreState {
  products: Product[];
  log: SyncLogEntry[];
  settings: Settings;
  credentials: Credentials;
}

export interface ImportRow {
  sku: string;
  name: string;
  category: CategoryId;
  price: number;
  size: string;
  qty: number;
}

export interface ImportSummary {
  novos: number;
  atualizados: number;
  zerados: number;
}

export type StoreAction =
  | {
      type: "STOCK_ADJUST";
      productId: string;
      size: string;
      delta: number;
      origin: SyncOrigin;
      detail: string;
    }
  | { type: "PRODUCT_ADD"; product: Product; detail: string }
  | {
      type: "IMPORT";
      rows: ImportRow[];
      zeroMissing: boolean;
      summary: ImportSummary;
    }
  | { type: "SETTINGS_SET"; settings: Partial<Settings> }
  | { type: "LOG_ADD"; entry: Omit<SyncLogEntry, "id" | "time"> }
  | { type: "LOG_CLEAR" }
  | { type: "RESET" };
