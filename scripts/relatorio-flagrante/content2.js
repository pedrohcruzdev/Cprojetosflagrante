// Conteúdo do relatório — Parte 2: Seções 3, 4, 5 e Conclusão

const secao3 = [
  { h2: "3.1 Formato do bloco e componente HelpCard" },
  { p: "Cada função principal da plataforma recebe, logo abaixo do seu título, um **card compacto de ajuda** com exatamente três linhas curtas: \u201CO que é:\u201D (uma frase simples sobre o que a ferramenta faz), \u201CPor que ajuda sua loja:\u201D (o ganho real no dia a dia do lojista de roupas e tênis) e \u201CComo usar:\u201D (uma ou duas linhas de operação prática). O componente HelpCard implementa esse formato em duas variantes visuais: **clara** (fundo branco com borda suave, aplicada na Vitrine) e **escura** (fundo zinco com acento lima da identidade do painel, aplicada nas seções do lojista). Os rótulos das linhas aparecem em negrito e o texto flui na mesma linha, mantendo o card em uma altura mínima." },
  { p: "Os textos são centralizados no arquivo src/lib/tips-content.ts, um por função, o que facilita revisão e ajuste de copy sem tocar nos componentes. Quando as dicas estão ocultas, o componente retorna nulo — **o card e o seu espaçamento desaparecem por completo**, sem deixar área em branco." },
  { h2: "3.2 Onde cada bloco foi inserido" },
  { p: "Foram inseridos seis blocos de dicas, cobrindo a vitrine e todas as funções da central de sincronização, conforme a tabela a seguir (os textos citados são os literais exibidos na tela)." },
  { tcaption: "Tabela 3 — Pontos de inserção dos blocos explicativos" },
  { table: {
      widths: [26, 12, 62],
      header: ["Localização", "Variante", "Conteúdo do card (resumo dos textos exibidos)"],
      rows: [
        ["Vitrine Online — abaixo do letreiro, antes da busca", "Clara", "O que é: catálogo rápido no celular com tamanhos disponíveis e botão direto pro WhatsApp. Por que ajuda: mostra as novidades da Flagrante sem carrinho complexo e traz o cliente pronto pra fechar no WhatsApp. Como usar: o cliente filtra a peça/tamanho e clica em pedir no WhatsApp com a mensagem pronta"],
        ["Aba Conectar Sistema da Loja — visão geral (caminhos A, B e C)", "Escura", "Central que mantém vitrine, caixa e balcão com um só estoque por três caminhos; escolha o que combina com a rotina; A: sistema com webhook, B: planilha do caixa/ERP, C: lançamento na hora com um clique"],
        ["Método A — Conexão Direta via API / Webhook", "Escura", "Ponte automática entre o sistema de caixa e o site; acaba com o retrabalho de cadastrar e apagar peça por peça; cole o link no ERP ou clique em \u201CSimular Evento\u201D para testar ao vivo"],
        ["Método B — Importação Universal de Planilha (CSV / Excel)", "Escura", "Atualização em lote puxando a planilha exportada do sistema atual; sobe dezenas de peças em segundos sem digitar nada na mão; exporte o estoque e jogue o arquivo aqui"],
        ["Método C — Baixa Rápida de Balcão / Cadastro Express", "Escura", "Ajuste instantâneo de estoque com um clique; se saiu a última peça no balcão, tira do ar na hora e evita cliente pedindo peça esgotada; clique em \u201C-1 Venda\u201D ou \u201C+1 Reposição\u201D ao lado do produto"],
        ["Aba Shopee & Shein — Publicação em Lote", "Escura", "Gerador de arquivo pronto em lote para os marketplaces; filtra só o que tem grade/estoque firme e evita cancelamento na Shopee/Shein; defina o estoque mínimo e baixe a planilha pronta"],
      ],
  } },
  { h2: "3.3 Botão Mostrar Dicas / Ocultar Dicas" },
  { p: "O interruptor fica no **cabeçalho fixo do topo**, ao lado dos dois botões de vista, com ícone de lâmpada e estado visual destacado quando ativo. Ele **inicia ativo na demonstração**: todos os cards aparecem para que o lojista veja a explicação completa na amostra. Um clique alterna todas as dicas de uma vez, nas duas vistas; a escolha é gravada no navegador (chave flagrante.tips.v1) e respeitada nas visitas seguintes, com leitura síncrona na inicialização para evitar qualquer piscada de conteúdo na recarga." },
  { p: "Do ponto de vista de implementação, a visibilidade é provida por um contexto próprio (TipsProvider/useTips) que envolve a aplicação inteira; o botão e todos os HelpCard consomem o mesmo estado. O botão é acessível (atributo aria-pressed e texto de dica ao passar o mouse) e usa rótulo responsivo: \u201COcultar/Mostrar Dicas\u201D completo a partir de 640 px e apenas \u201CDicas\u201D em telas menores." },
];

const secao4 = [
  { h2: "4.1 Catálogo de demonstração (6 produtos)" },
  { p: "A aplicação abre com seis produtos pré-cadastrados, escolhidos para exercitar todas as regras de negócio em uma única demonstração: grades de roupa (P/M/G/GG), numeração de calçado (38–43), tamanho único de acessório, um item com uma única unidade e um item esgotado. Ao todo são **37 peças em estoque** e, com o ocultamento padrão de esgotados, **5 produtos visíveis** na vitrine." },
  { tcaption: "Tabela 4 — Produtos de demonstração e papel de cada um" },
  { table: {
      widths: [13, 24, 13, 12, 19, 19],
      header: ["SKU", "Produto", "Categoria", "Preço", "Grade (unidades)", "Papel na demo"],
      rows: [
        ["CAM-001", "Camiseta Oversized Flagrante — Preta", "Camisetas", "R$ 59,90", "P:4 M:6 G:3 GG:2 (15)", "Grade completa saudável"],
        ["CAM-002", "Camiseta Vintage Garavelo — Off-White", "Camisetas", "R$ 49,90", "P:2 M:1 G:0 (3)", "Tamanho G riscado (sem estoque)"],
        ["TEN-001", "Tênis Urban Run Beta — Branco/Cinza", "Tênis", "R$ 199,90", "38:2 39:3 40:4 41:3 42:1 (13)", "Grade numérica variada"],
        ["TEN-002", "Tênis Slip-On Essential — Preto", "Tênis", "R$ 129,90", "40:0 41:1 42:0 43:0 (1)", "Caso \u201Capenas 1 unidade\u201D (dispara Últimas peças)"],
        ["CON-001", "Conjunto Moletom Flagrante — Cinza Mescla", "Conjuntos", "R$ 149,90", "P:0 M:0 G:0 GG:0 (0)", "Caso \u201Cesgotado\u201D (oculto por padrão)"],
        ["BON-001", "Boné Dad Hat Aba Reta — Preto", "Bonés/Acessórios", "R$ 69,90", "Único:5", "Produto de tamanho único"],
      ],
  } },
  { p: "As imagens dos seis produtos são arquivos PNG locais do projeto (pasta public/products). O log de sincronização inicia com três entradas fictícias que ilustram os três caminhos de atualização: importação de planilha (+21 atualizados, 4 pausados), webhook Bling (+1 atualizado) e venda no balcão (1 pausada)." },
  { h2: "4.2 Regras de negócio implementadas" },
  { p: "**Tag \u201CÚltimas peças\u201D** — quando o estoque total de um produto é maior que zero e menor ou igual a 2 unidades, o card ganha automaticamente a tag com ponto pulsante na vitrine e o produto entra no KPI \u201CÚltimas peças (≤ 2)\u201D do painel. Na demo, o caso real é o TEN-002 (1 unidade no tamanho 41); qualquer baixa de balcão que leve um produto a 1 ou 2 unidades dispara a tag ao vivo." },
  { p: "**Produtos esgotados (0 unidades)** — o comportamento é configurável no painel e persistido: em \u201COcultar automaticamente\u201D (padrão), o produto some da vitrine, como o CON-001 — a contagem da vitrine exibe 5 produtos e 37 peças; em \u201CMarcar como Esgotado\u201D, o produto permanece na grade com overlay translúcido e selo \u201CEsgotado\u201D, botão do WhatsApp desabilitado e tamanhos riscados. A regra evita que o cliente peça uma peça que já acabou no balcão, independentemente da configuração escolhida." },
  { p: "**Tamanhos sem estoque** — dentro de um produto disponível, cada tamanho com quantidade zero é exibido riscado e não selecionável, com aviso explicativo ao passar o mouse; o cliente só pode abrir conversa pelo tamanho que realmente tem peça." },
  { p: "**Filtro de marketplace** — na aba Shopee & Shein, apenas variantes com estoque igual ou superior ao mínimo configurado (padrão de 3 unidades, ajustável de 1 a 50) são classificadas como APTO e entram nos arquivos exportados; as demais ficam PAUSADAS, impedindo o anúncio de peça única de balcão que gera cancelamento no marketplace. Na demo, com o mínimo em 3, sete variantes ficam prontas para publicar e quatorze pausadas." },
  { p: "**Mensagem do WhatsApp** — a mensagem pré-preenchida contém saudação com o nome e a cidade da loja, nome do produto, tamanho selecionado e valor formatado em reais, terminando com a pergunta de confirmação de disponibilidade; o lojista recebe o pedido já estruturado." },
  { p: "**Importação com baixa automática** — por padrão, itens que existiam no estoque mas não aparecem na planilha importada são zerados (baixa automática do que saiu do sistema); a opção pode ser desmarcada para atualizar apenas o que veio no arquivo." },
  { p: "**Restaurar demo** — o botão \u201CRestaurar demo\u201D do painel (com confirmação) recria o catálogo e o log originais e regenera as credenciais, desfazendo qualquer alteração feita durante a apresentação." },
  { p: "**Chaves de persistência no navegador** — flagrante.store.v1 (produtos, log, configurações e credenciais), flagrante.view (vista ativa) e flagrante.tips.v1 (visibilidade das dicas)." },
];

const secao5 = [
  { p: "A demonstração foi desenhada para validar produto, fluxo e valor para o lojista sem infraestrutura de servidor. Para operar como produto real, com dados oficiais da loja e integrações de verdade, os seguintes temas precisam ser implementados. A coluna de esforço considera uma equipe de desenvolvimento web com experiência em Next.js e Node." },
  { tcaption: "Tabela 5 — Lacunas entre a demonstração e a produção real" },
  { table: {
      widths: [20, 30, 38, 12],
      header: ["Tema", "Situação na demonstração", "Necessário para produção", "Esforço"],
      rows: [
        ["Armazenamento de dados", "localStorage por navegador/dispositivo", "Backend com banco relacional (ex.: PostgreSQL) e APIs; histórico completo, concorrência e integridade", "Alto"],
        ["Autenticação", "Painel aberto, sem login", "Contas de lojista, papéis de acesso, recuperação de senha e proteção das telas operacionais", "Médio"],
        ["Webhook/API de estoque", "URL fictícia + simulador local", "Endpoint público HTTPS com validação de token/HMAC, idempotência, fila com reenvio e adaptadores por ERP (Bling, Tiny, HiPER, Linx, Eccosys)", "Alto"],
        ["Hospedagem e domínio", "Preview em ambiente de demonstração", "Deploy em produção com domínio próprio da loja, HTTPS, CDN e backups automáticos", "Médio"],
        ["Imagens de produtos", "PNGs fixos da demo + placeholder SVG", "Upload e gerenciamento de fotos com armazenamento de objetos e redimensionamento automático", "Médio"],
        ["Marketplaces", "Exportação manual de CSV", "Integração com as APIs oficiais da Shopee e da Shein para sincronizar anúncios, estoque e vendas", "Alto"],
        ["WhatsApp", "Link wa.me com número fixo de demo", "WhatsApp Business API (automação, catálogo, respostas) e número real configurável no painel", "Médio"],
        ["Configurações do lojista", "Apenas esgotados e estoque mínimo", "Tela de configurações: número do WhatsApp, dados da loja, regras por produto/categoria", "Baixo"],
        ["Qualidade e observabilidade", "Verificação manual", "Testes automatizados, monitoramento de erros e desempenho", "Médio"],
        ["Relatórios", "KPIs básicos no painel", "Relatórios de giro, mais vendidos, margem e histórico de sincronizações", "Médio"],
      ],
  } },
  { p: "O caminho sugerido de implementação organiza o esforço em três fases, cada uma entregando valor independente ao lojista:" },
  { num: [
    "**Fase 1 — Núcleo em produção:** backend com banco de dados, autenticação do lojista, webhook real com validação e um ERP piloto (por exemplo, Bling ou HiPER), além de deploy com domínio próprio. Neste ponto a vitrine passa a ser alimentada pelo sistema de caixa da loja de verdade.",
    "**Fase 2 — Operação completa:** upload de fotos dos produtos, tela de configurações do lojista (incluindo o número real do WhatsApp), adaptadores dos demais ERPs e WhatsApp Business API para estruturação dos pedidos.",
    "**Fase 3 — Crescimento:** integração oficial com Shopee e Shein (sincronização automática de anúncios e estoques), relatórios de giro e vendas, e rotina contínua de testes e monitoramento.",
  ] },
];

const conclusao = [
  { p: "A plataforma entregue é uma **demonstração operacional completa e autocontida**: roda inteiramente no navegador, abre com dados prontos e permite executar, na frente do lojista, todas as jornadas que sustentam a proposta de valor — vender pelo WhatsApp com estoque confiável, baixar peça no balcão em um clique com a vitrine reagindo no mesmo segundo, subir dezenas de itens por planilha e gerar arquivos reais para os marketplaces com filtro de grade. As regras de negócio de giro rápido (\u201CÚltimas peças\u201D, ocultamento de esgotados e mínimo para marketplace) estão implementadas e demonstráveis com o catálogo semeado." },
  { p: "O guia embutido no formato de três linhas curtas, controlado pelo botão \u201CMostrar Dicas / Ocultar Dicas\u201D, cumpre o papel de material de apresentação e treinamento: o lojista entende cada ferramenta na tela em que ela está, sem manual externo, e a tela pode ser limpa quando a explicação não for mais necessária." },
  { p: "Como síntese do status: **toda a camada de interface, estado e arquivos é real; a camada de servidor é simulada por decisão de escopo**. A evolução para produção segue o roadmap da Seção 5, cuja Fase 1 (backend, autenticação, webhook real e domínio próprio) é o investimento essencial caso o projeto seja fechado com a loja — a partir dela, os demais itens podem ser entregues incrementalmente sem retrabalho da interface, que já está estruturada sobre um modelo de dados compatível com a migração." },
];

module.exports = { secao3, secao4, secao5, conclusao };
