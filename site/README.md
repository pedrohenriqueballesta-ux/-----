# Site oficial do DBZ Evolution

A preparação para hospedagem está no [relatório técnico da Fase 6](../docs/operacao/FASE_6.md).

## Portal institucional

O portal usa HTML, CSS e JavaScript nativos servidos por um processo Node separado. A home reúne apresentação, captura de gameplay, planetas, vocações e acesso à entrada do jogo. A identidade usa fundo escuro, dourado e laranja, arte do próprio projeto e imagens dos planetas carregadas do catálogo de assets do jogo. O logotipo e a capa são versões WebP da arte da entrada. A imagem de gameplay foi capturada em uma instância local com dados de teste.

O servidor do portal tem uma lista explícita de arquivos públicos e não carrega a simulação nem acessa os saves. Só `/jogar` redireciona para o jogo. A home continua disponível com o jogo fechado, e o painel informa quando o serviço de contas está indisponível.

## Fase 1 da expansão — autenticação e Minha Conta

O portal tem páginas de login, cadastro e recuperação, além da área Minha Conta com páginas de segurança, e-mail e sessões. A recuperação usa a chave existente da conta. Para o painel, o portal encaminha apenas as operações permitidas de `/api/conta/*` a `/api/portal/*` no servidor do jogo. As duas interfaces usam a mesma autenticação e persistência do jogo.

A sessão do portal tem seu próprio cookie HttpOnly, separado do cookie da partida. O login e o logout no site não encerram uma sessão do jogo. A alteração de senha troca a sessão atual e encerra as anteriores nas duas interfaces. O painel mostra apenas dados da conta autenticada, usa as regras existentes para criar personagens e calcula as transformações pelo nível real. Compras e movimentações são lidas do histórico premium existente. O histórico de acessos registra os novos logins feitos após esta entrega.

O e-mail é verificado por código de uso único, válido por 30 minutos. Para avaliar o fluxo local, inicie o jogo de desenvolvimento em loopback com `DBI_EMAIL_OUTBOX=1`. A mensagem de teste fica em `emails-teste/` dentro do diretório de dados do jogo. O código não é retornado pela API. Para envio real, o servidor aceita um adaptador em `createGameServer({ enviarEmailPortal })`. A integração de um serviço de entrega fica pendente.

## Execução local

Com Node.js 24 ou superior, execute `npm run site` (ou `npm.cmd run site` no PowerShell) na raiz e acesse http://localhost:3100. Execute `npm start` em outro terminal para servir o jogo na porta 3000. Também é possível executar o portal diretamente com `node site/server.mjs`.

| Variável | Valor local padrão | Uso |
| --- | --- | --- |
| `DBZ_SITE_HOST` | `127.0.0.1` | Endereço de escuta do portal |
| `DBZ_SITE_PORT` | `3100` | Porta do portal |
| `DBZ_PLAY_URL` | `http://localhost:3000/` | Endereço de destino do botão Jogar agora |
| `DBZ_GAME_API_URL` | Mesmo endereço de `DBZ_PLAY_URL` | Endereço do servidor autoritativo usado pelo portal |
| `DBZ_SITE_ORIGIN` | Origem HTTP do host da requisição | Origem pública explícita quando houver proxy HTTPS |

Em um futuro deploy, o domínio institucional pode apontar para o processo do site em um proxy reverso com HTTPS. `DBZ_PLAY_URL` pode apontar para o subdomínio do jogo. A API e o painel administrativo poderão adotar origens próprias após a definição dos fluxos de sessão e permissões.

## Auditoria inicial do repositório

| Área | Implementação atual | Uso proposto |
| --- | --- | --- |
| Entrada e contas | `public/client/entrada.mjs`, rotas `/api/auth/*` e `server/auth.mjs`. | `server/conta-portal.mjs` se conecta ao mesmo serviço de autenticação, sem duplicar credenciais e contas. |
| Saves | `server/armazenamento.mjs` grava o estado em SQLite, com diretório por ambiente. | Os campos novos são opcionais para os saves antigos. |
| Notícias e links | `/api/entrada`, `server/entrada-conteudo.mjs` e o mural alimentado pela main. | Publicar listas e páginas individuais na fase de comunidade. |
| Vocações e formas | `public/shared/sistemas/vocacoes.mjs` e `public/shared/tecnicas/formas.mjs`. | Reutilizados no catálogo de criação de personagem e nos desbloqueios da conta. |
| Status e ranking | `/api/health` informa jogadores online. O ranking usa `/api/hud` e `rankingServidor`. | Criar projeções públicas, paginadas e sem informações privadas na fase 2. |
| Store e pagamentos | `server/premium.mjs`, `server/pagamentos.mjs` e ferramentas de eventos e criadores. | A carteira já alimenta Minha Conta. A Store comercial fica para a fase 5, em ambiente simulado. |

A raiz `/` da porta 3000 permanece reservada ao jogo. As seções posteriores deste guia documentam o Bazaar e os tickets entregues nas fases 3 e 5.

O teste integrado pode ser executado com `node --import ./tests/_setup.mjs --test tests/site-conta.test.mjs`. Ele usa banco temporário e um adaptador de e-mail de teste. Antes de produção permanece pendente definir a entrega de e-mail e a política de limites de requisição no proxy público. O jogo ainda aplica seu limite ao endereço da conexão do portal.

## Fase 2 — comunidade

O portal publica `/rankings`, `/personagens`, `/personagem?nome=…` e `/online`. O proxy encaminha somente consultas públicas permitidas ao processo do jogo. O jogo mantém um cache de 15 s dos perfis e das ordenações, com páginas de 20 linhas. A pesquisa por nome preserva a posição original dentro da categoria e da vocação escolhida. Os três primeiros lugares recebem destaque, com empate quando as métricas da categoria são iguais. O filtro de servidor identifica a única instância configurada nesta etapa.

| Ranking | Fonte |
| --- | --- |
| Nível e Experiência | Nível e XP reais do save ou da sessão. XP total pela curva oficial, somada ao saldo do nível atual. |
| Skills e Proficiência | Soma dos ranks das técnicas treináveis desbloqueadas e soma dos níveis das armas base, respectivamente. |
| Bestiário e Bosstiário | Pontos dos marcos das fichas, com saldo e compras fora da pontuação. |
| Abates de Monstros | Contador oficial do Caçador, com o mínimo confirmado para saves legados. |
| Abates de Bosses | Contador confirmado de chefes raros de hunt. Um histórico completo de outros tipos de boss ainda não existe nesse contador. |
| Medalhas | Condecorações oficiais distintas obtidas, excluídas as prévias. |
| Tempo de Jogo | Segundos medidos com conexão ativa a partir da implantação. Quem ainda não tem medição não aparece na categoria. |
| Guildas | Soma dos abates do Caçador dos membros elegíveis, com o filtro de vocação aplicado aos membros. |
| Conquistas | Indisponível. Os marcos existentes integram as medalhas, sem catálogo independente. |

O ranking exclui contas criadoras e administradoras de eventos configuradas, contas com a marca administrativa, bots e personagens marcados para teste, o usuário interno `dev`, e personagens com evidência de God Mode. A variável `DBI_RANKING_EXCLUDED_IDS` permite excluir outros UUIDs de contas identificados pela operação. A exclusão por God Mode persiste por personagem, inclusive após desligar o modo. Saves com God Mode ativo e eventos históricos de ativação/desativação ou geração de itens são usados quando disponíveis. O histórico de benefícios sem registro e transferências indiretas de itens não é inferido. Personagens do modo de demonstração aparecem somente na visão explicitamente marcada como demonstração local.

Em Minha Conta, o titular pode ocultar perfil e classificação, ocultar presença ou liberar equipamentos e a coleção de medalhas por personagem. Perfil e presença começam públicos, equipamentos começam privados e medalhas mostram os destaques já escolhidos no jogo até que o titular libere a coleção. O total conectado continua agregado, mesmo quando há nomes ocultos. As mortes novas guardam nível e data no save do personagem, sem localização. O perfil lista a montaria Nimbus disponível para todos e a montaria ativa visível. O jogo não mantém um catálogo de montarias desbloqueadas por personagem. O recorde do servidor é persistido quando medido, sem importar números fictícios.

Manutenções são publicadas somente quando existir `manutencoes-site.json` no diretório de dados do jogo, com uma lista de objetos contendo `titulo`, `inicio` e `fim` em ISO 8601. O arquivo é lido ao iniciar o jogo. Os componentes `resumoPersonagem` e `detalhesPersonagem` podem ser reaproveitados no Bazaar após sua própria projeção de dados.

Para demonstrar sem acessar o banco principal ou o banco de teste anterior, execute `node ferramentas/site-comunidade-demo.mjs`. O comando inicia o portal na porta 3100 e um jogo independente na porta 3202 com diretório temporário novo. Em `/rankings?demo=1`, a indicação de demonstração fica visível e os personagens marcados não participam do ranking competitivo.

## Fase 3 — Character Bazaar

O Bazaar publica vendas diretas, leilões e leilões com compra imediata, inclusive com início agendado. A consulta pública usa uma cópia dos recursos anunciados. Login é necessário para publicar, comprar, dar lance, cancelar ou acessar o histórico da própria conta. Na implantação normal, o Bazaar começa desabilitado e as contas negociadoras precisam de e-mail verificado. O vendedor revisa a ficha, preço, prazo e taxas e confirma a publicação com a senha atual.

### Transação

O jogo valida titularidade, sessão, versão do anúncio, preço, saldo e vagas. A publicação só é aceita com personagem fora do jogo e sem guilda, solicitações ou convites, ofertas ou créditos do mercado de itens, e participações ou recompensas de evento pendentes. Seleção, entrada, ações do jogo, convites e preferências do perfil são protegidos enquanto durar o bloqueio.

Um lance debita a carteira no ato e ocupa uma vaga da conta compradora. A carteira mantém espaço para reembolsos e para o crédito correspondente a um lance vencedor. A substituição do lance solta a reserva anterior na mesma operação. Uma venda grava a propriedade, saldo, taxas, comprovante, histórico e recibo de idempotência na mesma transação SQLite do jogo, em modo síncrono FULL. Antes do commit as alterações ficam no mesmo trecho síncrono do servidor. Em caso de falha, o servidor desfaz as alterações em memória e a operação pode ser repetida com a mesma chave. A publicação e a transferência limpam seleções antigas e instâncias privadas residuais. O processo reconcilia os encerramentos pelo relógio do servidor, inclusive depois de uma reinicialização.

### Recursos

| Transferidos com o personagem | Mantidos na conta original |
| --- | --- |
| Identidade, nome, nível, XP, vocação, Zeni, mochila, equipamentos, itens de entrega já vinculados, proficiência, treinamento, progresso e recursos de Bestiário, Bosstiário e missões | Moedas premium, VIP, desbloqueios de skins, recompensas diárias, Passe de Batalha, fichas e histórico de eventos da conta, credenciais e permissões |
| Medalhas de personagem, histórico de mortes, tempo medido e critérios competitivos vinculados ao mesmo identificador | Medalhas de frequência derivadas da conta e referências legadas do Passe ou do resgate diário. A Nimbus VIP depende do VIP do comprador. |

Não existe nesta revisão um depósito de itens persistente separado. A sessão, a transformação ativa e as cópias em memória da hunt não são recursos negociados. Personagens com uso documentado de God Mode, bloqueio ou marca de bot/teste não entram na operação normal.

### Administração e limites

`/bazaar/admin` usa as permissões de criador/administrador e exige senha atual para alterar regras ou moderar. Registra alterações e cancelamentos, consulta participantes, lances e eventos, contabiliza taxas e permite desabilitar ou suspender novas negociações. Leilões já iniciados continuam a ser encerrados e moderadores podem cancelar anúncios com devolução de reservas. O vendedor só cancela antes do primeiro lance. Taxas e incremento de um anúncio já publicado ficam vinculados ao anúncio.

**Proposta para avaliação** · 5 moedas por publicação, 5% de comissão, incremento de 5 moedas, nível mínimo 30, prazo de 1 a 168 horas, dois anúncios por conta e carência de 24 horas. A prévia usa taxa e comissão zero e incremento de uma moeda. O Bazaar tem notificações persistentes no portal. O encaminhamento ao correio do jogo e a análise automatizada de contas relacionadas ficam pendentes. A proteção atual inclui reautenticação, verificação de e-mail no modo normal, reserva de saldo e vaga, versão do anúncio, bloqueio de autocompra e de lances repetidos do líder, além de dados de investigação no painel.

Para testar sem tocar nos saves, execute `node ferramentas/site-bazaar-demo.mjs`. Ele usa um SQLite temporário novo e abre o portal na porta 3100, com jogo de demonstração na porta 3203. `bazaar_vendedor2`, `bazaar_comprador`, `bazaar_lances` e `bazaar_admin_demo` são usuários locais de demonstração. A senha exclusiva da prévia é `BazaarDemo!3100`.

## Fase 4 — Mercado de itens e guildas

- `/mercado` lista as vendas do servidor. `/mercado/minhas` oferece estoque comercializável, saldo em Zeni e moedas premium, crédito das vendas, reservas e movimentações. `/mercado/item?item=seed15` mostra ofertas e preços de transações concluídas em 24 h, 7, 30 ou 90 dias. A série usa a média ponderada pela quantidade. Anúncios legados continuam consultáveis, com data disponível apenas quando gravada como data de calendário.
- `/guildas`, `/guildas/recrutamento`, `/guildas/perfil?id=guilda-1` e `/guildas/gerenciar` usam o cadastro e as permissões do jogo. Líder e vice editam a guilda e gerenciam cargos inferiores. Oficiais podem convidar e responder a candidaturas. O líder transfere a liderança ou dissolve a guilda. Remoção, alteração de cargo, transferência e dissolução exigem a senha atual. Convites, candidaturas e suas mudanças ficam visíveis nas consultas da guilda. O perfil público respeita as opções de perfil e presença do personagem. A pontuação coletiva usa a mesma contagem de abates elegíveis do ranking público.
- `/operacoes/admin` aparece para administradores em Minha Conta e usa as mesmas permissões administrativas do jogo. Reúne reservas, negociações, alterações de cargos, denúncias, moderação de nome, descrição e emblema, e suspensão de operações. Ações de moderação exigem a senha atual e são auditadas. Durante uma suspensão do mercado ainda é possível cancelar e sacar créditos.

O portal encaminha as ações autenticadas ao servidor do jogo. As telas consultam os mesmos objetos de mercado e guildas e atualizam em até 20 segundos enquanto visíveis, preservando o formulário em uso. O jogo mantém seu fluxo de atualização do HUD. As mutações são síncronas no servidor e gravam ofertas, inventário, carteiras, créditos, guildas, histórico, auditoria e recibo de repetição no mesmo SQLite. Em falha anterior ao commit, o servidor reverte a mutação em memória. O Bazaar bloqueia transferências com ofertas, créditos, convites, candidaturas ou filiação pendentes. Personagens anunciados no Bazaar ficam bloqueados para operações incompatíveis.

O servidor reserva o estoque na publicação. Para negociar pelo site, o personagem precisa estar offline. A compra entrega os itens à mochila persistida, sob os mesmos limites de peso e estoque do jogo. Zeni Dourado entra na carteira da conta e o Zeni das vendas fica no crédito do mercado. Ofertas do portal podem vencer em 24 h, 7 ou 30 dias. O servidor tenta devolver as reservas vencidas ao titular offline e mantém a reserva recuperável se faltar espaço ou o personagem estiver ativo. A volta ao jogo mostra o mesmo saldo, estoque e ofertas.

O mercado atual só aceita ofertas de venda. O catálogo expõe restrições de vocação onde a configuração as declarar. Guildas usam os quatro cargos existentes e ainda não têm conquistas de guilda registradas, cargos personalizados ou histórico de fundação retroativo. A caixa de correio existente atende recompensas do sistema. Para adotar um depósito ou Mailbox persistente nas negociações, a futura entrega precisa reservar capacidade no destino e registrar o crédito, a entrega e seu identificador na mesma transação. A Fase 4 usa diretamente a mochila existente enquanto esse destino não está disponível.

Na prévia isolada, entre com `mercado_aco_demo`, `mercado_jade_demo`, `guilda_luz_demo` ou `bazaar_admin_demo` e a senha `BazaarDemo!3100`. As negociações de demonstração passam pelas regras reais e seus registros de teste usam datas espaçadas para mostrar o gráfico. As contas e ofertas da prévia são identificadas visualmente e não integram a economia principal. `DBZ_DEMO_GAME_PORT` permite escolher a porta independente do servidor de demonstração. `tests/site-mercado-guildas.test.mjs` exercita compra nos dois sentidos, concorrência, falha de persistência, reinício, bloqueios do Bazaar, permissões, recrutamento e privacidade.

## Fase 5 — Store, fórum, comunidade e suporte

### Fluxo da prévia

Execute `node ferramentas/site-bazaar-demo.mjs` (Node 24 ou superior). O processo cria um SQLite novo em pasta temporária, inicia o portal em 3100 e mantém o jogo da prévia separado. `DBZ_DEMO_GAME_PORT` define a porta do jogo da demonstração. A execução preserva os arquivos SQLite e os saves dos outros ambientes.

Use `mercado_jade_demo` para comprar moedas, testar o cupom `OESTE10` no pacote de 250 moedas, responder no fórum e consultar tickets. `portal_atendente_demo` atende tickets e modera o fórum. `bazaar_admin_demo` abre `/admin` com todas as seções. A senha de todas essas contas locais é `BazaarDemo!3100`.

Em `/store`, abra uma recarga, selecione Pix ou cartão de crédito e crie o pedido. O simulador local permite aprovar, recusar, expirar, contestar ou estornar. `/minha-conta/pedidos` conserva o comprovante de teste, as mudanças de status e o link para abrir um ticket. VIP e demais produtos usam o catálogo do servidor e são comprados com o saldo premium da mesma conta. Saldo ou estoque resultante fica disponível no jogo. As alterações administrativas de descrição, destaque e disponibilidade no catálogo se aplicam à Store do jogo e à do portal. Preços continuam definidos no catálogo compartilhado e sua alteração exige aprovação.

### Checkout e persistência

`server/checkout-portal.mjs` separa o adaptador do gateway da criação e conciliação de pedidos. O simulador local e o adaptador Mercado Pago usam o mesmo serviço de pedidos. O pedido recebe um identificador único, snapshot do preço em centavos, método escolhido, moeda e cupom. A entrega usa o pagamento obtido na API do gateway. O retorno do navegador abre a página de pedidos e o cliente não define o valor final, a quantidade de moedas ou o status financeiro.

O webhook valida HMAC, identificação do recurso e janela de tempo, consulta o pagamento e confere titular recebedor, moeda, método, valor e referência do pedido. Crédito, histórico, estado do pedido e avisos entram na mesma gravação SQLite durável. Aprovações repetidas reaproveitam o pedido existente e eventos antigos preservam o estado mais recente. Um segundo pagamento aprovado para o mesmo pedido vai para revisão administrativa. Em caso de estorno depois da entrega, o sistema recupera até o saldo disponível e registra a diferença para conciliação. Cupons podem reservar usos enquanto o pedido estiver vigente ou tiver pagamento pendente conhecido. Um uso entregue conta para o limite do cupom inclusive se houver estorno.

Para preparar homologação do Checkout Pro em um ambiente isolado, configure:

| Variável | Uso |
| --- | --- |
| `DBI_MP_SANDBOX=1` | Habilita a configuração de testes em ambiente de desenvolvimento ou staging com SQLite. O processo de produção não cria gateway. |
| `DBI_MP_TEST_TOKEN` | Token de teste do vendedor. O adaptador exige credencial `TEST-`. |
| `DBI_MP_TEST_COLLECTOR` | Identificador do recebedor de teste. |
| `DBI_MP_WEBHOOK_SECRET` | Segredo do webhook, guardado apenas no servidor. |
| `DBI_PORTAL_ORIGIN` e `DBZ_SITE_ORIGIN` | Origem HTTPS da homologação para webhook, retorno e validação de origem das mutações. |
| `DBZ_GAME_API_URL`, `DBZ_PLAY_URL`, `DBZ_SITE_PORT`, `DBZ_SITE_HOST` | Endereço interno do servidor do jogo, endereço para jogar e configuração do portal. |
| `DBZ_GAME_SESSION_COOKIE=dbi_staging_session` | Nome do cookie do jogo quando o backend estiver em staging. |
| `DBI_DATA_DIR` ou `DBI_STAGING_DATA_DIR` | Diretório SQLite do ambiente. Use pastas separadas para operação e homologação. |
| `DBI_EMAIL_OUTBOX=1` | Registra e-mails de teste no diretório de dados em desenvolvimento. Em homologação ou produção, o bootstrap deve injetar um adaptador em `enviarEmailPortal`. |

Registre o tópico de pagamentos do ambiente de teste em `POST /api/pagamentos/mercadopago`. O portal encaminha apenas corpo e cabeçalhos da notificação para o servidor do jogo. O Checkout Pro recebe Pix ou cartão no próprio gateway, e o portal mantém somente a referência e os dados mínimos da transação. O navegador usa o endereço `init_point` retornado para a preferência de teste. Não há dependências externas de Node. Referências oficiais [criação da preferência](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-preferences/preferences/create-preference/post), [contas de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/test-accounts) e [notificações](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/payment-notifications).

### Comunidade e operação

O fórum usa o login da conta e um apelido público separado. O vínculo com personagem respeita a visibilidade do perfil. Publicações, citações e mensagens são exibidas como texto. O painel permite moderar tópicos e denúncias, atender tickets, configurar permissões, atualizar catálogo, cupons, notícias e calendário. Moderadores não administram cupons, pagamentos ou saldos. As operações administrativas da Fase 5 exigem senha atual. Tickets limitam capturas PNG/JPEG a 512 KB e só permitem baixar por conta titular ou equipe de atendimento. A central de notificações combina pedidos, suporte, menções, eventos, VIP, Bazaar, mercado e convites, com preferências e leitura persistentes no portal.

Calendário e mural obedecem às datas de publicação. O portal mostra horários das definições oficiais e a agenda de manutenção do jogo. A edição do calendário no painel publica informação editorial. A configuração da simulação ou da recompensa de um evento continua no sistema do jogo. O perfil de criador publica links oficiais aprovados e uso do cupom. Integrações de APIs de mídia social, medalhas, comissões e entrega de avisos via Mailbox ficam para uma fase posterior.

Antes da produção, valide Pix, cartão e webhooks reais de homologação com contas de teste, inclusive pagamentos atrasados, estornos e reenvios. Defina políticas de conciliação quando o saldo já tiver sido usado, retenção e exclusão de tickets e anexos, termos de uso, privacidade, regras do fórum e termos do programa de criadores. Configure HTTPS, segredos, backups, alertas de conciliação, revisão de permissões e serviço de e-mail. A validação local usa provedor simulado e respostas de API em testes. Nenhuma credencial ou serviço externo é necessário para a prévia.
