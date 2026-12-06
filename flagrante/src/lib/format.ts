import type { CategoryId, ChannelId, Product, Promo } from "./types";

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
 * Preço de venda no canal: manual (se o lojista definiu) ou automático,
 * compensando a taxa de comissão do canal sobre o preço padrão.
 */
export function channelPriceOf(
  p: Pick<Product, "price" | "channelPrices">,
  channel: ChannelId,
  feePct: number,
): number {
  const manual = p.channelPrices?.[channel];
  if (typeof manual === "number" && manual > 0) return manual;
  return round2(p.price * (1 + feePct / 100));
}

export function isManualChannelPrice(
  p: Pick<Product, "channelPrices">,
  channel: ChannelId,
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

export function timeStr(t: number): string {
  return new Date(t).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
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
