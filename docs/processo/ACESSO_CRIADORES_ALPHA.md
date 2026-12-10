# Acesso dos criadores ao alpha

Cada criador usa sua própria conta. Para obter o UUID de uma conta, entre com ela e abra `/api/auth/sessao` na mesma aba do navegador, usando a URL do ambiente. O UUID fica em `conta.id`. Compartilhe apenas esse ID com quem opera o servidor. A lista `DBI_CREATOR_ACCOUNT_IDS` aceita até quatro UUIDs separados por vírgula. Uma lista vazia mantém a moderação fechada. Para revogar o acesso à moderação, remova o UUID da configuração e reinicie o servidor.

## Alpha

Use `NODE_ENV=production` e `npm start`. Configure `DBI_DATA_DIR` com o diretório persistente do alpha quando estiver hospedado. O painel dos criadores mostra diagnóstico do servidor e permite silenciar ou liberar o chat de uma conta pelo nome de qualquer personagem dela. O silêncio vale para todos os personagens e canais e persiste após reinício.

Durante o alpha, qualquer conta autenticada pode usar o **God Mode**. Para os criadores, ele aparece como aba do **Painel dos criadores**. Os demais jogadores veem o botão **God Mode**. A lista `DBI_CREATOR_ACCOUNT_IDS` continua controlando o acesso à moderação. Recarga simulada de moeda, concessão de itens premium, limpeza de VIP e atalho de login continuam indisponíveis no alpha.

## Observação de jogadores

No painel dos criadores, use **Ir até o jogador** ou digite `/tp Nome do personagem` no chat. A câmera acompanha o jogador online, inclusive ao trocar de mapa. O criador recebe a visão de combate desse jogador, incluindo os chefes pessoais dele. O personagem do criador fica fora da simulação de combate durante a observação, com a posição de jogo preservada.

Digite `/nc` ou use **Alternar visibilidade**. Durante o TP, o comando alterna a aparição visual do criador perto do jogador acompanhado. Fora de um TP, liga ou desliga o modo invisível no local atual. Use `/sairtp` ou **Encerrar observação** para voltar a jogar na posição original. A observação também termina se o alvo sair do jogo. As mudanças de visibilidade e de alvo ficam registradas na auditoria.

## Ambiente de testes

Use `npm run staging` para iniciar em `http://localhost:3001` com os dados em `data-staging/`. Em hospedagem, use uma instância e um volume próprios e defina `DBI_STAGING_DATA_DIR` para a pasta desse volume. Crie contas novas nesse ambiente e configure a lista de UUIDs do staging, que é independente da lista do alpha. No **Painel dos criadores**, use a aba **God Mode** para configurar o modo de teste, conceder itens, invocar chefes e limpar efeitos. A aba **Moderação** reúne diagnóstico, observação e chat. Contas, saves, Market e telemetria usam o volume do staging.

No desenvolvimento local, `npm run dev` continua oferecendo as ferramentas de teste em um endereço de loopback. Para exigir login mesmo ali, defina `DBI_SKIP_LOGIN=0`. Mantenha esse modo fora de proxies e túneis públicos.

## Auditoria

No diretório de dados de cada ambiente, os arquivos `telemetria/eventos-AAAA-MM-DD.jsonl` registram as alterações administrativas como `acao_criador`, com os IDs do responsável e do alvo, a ação e a data do servidor em milissegundos. Preserve esse diretório junto do banco para manter o histórico entre reinícios.
