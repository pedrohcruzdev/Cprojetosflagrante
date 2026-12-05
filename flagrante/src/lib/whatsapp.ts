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
