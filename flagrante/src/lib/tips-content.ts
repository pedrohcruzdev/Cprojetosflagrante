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

/* ====================== Tela Principal & Hierarquia de Acesso ====================== */

/** Tela Principal — Central de Acesso Única */
export const TIP_TELA_PRINCIPAL: HelpContent = {
  what: "o hub central do sistema: daqui saem os acessos ao Painel do Patrão, contas dos funcionários, plataformas e central de ajuda.",
  why: "cada pessoa abre a sua aba a partir de um só lugar, com senha certa — nada espalhado em janelas soltas do navegador.",
  how: "clique no cartão do que procura (Patrão, Funcionários, Plataformas ou Ajuda) e volte aqui pelo botão 'Voltar para a Tela Principal'.",
};

/** Botão Voltar para a Tela Principal (presente em todas as abas internas) */
export const TIP_VOLTAR: HelpContent = {
  what: "botão fixo em todas as abas internas para voltar ao hub sem perder nada do que já foi feito.",
  why: "quem terminou clica em voltar e a próxima pessoa escolhe a própria aba com segurança — o sistema nunca te expulsa do meio de uma venda.",
  how: "termine o que estava fazendo, confira o aviso verde de 'salvo' e clique em 'Voltar para a Tela Principal' no topo.",
};

/** Hierarquia de senhas (Patrão vs Funcionários) */
export const TIP_SENHA_PATRAO: HelpContent = {
  what: "hierarquia de acesso: a Senha do Patrão abre configurações críticas; cada funcionário entra só com o PIN dele.",
  why: "preço oficial, taxa de plataforma, promoção e cadastro só mudam com autorização do patrão — funcionário vende, mas não mexe na régua.",
  how: "para mexer em configuração crítica, informe a Senha do Patrão quando o sistema pedir; funcionário usa o próprio PIN na conta dele.",
};

/** Painel do Patrão — Espelho Unificado */
export const TIP_ESPELHO: HelpContent = {
  what: "lista A–Z mostrando cada peça ao mesmo tempo em todas as plataformas: status, preço e taxa de cada canal lado a lado.",
  why: "você vê de uma vez onde a peça está ativa, em promoção, pausada ou esgotada — sem abrir Shopee, Shein e Mercado Livre um por um.",
  how: "bipe o SKU ou digite o nome para abrir o espelho completo; edite o preço da loja ou o % de taxa e tudo se recalcula na hora.",
};

/** Painel do Patrão — Radar de Produtos Parados e Acabando */
export const TIP_RADAR: HelpContent = {
  what: "radar automático das peças paradas (sem venda) e das que estão acabando no estoque.",
  why: "mostra onde o dinheiro está travado na prateleira e o que pode acabar ainda hoje — você age antes de virar prejuízo.",
  how: "digite o preço promocional que quiser no campo livre, clique em Ativar Promoção (respeita as taxas) e dispare a divulgação com o link.",
};

/** Promoção e divulgação de um produto específico */
export const TIP_PROMO_PRODUTO: HelpContent = {
  what: "promoção exclusiva para uma peça escolhida, com desconto ou preço fixo e divulgação imediata com o link da vitrine.",
  why: "resolve o caso pontual: aquela peça parada que você quer girar hoje sem mexer no preço das outras.",
  how: "no espelho ou no radar, clique em Promocionar nesta peça, defina % ou preço e use WhatsApp/Copiar para divulgar na hora.",
};

/** Painel do Patrão — Equipe & Acessos */
export const TIP_EQUIPE: HelpContent = {
  what: "cadastro das contas dos funcionários: nome, PIN individual, meta de vendas e % de comissão.",
  why: "cada vendedor tem conta própria com a régua definida por você — e a comissão sai calculada sozinha a cada venda.",
  how: "clique em Adicionar Funcionário para cadastrar; use Editar para ajustar meta/comissão e Reiniciar quando trocar de vendedor.",
};

/** Painel do Patrão — Desempenho & Log de Mensagens */
export const TIP_DESEMPENHO: HelpContent = {
  what: "painel de resultados em tempo real: total vendido na loja, ranking por funcionário e log de todas as divulgações.",
  why: "você acompanha quem está vendendo, quem bateu a meta e o que foi divulgado — tudo atualizado na hora, sem planilha.",
  how: "confira o total geral no topo, o ranking com meta/status/comissão abaixo e o histórico de mensagens logo depois.",
};

/** Painel do Patrão — Trocar / Reiniciar Funcionário */
export const TIP_TROCAR_FUNCIONARIO: HelpContent = {
  what: "reinicialização da conta/posto quando sai um vendedor e entra outro.",
  why: "apaga vendas, meta, comissão e conversas do funcionário antigo — e mantém o faturamento histórico geral da loja intacto.",
  how: "confirme com o PIN do funcionário (ou a Senha do Patrão) e cadastre na hora o nome e o PIN do substituto.",
};

/* ====================== Conta do Funcionário ====================== */

/** Conta do Funcionário — Venda no Balcão */
export const TIP_FUNCIONARIO_VENDA: HelpContent = {
  what: "frente de caixa simples para o funcionário fechar venda no balcão em dois toques.",
  why: "o botão Preço Normal preenche o valor vigente e a caixa editável aceita o desconto combinado com o cliente, sem mexer no preço cadastrado.",
  how: "clique na peça e no tamanho, use Preço Normal ou digite o valor fechado, confirme com o seu PIN — o estoque cai em todas as plataformas.",
};

/** Conta do Funcionário — WhatsApp do Funcionário */
export const TIP_FUNCIONARIO_WHATS: HelpContent = {
  what: "aba de atendimento próprio no WhatsApp, com as conversas daquele vendedor separadas das dos outros.",
  why: "o cliente conversa com quem atende de verdade, e o vendedor puxa link e dados da peça direto da vitrine sem sair da conversa.",
  how: "abra a conversa, use os atalhos de produto para colar dados/link e feche com 'Fechar Venda desta Conversa' + PIN quando vender.",
};

/** Conta do Funcionário — Meta & Comissão */
export const TIP_FUNCIONARIO_META: HelpContent = {
  what: "acompanhamento individual do vendedor: vendas de hoje, total vendido, status da meta e comissão acumulada.",
  why: "cada um vê o próprio resultado em tempo real e a comissão calculada automaticamente pelo % configurado pelo patrão.",
  how: "acompanhe a barra de meta nesta aba; a comissão entra sozinha a cada venda confirmada com o seu PIN.",
};

/* ====================== Plataformas & Ajuda ====================== */

/** Conectar nova plataforma (Tela Principal) */
export const TIP_CONECTAR_PLATAFORMA: HelpContent = {
  what: "cadastro de uma plataforma extra além de Shopee, Shein, Mercado Livre e Instagram, com a taxa dela.",
  why: "entrou um canal novo na loja? Ele já aparece nas abas exclusivas, no espelho de status e no cálculo de preço com a taxa certa.",
  how: "clique em Conectar nova plataforma, informe nome e taxa %, escolha o modo de cálculo e confirme.",
};

/** Central de Ajuda / IA de Perguntas */
export const TIP_CENTRAL_AJUDA: HelpContent = {
  what: "central de perguntas com respostas na hora, manual resumido com atalhos 'Testar Agora' e o plano recorrente.",
  why: "tira a dúvida do time sem sair do sistema — e o manual deixa todos operando a loja em minutos.",
  how: "digite a dúvida (ou toque numa sugestão) e siga o atalho 'Testar agora' para abrir a função na prática.",
};
