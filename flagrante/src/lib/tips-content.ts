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

/** Banco de Fotos por SKU / Reconhecimento ao Bipar */
export const TIP_FOTOS: HelpContent = {
  what: "biblioteca que liga cada código de barras ou SKU à foto oficial do modelo da roupa ou tênis.",
  why: "acaba com a perda de tempo de ter que fotografar peça por peça toda vez que chega reposição — bipou o código, a foto certa já vai sozinha pra vitrine e marketplaces.",
  how: "bipa o código na entrada do estoque para puxar a imagem salva ou vincule a foto do modelo uma única vez na lista abaixo.",
};

/** Página de canal (Shopee, Shein, Mercado Livre, Instagram/WhatsApp) */
export function tipForChannel(name: string): HelpContent {
  return {
    what: `Painel exclusivo da operação ${name} da Flagrante, ligado ao mesmo estoque do balcão e da vitrine.`,
    why: `A peça que acaba no balcão pausa o anúncio aqui sozinha — evita vender duas vezes a mesma peça e levar cancelamento e punição dentro do ${name}.`,
    how: `Confira o status da conexão, exporte a planilha em lote para subir/atualizar anúncios e use o simulador de pedido para ver a baixa automática em todos os canais.`,
  };
}

export const TIP_SHOPEE: HelpContent = tipForChannel("Shopee");
export const TIP_SHEIN: HelpContent = tipForChannel("Shein");
export const TIP_ML: HelpContent = tipForChannel("Mercado Livre");
export const TIP_INSTAGRAM: HelpContent = {
  what: "Painel de vendas diretas pelo Instagram e WhatsApp da Flagrante, com o mesmo estoque do balcão.",
  why: "Toda resposta de Story ou mensagem já consulta o estoque real — você não promete uma peça que acabou de vender na Shopee.",
  how: "Gere a lista de postagem com legenda pronta, publique no perfil e use o simulador de pedido quando fechar uma venda na mensagem.",
};

/** Pedidos & Feed Unificado (Painel Central) */
export const TIP_PEDIDOS: HelpContent = {
  what: "Fila de pedidos de todos os canais e o registro ao vivo de cada peça que sai.",
  why: "Você vê de onde veio cada venda e confere, no mesmo segundo, o estoque caindo em todos os lugares — sem venda duplicada.",
  how: "Simule um pedido de qualquer canal (ou registre a venda do balcão) e acompanhe o status até Entregue.",
};

/** Preços & Margem */
export const TIP_PRECOS: HelpContent = {
  what: "Tabela para definir e alterar na hora o preço de cada peça na vitrine/balcão e em cada canal.",
  why: "Compensa as taxas da Shopee, Shein e Mercado Livre sem perder margem — e sem manter planilha paralela de preços.",
  how: "Edite o preço padrão e, se quiser, digite um preço manual no canal (ou deixe o ajuste automático pela taxa).",
};

/** Poucas Unidades & Promoções (fila de queima rápida) */
export const TIP_PROMOCOES: HelpContent = {
  what: "Lista automática de tudo que está acabando no estoque, com queima de estoque em um clique.",
  why: "Transforma as últimas unidades em dinheiro rápido e tira o anúncio velho do ar antes de virar dor de cabeça.",
  how: "Ajuste o limite de unidades, clique em Ativar Preço Promocional e dispare a mensagem pronta no WhatsApp ou copie para os Stories.",
};

/** Taxas & Preços por Plataforma */
export const TIP_TAXAS_PLATAFORMA: HelpContent = {
  what: "Configuração de taxas por plataforma e gerador de preço de cada canal a partir do Preço Base da Loja.",
  why: "Você define o preço da loja uma única vez e Shopee, Shein e Mercado Livre saem com a taxa certa — sem planilha paralela e sem perder margem.",
  how: "Ajuste o % e o modo de cálculo de cada canal, confira a tabela comparativa e use Arredondar ou preço manual só onde quiser.",
};

/** Margem Padrão por Tipo de Peça (texto definido pelo lojista) */
export const TIP_MARGEM_CATEGORIA: HelpContent = {
  what: "tabela que define uma porcentagem de lucro diferente para cada tipo de peça (camiseta, tênis, conjunto) e permite ajuste individual por produto.",
  why: "cada tipo de produto tem uma margem diferente na loja — assim você configura uma vez por categoria e, ao bipar e colocar o custo, o sistema já calcula o preço certo da loja e de cada plataforma sozinho.",
  how: "defina a % de cada categoria uma vez; ao lançar a peça com o preço de compra, o sistema aplica a margem do tipo dela (e você só altera se quiser um valor diferente naquela peça).",
};

/** Promoção Unificada com Proteção de Margem */
export const TIP_PROMO_UNIFICADA: HelpContent = {
  what: "Um clique liga a promoção na loja e replica o desconto em Shopee, Shein, Mercado Livre e Instagram com proteção de margem.",
  why: "Evita o desconto que derruba a margem depois da taxa do canal — cada plataforma sai com o preço corrigido, e desligar na loja (ou esgotar) apaga de todos os canais.",
  how: "Escolha % ou preço promocional, clique em Ativar e acompanhe os preços lado a lado; exporte a planilha de promoções dentro de cada canal.",
};

/** Bloco Promoções da Plataforma (dentro de cada canal) */
export function tipPromoCanal(name: string): HelpContent {
  return {
    what: `Lista só do que está em promoção unificada no ${name} agora, com o preço promocional já corrigido pela taxa do canal.`,
    why: "Você exporta e sincroniza somente as ofertas vigentes, sem risco de anunciar desconto que apaga sua margem depois da comissão.",
    how: "Ative a promoção na página Promoção Unificada; aqui você confere o preço do canal e exporta a planilha pronta. Desligou na loja ou esgotou? Sai da lista sozinho.",
  };
}

/** Central de Divulgação & Mensagens Prontas (texto definido pelo lojista) */
export const TIP_DIVULGACAO: HelpContent = {
  what: "central de divulgação rápida com três modelos de mensagem (novidade, promoção e últimas unidades) já com o link direto da vitrine.",
  why: "você divulga peças novas ou ofertas em segundos com os dados e o link certos, sem digitar tudo do zero.",
  how: "escolha o modelo (novidade, promoção ou últimas unidades), confira o texto e o link da vitrine e clique em enviar no WhatsApp ou copiar.",
};
