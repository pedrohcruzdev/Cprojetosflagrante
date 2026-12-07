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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${inter.variable} h-full antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
