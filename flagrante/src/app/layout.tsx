import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Archivo_Black, Inter } from "next/font/google";
import "./globals.css";

const archivo = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FLAGRANTE • Vitrine Online & Central de Estoque — Garavelo",
  description:
    "Vitrine online em tempo real e central de sincronização universal de estoque para lojas de roupas, calçados e acessórios de giro rápido. Demonstração: loja Flagrante, Garavelo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0a",
};

/** Rota bloqueante (SSR por requisição): o HTML completo é gerado a cada acesso,
 *  com o seed determinístico do próprio dia — nunca HTML defasado de build. */
export const dynamic = "force-dynamic";

/**
 * Script de segurança inline: roda imediatamente no HTML recebido, sem depender
 * dos chunks do React. Se após 2s a hidratação não sinalizou conclusão
 * (__FLAGRANTE_HYDRATED__), oculta o overlay "Carregando vitrine..." e marca
 * data-boot-hidden no <html> — a regra CSS equivalente mantém o overlay oculto
 * permanentemente, mesmo que o React tente reexibi-lo. Assim a vitrine SEMPRE
 * aparece, mesmo com JavaScript bloqueado/lento no ambiente externo.
 */
const BOOT_SAFETY_SCRIPT =
  "(function(){window.setTimeout(function(){if(!window.__FLAGRANTE_HYDRATED__){var b=document.getElementById('flagrante-boot');if(b){b.style.display='none';document.documentElement.setAttribute('data-boot-hidden','1');}}},2000);})();";

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${inter.variable} h-full antialiased`}>
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: BOOT_SAFETY_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
