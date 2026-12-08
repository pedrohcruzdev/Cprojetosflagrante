import type {
  Category,
  CategoryId,
  ChannelId,
  DivulgaEntry,
  Employee,
  Order,
  Product,
  Sale,
  WhatsAppChat,
} from "./types";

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

/** Normaliza códigos de etiqueta/SKU para comparação (maiúsculas, sem espaços) */
export function normBarcode(s: string): string {
  return s.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Gera um código EAN-13 válido (prefixo 789 = Brasil) para peças sem etiqueta
 * de fábrica: números aleatórios + dígito verificador calculado pelo padrão
 * GTIN (pesos 1/3 alternados) — leitores físicos e câmera reconhecem normalmente.
 */
export function generateEan13(): string {
  let body = "789";
  for (let i = 0; i < 9; i++) body += Math.floor(Math.random() * 10);
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  const check = (10 - (sum % 10)) % 10;
  return `${body}${check}`;
}

/**
 * Gera um código EAN-13 único no catálogo atual: repete a geração até não
 * colidir com barcode/SKU já cadastrados (para peças sem etiqueta de fábrica —
 * o botão "Gerar código" dos cadastros do patrão).
 */
export function uniqueBarcode(
  existing: Array<Pick<Product, "sku" | "barcode">> | Product[],
): string {
  const taken = new Set(
    existing.flatMap((p) => {
      const list = [normBarcode(p.sku)];
      if (p.barcode) list.push(normBarcode(p.barcode));
      return list;
    }),
  );
  for (let i = 0; i < 50; i++) {
    const code = generateEan13();
    if (!taken.has(code)) return code;
  }
  return generateEan13();
}

/**
 * ID determinístico para os registros semeados: servidor (SSR) e navegador
 * geram exatamente os mesmos valores, então a primeira renderização do cliente
 * casa com o HTML inicial sem erro de hidratação.
 */
function sid(prefix: string, n: number): string {
  return `${prefix}-seed-${n}`;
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
 * Imagem reserva gerada automaticamente para SKU novo sem foto vinculada:
 * iniciais do modelo em destaque + código do SKU — não trava a publicação.
 */
export function reserveImage(name: string, sku: string): string {
  const initials =
    name
      .replace(/[^\p{L}\p{N} ]/gu, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || sku.replace(/[^A-Z0-9]/gi, "").slice(0, 2).toUpperCase() || "FL";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><rect width="640" height="640" fill="#e7e7e8"/><rect x="0" y="0" width="640" height="10" fill="#D7FF3E"/><text x="320" y="330" font-family="Arial, sans-serif" font-size="150" font-weight="bold" fill="#0a0a0a" text-anchor="middle">${initials}</text><text x="320" y="402" font-family="monospace" font-size="34" font-weight="bold" fill="#3f3f46" text-anchor="middle">${sku}</text><text x="320" y="470" font-family="Arial, sans-serif" font-size="24" fill="#737373" text-anchor="middle">FLAGRANTE • FOTO RESERVA</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Silhuetas simples usadas nas fotos padrão por categoria */
const SILHOUETTE = {
  camiseta:
    "M62 34 L88 22 Q100 36 112 22 L138 34 L166 66 L146 92 L134 78 L134 172 Q100 180 66 172 L66 78 L54 92 L34 66 Z",
  tenis: "M14 96 Q26 52 66 54 L92 56 Q112 58 128 68 Q146 78 168 84 Q186 88 186 100 L186 104 L14 104 Z",
  pants: "M128 24 L168 24 L176 34 L172 176 L148 176 L144 96 L140 176 L116 176 L120 34 Z",
  cap: "M50 104 Q50 40 105 40 Q160 40 160 104 L160 110 L50 110 Z",
  brim: "M158 88 Q196 92 200 108 Q201 116 190 116 L158 116 Z",
} as const;

/**
 * Foto padrão da categoria: ilustração vetorial pronta para uso enquanto
 * a foto oficial do modelo ainda não foi tirada/vinculada.
 */
export function categoryDefaultImage(category: CategoryId): string {
  const label = categoryLabel(category).toUpperCase();
  let body = "";
  if (category === "camisetas") {
    body = `<g transform="translate(160,110) scale(1.6)"><path d="${SILHOUETTE.camiseta}" fill="#0a0a0a"/></g>`;
  } else if (category === "tenis") {
    body = `<g transform="translate(100,150) scale(2.2)"><path d="${SILHOUETTE.tenis}" fill="#0a0a0a"/><rect x="10" y="106" width="180" height="12" rx="6" fill="#0a0a0a"/><path d="M96 62 L112 70 M106 57 L122 65 M116 52 L132 60" stroke="#e7e7e8" stroke-width="4" stroke-linecap="round"/></g>`;
  } else if (category === "conjuntos") {
    body = `<g transform="translate(30,130) scale(1.05)"><path d="${SILHOUETTE.camiseta}" fill="#0a0a0a"/></g><g transform="translate(300,120) scale(1.35)"><path d="${SILHOUETTE.pants}" fill="#0a0a0a"/></g>`;
  } else {
    body = `<g transform="translate(120,150) scale(2.1)"><path d="${SILHOUETTE.cap}" fill="#0a0a0a"/><path d="${SILHOUETTE.brim}" fill="#0a0a0a"/><circle cx="105" cy="40" r="6" fill="#D7FF3E"/></g>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><rect width="640" height="640" fill="#f1f1f1"/>${body}<text x="320" y="540" font-family="Arial, sans-serif" font-size="26" font-weight="bold" fill="#737373" text-anchor="middle">FLAGRANTE • ${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Tenta adivinhar a categoria pelo prefixo do SKU (CAM-001 → camisetas) */
export function guessCategoryFromSku(sku: string): CategoryId | null {
  const s = sku.toUpperCase();
  if (/CAM|TSHIRT|TEE|BLUS/.test(s)) return "camisetas";
  if (/TEN|SNKR|SNEAK|CALC|SHOE/.test(s)) return "tenis";
  if (/CON|KIT|MOLET|BEGIN/.test(s)) return "conjuntos";
  if (/BON|CAP|ACC|ACESS/.test(s)) return "bones";
  return null;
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
      barcode: "7891234567890",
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
      barcode: "7892345678901",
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
      barcode: "7893456789012",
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
      barcode: "7894567890123",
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
      // peça sem etiqueta de fábrica: o patrão gera o código único no Painel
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
      barcode: "7895678901234",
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
  let n = 0;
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
    id: sid("ped", ++n),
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
    // Pedido antigo (9 dias atrás): mantém o Boné no Radar de Produtos Parados da demonstração
    mk("Mercado Livre", "BON-001", "Único", "Entregue", 9 * 1440, "p-bon-001", "Boné Dad Hat Aba Reta — Preto", 69.9, "Estoque atualizado em todos os canais"),
  ];
}

export function seedLog(now: number) {
  return [
    {
      id: sid("log", 1),
      time: now - 1000 * 60 * 47,
      origin: "Planilha" as const,
      updated: 21,
      paused: 4,
      detail: "Importação do arquivo estoque-sistema.csv — 6 produtos processados, 4 variantes zeradas",
    },
    {
      id: sid("log", 2),
      time: now - 1000 * 60 * 26,
      origin: "API" as const,
      updated: 1,
      paused: 0,
      detail: "Webhook Bling: entrada de estoque 5x CAM-001 tamanho G",
    },
    {
      id: sid("log", 3),
      time: now - 1000 * 60 * 12,
      origin: "Balcão" as const,
      updated: 0,
      paused: 1,
      detail: "Venda no balcão: TEN-002 tamanho 41 (item entrou em últimas peças)",
    },
  ];
}

/** Cores para plataformas extras conectadas pelo patrão */
const CUSTOM_COLORS = ["#7C3AED", "#0891B2", "#DB2777", "#CA8A04", "#059669", "#2563EB"];

export function customColorOf(index: number): string {
  return CUSTOM_COLORS[index % CUSTOM_COLORS.length];
}

/** Contas de demonstração dos funcionários (PIN individual, meta e comissão) */
export function seedEmployees(now: number): Employee[] {
  return [
    {
      id: "emp-ana",
      name: "Ana Souza",
      pin: "1234",
      meta: 3000,
      commissionPct: 5,
      soldTotal: 0,
      commissionTotal: 0,
      createdAt: now - 86400000 * 30,
    },
    {
      id: "emp-bruno",
      name: "Bruno Lima",
      pin: "4321",
      meta: 2500,
      commissionPct: 4,
      soldTotal: 0,
      commissionTotal: 0,
      createdAt: now - 86400000 * 12,
    },
  ];
}

/** Vendas de demonstração já vinculadas aos funcionários (balcão / WhatsApp) */
export function seedSales(now: number): Sale[] {
  let n = 0;
  const mk = (
    employeeId: string,
    employeeName: string,
    origin: Sale["origin"],
    productId: string,
    sku: string,
    productName: string,
    size: string,
    listPrice: number,
    finalPrice: number,
    mode: Sale["mode"],
    commissionPct: number,
    minutesAgo: number,
    customer?: string,
  ): Sale => ({
    id: sid("vda", ++n),
    time: now - minutesAgo * 60000,
    employeeId,
    employeeName,
    origin,
    productId,
    sku,
    productName,
    size,
    qty: 1,
    listPrice,
    finalPrice,
    mode,
    commission: Math.round(finalPrice * commissionPct) / 100,
    customer,
  });

  return [
    mk("emp-ana", "Ana Souza", "Balcão", "p-cam-001", "CAM-001", "Camiseta Oversized Flagrante — Preta", "M", 59.9, 59.9, "normal", 5, 150),
    mk("emp-bruno", "Bruno Lima", "WhatsApp", "p-cam-002", "CAM-002", "Camiseta Vintage Garavelo — Off-White", "P", 49.9, 44.9, "manual", 4, 95, "Juliana Prado"),
    mk("emp-ana", "Ana Souza", "Balcão", "p-ten-001", "TEN-001", "Tênis Urban Run Beta — Branco/Cinza", "39", 199.9, 199.9, "normal", 5, 40),
  ];
}

/** Conversas de WhatsApp de demonstração, separadas por funcionário */
export function seedChats(now: number): Record<string, WhatsAppChat[]> {
  let m = 0;
  const msg = (from: WhatsAppChat["messages"][number]["from"], text: string, minutesAgo: number) => ({
    id: sid("msg", ++m),
    from,
    text,
    time: now - minutesAgo * 60000,
  });

  return {
    "emp-ana": [
      {
        id: sid("chat", 1),
        customer: "Marina Alves",
        phone: "5562988887777",
        updatedAt: now - 8 * 60000,
        messages: [
          msg("customer", "Oi! Vi a camiseta preta oversized na vitrine, ainda tem tamanho M?", 32),
          msg("employee", "Oi Marina! Tem sim — M e GG ainda disponíveis. É a CAM-001, R$ 59,90.", 30),
          msg("customer", "Perfeito! Consigo retirar hoje no Garavelo?", 12),
          msg("employee", "Consegue! Guardo uma M no seu nome até as 18h. Link da peça: ", 8),
        ],
      },
      {
        id: sid("chat", 2),
        customer: "Carlos Mendes",
        phone: "5562977776666",
        updatedAt: now - 66 * 60000,
        messages: [
          msg("customer", "Boa tarde, o conjunto moletom cinza chegou?", 70),
          msg("employee", "Boa tarde Carlos! Esse modelo esgotou — novo lote chega na semana que vem. Posso te avisar?", 66),
        ],
      },
    ],
    "emp-bruno": [
      {
        id: sid("chat", 3),
        customer: "Juliana Prado",
        phone: "5562966665555",
        updatedAt: now - 20 * 60000,
        messages: [
          msg("customer", "A camiseta off-white tem P?", 25),
          msg("employee", "Tenho sim, Juliana! R$ 49,90 — consigo fazer R$ 44,90 levando hoje.", 22),
          msg("customer", "Fechado, quero!", 20),
        ],
      },
    ],
  };
}

/** Log inicial de divulgação para o Painel do Patrão abrir com conteúdo */
export function seedDivulgaLog(now: number): DivulgaEntry[] {
  return [
    {
      id: sid("div", 1),
      time: now - 1000 * 60 * 55,
      kind: "ultimas",
      productName: "Tênis Slip-On Essential — Preto",
      channel: "WhatsApp",
      author: "Loja (Patrão)",
      message: "Última unidade 41 — queima flash com link da vitrine enviado para a lista VIP",
      link: "/",
    },
    {
      id: sid("div", 2),
      time: now - 1000 * 60 * 130,
      kind: "novidade",
      productName: "Boné Dad Hat Aba Reta — Preto",
      channel: "WhatsApp",
      author: "Loja (Patrão)",
      message: "Novidade divulgada nos grupos: boné aba reta R$ 69,90 com link da vitrine",
      link: "/",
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
