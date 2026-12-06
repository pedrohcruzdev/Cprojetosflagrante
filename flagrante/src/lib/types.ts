/** Canais de venda — cada um com página/painel exclusivo na plataforma */
export type ChannelId = "shopee" | "shein" | "ml" | "instagram";

/**
 * Como o preço do canal é calculado a partir do Preço Base da Loja:
 * - "acrescentar": soma a % configurada sobre o preço da loja (a taxa incide sobre o preço da loja);
 * - "compensar": sobe o preço para absorver a taxa cobrada sobre o valor final do canal,
 *   mantendo o valor líquido igual ao preço da loja.
 */
export type ChannelMode = "acrescentar" | "compensar";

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
  /** como o lojista definiu a promoção: "percent" = % de desconto • "price" = preço promocional fixo */
  kind: "percent" | "price";
  /** valor configurado: % de desconto (kind=percent) ou preço promocional (kind=price) */
  value: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: CategoryId;
  /** preço padrão (Vitrine / Balcão) */
  price: number;
  /** preço de compra / custo da peça (base do cálculo de margem) */
  cost?: number;
  /** margem de lucro % deste produto (sobrescreve a margem padrão da categoria) */
  marginPct?: number;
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
  /** % da plataforma/canal usado no cálculo do preço a partir do Preço Base da Loja */
  channelPct: Record<ChannelId, number>;
  /** modo de cálculo de cada canal: acrescentar % ou compensar a taxa (manter líquido da loja) */
  channelMode: Record<ChannelId, ChannelMode>;
  /** margem de lucro padrão (%) por categoria / tipo de peça */
  categoryMarginPct: Record<CategoryId, number>;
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
  | { type: "COST_SET"; productId: string; cost: number }
  | { type: "MARGIN_OVERRIDE_SET"; productId: string; pct: number | null }
  | { type: "CHANNEL_PRICE_SET"; productId: string; channel: ChannelId; value: number | null }
  | {
      type: "PROMO_SET";
      productId: string;
      active: boolean;
      /** preço promocional direto (compatibilidade) */
      price?: number;
      /** como a promoção foi definida: % de desconto ou preço promocional fixo */
      kind?: "percent" | "price";
      /** valor configurado: % de desconto (kind=percent) ou preço (kind=price) */
      value?: number;
    }
  | { type: "SETTINGS_SET"; settings: Partial<Settings> }
  | { type: "LOG_ADD"; entry: Omit<SyncLogEntry, "id" | "time"> }
  | { type: "LOG_CLEAR" }
  | { type: "RESET" };
