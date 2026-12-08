import type {
  CategoryId,
  ChannelId,
  ChannelMode,
  CustomPlatform,
  PlatformStatus,
  Product,
  Promo,
  Settings,
} from "./types";

/** Margem de lucro padrão (%) por tipo de peça — editável na página Taxas & Preços */
export const DEFAULT_CATEGORY_MARGIN: Record<CategoryId, number> = {
  camisetas: 140,
  tenis: 60,
  conjuntos: 100,
  bones: 150,
};

/** Margem padrão da categoria (fallback 100% para categorias fora da lista) */
export function categoryMarginOf(
  settings: Pick<Settings, "categoryMarginPct">,
  category: CategoryId,
): number {
  const v = settings.categoryMarginPct?.[category];
  return typeof v === "number" && v >= 0 ? v : DEFAULT_CATEGORY_MARGIN[category] ?? 100;
}

/** Margem efetiva do produto: override individual ou padrão da categoria */
export function productMarginOf(p: Pick<Product, "category" | "marginPct">, settings: Pick<Settings, "categoryMarginPct">): number {
  if (typeof p.marginPct === "number" && p.marginPct >= 0) return p.marginPct;
  return categoryMarginOf(settings, p.category);
}

/** Preço Base da Loja formado a partir do custo + margem (%) */
export function priceFromCost(cost: number, marginPct: number): number {
  return round2(cost * (1 + marginPct / 100));
}

/** Margem real (%) embutida no preço atual em relação ao custo (para exibição) */
export function marginOfPrice(price: number, cost: number): number | null {
  if (!(cost > 0) || !(price > 0)) return null;
  return Math.round((price / cost - 1) * 100);
}

export function brl(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Preço praticado na Vitrine/Balcão: promocional se a queima estiver ativa */
export function vitrinePriceOf(p: Pick<Product, "price" | "promo">): number {
  const promo: Promo | undefined = p.promo;
  return promo && promo.active && promo.price > 0 ? promo.price : p.price;
}

/**
 * Multiplicador que o canal aplica sobre o valor de referência da loja:
 * - acrescentar: base × (1 + %/100) — a taxa incide sobre o preço da loja;
 * - compensar: base ÷ (1 − %/100) — absorve a taxa cobrada sobre o valor final do canal.
 */
export function channelMultiplier(pct: number, mode: ChannelMode): number {
  if (mode === "compensar") return pct >= 100 ? 1 : 1 / (1 - pct / 100);
  return 1 + pct / 100;
}

/** % e modo configurados para um canal (com fallback para os valores padrão) */
export function channelPctOf(settings: Pick<Settings, "channelPct">, channel: ChannelId): number {
  const v = settings.channelPct?.[channel];
  return typeof v === "number" && v >= 0 ? v : 0;
}

export function channelModeOf(settings: Pick<Settings, "channelMode">, channel: ChannelId): ChannelMode {
  return settings.channelMode?.[channel] === "compensar" ? "compensar" : "acrescentar";
}

/**
 * Preço de tabela no canal: manual (se o lojista definiu para arredondar/ajustar) ou
 * calculado automaticamente a partir do Preço Base da Loja com o % e modo do canal.
 */
export function channelPriceOf(
  p: Pick<Product, "price" | "channelPrices">,
  channel: string,
  pct: number,
  mode: ChannelMode = "acrescentar",
): number {
  const manual = p.channelPrices?.[channel];
  if (typeof manual === "number" && manual > 0) return manual;
  return round2(p.price * channelMultiplier(pct, mode));
}

/**
 * Preço promocional do canal com PROTEÇÃO DE MARGEM: replica a promoção ativada na
 * loja aplicando o %/modo de cada canal, para o líquido após a taxa não ficar abaixo
 * do que a loja recebe. Retorna null quando não há promoção ativa na loja.
 */
export function channelPromoPriceOf(
  p: Pick<Product, "price" | "channelPrices" | "promo">,
  channel: string,
  pct: number,
  mode: ChannelMode = "acrescentar",
): number | null {
  const promo: Promo | undefined = p.promo;
  if (!promo || !promo.active || !(promo.price > 0) || !(p.price > 0)) return null;
  const storePromo = promo.price;
  const manual = p.channelPrices?.[channel];
  if (typeof manual === "number" && manual > 0) {
    // preço manual do canal: aplica o mesmo desconto proporcional praticado na loja
    return round2(manual * (storePromo / p.price));
  }
  return round2(storePromo * channelMultiplier(pct, mode));
}

/**
 * Valor líquido estimado no canal após a taxa:
 * - compensar: taxa incide sobre o preço final do canal;
 * - acrescentar: taxa incide sobre o valor de referência da loja (refPrice).
 * refPrice = preço base da loja (sem promo) ou preço promocional da loja (com promo).
 */
export function channelNetOf(
  canalPrice: number,
  refPrice: number,
  pct: number,
  mode: ChannelMode = "acrescentar",
): number {
  if (mode === "compensar") return round2(canalPrice * (1 - pct / 100));
  return round2(canalPrice - (refPrice * pct) / 100);
}

export interface ChannelSellingPrice {
  /** preço praticado no canal agora (promocional quando há promo ativa) */
  price: number;
  /** preço de tabela do canal (sem promoção) */
  original: number;
  /** true quando está vendendo pelo preço promocional da promoção unificada */
  onPromo: boolean;
}

/** Preço de venda do canal neste momento: promo unificada ativa → preço promocional protegido */
export function channelSellingPriceOf(
  p: Pick<Product, "price" | "channelPrices" | "promo">,
  channel: string,
  pct: number,
  mode: ChannelMode = "acrescentar",
): ChannelSellingPrice {
  const original = channelPriceOf(p, channel, pct, mode);
  const promo = channelPromoPriceOf(p, channel, pct, mode);
  if (promo != null) return { price: promo, original, onPromo: true };
  return { price: original, original, onPromo: false };
}

/** Desconto % efetivo da promoção em relação ao preço base da loja */
export function promoDiscountPctOf(p: Pick<Product, "price" | "promo">): number {
  const promo = p.promo;
  if (!promo || !promo.active || !(promo.price > 0) || !(p.price > 0)) return 0;
  return Math.round((1 - promo.price / p.price) * 100);
}

/** Arredonda para cima até o charm price brasileiro terminado em ,90 (ajuste manual pontual) */
export function nextCharm90(x: number): number {
  if (!(x > 0)) return x;
  return round2(Math.ceil(x - 0.9) + 0.9);
}

export function isManualChannelPrice(
  p: Pick<Product, "channelPrices">,
  channel: string,
): boolean {
  const v = p.channelPrices?.[channel];
  return typeof v === "number" && v > 0;
}

/** Variante disponível aleatória para o simulador de pedidos */
export function randomAvailableVariant(
  products: Pick<Product, "id" | "stock">[],
): { productId: string; size: string } | null {
  const pool: { productId: string; size: string }[] = [];
  products.forEach((p) => {
    Object.entries(p.stock).forEach(([size, qty]) => {
      if (qty > 0) pool.push({ productId: p.id, size });
    });
  });
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Fuso oficial da loja: garante que SSR e navegador formatem datas/horas
 *  de forma idêntica (sem mismatch de hidratação), independente do fuso do servidor. */
export const STORE_TIME_ZONE = "America/Sao_Paulo";

export function timeStr(t: number): string {
  return new Date(t).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: STORE_TIME_ZONE,
  });
}

export function dateFileStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function totalStock(p: { stock: Record<string, number> }): number {
  return Object.values(p.stock).reduce((a, b) => a + b, 0);
}

/**
 * Converte textos de preço vindos de planilhas para número.
 * Aceita "R$ 59,90", "59.90", "1.299,90", "1299,90", "1299.90" etc.
 */
export function parsePrice(raw: string): number {
  if (!raw) return 0;
  let s = String(raw)
    .replace(/r\$/i, "")
    .replace(/\s/g, "")
    .trim();
  if (!s) return 0;
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  if (hasComma && hasDot) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      // formato brasileiro 1.299,90
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      // formato americano 1,299.90
      s = s.replace(/,/g, "");
    }
  } else if (hasComma) {
    s = s.replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export function parseQty(raw: string): number {
  if (raw === undefined || raw === null) return 0;
  const m = String(raw).replace(/[^\d-]/g, "");
  const n = parseInt(m, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function normalizeSize(raw: string): string {
  const s = String(raw ?? "").trim();
  if (!s) return "Único";
  return s.toUpperCase();
}

/** Converte texto de categoria para id interno (matching tolerante) */
export function normalizeCategory(raw: string): CategoryId {
  const s = String(raw ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (s.includes("camis") || s.includes("t-shirt") || s.includes("blusa") || s.includes("tee")) return "camisetas";
  if (s.includes("tenis") || s.includes("teni") || s.includes("calcado") || s.includes("sneaker") || s.includes("sapato")) return "tenis";
  if (s.includes("conjunto") || s.includes("moletom") || s.includes("kit")) return "conjuntos";
  if (s.includes("bone") || s.includes("acessor") || s.includes("chapeu") || s.includes("cap")) return "bones";
  return "camisetas";
}

/** Cor aproximada extraída do nome (usada na exportação Shein) */
export function extractColor(name: string): string {
  const m = name.split("—");
  if (m.length > 1) return m[m.length - 1].trim();
  return "Padrão";
}

/** Timestamp do início do dia atual (00:00 no fuso da loja) — usado nas vendas de hoje.
 *  Cálculo determinístico: servidor e navegador chegam ao mesmo instante. */
export function startOfToday(): number {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [y, m, d] = fmt.format(new Date()).split("-").map(Number);
  // Goiânia = UTC-3 (sem horário de verão): meia-noite local = 03:00 UTC
  return Date.UTC(y, m - 1, d, 3, 0, 0, 0);
}

/**
 * Converte o que o lojista digitou em número: aceita "59,90", "59.90",
 * "1.299,90", "1299.90", "49" — sem surpresa de separador de milhar.
 */
export function parseTypedNumber(raw: string): number {
  const s = String(raw ?? "").trim();
  if (!s) return NaN;
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  const m = s.match(/^(\d+)[.](\d{1,2})$/);
  if (m) return Number(s);
  return Number(s.replace(/\./g, ""));
}

/** Formata um número para o campo digitável brasileiro: 59.9 → "59,90" */
export function typedFromNumber(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

/**
 * Status do produto em uma plataforma, calculado do estoque único:
 * - Esgotado: sem nenhuma unidade;
 * - Em Promoção: promoção unificada ativa com estoque;
 * - Pausado: marketplace com estoque abaixo do mínimo de publicação;
 * - Ativo: disponível para venda.
 */
export function platformStatusOf(
  p: Pick<Product, "stock" | "promo">,
  opts: { isVitrine?: boolean; minStock?: number },
): PlatformStatus {
  const stock = Object.values(p.stock).reduce((a, b) => a + b, 0);
  if (stock === 0) return "Esgotado";
  if (p.promo?.active && p.promo.price > 0) return "Em Promoção";
  const min = opts.minStock ?? 3;
  if (!opts.isVitrine && stock < min) return "Pausado";
  return "Ativo";
}

/** Especificação de exibição de uma plataforma (canais fixos + extras conectadas) */
export interface PlatformSpec {
  id: string;
  name: string;
  feePct: number;
  mode: ChannelMode;
  color: string;
  isVitrine: boolean;
  isCustom: boolean;
}

/** Lista completa de plataformas para o Espelho Unificado (fixas + extras do patrão) */
export function platformSpecsOf(
  channels: { id: ChannelId; name: string; feePct: number; color: string }[],
  custom: CustomPlatform[],
  settings: Pick<Settings, "channelPct" | "channelMode">,
): PlatformSpec[] {
  const fixed: PlatformSpec[] = channels.map((c) => ({
    id: c.id,
    name: c.name,
    feePct: channelPctOf(settings, c.id),
    mode: channelModeOf(settings, c.id),
    color: c.color,
    isVitrine: false,
    isCustom: false,
  }));
  const extras: PlatformSpec[] = custom.map((c) => ({
    id: c.id,
    name: c.name,
    feePct: c.feePct,
    mode: c.mode,
    color: c.color,
    isVitrine: false,
    isCustom: true,
  }));
  return fixed.concat(extras);
}

/** Preço praticado em uma plataforma do Espelho (Vitrine usa preço da loja/promo) */
export function platformPriceOf(
  p: Pick<Product, "price" | "channelPrices" | "promo">,
  spec: PlatformSpec,
  isVitrine: boolean,
): number {
  if (isVitrine) return vitrinePriceOf(p);
  return channelSellingPriceOf(p, spec.id, spec.feePct, spec.mode).price;
}
