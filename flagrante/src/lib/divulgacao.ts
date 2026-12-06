import { STORE_NAME, STORE_PLACE } from "./data";
import { brl, totalStock } from "./format";
import type { Product } from "./types";

/**
 * Modelos prontos (e editáveis) de mensagem de disparo da Central de Divulgação.
 * O lojista pode personalizar o texto de cada modelo — as variáveis {assim}
 * são preenchidas automaticamente com os dados da peça escolhida:
 * nome, tamanhos disponíveis (sem grade zerada), preço (normal ou promocional)
 * e o link direto da vitrine.
 */
export type TemplateId = "novidade" | "promo" | "queima";

export interface TemplateMeta {
  id: TemplateId;
  label: string;
  desc: string;
}

export const TEMPLATE_LIST: TemplateMeta[] = [
  { id: "novidade", label: "Novidade", desc: "Peça nova recém-chegada, no preço normal da loja" },
  { id: "promo", label: "Promoção Ativa", desc: "Preço antigo, preço promocional da loja e o link da vitrine" },
  { id: "queima", label: "Últimas Unidades / Queima", desc: "Poucas peças restantes no estoque para acelerar o giro" },
];

export interface TemplateVars {
  loja: string;
  lugar: string;
  produto: string;
  tamanhos: string;
  preco: string;
  precoAntigo: string;
  precoPromo: string;
  desconto: string;
  unidades: string;
  link: string;
}

const LUGAR = STORE_PLACE.replace(" — ", ", ");

export const TEMPLATE_DEFAULTS: Record<TemplateId, string> = {
  novidade: [
    `*NOVIDADE NA LOJA ${STORE_NAME}* (${LUGAR})`,
    "",
    "Chegou agora: {produto} — peça nova, recém-chegada!",
    "",
    "Tamanhos disponíveis: {tamanhos}",
    "Preço na loja: *{preco}*",
    "",
    "Veja a peça na vitrine online: {link}",
    "",
    "Peça por aqui ou retire no balcão — estoque atualizado ao vivo!",
  ].join("\n"),
  promo: [
    `*PROMOÇÃO ATIVA NA ${STORE_NAME}* (${LUGAR})`,
    "",
    "{produto} com desconto especial agora!",
    "",
    "Tamanhos disponíveis: {tamanhos}",
    "De ~~{precoAntigo}~~ por *{precoPromo}* ({desconto}% OFF)",
    "",
    "Confira na vitrine online: {link}",
    "",
    "Oferta por tempo limitado — peça nova, pronta entrega!",
  ].join("\n"),
  queima: [
    `*ÚLTIMAS UNIDADES NA ${STORE_NAME}* (${LUGAR})`,
    "",
    "{produto} está acabando — corre!",
    "",
    "Restam só {unidades} unidade(s): {tamanhos}",
    "Preço na loja: *{preco}*",
    "",
    "Garanta a sua pela vitrine: {link}",
    "",
    "Quem pede primeiro leva — peça original, pronta entrega!",
  ].join("\n"),
};

const TEMPLATES_KEY = "flagrante.msg.templates.v1";

/** Carrega os modelos personalizados do lojista (null = usar os padrão) */
export function loadTemplates(): Record<TemplateId, string> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Record<TemplateId, unknown>>;
    const out = {} as Record<TemplateId, string>;
    let customized = false;
    (["novidade", "promo", "queima"] as TemplateId[]).forEach((id) => {
      const v = parsed[id];
      if (typeof v === "string" && v.trim()) {
        out[id] = v;
        customized = true;
      } else {
        out[id] = TEMPLATE_DEFAULTS[id];
      }
    });
    return customized ? out : null;
  } catch {
    return null;
  }
}

/** Salva os modelos personalizados (chamado a cada edição) */
export function saveTemplates(templates: Record<TemplateId, string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  } catch {
    // armazenamento indisponível: segue em memória
  }
}

/** Substitui as variáveis {…} do modelo pelos dados reais da peça */
export function renderTemplate(text: string, vars: TemplateVars): string {
  return text
    .replace(/\{loja\}/g, vars.loja)
    .replace(/\{lugar\}/g, vars.lugar)
    .replace(/\{produto\}/g, vars.produto)
    .replace(/\{tamanhos\}/g, vars.tamanhos || "—")
    .replace(/\{precoAntigo\}/g, vars.precoAntigo)
    .replace(/\{precoPromo\}/g, vars.precoPromo)
    .replace(/\{preco\}/g, vars.preco)
    .replace(/\{desconto\}/g, vars.desconto)
    .replace(/\{unidades\}/g, vars.unidades)
    .replace(/\{link\}/g, vars.link);
}

/** Tamanhos com estoque (sem listar grade zerada): "M (2 un.), G (5 un.)" */
export function sizesInStockOf(p: Pick<Product, "stock">): string {
  return Object.entries(p.stock)
    .filter(([, qty]) => qty > 0)
    .map(([size, qty]) => `${size} (${qty} un.)`)
    .join(", ");
}

/** Link direto da vitrine (mesma origem do painel) — a mensagem leva o cliente direto pra vitrine */
export function vitrineLink(): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/`;
}

/** Variáveis preenchidas com os dados atuais da peça (preço normal ou promocional) */
export function templateVarsOf(p: Product, link: string): TemplateVars {
  const onPromo = !!p.promo?.active && p.promo.price > 0;
  const selling = onPromo ? p.promo!.price : p.price;
  return {
    loja: STORE_NAME,
    lugar: LUGAR,
    produto: p.name,
    tamanhos: sizesInStockOf(p),
    preco: brl(selling),
    precoAntigo: brl(p.price),
    precoPromo: brl(onPromo ? p.promo!.price : p.price),
    desconto:
      onPromo && p.price > 0
        ? String(Math.max(0, Math.round((1 - p.promo!.price / p.price) * 100)))
        : "0",
    unidades: String(totalStock(p)),
    link,
  };
}

/** Chave de sessão usada pelos botões "Divulgar" para pré-selecionar a peça na Central */
export const DIVULGACAO_SKU_KEY = "flagrante.divulgacao.sku";
