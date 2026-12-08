/** Canais de venda — cada um com página/painel exclusivo na plataforma */
export type ChannelId = "shopee" | "shein" | "ml" | "instagram";

/**
 * Como o preço do canal é calculado a partir do Preço Base da Loja:
 * - "acrescentar": soma a % configurada sobre o preço da loja (a taxa incide sobre o preço da loja);
 * - "compensar": sobe o preço para absorver a taxa cobrada sobre o valor final do canal,
 *   mantendo o valor líquido igual ao preço da loja.
 */
export type ChannelMode = "acrescentar" | "compensar";

/**
 * Canal por onde o pedido entrou (nomes de exibição).
 * Inclui "WhatsApp" (venda pelo atendimento do funcionário) e aceita o nome de
 * plataformas extras conectadas pelo patrão (string dinâmica).
 */
export type OrderChannel =
  | "Shopee"
  | "Shein"
  | "Mercado Livre"
  | "Instagram"
  | "Balcão"
  | "WhatsApp"
  | (string & {});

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
  /** Código de barras da etiqueta (EAN/código gerado) — usado pelo leitor do balcão */
  barcode?: string;
  name: string;
  category: CategoryId;
  /** preço padrão (Vitrine / Balcão) */
  price: number;
  /** preço de compra / custo da peça (base do cálculo de margem) */
  cost?: number;
  /** margem de lucro % deste produto (sobrescreve a margem padrão da categoria) */
  marginPct?: number;
  /** preço manual por canal; ausente/null = ajuste automático pela taxa do canal (aceita plataformas extras conectadas) */
  channelPrices?: Partial<Record<string, number | null>>;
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
  | "Instagram"
  | "WhatsApp"
  | (string & {});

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
  /** venda fechada por um funcionário (Balcão ou WhatsApp dele) */
  employeeId?: string;
  employeeName?: string;
  /** nome do cliente quando a venda veio do WhatsApp do funcionário */
  customer?: string;
  /** como o preço foi fechado: preço vigente (normal) ou desconto manual avulso */
  saleMode?: SaleMode;
  /** preço de tabela/vigente no momento da venda (para comparar com o fechado) */
  listPrice?: number;
}

/** Origem da venda feita pelo funcionário */
export type SaleOrigin = "Balcão" | "WhatsApp";

/** Como o preço da venda foi fechado */
export type SaleMode = "normal" | "manual";

/** Como a peça entrou na venda: etiqueta lida (leitor/câmera/USB) ou lançamento manual auditado */
export type SaleScanMode = "etiqueta" | "manual";

/** Status da conferência do patrão para vendas sem leitura de etiqueta */
export type AuditStatus = "pendente" | "aprovada" | "contestada";

/** Motivos fixos do lançamento sem etiqueta (auditoria antifraude) */
export const MANUAL_SALE_REASONS = [
  "Etiqueta rasgada",
  "Peça sem etiqueta",
  "Câmera indisponível",
] as const;

export type ManualSaleReason = (typeof MANUAL_SALE_REASONS)[number];

/** Venda vinculada a um funcionário (balcão ou WhatsApp dele) com comissão calculada */
export interface Sale {
  id: string;
  time: number;
  employeeId: string;
  employeeName: string;
  origin: SaleOrigin;
  productId: string;
  sku: string;
  productName: string;
  size: string;
  qty: number;
  /** preço vigente (tabela/promo) no momento */
  listPrice: number;
  /** valor fechado com o cliente (igual ao vigente quando saiu no Preço Normal) */
  finalPrice: number;
  mode: SaleMode;
  /** comissão gerada: finalPrice × commissionPct do funcionário */
  commission: number;
  customer?: string;
  /** auditoria de leitura: etiqueta lida pelo leitor/câmera ou lançamento manual */
  scanMode?: SaleScanMode;
  /** motivo obrigatório quando scanMode = "manual" */
  manualReason?: string;
  /** foto opcional da etiqueta/peça no lançamento manual (dataURL comprimido) */
  manualPhoto?: string;
  /** conferência do patrão (apenas para vendas sem leitura) */
  auditStatus?: AuditStatus;
  /** observação do patrão quando contesta a venda */
  auditNote?: string;
}

/** Conta do funcionário/vendedor (senha/PIN próprio, meta e comissão) */
export interface Employee {
  id: string;
  name: string;
  /** PIN numérico individual de 4 dígitos */
  pin: string;
  /** meta de vendas do período (R$) */
  meta: number;
  /** % de comissão sobre o valor real vendido */
  commissionPct: number;
  /** total vendido acumulado desde o cadastro (zera no Reiniciar Funcionário) */
  soldTotal: number;
  /** comissão acumulada desde o cadastro */
  commissionTotal: number;
  createdAt: number;
}

export interface WhatsAppMsg {
  id: string;
  from: "employee" | "customer";
  text: string;
  time: number;
}

/** Conversa do WhatsApp do funcionário (histórico separado entre vendedores) */
export interface WhatsAppChat {
  id: string;
  customer: string;
  phone: string;
  messages: WhatsAppMsg[];
  updatedAt: number;
}

export type DivulgaKind = "novidade" | "promocao" | "ultimas" | "produto";

/** Registro de cada mensagem de divulgação gerada/disparada (log do patrão) */
export interface DivulgaEntry {
  id: string;
  time: number;
  kind: DivulgaKind;
  productName: string;
  /** canal usado: WhatsApp, Stories/Copy, conversa do funcionário… */
  channel: string;
  author: string;
  message: string;
  link: string;
}

/** Plataforma extra conectada pelo patrão na Tela Principal */
export interface CustomPlatform {
  id: string;
  name: string;
  feePct: number;
  mode: ChannelMode;
  color: string;
  createdAt: number;
}

export interface Settings {
  /** Senha do Patrão (Administrador) — protege configurações e alterações críticas */
  bossPassword: string;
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
  /** contas dos funcionários (abas individuais com PIN, meta e comissão) */
  employees: Employee[];
  /** histórico de vendas fechadas por funcionários (balcão / WhatsApp) */
  sales: Sale[];
  /** conversas de WhatsApp por funcionário (employeeId -> chats) */
  chats: Record<string, WhatsAppChat[]>;
  /** log das mensagens de divulgação geradas/disparadas */
  divulgaLog: DivulgaEntry[];
  /** plataformas extras conectadas pelo patrão além dos canais fixos */
  customPlatforms: CustomPlatform[];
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
  | {
      type: "SALE_CREATE";
      productId: string;
      size: string;
      origin: SaleOrigin;
      employeeId: string;
      /** valor fechado com o cliente (vigente ou desconto manual) */
      finalPrice: number;
      mode: SaleMode;
      customer?: string;
      /** auditoria: etiqueta lida ou lançamento manual sem leitura */
      scanMode?: SaleScanMode;
      manualReason?: string;
      manualPhoto?: string;
    }
  | {
      type: "SALE_AUDIT";
      saleId: string;
      status: Exclude<AuditStatus, "pendente">;
      note?: string;
    }
  | { type: "BARCODE_SET"; productId: string; barcode: string }
  | {
      type: "EMPLOYEE_ADD";
      name: string;
      pin: string;
      meta: number;
      commissionPct: number;
    }
  | {
      type: "EMPLOYEE_UPDATE";
      employeeId: string;
      patch: Partial<Pick<Employee, "name" | "pin" | "meta" | "commissionPct">>;
    }
  | {
      type: "EMPLOYEE_RESET";
      employeeId: string;
      name: string;
      pin: string;
      meta: number;
      commissionPct: number;
    }
  | {
      type: "CHAT_SEND";
      employeeId: string;
      chatId: string;
      from: WhatsAppMsg["from"];
      text: string;
    }
  | { type: "CHAT_NEW"; employeeId: string; customer: string; phone: string }
  | { type: "DIVULGA_LOG"; entry: Omit<DivulgaEntry, "id" | "time"> }
  | { type: "CUSTOM_PLATFORM_ADD"; name: string; feePct: number; mode: ChannelMode; color: string }
  | { type: "CUSTOM_PLATFORM_UPDATE"; id: string; patch: Partial<Pick<CustomPlatform, "name" | "feePct" | "mode">> }
  | { type: "CUSTOM_PLATFORM_REMOVE"; id: string }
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

/** Status de um produto em uma plataforma específica */
export type PlatformStatus = "Ativo" | "Em Promoção" | "Pausado" | "Esgotado";
