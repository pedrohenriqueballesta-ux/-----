# Guia do projeto

- Quarta hunt de Namekusei: Cratera de Nail na ilha norte, área fechada `norte`, faixa recomendada 570–690. Oito Nails e oito Piccolos Daimaoh andam e usam ataque curto/rajada; Neva é chefe raro, com magia da mão de perto e rajada de longe. Os três têm 1,25× a altura do Goku (Pedro, 10/11/2026; antes 2× e depois 1,5×), com corpo, passo e folha PARADO próprios.

- Todo mob e personagem que anda tem folha PARADO (respiração em loop, pés parados), registrada em `public/art/parado.mjs`; parado, o `drawWalk` usa essa folha em vez de um quadro da caminhada (Pedro, 10/11/2026). Voadores pairam e o Freeza na nave flutua: não precisam.
- Todo chefe (subchefe e chefes raros, lista `TIPOS_CHEFE` em `shared/enemies.mjs`) leva "BOSS" no nome — placa, alvo, Bestiário e avisos — para se diferenciar dos mobs comuns; chefe novo só precisa entrar na lista (Pedro, 10/11/2026).
- Treino de atributos (pedido de 15/12/2026; números PROVISÓRIOS): na aba Treinamento, com os mesmos pontos do Bestiário (1 ponto/rank, 0–5), Vida máxima, Ki máximo, Defesa e Capacidade +2%/rank (+10% em 5/5) e Velocidade a pé +5/rank (+25). Montarias e God Mode mantêm velocidade fixa; comprar não cura. Sempre recalcular atributos por `statsFor(..., p.treinamento)`; detalhes em `docs/processo/PASSAGEM_CLAUDE.md`.

- Goku Super Saiyajin usa as seis folhas novas feitas sobre as da base (mesmas poses, cabelo SSJ, quimono inteiro); detalhes em `docs/arte/GOKU_NOVO.md` (Pedro, 11/11/2026).
- Escada implementada (Pedro, 13/11/2026): a transformação automática fica no quinto dos oito slots da barra padrão; a tecla T também ativa a forma mais forte liberada — Kaioken 50, SSJ1 100, SSJ2 200, SSJ3 300, SSJ4 500, Gogeta 700 e Vegetto 900. Uma forma por vez; todas drenam 3,5 Ki/s. Gogeta dura 3.600 s.
- Multiplicadores de dano mantêm a progressão de 1,5× por degrau SSJ; as formas de fusão seguem o mesmo incremento. Ainda não há sprites próprias de Gogeta ou Vegetto: usar fallback visual em folhas existentes e não desenhar assets novos sem solicitação.
- Ryuken / Punho do Dragão (Pedro, 12/11/2026): técnica do Goku a partir do SSJ3 (inclui SSJ4, Gogeta e Vegetto), disponível no catálogo e no terceiro slot da barra padrão; o Kamehameha continua disponível no SSJ3 (Pedro, 16/11/2026). O Auto Hunt usa o Ryuken nas formas compatíveis; o dragão persegue o alvo perto ou longe e, ao chegar, acerta uma vez cada inimigo na base da erupção. Dano ×13,5 no SSJ3 e ×20,25 nas formas posteriores, 40 Ki, 10 s, alcance do Kamehameha. `public/shared/tecnicas/ryuken.mjs`.
- Super Saiyajin 4 (Pedro, 16/11/2026): seis folhas próprias (`art/goku-ssj4.mjs`, feitas sobre as do SSJ2: cabelo preto, pelo vermelho, calça mostarda, cauda). Tem o Kamehameha azul, o Ryuken (sem folha própria no SSJ4, usa a de soco) e o **Super Kamehameha**: técnica própria do SSJ4, nível 500, vermelho-carmesim e sempre no visual e alcance do último nível (`SUPER_KAME` em `shared/kamehameha.mjs`; o mesmo desenho do nivel-150, só a cor muda). A partir do nível 500, o segundo slot padrão muda para Super Kamehameha enquanto SSJ4 está ativo e volta ao Kamehameha nas outras formas; uma escolha manual para esse slot é preservada. As três técnicas podem ser atribuídas a qualquer um dos oito slots; não há tecla 9 fixa. Custo 50 Ki, recarga 12 s e dano 25% acima do Kamehameha normal no SSJ4. O “10×” é temático. Sem raios em volta.
- Transformações são grátis e sem recarga; uma forma por vez, mantida enquanto houver Ki. Todas drenam Ki continuamente (3,5 Ki/s é valor provisório); Ki zerado, morte, renascimento e desconexão devolvem à base. Viagens por portal preservam a transformação ativa e o tempo restante de Gogeta. Repetir a técnica desliga a forma; ativar outra a substitui. Recuperação natural de Ki bloqueada em qualquer forma; forma não persiste no save (Pedro, 09/11/2026; portal atualizado em 16/11/2026).

- Auto Hunt seleciona mobs a até 700 unidades (aproximadamente 22 SQMs), somente na mesma hunt e com caminho alcançável; raio confirmado pelo Pedro em 09/11/2026. Chefes e subchefes têm prioridade sobre mobs comuns. Entre chefes, responde primeiro àqueles que miram o jogador ou um clone dele.

- Folhas de cinco direções usam o recorte existente e `drawSheet`/`SHEET_VIEWS`; só Sudoeste/Oeste/Noroeste espelham horizontalmente em torno da âncora. Nunca gerar PNGs da esquerda; efeitos acompanham o espelho e textos ficam fora dele (Pedro, 09/11/2026).

- Kamehameha mira o mob selecionado na HUD e acompanha esse alvo até o impacto, respeitando alcance por nível. Alvo principal recebe dano completo; uma parcela adicional igual ao dano base é dividida entre os demais mobs dentro da silhueta da sprite de impacto. Substitui a área anterior de três SQMs (pedido de 08/11/2026). No Auto Hunt, o jogador entra no alcance da técnica à distância, para durante a canalização e retoma a aproximação após o disparo. Feixes automáticos partem da posição de lançamento.

- Abas da HUD usam arrasto pelo cabeçalho; janelas têm cadeado para travar a posição, ao lado de minimizar na mochila (pedido de 08/11/2026).

- Inimigos têm colisão própria: não devem atravessar estruturas nem sobrepor outros inimigos vivos no mesmo lugar (pedido de 07/11/2026).
- Jogadores atravessam os corpos dos mobs para evitar cercos sem saída; a colisão entre mobs não bloqueia nem empurra jogadores (pedido de 07/11/2026).
- TPs de saída das hunts ficam dentro das respectivas safe zones de chegada (pedido de 07/11/2026).
- Cura de Vida é universal: cura HP gastando Ki, recarga de 0,7 s e estágios nos níveis 1/20/50/100/150+. Autocura usa limite configurável, padrão abaixo de 70% (pedido de 07/11/2026).
- Auto Hunt reúne a automação em painel expansível não modal. Cura, poção de Ki e semente usam limites configuráveis (padrões 70% HP, 25% Ki e 30% HP) validados no servidor; preferências persistem sem reativar a caça ao reconectar (pedido de 07/11/2026).
- Minimapa: clique envia destino à navegação do servidor; HUD ajustável de 1× a 2×, cresce só para baixo/esquerda; scroll sobre o minimapa altera seu zoom independentemente da câmera (pedido de 07/11/2026).
- Minimapa: chefe vivo (sorteado ou de task) aparece como bolinha dourada pulsando, por cima dos mobs; morto não aparece (pedido de 16/12/2026).
- Recompensa diária, ciclo de 7 dias: 50 poções divididas entre energia e Ki, Prey Card, Poção de XP 10%, 100 Sementes 15%, Prey Card, 1 ponto de treino do personagem, Poção de XP 15%. Bônus de frequência sem mudança, para revisar depois. Ícone do Prey Card provisório. Trilha como no Tibia: o dia do ciclo vem do total de resgates; faltar um dia zera só a sequência e os bônus, não a trilha. Jokers ficam para depois (pedido de 16/12/2026).
- Prey (pedido de 16/12/2026): como no Tibia, mas 1 prey ativa escolhida de uma lista de 3 criaturas sorteadas entre todos os mobs e chefes. Prey Card = wildcard (1 troca o bônus, 5 escolhem direto, 5 renovam com o mesmo bônus; caixa de renovar com bônus novo custa 1). Trocar o bônus volta o tempo a 2 h. Janela vertical como a do Tibia na Enciclopédia. 2º slot permanente por 200 moedas premium na Store, por personagem; pacote de 10 Prey Cards por 100 moedas na Store; a mesma criatura não fica nos dois slots. Opção de acompanhar o tempo no painel da task (embaixo dela). Tempo de 2 h desce matando qualquer monstro em qualquer hunt e para na zona segura ou sem abates, como no Tibia. Bônus e custos provisórios em docs/sistemas/PREY.md.
- XP do abate na tela (pedido de 16/12/2026): ao matar um monstro, sobe "+N XP" em azul-bebê, no tamanho do dano, com o XP já com todos os bônus (VIP, poção, recompensa diária, Bosstiário, Prey); a mesma linha vai para a aba Sistema do chat, sem aviso flutuante. Só quem matou vê. No God Mode mostra o valor sem creditar.
- Comandante Sentinela BOSS (pedido de 16/12/2026): volta a cada 30 minutos (era 1 min) e também dropa a Calça de Piccolo com 6% exatos, sem o ajuste de raridade; as outras fontes da calça não mudam. Valores provisórios. É subchefe: conta só para o Bestiário, não para o Bosstiário (não dá pontos de Boss).
- Bandana de Bardock vira "Bandana de Guerreiro" (pedido de 16/12/2026): nível 70, defesa 7 e 10% exatos no Comandante Sentinela BOSS; Bardock e Raditz continuam dropando. Mantém o id bandana-bardock e o ícone. Valores provisórios.
- Peças do Piccolo nos namekuseijins comuns (pedido de 17/12/2026): Manto de Piccolo 0,5% e Turbante de Piccolo 1% no Veterano de Namek; Kimono de Piccolo 1% no Guerreiro de Namek. Chances exatas, sem o ajuste de raridade; somam às fontes que já existiam. Valores provisórios.
- Cell Imperfeito (pedido de 17/12/2026): também dropa as Botas Saiyajins com 1% exato e o Fragmento de Armadura Saiyajin com 11% exatos, somando às fontes de antes. Valores provisórios.
- Fragmento de Armadura Saiyajin (pedido de 17/12/2026): Dodoria cai de 19,2% para 15% e Zarbon de 24% para 19%, chances exatas. Valores provisórios.
- Aglomerado de Minério também no Zarbon (22%) e no Dodoria (25%), chances exatas (pedido de 17/12/2026); as outras fontes não mudam. Valores provisórios.
- Restauração da Bulma (pedido de 17/12/2026): na Bulma, 50 Fragmentos de Armadura Saiyajin + 200 Aglomerados de Minério + 10.000 Z viram a Armadura Saiyajin, e 50 Scouters Saiyajins Danificados + 200 Aglomerados + 10.000 Z viram o Scouter Verde de Raditz. Sem sorteio; a peça é a mesma do drop (que continua). Armadura Saiyajin passa a defesa 15, 1,5 Ki/s e 2 de vida/s e ganha um drop de sorte de 0,02% no Dodoria e no Zarbon (bem mais raro que restaurar); Scouter de Raditz ganha 2 de vida/s. Valores provisórios; detalhes em docs/sistemas/RESTAURACAO.md.
- Sorteio de chefes por hora de caça (Pedro, 17/12/2026; provisório): C20 (Dr. Gero) passa de Raro (1,5%) para Incomum (5%), média de ~20 h de caça no Deserto das Mesas (antes ~67 h); Tenshinhan BOSS passa de Raro para Comum (15%), média de ~6,7 h na Floresta do Sudeste. Porunga BOSS e Neva continuam como chefes de task.
- Saga do Cell mais forte (pedido de 18/12/2026; provisório). Escada de força C20 < Cell Semiperfeito < Cell Perfeito: C20 ataque 2.038 (2× a escala automática); Semiperfeito vida 88.000 e ataque 3.060, igual no Deserto e na Ilha (antes 54.074/1.019 e 97.618/2.423); Cell Perfeito vida 220.000 e ataque 4.600 (antes 152.336/2.423). A bola da cauda do Semiperfeito agora persegue o alvo até chegar (target direto; antes caía onde ele estava ao lançar). Absorção do C20 usada mais e curando mais: alcance 110 → 180, recarga 8 → 6 s, cura = 1× o dano + o Ki sugado + 3% da vida máxima dele (~1.700 por uso). Metas: 1.000 Cell Jr. e 1.200 Cell Imperfeito no Deserto; 1.000 C17 e 1.000 C18 na Ilha (o Cell Imperfeito da Ilha não conta mais). O Bilhete de Ouro segue em 50% (conferido no abate real).
- Kamehameha do Cell Perfeito com a arte do Galick Gun do Vegeta (pedido de 18/12/2026): a folha do Kamehameha do Goku "quebrava" no Cell. Agora carga, raio e impacto (explosão e fumaça) são os do Galick (maior versão, 5), com os tempos do Vegeta; o golpe continua se chamando Kamehameha e o servidor não mudou (TARGET, chega em 0,4 s). O tiro de Ki comum do Cell Perfeito sai da mão (antes da cintura).
- Saga num só cartão (pedido de 18/12/2026): no painel Missões > Sagas, cada saga é um único cartão com todas as etapas em ordem (resgatadas resumidas com ✓, a atual com uma barra por monstro ou chefe, recompensa e botões, as seguintes bloqueadas). Antes cada etapa era um cartão separado e parecia uma coisa diferente. O servidor manda os objetivos da etapa atual (objetivos: nome, atual, meta).
- Deserto das Mesas com 40 mobs comuns (pedido de 18/12/2026; provisório; antes 20): era a hunt mais vazia da Terra (1,7 mob por milhão de unidades² de chão andável); com 40 fica em ~3,5, como Ilha, Floresta e Neve. Mesma proporção (2 Cell Jr. para 1 Cell Imperfeito).
- Cura de chefe sem dano (pedido de 18/12/2026; provisório): todo chefe (lista TIPOS_CHEFE) que fica 10 s sem tomar dano recupera 10% da vida máxima por segundo; qualquer dano interrompe e o contador recomeça. Conta pelo relógio (quem sai da hunt e volta encontra o chefe curado). Fecha as brechas de morrer e voltar, ou de bater e fugir para a zona segura; morrer para o chefe da saga não perde a etapa, mas ele volta cheio.
- Semente dos Deuses (pedido de 16/12/2026): cada potência recupera a mesma % de vida e de Ki (15%, 30%, 50% e 100%). Só é recusada com vida e Ki cheios. O uso automático continua disparando pela % de vida.
- Forja de tiers (pedido de 16/12/2026, pronta em 17/12/2026): como a Exaltation Forge do Tibia, no Dr. Brief. Só fusão de 2 itens idênticos no mesmo tier; sem convergência e sem transferir tier. Slots arma, peito, cabeça e botas (calça fica para depois). Tier máximo: comum 1, incomum 2, raro 3, épico 5, lendário 10. Custo em zeni e Núcleos; falha como no Tibia; sem bônus no sucesso. Peça com tier vai ao market, mas não ao NPC. O tier fica no id ("id+N"). Efeitos: arma golpe fatal +60% (só contra monstros, número vermelho maior), peito esquiva, cabeça tira 2 s das recargas de técnicas a cada 2 s, botas multiplicam as outras chances; só valem a partir do nível da peça. Detalhes e valores provisórios em docs/sistemas/FORJA.md.
- Calça de Goku Criança (pedido de 16/12/2026): deixa de ser item futuro e cai do Yamcha BOSS com 15%. Valor provisório.
- Genki-Dama usa canalização, voo em loop até impacto sem limite por tiles e explosão única, com efeitos independentes do personagem. Preservar custo, cooldown e dano existentes (pedido de 07/11/2026).

Este é um protótipo local de RPG idle de Dragon Ball em 2D visto de cima.

## Fluxo de trabalho

- Antes de criar uma branch, verificar branches locais/remotas e PRs abertas do mesmo assunto. Reutilizar a branch em andamento; criar uma nova apenas quando não houver uma correspondente aberta.
- Não fazer commits nem pushs sem autorização explícita do Pedro para cada ação.
- Sempre que implementar algo em uma nova branch, reiniciar o servidor local na porta 3000 e confirmar o endereço para o Pedro testar. Ao substituir uma instância do projeto na porta 3000, encerrar a anterior normalmente e preservar os saves.
- Após confirmar que o merge chegou à `main` remota, limpar os arquivos locais excedentes dessa entrega. Comparar o conteúdo com o que foi integrado e enviar à Lixeira apenas cópias locais já incorporadas e dispensáveis, como ZIPs de entrega e pastas extraídas que não contenham material exclusivo. Remover os temporários regeneráveis de teste. Preservar os arquivos rastreados da cópia de trabalho, saves, credenciais, artes-fonte não versionadas, alterações locais e arquivos que ainda estejam em uso. Informar o que foi removido e o que precisou ser preservado.

## Executar e verificar

- Node.js 22 ou superior. Não há dependências externas.
- npm start inicia o servidor em http://localhost:3000.
- npm test executa as regras e a integração de dois jogadores.
- npm run check verifica sintaxe.

## Arquitetura

- public/shared/ é a simulação autoritativa compartilhada, executada pelo servidor: config.mjs (mundo e números), math.mjs (helpers), characters.mjs (Goku/progressão), enemies.mjs (inimigos, incl. Freeza), game.mjs (classe Game) e index.mjs (ponto de entrada).
- server.mjs recebe intenções, valida sessões e transmite o estado.
- public/client/game.mjs apresenta o estado e recebe controles; o navegador não decide XP, dano, estoque ou recargas.
- public/art/ (por assunto: assets, atlas, terrain, goku, saibaman, alien, freeza, sprite-data) e public/render/camera.mjs cuidam, respectivamente, das artes e da câmera, sem alterar as regras do servidor.
- public/style.css cuida de desktop e telas pequenas.
- data/save.json é estado local de execução e fica fora das entregas de código.
- ferramentas/ guarda os scripts de apoio para arte e mapas (não carregados pelo jogo); docs/processo/COMO_TRABALHAMOS.md é o manual de trabalho.
- Sem empacotador: o navegador carrega os módulos pela URL, então o código compartilhado fica dentro de public/.

## Decisões que devem ser preservadas

- Mundo compartilhado, dividido em lugares fechados (decisão do Pedro, 03/11/2026): Terra (lobby) e, em cada planeta de hunt, a Vila (segura) e as hunts: Terra com seis hunts, Namekusei com quatro e Planeta Vegeta com cinco. Não se anda de um lugar para outro; troca-se só por portal. Nada atravessa de um lugar para outro (dano, alvo, projétil, loot, o que cada jogador recebe).
- Terra = Cidade do Oeste, cidade do rio (Pedro, 16–17/11/2026): cidade de ruas e quarteirões, 6×6 telas (8400×5600), rio com 3 pontes, parque com lago, Corporação Cápsula a oeste. Por enquanto só o CHÃO (`public/assets/terra/chao.webp`, 36 partes emendadas; planta texturizada por `ferramentas/gerar_chao_terra.py`). Onde se anda em `shared/mundo/terra.mjs` e `shared/mundo/terra-cidade.mjs` (floresta, rio e lago bloqueiam; pontes e píer passam). Prédios (kit de cenário + interação, porta ≈ 1,2× o Goku) e decorações entram depois como objetos. Lugares famosos (Kame House, Templo de Kami, Monte Paozu) ficam para áreas à parte, por portal.
- Sem PvP nesta versão (decisão do Pedro, 03/11/2026). Quando voltar, só em área marcada como pvp, validado para todos os tipos de dano.
- Movimento por teclado/toque e caça automática opcional, que roda a hunt inteira onde o jogador está.
- As Tasks são contratos opcionais da HUD de Missões, liberados conforme o nível real. Só contam abates confirmados da espécie e hunt indicadas depois do aceite. O resgate é único por personagem. O tutorial guiado indica a rota até o Vale da Cachoeira e avança por ação concluída ou pelo botão Próximo.
- Velocidade a pé progride com o nível. Nimbus gratuita e Nimbus VIP têm velocidades fixas. O servidor verifica o VIP, e o God Mode tem uma opção independente para testar a velocidade máxima.
- Aggro por ameaça (decisão do Pedro, 05/11/2026): mob agressivo nota quem chega perto, todo mob reage a quem o ataca, persegue quem causou mais ameaça e volta à origem (curando-se) ao passar do limite. Raio, limite e agressividade configuráveis por mob em enemies.mjs.
- Técnicas, transformações e todos os atributos progridem automaticamente conforme classe e nível. Não há distribuição manual de atributos.
- A comida gera a cura ao longo de um período. Não há regeneração gratuita de vida fora desse efeito.
- Sementes curam instantaneamente e todas as potências respeitam a mesma recarga. Trocar item ou potência não remove o intervalo.
- Inventário tem limite de peso que cresce com o nível.
- A sessão desconectada não continua caçando.
- Cada hunt tem um pequeno quadrado seguro na chegada: o jogador não causa nem recebe dano dentro dele. A caça automática sai do quadrado antes de selecionar alvos (pedido de 07/11/2026).
- Inimigos não nascem nem renascem dentro da safe zone. Depois de sair dela, a auto caça contorna o quadrado em perseguições e patrulhas; entrada manual continua permitida (pedido de 07/11/2026).

Os números, marcos de nível e decisões provisórias estão explicados em LEIA_PRIMEIRO.md. O conceito e o estado da entrega estão em docs/. Requisitos confirmados devem permanecer separados de novas propostas.

Use testes quando alterar regras de combate, recuperação, progressão e inventário. Preserve a execução sem instalação de pacotes enquanto isso atender ao protótipo. Goku é o único personagem implementado nesta versão.

## Diretrizes de Vocações, Progressão e Balanceamento — Dragon Ball Idle

### Estado atual implementado

- Goku é a única vocação jogável. `public/shared/vocacoes.mjs` já fornece um catálogo compartilhado, mas atualmente registra somente `goku`; valores desconhecidos voltam para Goku. Os campos de personagem/vocação já podem ser salvos, sem que isso signifique que outras vocações estejam disponíveis.
- A progressão autoritativa do servidor aceita níveis de 1 a 1.000. `public/shared/progressao.mjs` define a curva de XP e a redução gradual de recompensas por diferença de nível; `public/shared/characters.mjs` calcula e restaura progresso e atributos. A fórmula histórica de XP até o nível 100 é preservada.
- Desbloqueios atuais de habilidades: Cura e ataque básico no nível 1; Rajada de Ki e Imagem Residual 20; Kamehameha 40; Barreira de Ki 80; Genki Dama 200. `CONFIG.skills` é a referência autoritativa usada pelo servidor e pela HUD. A Genki Dama coincide com o marco planejado do SSJ2.
- Kamehameha começa no nível 40 e evolui em 40/80/120/160/200; alcance e escala máxima atuais são atingidos no nível 200. Os marcos de arte antigos (pacotes 1/20/50/100/150) não são marcos de nível do personagem.
- As 15 hunts cobrem recomendações do nível 1 (Vale da Cachoeira, Terra) ao 1.000 (Grande Cratera, Planeta Vegeta), alternando de planeta a cada faixa. As faixas vêm de `public/shared/nucleo/config.mjs`. O servidor e o Bestiário usam `public/shared/nucleo/enemies.mjs` para os atributos e o renascimento. As faixas são recomendações e a Ilha da Arena mantém o requisito da Saga do Cell. Abaixo do nível mínimo indicado, o dano recebido aumenta conforme a diferença relativa de nível. A recompensa de XP por abate é integral quando a criatura tem nível igual ou superior ao do jogador. Não adicionar criaturas ou hunts sem solicitação.
- Goku já possui atributos, habilidades, sprites e a escada de transformações implementada para esta versão. As regras atuais estão em `public/shared/config.mjs`, `public/shared/formas.mjs`, `public/shared/game.mjs` e `public/art/`; preservá-las é obrigatório.

### Diretrizes permanentes de arquitetura e balanceamento

- O projeto prevê Goku, Vegeta, Gohan, Cell, Buu e futuras vocações. Cada uma deverá ter identidade de combate própria, mantendo potencial competitivo equivalente ao longo da progressão; não precisam ter atributos, habilidades ou estilo idênticos.
- Avaliar o equilíbrio considerando XP por hora em hunts compatíveis, combate contra mobs e chefes, sobrevivência, consumo e recuperação de recursos e progressão de habilidades. PvP só entra nessa avaliação se for implementado e solicitado.
- Evoluir os sistemas compartilhados com configurações específicas por vocação quando isso for necessário e seguro. Reutilizar regras de progressão, combate, salvamento, HUD e simulação autoritativa; evitar duplicar sistemas inteiros ou exigir uma reescrita ao adicionar uma vocação.
- Não copiar automaticamente os atributos, habilidades ou transformações de Goku para outra vocação. Generalizar lógica específica de Goku apenas quando uma necessidade concreta justificar a mudança e quando o comportamento existente puder ser preservado.
- Preservar compatibilidade com personagens e saves existentes, incluindo progresso, vocação identificada e regras atuais. Não alterar dados de jogadores, curva de XP, nível máximo, desbloqueios, habilidades, transformações, sprites, caminhos de assets ou estrutura de animação sem uma tarefa específica.

### Planejamento futuro — ainda não implementado

- A forma Gogeta no nível 700 e Vegetto no 900 são jogáveis; a janela de fusão de Gogeta está ajustada para uma hora, em `CONFIG.transformacao.gogetaDuracao`.
- O Piccolo libera Fusão com Nail no nível 100 e Fusão com Kami-Sama no 300. O Potencial Despertado libera no nível 500 e tem folhas próprias em `public/assets/piccolo/potencial/`. Orange Piccolo libera no nível 900 e tem folhas próprias em `public/assets/piccolo/orange/`. As duas fusões usam as folhas de Nail em `public/assets/piccolo/nail/` e as técnicas da vocação. O Makankosappo mantém a evolução por nível. A barra padrão do Piccolo mantém Cura de Vida e Regeneração Namekuseijin nos slots 1 e 6, melhor transformação no 5 e troca Mystic Attack por Light Grenade no 3 a partir do nível 400, preservando as barras personalizadas. Os raios de Kami-Sama reutilizam a folha universal com paleta verde no cliente.
- Ryuken implementado no nível 300 junto ao SSJ3 e Super Kamehameha no 500 junto ao SSJ4 (`CONFIG.skills`). `CONFIG.plannedSkillUnlocks` fica para técnicas futuras ainda não implementadas (hoje vazio).
- Cada vocação poderá ter habilidades e transformações próprias, configuradas sobre estruturas compartilhadas. Referências de design (Vegeta: ofensiva explosiva; Gohan: críticos e grande impacto; Cell: regeneração, resistência e absorção; Buu: sobrevivência e recuperação) são diretrizes, não atributos ou habilidades já disponíveis.
- Após o nível 1.000, o planejamento prevê Ascensão em cinco estágios, com evolução, transformações, habilidades, Poder de Combate, desafios, chefes e recompensas específicos por vocação. Esse sistema ainda não existe.
- Endgame e futuras vocações devem manter competitividade entre estilos diferentes, sem tornar uma opção superior em todos os aspectos.
- Itens listados como planejamento nesta seção não autorizam implementação automática. Só implementar uma vocação, progressão, habilidade, transformação, Ascensão ou mudança de balanceamento quando houver uma solicitação específica; até lá, documentar propostas como futuras e manter intacto o jogo atual.

