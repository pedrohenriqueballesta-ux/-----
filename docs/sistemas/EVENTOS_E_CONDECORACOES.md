# Fase 01 · Eventos e Condecorações

## 1. Diagnóstico e base reaproveitada

O servidor executa a simulação compartilhada de `public/shared/nucleo/`. O navegador envia intenções. Cookies ou tokens identificam a sessão, e a sessão identifica o personagem ativo. O jogo usa WebSocket para o tráfego principal, SSE como alternativa e HTTP autenticado para as ações da HUD. O combate calcula dano, HP efetivamente perdido, XP, inventário e demais consequências no servidor.

O mundo separa cidades e hunts por planeta e área. Alguns chefes pessoais já têm visibilidade e combate restritos ao proprietário. Esse mecanismo tem regras próprias de saga e não funciona como gerenciador geral de instâncias. Ranking, guildas, missões, notificações, Store e moedas anteriores têm sistemas próprios. Eventos reaproveitam a sessão, a HUD não modal, as notificações, as regras de XP, mochila e Zeni e a transação existente do SQLite.

A branch `feature/infraestrutura-eventos` parte de `origin/main` em um diretório de trabalho separado. Os ajustes locais de branding e permissões do alpha ficaram no diretório original. O controle administrativo desta fase tem sua própria configuração.

## 2. Catálogo, agenda e ciclo de vida

`server/eventos/registro.mjs` valida definições declaradas no servidor. Cada ocorrência tem ID, horários, participantes, modalidade e histórico de transições. O ciclo usa `SCHEDULED → ANNOUNCED → OPEN → ACTIVE → COMPLETED/FAILED → REWARDING → CLOSED`, com cancelamento permitido antes da distribuição. Definições podem agrupar agendas exclusivas. O gerenciador resolve conflitos de forma determinística pelo horário e pelo ID.

A agenda aceita recorrência diária, semanal e mensal, sorteio determinístico por janela, datas sazonais, sinais do mundo e início manual. Horários e transições são armazenados em UTC. O calendário começa no horário de Brasília e permite selecionar o fuso local. O catálogo padrão está vazio.

## 3. Entrada, instâncias e reconexão

O servidor valida personagem ativo, nível real, conexão, vida, vagas e requisitos específicos da definição. Uma inscrição ativa por personagem evita participação simultânea contraditória. Os modos individual, público, cooperativo, competitivo e global têm identificadores de instância e grupos extensíveis. A reserva lógica guarda o local original. O adaptador oferece reserva, reconexão, liberação e recebimento do destino de retorno.

O adaptador padrão não carrega um mapa ou transfere entidades. No futuro, um adaptador físico terá de prover visibilidade, interação, colisão e combate isolados e validar uma posição navegável para o retorno. A liberação é chamada após persistência e deve ser idempotente. O gerenciador conserva desconexões e aplica o prazo ou a desistência configurada. Na inicialização, participantes recuperados precisam reabrir uma conexão válida. Ocorrências vencidas são avaliadas na primeira passagem da agenda.

## 4. Contribuição e ranking

A contribuição recebe apenas sinais internos. O gancho de combate observa o HP realmente perdido e um abate no alvo explicitamente associado à ocorrência. Alvos comuns das hunts seguem o fluxo existente. Registros de teste, personagens em God Mode, inscrições inválidas e contribuições duplicadas não qualificam. Quando informado, o identificador de instância deve corresponder à reserva do participante.

Cada evento define validação, pesos, limites e contribuição mínima. Valores brutos são conservados separadamente da pontuação. Atividade sem resultado não soma pontos. Há contratos para cura efetiva de aliados, absorção, recursos, objetivos e métricas especiais. Os sistemas futuros de cura, defesa e objetivos devem alimentar esses contratos com resultados já validados. Empates são desfeitos pelo horário de entrada e pelo ID do personagem.

## 5. Recompensas e Fichas de Evento

Recompensas podem depender de participação qualificada, faixa de pontuação, ranking, objetivo, primeira conclusão ou vitória. O código usa o ID estável de ocorrência, personagem e regra para identificar cada entrega. XP, Zeni e itens registrados passam pelas regras de progressão, saldo e inventário. Equipamentos, consumíveis, baús e materiais usam o catálogo de itens. Títulos, cosméticos e montarias ficam pendentes até existir um adaptador compatível. Um lote que não couber na mochila também fica pendente e pode ser resgatado depois.

A carteira de Fichas de Evento é independente e guarda saldo e livro de movimentações por conta. O nome antigo `medalhas` é aceito em definições e prêmios legados e normalizado para `fichas`. O formato da carteira e os IDs dos movimentos permanecem os mesmos, preservando os saldos. Os preços e a loja específica de eventos ficam para outra fase.

## 6. Central de Atividades

O ícone artístico de Missões abre quatro abas. Missões abre por padrão e continua usando a tela existente, inclusive Tasks, sagas, resgates e acompanhamento. Eventos mostra inscrições, ocorrências ativas, agenda, requisitos, contagem regressiva e recompensas. Desafios apresenta o espaço reservado a Sala do Tempo, treinamento gravitacional e caçadas de recompensas. Histórico lista participações, pontuação, melhor colocação e entregas.

A disposição da barra continua com os mesmos 12 botões. Um único selo sobre o ícone existente indica anúncio em amarelo, ocorrência ativa em verde ou o total de recompensas pendentes, que tem prioridade. Os textos novos têm português, inglês e espanhol. Os dados do evento vêm do servidor.

## 7. Condecorações

O perfil mostra até oito destaques em quatro colunas e a coleção completa abaixo do cartão do personagem. Clique, foco e passagem do cursor exibem detalhes. Os destaques aceitam apenas medalhas obtidas pelo personagem autenticado e são persistidos. A Coleção 01 usa o manifesto e os oito PNGs aprovados em `public/assets/condecoracoes/01-tempo-de-servico/`. Os sete graus de serviço ficam disponíveis para destaque individual conforme a concessão. Destaques antigos de Tempo de Serviço continuam mostrando o maior grau obtido. O Fundador tem arte cadastrada, e a concessão aguarda a janela oficial. As raridades sugeridas no manifesto aguardam aprovação. As demais coleções mantêm a representação provisória e aceitam sprites via `assetsCondecoracoes`.

O catálogo aceita categoria, raridade, descrição, requisitos, sprite, metas crescentes, janela de disponibilidade e condição executada pelo servidor. As categorias preparadas são serviço, fundação, nível, mobs, chefes, World Boss, eventos coletivos e individuais, exploração, Bestiário, transformações, missões, colecionáveis, PvP, guildas e sazonais. As condecorações não têm representação no inventário, Market ou Store e não alteram atributos.

A medalha de Tempo de Serviço tem sete graus, aos 3 e 6 meses e 1, 2, 3, 5 e 10 anos. O cálculo usa aniversários de calendário UTC e, quando o dia não existe no mês de destino, usa o último dia daquele mês. O registro guarda o momento da concessão, inclusive quando um personagem retorna após cumprir vários marcos. O tempo conectado não interfere. O cadastro normal já gravava `criadoEm` com UUID. Importações históricas, identificadas pelo ID hexadecimal de 32 posições, registravam a data da migração. Essa data não é usada como nascimento. As importações novas salvam data desconhecida até haver fonte confiável. O Fundador permanece inativo até a janela oficial ser definida.

Eventos podem conceder graus por participação qualificada, vitória, classificação ou objetivo. A ocorrência qualificada é a evidência única. As integrações de estatística recebem nível real e contagens do Bestiário. O contador do Bestiário exclui abates marcados como teste e abates em God Mode. As definições de produção de monstros, missões, ranking e eventos específicos ainda precisam ser escolhidas. God Mode não permite concessão durante sessão de teste e invalida a participação na ocorrência ao ser ligado.

A Coleção 03, Caçador de Monstros, conserva os seis IDs e os estágios do manifesto. O contador `abatesCacador` é individual. Ele usa o crédito confirmado no combate para mobs comuns e exclui chefes raros, subchefes, alvos de teste e abates em God Mode. A migração usa a soma mínima comprovada no Bestiário, sujeita ao limite antigo de 50 abates por espécie e área. O total geral de abates mistura categorias e não serve para reconstruir o histórico. Ao atingir um marco, o contador e a concessão entram na mesma transação do SQLite.

A Coleção 04, Matador de Chefes Raros, usa o contador individual `abatesChefesRarosHunt`, com marcos de 10, 50, 100, 250, 500 e 1.000. O servidor registra o crédito apenas para chefes raros do ciclo natural das hunts tradicionais. Chefes de evento, World Boss, chefes pessoais, invocações de teste e abates em God Mode ficam fora. Um chefe raro invocado pelo painel volta a contar no ciclo natural seguinte. O total histórico do Ranking é mantido. O novo contador começa do zero em personagens antigos, pois o histórico não registra a origem de cada abate. Ao atingir um marco, o progresso e a medalha são gravados na mesma transação do SQLite.

A Coleção 05, World Boss, exibe as oito artes aprovadas. Os marcos são 1, 10, 50, 100, 250 e 500 vitórias qualificadas. Dominador Mundial exige a primeira colocação no ranking de contribuição. O catálogo mostra esses requisitos com o estado Em preparação. A concessão aguarda o World Boss jogável, os critérios de participação e o desempate oficial. Nenhum histórico anterior é aproveitado para essa coleção. Matador de Lendas usa as espécies distintas creditadas ao personagem. As definições autoritativas qualificadas podem declarar `especieColecaoWorldBoss` e devem definir validação de contribuição, pontuação mínima e condição de vitória. A entrega normal do evento credita a espécie no mesmo registro persistente da condecoração para cada participante elegível, sem exigir o último golpe. O catálogo apresenta progresso em relação às espécies registradas e mantém a conquista após ampliar a coleção. A lista oficial está vazia no jogo atual, por isso a medalha segue em preparação.

A Coleção 06, Sala do Tempo, tem marcos nas ondas 10, 20, 30, 50, 75 e 100. O servidor registra o maior número de ondas completas em uma tentativa, sem somar tentativas. Ondas são aceitas sequencialmente, pela instância vinculada ao personagem e dentro da janela de 30 minutos. Morte ou fim do tempo encerram a tentativa e preservam as ondas que já haviam sido concluídas. O encerramento grava resultado e medalhas na mesma transação. Cancelamento, abandono ou invalidação não concedem medalhas.

A ativação de `salaDoTempo` está desligada por padrão. Exige um adaptador de instância, política para gerar a chave da tentativa diária e prazo de reconexão. O futuro controlador da arena precisa chamar internamente `registrarOndaSalaDoTempo` e `registrarMorteSalaDoTempo` após validar esses resultados. Nenhuma operação HTTP recebe contadores de onda. Ficam pendentes a arena jogável e a isenção da penalidade de morte no combate, a criação das ondas e chefes, as escolhas e a remoção de bônus temporários, as políticas definitivas de reset e reconexão, recompensas e ranking semanal. A viabilidade da onda 100 exige sustentar uma média de 18 segundos por onda, incluindo chefes, escolhas e transições.

A Coleção 07, Invasões Planetárias, está disponível apenas no catálogo visual, do Bronze à Lendária. Os IDs e os nomes vieram do manifesto. Os marcos de 1, 10, 50, 100, 250 e 500 defesas aparecem como propostas e o progresso aguarda aprovação. A coleção não registra eventos nem concede medalhas. A entrada na arena, as ondas, a condição de vitória e a economia aguardam aprovação, assim como a elegibilidade, o escopo por conta ou personagem e a agenda. Uma futura integração deverá usar os resultados e a contribuição confirmada pelo servidor e gravar o crédito por ocorrência e participante na mesma transação das medalhas.

A Coleção 08, Esferas do Dragão, exibe as sete artes aprovadas de Shenlong, ordenadas de uma a sete estrelas. A versão corrigida da sexta arte é a do manifesto. Em ordem, as sete medalhas são Primeiro Desejo, Chamado de Shenlong, Guardião das Esferas, Escolhido de Shenlong, Mestre dos Desejos, Lenda de Shenlong e Legado de Shenlong. Os IDs do pacote (`dragon_first_wish` e `dragon_wish_02` a `dragon_wish_07`) foram mantidos. O plano anterior de seis conquistas foi substituído nesta coleção e a arte de Shenlong não será atribuída a Porunga. As estrelas identificam a arte. O catálogo não apresenta metas de desejos, e a coleção não concede progresso nem medalhas por posse de Esferas ou por eventos genéricos. Após aprovação, apenas desejos efetivamente concluídos e validados pelo servidor poderão ser creditados, com identificação do dragão e da concessão e registro idempotente na mesma transação da medalha.

A Coleção 09, Fendas Dimensionais, exibe as seis artes do manifesto com os IDs `rift_01` a `rift_06`. A arte Bronze mantém os ornamentos dourados originais. Os desbloqueios estão em preparação. Os números de 1, 10, 25, 50, 100 e 250 conclusões são uma proposta, sem aplicação no catálogo, na persistência ou na simulação. Portais e eventos existentes não concedem progresso. A futura integração dependerá de conclusão da instância e participação elegível confirmadas pelo servidor, uma vez por ocorrência e personagem, sem migração de histórico não comprovado.

## 8. Persistência e falhas

`__eventos` contém ocorrências, comprovantes, carteiras, evidências e condecorações. A transação SQL salva a entrega com a conta, o XP, os itens e o Zeni. A preparação verifica limites em uma cópia. Se a gravação falhar, a mutação é desfeita, a recompensa continua pendente e a nova tentativa usa o mesmo ID. JSON malformado ou esquema incompatível em `__eventos` bloqueia a inicialização antes de o servidor iniciar os autosaves. Não há reprocessamento destrutivo de saves antigos.

Progresso volátil de contribuição pode retroceder até o último flush se o processo encerrar abruptamente. A liquidação, as concessões e os resgates gravam no próprio ato. Para uma escala que pressione o volume de JSON de `__eventos`, cabe migrar para tabelas indexadas e transações por ocorrência antes de aumentar a retenção.

## 9. Administração e segurança

`POST /api/hud` recebe `aba: "eventos"` ou `aba: "condecoracoes"`. O primeiro aceita listar, entrar, sair e resgatar. O segundo aceita ler e escolher destaques. IDs de conta, personagem, progresso, pontuação e prêmios são resolvidos no servidor. A administração permite inspecionar definições, participações, contribuições e pendências, iniciar ocorrências manuais registradas e cancelar ocorrências. O acesso exige o ID da conta em `DBI_EVENT_ADMIN_IDS` e exclui a conta compartilhada de desenvolvimento.

O diagnóstico e a simulação exigem também `NODE_ENV=development`, `DBI_EVENT_TEST=1`, bind de loopback e um diretório de dados separado. Nenhum diagnóstico pode emitir condecoração ou recompensa. Os controles são operacionais pela API nesta fase. A ligação ao painel de criadores depende da integração da branch do alpha.

## 10. Desempenho, testes e preparação para World Boss

O loop de eventos usa a cadência global de um segundo e um índice das ocorrências ainda não encerradas. A HUD recebe revisão e indicador pequenos pelo canal já aberto. Lista, calendário, histórico e coleção são carregados sob demanda. O perfil usa revisão por personagem, e o tempo de serviço é reavaliado no login, na consulta e periodicamente para sessões conectadas. A etapa atual compartilha o documento de estado e o processo do servidor. Não foram medidos limites de carga para eventos massivos.

`tests/eventos-condecoracoes.test.mjs` cobre configuração, agendas, conflito, lotação, falhas de persistência, reconexão, cancelamento, ranking, autoridade, concessão por participação, datas legadas, evolução da medalha, destaques e entrega única em SQLite. O cenário de combate confirma que os pontos não incluem dano excedente e que um alvo morto não registra outro abate. Os testes usam diretórios temporários. A suíte completa passou com 1.174 testes, incluindo os 10 cenários específicos. `npm run check` aprovou 476 módulos e `git diff --check` passou. No Chrome, em larguras de 1.366 px e 390 px, foram verificados o perfil com oito destaques, a inspeção, a edição da seleção, a aba inicial e os 12 botões da barra com e sem selo.

Para a Fase 02, o World Boss já pode declarar sua agenda, regras de entrada, vitória, pontuação, condecorações e recompensas pela infraestrutura. O chefe, o mapa/arena, o vínculo com a instância, os critérios de participação e a economia definitiva ainda precisam ser implementados e validados. Nenhuma ocorrência futura é exibida por padrão.

## Arquivos da fase

| Adicionados | Papel |
| --- | --- |
| `server/eventos/registro.mjs`, `agenda.mjs` | Catálogo e recorrência |
| `server/eventos/gerenciador.mjs`, `integracao.mjs`, `recompensas.mjs` | Ciclo, API, entrega e carteira |
| `server/eventos/condecoracoes.mjs` | Registro, concessões, datas e coleção |
| `public/render/hud/atividades-hud.mjs`, `condecoracoes-hud.mjs`, `textos-atividades.mjs` | Central de Atividades, perfil e idiomas |
| `tests/eventos-condecoracoes.test.mjs` | Cenários automatizados |
| `docs/sistemas/EVENTOS_E_CONDECORACOES.md` | Relatório técnico |

| Modificados | Alteração |
| --- | --- |
| `server.mjs`, `server/armazenamento.mjs` | Sessão, agenda, API e transação |
| `public/shared/nucleo/game.mjs` | Gancho de combate para entidades marcadas |
| `public/render/hud/abas-hud.mjs`, `perfil-hud.mjs`, `public/style.css` | Pontos de entrada e estilos dos novos painéis |
