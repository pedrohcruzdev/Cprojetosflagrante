import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // cacheComponents desativado: ele envia a UI como payload React Flight
  // (streaming), deixando o HTML inicial vazio sem JavaScript — exatamente o
  // cenário que travava a vitrine no ambiente externo. Com o modelo clássico,
  // o SSR entrega o DOM completo populado com os dados do seed.
  // O dev server bloqueia requisições cujo header Origin/Referer aponta para um
  // hostname diferente de localhost (proteção contra DNS rebinding). O painel de
  // preview e os links externos acessam o app por preview-<id>.space-z.ai, então
  // essas origens precisam estar liberadas — sem isso os assets retornam 403 e a
  // hidratação nunca roda ("Carregando vitrine..." infinito).
  allowedDevOrigins: ["space-z.ai", "*.space-z.ai", "**.space-z.ai"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
