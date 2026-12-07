import { categoryDefaultImage, reserveImage } from "./data";
import type { CategoryId } from "./types";

/** Escolha de foto para SKU novo ou troca de foto do modelo */
export type PhotoChoice =
  | { mode: "reserva" }
  | { mode: "categoria" }
  | { mode: "upload"; dataUrl: string };

/**
 * Resolve a imagem final a partir da escolha no Banco de Fotos:
 * upload do lojista, ilustração padrão da categoria ou imagem reserva
 * com as iniciais do modelo (nunca trava a publicação).
 */
export function resolvePhoto(
  choice: PhotoChoice,
  name: string,
  sku: string,
  category: CategoryId,
): string {
  if (choice.mode === "upload" && choice.dataUrl) return choice.dataUrl;
  if (choice.mode === "categoria") return categoryDefaultImage(category);
  return reserveImage(name || sku, sku);
}

export function photoModeLabel(choice: PhotoChoice): string {
  if (choice.mode === "upload") return "foto enviada";
  if (choice.mode === "categoria") return "foto padrão da categoria";
  return "imagem reserva com iniciais";
}

/**
 * Lê o arquivo de foto escolhido pelo lojista, recorta/redimensiona para até
 * 640×640 e comprime em JPEG (~50–120 KB) para caber com folga no
 * armazenamento local da demonstração.
 */
export function fileToSquareDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Arquivo não é uma imagem."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler o arquivo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const MAX = 640;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas indisponível neste navegador."));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
