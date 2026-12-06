import { STORE_PLACE, STORE_NAME } from "./data";
import { brl } from "./format";

export function buildWhatsAppMessage(productName: string, size: string, price: number): string {
  return [
    `Olá! Vim pela vitrine online da ${STORE_NAME} (${STORE_PLACE.replace(" — ", ", ")}) e quero pedir:`,
    "",
    `Produto: ${productName}`,
    `Tamanho: ${size}`,
    `Valor: ${brl(price)}`,
    "",
    "Podem confirmar a disponibilidade?",
  ].join("\n");
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Mensagem de contato genérica (botões fixos da vitrine) */
export function buildGeneralWhatsAppUrl(phone: string): string {
  const text = `Olá! Vim pela vitrine online da ${STORE_NAME} (${STORE_PLACE.replace(" — ", ", ")}) e quero conhecer as novidades!`;
  return buildWhatsAppUrl(phone, text);
}

/**
 * Mensagem de oferta relâmpago (queima de estoque) pronta para disparo
 * na Lista VIP do WhatsApp ou para copiar nos Stories do Instagram.
 */
export function buildPromoMessage(
  productName: string,
  sizesLeft: string,
  oldPrice: number,
  promoPrice: number,
  unitsLeft: number,
  whatsappUrl: string,
): string {
  const pct = Math.max(0, Math.round((1 - promoPrice / oldPrice) * 100));
  return [
    `*QUEIMA FLASH NA ${STORE_NAME.toUpperCase()}* (${STORE_PLACE.replace(" — ", ", ")})`,
    "",
    `${productName} — tamanhos ${sizesLeft}`,
    `Só ${unitsLeft} unidade(s) restante(s)!`,
    "",
    `De ${brl(oldPrice)} por *${brl(promoPrice)}* (${pct}% OFF)`,
    "",
    `Garanta a sua antes que acabe: ${whatsappUrl}`,
    "Peça nova, original, pronta entrega — retire no balcão ou combinamos o envio.",
  ].join("\n");
}
