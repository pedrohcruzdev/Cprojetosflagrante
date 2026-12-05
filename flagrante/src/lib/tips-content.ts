import type { HelpContent } from "@/components/HelpCard";

/**
 * Textos dos blocos explicativos (dicas) — formato de 3 linhas curtas:
 * "O que é:", "Por que ajuda sua loja:" e "Como usar:".
 * Um objeto por função/seção da plataforma.
 */

/** Vitrine Online (visão do cliente) */
export const TIP_VITRINE: HelpContent = {
  what: "Catálogo rápido no celular com tamanhos disponíveis e botão direto pro WhatsApp.",
  why: "Mostra as novidades da Flagrante sem depender de carrinho complexo e traz o cliente já pronto pra fechar no WhatsApp.",
  how: "O cliente filtra a peça/tamanho e clica em pedir no WhatsApp com a mensagem pronta.",
};

/** Visão geral da aba "Conectar Sistema da Loja" (caminhos A, B e C) */
export const TIP_CONEXAO_GERAL: HelpContent = {
  what: "A central que mantém vitrine, caixa e balcão com um só estoque — por três caminhos: A, B e C.",
  why: "Você escolhe o caminho que combina com a sua rotina: o que entra ou vende em qualquer um deles atualiza a vitrine no mesmo segundo.",
  how: "A: sistema com webhook • B: planilha exportada do caixa/ERP • C: lançamento na hora, com um clique.",
};

/** Método A — Conexão Direta (API / Webhook) */
export const TIP_API: HelpContent = {
  what: "Ponte automática entre o sistema de caixa da loja e o site.",
  why: "Acaba com o retrabalho de cadastrar e apagar camiseta ou tênis um por um — lançou ou vendeu no seu sistema, atualiza aqui sozinho.",
  how: 'Cole o link de integração no seu ERP (ou clique em "Simular Evento" para testar ao vivo).',
};

/** Método B — Importação de Planilha (CSV / Excel) */
export const TIP_PLANILHA: HelpContent = {
  what: "Atualização em lote puxando a planilha exportada do seu sistema atual.",
  why: "Permite subir dezenas de peças novas de uma vez em segundos, sem digitar nada na mão.",
  how: "Exporte o estoque do seu sistema e jogue o arquivo aqui.",
};

/** Método C — Baixa Rápida de Balcão (-1 / +1) */
export const TIP_BALCAO: HelpContent = {
  what: "Ajuste instantâneo de estoque com um clique.",
  why: "Se saiu a última peça no balcão agora, você tira do ar na hora e evita dor de cabeça com cliente pedindo peça esgotada.",
  how: 'Clique em "-1 Venda" ou "+1 Reposição" ao lado do produto.',
};

/** Exportação Shopee & Shein */
export const TIP_MARKETPLACE: HelpContent = {
  what: "Gerador de arquivo pronto em lote para subir produtos nos marketplaces.",
  why: "Filtra só o que tem grade/estoque firme e evita anunciar peça única de balcão que acaba rápido e gera cancelamento na Shopee/Shein.",
  how: "Defina o estoque mínimo e clique para baixar a planilha pronta da Shopee ou Shein.",
};
