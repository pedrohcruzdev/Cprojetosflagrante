/** Canais de venda — cada um com página/painel exclusivo na plataforma */
export type ChannelId = "shopee" | "shein" | "ml" | "instagram";

/** Canal por onde o pedido entrou (nomes de exibição) */
export type OrderChannel = "Shopee" | "Shein" | "Mercado Livre" | "Instagram" | "Balcão";

export type OrderStatus = "Aguardando envio" | "Em rota" | "Entregue";

export interface Category {
  id: CategoryId;
  label: string;
}

export type CategoryId = "camisetas" | "tenis" | "conjuntos" | "bones";

export interface Promo {
  active: boolean;
  /** preço promocional aplicado na Vitrine/Balcão */
  price: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: CategoryId;
  /** preço padrão (Vitrine / Balcão) */
  price: number;
  /** preço manual por canal; ausente/null = ajuste automático pela taxa do canal */
  channelPrices?: Partial<Record<ChannelId, number | null>>;
  /** promoção de queima (selo QUEIMA / ÚLTIMAS UNIDADES na vitrine) */
  promo?: Promo;
  image: string;
  /** tamanho -> quantidade em estoque (estoque único para todos os canais) */
  stock: Record<string, number>;
  createdAt: number;
}

export type SyncOrigin =
  | "API"
  | "Planilha"
  | "Balcão"
  | "Bipe"
  | "Marketplace"
  | "Sistema"
  | "Shopee"
  | "Shein"
  | "Mercado Livre"
  | "Instagram";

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

export interface Order {
  id: string;
  channel: OrderChannel;
  productId: string;
  sku: string;
  productName: string;
  size: string;
  qty: number;
  price: number;
  time: number;
  status: OrderStatus;
  /** texto do feed unificado: o que aconteceu com o estoque após a venda */
  note: string;
}

export interface Settings {
  /** true = esconder produtos esgotados da vitrine; false = exibir marcados como Esgotado */
  hideSoldOut: boolean;
  /** estoque mínimo por variante para publicar em marketplace */
  marketplaceMinStock: number;
  /** número do WhatsApp da loja em formato internacional, ex: 5562999990000 */
  whatsappNumber: string;
  /** URL do perfil oficial do Instagram da loja */
  instagramUrl: string;
  /** limite de unidades para entrar na página Poucas Unidades (por produto) */
  lowStockThreshold: number;
  /** desconto percentual padrão do botão Ativar Preço Promocional */
  promoDiscountPct: number;
}

export interface Credentials {
  webhookId: string;
  token: string;
}

export interface StoreState {
  products: Product[];
  orders: Order[];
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
  | { type: "PRODUCT_ADD"; product: Product; detail: string; origin?: SyncOrigin }
  | {
      type: "PHOTO_SET";
      /** SKU do modelo (normalizado em maiúsculas) */
      sku: string;
      image: string;
      detail?: string;
    }
  | {
      type: "IMPORT";
      rows: ImportRow[];
      zeroMissing: boolean;
      summary: ImportSummary;
    }
  | {
      type: "ORDER_CREATE";
      channel: OrderChannel;
      productId: string;
      size: string;
    }
  | { type: "ORDER_STATUS"; orderId: string; status: OrderStatus }
  | { type: "PRICE_SET"; productId: string; price: number }
  | { type: "CHANNEL_PRICE_SET"; productId: string; channel: ChannelId; value: number | null }
  | { type: "PROMO_SET"; productId: string; active: boolean; price?: number }
  | { type: "SETTINGS_SET"; settings: Partial<Settings> }
  | { type: "LOG_ADD"; entry: Omit<SyncLogEntry, "id" | "time"> }
  | { type: "LOG_CLEAR" }
  | { type: "RESET" };
