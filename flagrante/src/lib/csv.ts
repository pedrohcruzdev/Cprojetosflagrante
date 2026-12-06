import { dateFileStr, extractColor, normalizeSize } from "./format";

/* ---------------- Parser universal de planilhas delimitadas ---------------- */

function detectDelimiter(line: string): string {
  const counts: Record<string, number> = {
    ";": (line.match(/;/g) || []).length,
    "\t": (line.match(/\t/g) || []).length,
    ",": (line.match(/,/g) || []).length,
    "|": (line.match(/\|/g) || []).length,
  };
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] > 0
    ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    : ";";
}

/** Parser tolerante a aspas, BOM e quebras de linha */
export function parseDelimited(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const firstLine = clean.split("\n")[0] ?? "";
  const delim = detectDelimiter(firstLine);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
}

/* ---------------- Mapeamento automático de colunas ---------------- */

export const FIELD_LABELS: Record<TargetField, string> = {
  sku: "Código / SKU",
  nome: "Nome",
  categoria: "Categoria",
  tamanho: "Tamanho / Grade",
  preco: "Preço",
  qtd: "Quantidade",
};

export type TargetField = "sku" | "nome" | "categoria" | "tamanho" | "preco" | "qtd";

const ALIASES: Record<TargetField, string[]> = {
  sku: ["sku", "codigo", "code", "ref", "referencia", "cod", "codproduto", "codigoproduto", "codigodoproduto", "item", "idproduto", "ean"],
  nome: ["nome", "produto", "name", "descricao", "titulo", "nomeproduto", "produtonome", "descricaoproduto", "nome_da_peca", "peca"],
  categoria: ["categoria", "category", "secao", "colecao", "departamento", "grupo", "tipo", "linha"],
  tamanho: ["tamanho", "grade", "size", "variacao", "tam", "tamanhos", "gradetamanho", "tamanhograde", "variacaotamanho"],
  preco: ["preco", "valor", "price", "precovenda", "precodevenda", "precounitario", "valorunitario", "venda", "precofinal", "valorvenda"],
  qtd: ["quantidade", "qtd", "estoque", "stock", "qtde", "saldo", "quantity", "qtdestoque", "estoqueatual", "quantidadeemestoque", "saldoestoque"],
};

function normalizeHeader(h: string): string {
  return String(h ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Retorna, para cada campo alvo, o índice da coluna detectada (ou null).
 * Evita reutilizar a mesma coluna para dois campos.
 */
export function autoMap(headers: string[]): Record<TargetField, number | null> {
  const norm = headers.map(normalizeHeader);
  const used = new Set<number>();
  const result: Record<TargetField, number | null> = {
    sku: null,
    nome: null,
    categoria: null,
    tamanho: null,
    preco: null,
    qtd: null,
  };

  // 1ª passada: correspondência exata
  (Object.keys(ALIASES) as TargetField[]).forEach((field) => {
    const idx = norm.findIndex((h, i) => ALIASES[field].includes(h) && !used.has(i));
    if (idx >= 0) {
      result[field] = idx;
      used.add(idx);
    }
  });
  // 2ª passada: correspondência parcial
  (Object.keys(ALIASES) as TargetField[]).forEach((field) => {
    if (result[field] !== null) return;
    const idx = norm.findIndex(
      (h, i) => ALIASES[field].some((a) => a.length > 2 && h.includes(a)) && !used.has(i),
    );
    if (idx >= 0) {
      result[field] = idx;
      used.add(idx);
    }
  });
  // fallback: primeira coluna -> sku, segunda -> nome
  if (result.sku === null && norm.length > 0 && !used.has(0)) result.sku = 0;
  if (result.nome === null && norm.length > 1 && !used.has(1)) result.nome = 1;
  return result;
}

/* ---------------- Exportação em lote para marketplaces ---------------- */

function csvCell(v: string | number): string {
  const s = String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(header: string[], rows: (string | number)[][]): string {
  const lines = [header.map(csvCell).join(";"), ...rows.map((r) => r.map(csvCell).join(";"))];
  // BOM para o Excel reconhecer acentuação
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export interface ExportVariant {
  sku: string;
  name: string;
  category: string;
  size: string;
  price: number;
  qty: number;
}

export function shopeeCsv(variants: ExportVariant[]): string {
  const header = [
    "ID do Produto",
    "Nome do Produto",
    "Categoria",
    "Descrição do Produto",
    "Preço (R$)",
    "Estoque",
    "SKU do Produto",
    "Status do Produto",
    "Peso (kg)",
  ];
  const rows = variants.map((v) => [
    "",
    `${v.sku} — ${v.name} (Tam. ${v.size})`,
    `Moda > ${v.category}`,
    `${v.name} — peça nova, original, pronta entrega em Garavelo. Tamanho ${v.size}. Retirada no balcão ou envio.`,
    v.price.toFixed(2).replace(".", ","),
    v.qty,
    `${v.sku}-${normalizeSize(v.size).replace(/\s/g, "")}`,
    "ATIVO",
    "0,3",
  ]);
  return buildCsv(header, rows);
}

export function sheinCsv(variants: ExportVariant[]): string {
  const header = [
    "SKU",
    "Nome do Produto",
    "Tamanho",
    "Cor",
    "Categoria",
    "Preço de Venda (R$)",
    "Quantidade Disponível",
    "Código Interno",
    "Status",
  ];
  const rows = variants.map((v) => [
    `${v.sku}-${normalizeSize(v.size).replace(/\s/g, "")}`,
    v.name,
    normalizeSize(v.size),
    extractColor(v.name),
    v.category,
    v.price.toFixed(2).replace(".", ","),
    v.qty,
    v.sku,
    "ATIVO",
  ]);
  return buildCsv(header, rows);
}

export function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportFilename(platform: "shopee" | "shein" | "ml" | "instagram"): string {
  return `flagrante-${platform}-${dateFileStr()}.csv`;
}

/** Planilha de upload em lote do Mercado Livre */
export function mlCsv(variants: ExportVariant[]): string {
  const header = [
    "SKU",
    "Título do Anúncio",
    "Categoria",
    "Preço (R$)",
    "Estoque Disponível",
    "Status",
    "Descrição",
  ];
  const rows = variants.map((v) => [
    `${v.sku}-${normalizeSize(v.size).replace(/\s/g, "")}`,
    `${v.name} (Tam. ${v.size})`,
    `Moda > ${v.category}`,
    v.price.toFixed(2).replace(".", ","),
    v.qty,
    "ATIVO",
    `${v.name} — peça nova, original, pronta entrega em Garavelo. Tamanho ${v.size}. Retirada no balcão ou envio.`,
  ]);
  return buildCsv(header, rows);
}

/** Lista de postagem para o Instagram / WhatsApp Shop (legenda pronta) */
export function instaCsv(variants: ExportVariant[]): string {
  const header = [
    "Produto",
    "Tamanho",
    "Preço (R$)",
    "Estoque",
    "Legenda Sugerida para Post/Stories",
  ];
  const rows = variants.map((v) => [
    v.name,
    normalizeSize(v.size),
    v.price.toFixed(2).replace(".", ","),
    v.qty,
    `${v.name} — tamanho ${v.size} — ${v.price.toFixed(2).replace(".", ",")} — peça nova, pronta entrega em Garavelo. Chama no WhatsApp da Flagrante pra reservar a sua!`,
  ]);
  return buildCsv(header, rows);
}

/** Planilha de promoções unificadas de um canal (pronta para sincronizar no portal) */
export interface PromoExportRow {
  sku: string;
  name: string;
  size: string;
  original: number;
  promo: number;
  discountPct: number;
  qty: number;
  net: number;
}

export function promoCsv(channelLabel: string, rows: PromoExportRow[]): string {
  const header = [
    "SKU",
    "Produto",
    "Tamanho",
    "Preço Original (R$)",
    "Preço Promocional (R$)",
    "Desconto (%)",
    "Estoque",
    "Líquido Estimado após Taxa (R$)",
    "Canal",
    "Status",
  ];
  const data = rows.map((r) => [
    `${r.sku}-${normalizeSize(r.size).replace(/\s/g, "")}`,
    `${r.name} (Tam. ${r.size})`,
    normalizeSize(r.size),
    r.original.toFixed(2).replace(".", ","),
    r.promo.toFixed(2).replace(".", ","),
    `${r.discountPct}%`,
    r.qty,
    r.net.toFixed(2).replace(".", ","),
    channelLabel,
    "PROMOCAO ATIVA",
  ]);
  return buildCsv(header, data);
}

export function promoFilename(channel: "shopee" | "shein" | "ml" | "instagram"): string {
  return `flagrante-promocoes-${channel}-${dateFileStr()}.csv`;
}

/** Planilha-modelo para o lojista conferir o formato aceito */
export function sampleCsv(): string {
  return buildCsv(
    ["Código/SKU", "Nome", "Categoria", "Tamanho/Grade", "Preço", "Quantidade"],
    [
      ["CAM-010", "Camiseta Cargo Preta", "Camisetas", "P", "59,90", "10"],
      ["CAM-010", "Camiseta Cargo Preta", "Camisetas", "M", "59,90", "8"],
      ["TEN-020", "Tênis Court Low", "Tênis", "40", "159,90", "5"],
      ["BON-030", "Boné Trucker Verde", "Bonés/Acessórios", "Único", "79,90", "6"],
    ],
  );
}
