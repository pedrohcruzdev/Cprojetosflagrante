import type { Category, CategoryId, ChannelId, Order, Product } from "./types";

export const CATEGORIES: Category[] = [
  { id: "camisetas", label: "Camisetas" },
  { id: "tenis", label: "Tênis" },
  { id: "conjuntos", label: "Conjuntos" },
  { id: "bones", label: "Bonés/Acessórios" },
];

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Acessórios";
}

export const STORE_NAME = "FLAGRANTE";
export const STORE_SEAL = "Novidades Todo Dia • Preço Acessível • Garavelo";
export const STORE_PLACE = "Garavelo — Goiânia/GO";
/** WhatsApp de demonstração (troque pelo número real da loja no código de produção) */
export const WHATSAPP_DEMO_NUMBER = "5562999990000";
/** Instagram oficial de demonstração */
export const INSTAGRAM_DEMO_URL = "https://www.instagram.com/flagrante.garavelo";

/** Canais de venda com taxa média de comissão usada no ajuste automático de preço */
export const CHANNELS: { id: ChannelId; name: string; feePct: number; color: string; dot: string }[] = [
  { id: "shopee", name: "Shopee", feePct: 14, color: "#EE4D2D", dot: "bg-[#EE4D2D]" },
  { id: "shein", name: "Shein", feePct: 10, color: "#111111", dot: "bg-white" },
  { id: "ml", name: "Mercado Livre", feePct: 12, color: "#3483FA", dot: "bg-[#FFE600]" },
  { id: "instagram", name: "Instagram / WhatsApp", feePct: 0, color: "#E1306C", dot: "bg-[#E1306C]" },
];

export function channelConfig(id: ChannelId) {
  return CHANNELS.find((c) => c.id === id) ?? CHANNELS[0];
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export function makeId(prefix: string): string {
  return uid(prefix);
}

/** SVG de reserva para produtos criados fora do catálogo inicial (importação/cadastro express) */
export function placeholderImage(name: string): string {
  const initials = name
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><rect width="640" height="640" fill="#f1f1f1"/><text x="320" y="356" font-family="Arial, sans-serif" font-size="120" font-weight="bold" fill="#0a0a0a" text-anchor="middle">${initials || "FL"}</text><text x="320" y="440" font-family="Arial, sans-serif" font-size="26" fill="#737373" text-anchor="middle">FLAGRANTE</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Catálogo de demonstração: 6 produtos com grades variadas.
 * Inclui 1 item com 1 unidade (TEN-002) e 1 item esgotado (CON-001).
 * Recebe `now` como parâmetro para não chamar Date.now() durante o pré-render.
 */
export function seedProducts(now: number): Product[] {
  return [
    {
      id: "p-cam-001",
      sku: "CAM-001",
      name: "Camiseta Oversized Flagrante — Preta",
      category: "camisetas",
      price: 59.9,
      image: "/products/camiseta-oversized-preta.png",
      stock: { P: 4, M: 6, G: 3, GG: 2 },
      createdAt: now - 86400000 * 6,
    },
    {
      id: "p-cam-002",
      sku: "CAM-002",
      name: "Camiseta Vintage Garavelo — Off-White",
      category: "camisetas",
      price: 49.9,
      image: "/products/camiseta-vintage-offwhite.png",
      stock: { P: 2, M: 1, G: 0 },
      createdAt: now - 86400000 * 5,
    },
    {
      id: "p-ten-001",
      sku: "TEN-001",
      name: "Tênis Urban Run Beta — Branco/Cinza",
      category: "tenis",
      price: 199.9,
      image: "/products/tenis-urban-run-branco.png",
      stock: { "38": 2, "39": 3, "40": 4, "41": 3, "42": 1 },
      createdAt: now - 86400000 * 4,
    },
    {
      id: "p-ten-002",
      sku: "TEN-002",
      name: "Tênis Slip-On Essential — Preto",
      category: "tenis",
      price: 129.9,
      image: "/products/tenis-slipon-preto.png",
      stock: { "40": 0, "41": 1, "42": 0, "43": 0 },
      createdAt: now - 86400000 * 3,
    },
    {
      id: "p-con-001",
      sku: "CON-001",
      name: "Conjunto Moletom Flagrante — Cinza Mescla",
      category: "conjuntos",
      price: 149.9,
      image: "/products/conjunto-moletom-cinza.png",
      stock: { P: 0, M: 0, G: 0, GG: 0 },
      createdAt: now - 86400000 * 2,
    },
    {
      id: "p-bon-001",
      sku: "BON-001",
      name: "Boné Dad Hat Aba Reta — Preto",
      category: "bones",
      price: 69.9,
      image: "/products/bone-dadhat-preto.png",
      stock: { Único: 5 },
      createdAt: now - 86400000,
    },
  ];
}

/** Pedidos de histórico para a fila e o feed unificado abrirem com conteúdo */
export function seedOrders(now: number): Order[] {
  const mk = (
    channel: Order["channel"],
    sku: string,
    size: string,
    status: Order["status"],
    minutesAgo: number,
    productId: string,
    productName: string,
    price: number,
    note: string,
  ): Order => ({
    id: uid("ped"),
    channel,
    productId,
    sku,
    productName,
    size,
    qty: 1,
    price,
    time: now - minutesAgo * 60000,
    status,
    note,
  });

  return [
    mk("Shopee", "CAM-001", "M", "Em rota", 25, "p-cam-001", "Camiseta Oversized Flagrante — Preta", 59.9, "Estoque atualizado em todos os canais"),
    mk("Shein", "TEN-001", "39", "Aguardando envio", 12, "p-ten-001", "Tênis Urban Run Beta — Branco/Cinza", 199.9, "Estoque atualizado em todos os canais"),
    mk("Mercado Livre", "BON-001", "Único", "Entregue", 185, "p-bon-001", "Boné Dad Hat Aba Reta — Preto", 69.9, "Estoque atualizado em todos os canais"),
  ];
}

export function seedLog(now: number) {
  return [
    {
      id: uid("log"),
      time: now - 1000 * 60 * 47,
      origin: "Planilha" as const,
      updated: 21,
      paused: 4,
      detail: "Importação do arquivo estoque-sistema.csv — 6 produtos processados, 4 variantes zeradas",
    },
    {
      id: uid("log"),
      time: now - 1000 * 60 * 26,
      origin: "API" as const,
      updated: 1,
      paused: 0,
      detail: "Webhook Bling: entrada de estoque 5x CAM-001 tamanho G",
    },
    {
      id: uid("log"),
      time: now - 1000 * 60 * 12,
      origin: "Balcão" as const,
      updated: 0,
      paused: 1,
      detail: "Venda no balcão: TEN-002 tamanho 41 (item entrou em últimas peças)",
    },
  ];
}

export function randomCredentials() {
  const hex = (n: number) =>
    Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  return {
    webhookId: hex(12),
    token: `flg_sk_${hex(24)}`,
  };
}
