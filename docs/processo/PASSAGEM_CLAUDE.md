# Dragon Ball Idle — passagem para Claude Code

## Depot: área ao ar livre, postos e depósito — 30/12/2026

**DECIDIDO:** 100 espaços por personagem, com barra de rolar, tudo salvo. O Depot fica **ao ar livre** na Terra, em frente à Loja do Karin: dois quarteirões e a rua entre eles viram uma área só, murada (a versão com prédio e sala fechada foi descartada no mesmo dia). Pelo menos 50 postos: um jogador por posto, sem limite de tempo para quem fica parado, cheio espera alguém sair. O teleporte da Sala de Treino mudou de lugar. A caixa de correio é só enfeite por enquanto.

**PROVISÓRIO (escolha nossa, não contestada):** sem limite de peso, grátis, aceita item da Store, não guarda zeni.

- `p.deposito` é uma lista de 100 espaços e é a fonte da verdade (na mochila é `p.inventory`). Vai para o save sem os vazios do fim.
- Ações: `depositoAbrir`, `depositoGuardar`, `depositoRetirar`, `depositoMover`. O pedido leva o espaço **e** o item visto; se o espaço mudou (loot, poção), recusa. A resposta traz o depósito inteiro; ele não vai no estado enviado a cada instante, para não pesar na rede.
- Com o depósito aberto, clicar num item da mochila guarda a pilha em vez de usar o item.
- A ficha do Bazaar mostra o conteúdo, porque o depósito vai junto com o personagem vendido.
- O depósito só abre com o jogador num posto (`Game.atualizarPostoDepot`). A janela abre sozinha ao entrar no posto e fecha ao sair; E reabre. Testes em `tests/deposito.test.mjs` e `tests/depot.test.mjs`.
- **Lugar:** `public/shared/mundo/depot.mjs` tem a área, os 54 postos, os muros e os três portões (norte, em frente ao Karin e na linha da rua; sul, para a ponte). `OBJETOS_DEPOT` entra em `OBJETOS_TERRA`, então desenho em profundidade e bloqueio são os da cidade. Os prédios que havia ali saem depois de a cidade ser montada, para o resto não mudar de lugar. Piso e cores dos postos: `public/render/mapa/depot.mjs`.
- **Instâncias:** o posto ocupado vale dentro da instância da Terra (até 150 jogadores cada). Se dois caírem no mesmo posto (pedido de encontro, volta da conexão), quem chegou depois vai para o corredor.
- **Caminhos:** a grade de busca da Terra passou de 80 para 40 unidades, para o clique caber nos postos; os bloqueios da cidade agora são procurados por quadra, para isso não pesar.
- **PROVISÓRIO:** medidas, cores do piso dos postos e o ponto novo do teleporte da Sala de Treino.
- **Zona segura, etapa 1 (30/12/2026, ramo `feature/depot-zona-segura`):** na Terra, `pontoNaZonaSegura` vale só dentro do Depot. Chegada e renascimento passam a ser ali (`PRACA_TERRA.chegada`, ponto PROVISÓRIO); a HUD mostra ÁREA SEGURA no Depot e CIDADE fora. Dentro dele não se ataca, dá para redistribuir o treino, e a Jarra Selada e a Passagem Infernal só abrem ali (ou em vila e chegada de hunt).
- **Etapa 2 (A DECIDIR):** a cidade fora do Depot ainda não tem perigo (`Game.protegido` segue valendo na Terra inteira). O PvP começou pelo duelo por convite (seção abaixo); PvP livre ou invasão de mobs na cidade continuam em aberto.

**Mercado de Jogadores (DECIDIDO em 30/12/2026):** só vai a anúncio o que está no Depot (antes saía da mochila ou da entrega da Store); cancelado ou vencido volta para o Depot. Vale no jogo e no site. Anúncio antigo da entrega da Store ainda volta para a entrega. A tela lê o que há no Depot pela ação `mercadoEstoque`. A compra no Mercado de Jogadores também entra no Depot; cheio, recusa sem cobrar. NPC, Store, drops, missões e trocas continuam na mochila. O Mercado de Jogadores funciona de qualquer lugar (anunciar, comprar, cancelar e receber); a loja do NPC continua exigindo estar perto. O vendedor é avisado: mensagem na hora da venda (jogando) ou ao entrar (fora do jogo), e selo no botão da Loja enquanto houver Zeni a receber. `tests/deposito-mercado-conservacao.test.mjs` soma itens e zeni de todos os lugares e prova que nada duplica nem some. **Cuidado:** código anterior a este ramo não conhece o campo `deposito`; se ele rodar no mesmo `data/jogo.db` e salvar, o que está no Depot do personagem carregado se perde. Não voltar a versão do servidor depois de publicar sem levar esse campo junto.

## Duelo por convite — 30/12/2026

**DECIDIDO (pedido de 30/12/2026, ramo `feature/duelo-arena`):** PvP por convite numa arena, não livre. Vence quem derrubar o outro, sem limite de tempo; poções, sementes e comida valem e são gastas de verdade. Muda a decisão do Pedro de 03/11/2026 (sem PvP nesta versão): **falta o sim dele**.

- **Regra:** `public/shared/sistemas/duelo.mjs` (`Game.duelos`). Fases: contagem, luta e fim. Ações `desafiarDuelo`, `responderDuelo` e `desistirDuelo`. Os dois precisam estar numa cidade (não precisa ser a mesma).
- **Arena:** área `arena-duelo:<id>`, uma por duelo, no planeta da Sala de Treino (`ARENA_DUELO` em `config.mjs`), a única com `pvp: true`. `canPvp` exige os dois no mesmo duelo e em luta.
- **Entrada e volta:** entram com vida e Ki cheios e recargas zeradas; voltam ao ponto de origem com a vida, o Ki e as recargas de antes. Morrer não tira XP, item nem conta no Hunt Analyzer. Quem é salvo no meio do duelo é salvo como estava antes dele.
- **Queda:** 15 s sem conexão (`p.caiuEm`, marcado em `server.mjs`) ou sair do jogo é derrota. Enquanto está fora, o personagem continua na arena e pode apanhar.
- **Técnicas:** o alvo passa por `Game.alvoPorId` e a varredura por `Game.alvosDeTecnica`: fora do duelo são os mobs; no duelo, só o adversário. Técnica nova deve usar os dois, nunca `this.mobs` direto. O teste acerta jogador com cada técnica de cada classe.
- **Auto Hunt no duelo (DECIDIDO):** pode ligar já na contagem; usa o combo, as curas e as poções configuradas. O "mínimo de mobs" do combo é ignorado, porque só há um alvo. Desliga ao voltar para a cidade.
- **Bônus no duelo (DECIDIDO):** tier da Forja, Proficiência (dano, crítico, roubo de vida e de Ki, esquiva) e o bônus de dano de Ki das peças valem contra o adversário. Ficam de fora o dano contra chefes e a Prey.
- **Barreira de Ki (DECIDIDO):** segura 35% do dano no duelo e 45% contra monstros (`BARREIRA.reducaoDuelo` e `BARREIRA.reducao`); antes eram 72% em tudo. **Muda a hunt do Goku.** O treino de absorção vale nos dois; duração e recarga não mudam.
- **Derrotado some (DECIDIDO, 30/12/2026):** jogador caído sai inteiro do mapa (corpo, sombra, nome, barra de vida e ícones), no duelo e na hunt, até renascer (`personagemVisivel` em `render/pose-personagem.mjs`). Antes sobravam a placa e a sombra, e o Goku e o Vegeta caíam no desenho antigo de reserva.
- **Placar:** `p.placarDuelo`, salvo com o personagem. Duelo com God Mode não conta; com vida infinita ligada, nem começa.
- **PROVISÓRIO:** os prazos, a arena desenhada em código, e controle de grupo sem efeito em jogador (atordoar do Raio de Chocolate, puxão do Mystic Attack, atração e lentidão da Supernova).
- **EM ABERTO:** ranking, aposta de zeni com taxa, PvP livre e a arte da arena.

## Identidade das classes — 30/12/2026

**DECIDIDO (pedido de 30/12/2026, ramo `feature/duelo-arena`):** cada classe tem um papel, que vale no jogo todo (hunt, chefe e duelo), com as quatro equilibradas. Diferença de XP por hora entre classes é aceita: Boo e Piccolo fazem um pouco menos na hunt e compensam em grupo, chefe e PvP. **Muda a hunt de quem já joga: falta o sim do Pedro.**

| Classe | Papel | Números (PROVISÓRIOS) |
|---|---|---|
| Goku | tanque de linha de frente | dano 42% (era 56%), toma 20% menos, até +20% de dano com 25% de vida ou menos, vida 120 + 26 por nível (era 22) e defesa +5% no Kaioken, +10% no SSJ, +15% no SSJ2, +20% no SSJ3 e +25% no SSJ4 |
| Vegeta | atirador | 10% menos dano no Majin; o resto não muda |
| Piccolo | curandeiro | Cura de Vida e Regeneração Namekuseijin em dobro, dano +10% (era +35%), vida 115 + 20 por nível (era 128 + 23) e defesa 2 + 0,60 por nível (era 3 + 0,72) |
| Boo | controlador | dano 95% (era +18%), vida 125 + 23 por nível (era 135 + 25) e defesa 2 + 0,62 por nível (era 3 + 0,70); o Raio de Chocolate (6 s) e a Supernova (4 s) fazem o alvo bater 35% menos em todos; o Raio também faz o alvo tomar 15% mais de qualquer um |

- **Tanque e curandeiro de verdade (pedido de 01/01/2027, ramo `feature/identidade-tanque-curandeiro`; falta o sim do Pedro):** o Piccolo tinha mais vida por nível que o Goku, a maior defesa do jogo e, sem treino, batia igual ou mais que o Vegeta do 35 ao 100. **DECIDIDO:** os valores são os mesmos na hunt e no duelo. Os números da tabela são PROVISÓRIOS.
- **Corte em duas formas (pedido de 01/01/2027; PROVISÓRIO):** o Majin do Vegeta e o SSJ4 do Goku causam 10% menos dano (`danoForma`), na hunt e no duelo. Nos duelos reais com o mesmo set, o Vegeta passava fácil no 200 e o Goku no 500. Simulado, com transformação ligada: Vegeta no 200 cai de 876 para 784 abates por hora e Goku no 500 de 504 para 480.
- **Cura menor e mais dano para Piccolo e Boo (pedido de 01/01/2027; PROVISÓRIO):** a Cura de Vida para em 3% (era 3,5% no 100 e 4% no 150) para as quatro classes, e o Piccolo segue com o dobro. O Piccolo, da Fusão com Kami-Sama em diante, e o Boo, do Super Boo em diante, causam 20% mais dano (`danoForma`). Motivo: em 42 confrontos reais com o mesmo set, 16 travaram. A Regeneração Namekuseijin não mudou.
- **Controle do Boo por forma (ideia do usuário, 02/01/2027; PROVISÓRIO):** a quebra de defesa e a duração crescem a cada transformação (`porForma`): até o Evil Boo 15%, Raio 6 s e Supernova 4 s; Super Boo 20%, 6,5 s e 4,5 s; Buutenks 25%, 7 s e 5 s; Buuhan 30%, 7,5 s e 5,5 s; Kid Boo 35%, 8 s e 6 s. O enfraquecer fica em 35%: subindo junto, o Boo ganhava do Vegeta do 300 ao 700.
- **Magias do Goku no SSJ4 (pedido de 02/01/2027; PROVISÓRIO):** Kamehameha, Super Kamehameha, Ryuken e Genki Dama causam 30% menos no SSJ4 (`danoMagias`); soco, outras formas e fusões não mudam. Elas somavam 57% do dano dele contra o Vegeta no 500. Hunt simulada no 500: 480 → 468 abates por hora.
- **Régua dos monstros:** a escala automática usava os atributos do Goku; agora usa `atributosDeReferencia` (`vocacoes.mjs`), a curva antiga dele congelada. Nenhum monstro mudou.
- **Fusões:** a barra de vida do Gogeta e do Vegetto cresce com a do Goku, mas eles tomam a mais na mesma proporção (`compensacaoVidaFusao`), então duram o mesmo que antes.
- **Hunt simulada, abates por hora, sem treino, antes → depois:** Goku 264 → 204 (nível 100), 264 → 216 (300), 234 → 186 (500); Piccolo 384 → 330, 456 → 366 e 414 → 348. Medido com a defesa inicial do Piccolo em 3, e não 2, e sem transformação.
- **Código:** `public/shared/sistemas/identidade-classes.mjs`. O jogo usa `equipe` (`PERFIL_PADRAO`). `normal` (nada muda), `superacao` e `controlador` ficam só para comparar.
- **Troca para teste:** ação `testePerfilClasses`, só com God Mode em desenvolvimento; ao religar volta ao padrão.
- **DECIDIDO:** o Boo enfraquece só pelas magias, não pelo soco; e o dano não cresce com o tempo de luta (a regra de 2% por segundo foi testada e removida).
- **Sinal na tela:** ícone rosa (bate menos) e laranja (toma mais) ao lado do nome, `render/vfx/enfraquecido.mjs`, desenhados uma vez e carimbados, sem filtro nem sombra.
- **Fusões do Goku fora (DECIDIDO):** nelas nada disto vale. Por isso, do Gogeta em diante, o Goku ainda vence as outras classes com folga.
- **Testado no jogo** nos níveis 356 e 474, sem poção e com semente de 50%. Com set e arma iguais no 356: Goku x Vegeta 2 a 1 em ~22 s; Goku x Boo (quase 11 min), Goku x Piccolo e Boo x Piccolo não acabaram. Com set ou arma pior, Goku e Vegeta perdem em menos de 1 min. Set, arma, Barreira e estoque de semente decidem.
- **Raio de Chocolate em chefe:** simulado nos 18 tipos de chefe; vale para o grupo todo. Medido quando a recarga ainda contava desde o lançamento. Rever quando a party existir.
- **Formas do Vegeta depois do SSJ4 (DECIDIDO, 31/12/2026: cada transformação aumenta um pouco a força):** God (500), Blue (700) e Ultra Ego (900) tinham o mesmo multiplicador do SSJ4 (soco ×5,06). PROVISÓRIO: ×5,3, ×5,6 e ×5,8, ou seja, +5%, +10% e +15% sobre o SSJ4, em soco, rajada, Kamehameha e Genki (`DANO_DA_FORMA`, `tecnicas/formas.mjs`). Galick Gun, Big Bang e Final Flash têm conta própria e não mudam. Duelos reais no 700 contra o Kid Boo, set igual: com a força do SSJ4, travou em 3 min 30 s; com o Blue em ×6,6, testado e descartado, o Vegeta venceu em 31 s e 28 s. Contra o Piccolo travou até com ×6,6: ali o que segura é a cura dele. Hunt simulada, Cratera em equipe: XP cerca de +9% no 500, igual no 700 e +1% no 900.
- **Recarga do Raio de Chocolate (DECIDIDO, 31/12/2026):** os 6,4 s só começam a contar quando o efeito de 6 s acaba no alvo (acertou, volta em ~12,4 s), no duelo, na hunt e em chefe. Vale em todas as formas e para qualquer duração do efeito: treino e itens encurtam só a recarga, e o capacete com tier (−2 s) não desconta nada durante o efeito. Se o alvo cai antes, a recarga começa ali. Se o raio não pegar, a recarga conta do lançamento. Antes, o Goku passava mais de 90% do duelo enfraquecido nos níveis 50 a 200; a Supernova continua enfraquecendo por 4 s.
- **Começo do jogo (DECIDIDO):** os papéis valem desde o nível 1. Do 15 ao 265 o Goku faz de 17% a 29% menos XP por hora do que fazia e fica atrás das outras classes no 15 e no 35. É aceito: ele estava forte demais, e tanque fica um pouco atrás no começo. Medido em simulação, uma por caso.
- **Testes:** os que conferem a conta exata de uma técnica usam `tests/_sem-classes.mjs`, o jogo com os papéis desligados; os papéis ficam em `tests/identidade-classes.test.mjs`.
- **EM ABERTO:** cura em aliado do Piccolo (espera a party) e regra de empate, se houver ranking ou guerra de guild.

## Janela de confirmação do jogo — 30/12/2026

Ramo `feature/janela-confirmacao`. **DECIDIDO:** as caixas do navegador ("localhost:3000 diz") saem e entra uma janela única com o visual do jogo.

- `confirmarNoJogo({ titulo, texto, confirmar, cancelar, icone, perigo })` em `public/render/hud/confirmacao.mjs` devolve uma promessa (true = confirmou).
  Esc, Cancelar, clique fora ou abrir outra janela valem como "não". Com `perigo`, o botão é vermelho e o foco começa em Cancelar.
- Usada na Prey, no Treinamento, no resgate em lote de Missões e Battle Pass (mochila cheia) e no God Mode. Custos e regras não mudaram.
- `janelas-hud.mjs` fecha as outras janelas quando uma abre; a confirmação é exceção, para não fechar a tela que perguntou.
- Testes em `tests/confirmacao.test.mjs`.

## Venda automática de loot — 29/12/2026

Ramo `feature/venda-automatica`. **DECIDIDO:** consumível da Store, 24 h, o tempo só corre dentro das hunts e para na zona segura delas (quem morre AFK renasce ali), e o jogador escolhe item por item.
**PROVISÓRIO:** o preço de 100 moedas. O ícone próprio (cápsula verde, `premium/catalogo/venda-automatica.png`) entrou em 30/12/2026.

- Regras em `public/shared/sistemas/venda-automatica.mjs`; tempo em `p.bonusPremium.venda`, itens marcados em `p.lootVenda` (nunca junto de `lootIgnorado`).
- A venda acontece em `entregarDrop`, antes da mochila: funciona com ela cheia. Se o zeni estiver no limite, o item vai para a mochila e o jogador é avisado.
- O timer fica em primeiro nos Efeitos do personagem (`perfil.mjs`), além das abas Autoloot e Consumíveis.
- Só vende o que o "Vender tudo" do mercador aceita (até Raro, sem consumíveis) e nunca peça com tier. Itens usados em Restauração, Jarra Selada,
  Lua Cheia ou Saga do Cell pedem confirmação na tela (`utilidadeDoItem`). Item novo com uso no jogo precisa entrar nessa função.
- No Hunt Analyzer conta como drop e zeni (`zeniVendas` é só a parte vendida), não como loot, para o saldo não somar duas vezes.
  O Loot Tracker mostra os vendidos por item (`vendas` na sessão).
- Funciona em God Mode (para teste). A renovação automática (`autoVenda`, aba Consumíveis) começa desligada e não gasta em God Mode.
- Testes em `tests/venda-automatica.test.mjs`.

## Mochila de 60 espaços na Store — 29/12/2026

Ramo `feature/mochila-60-slots`. **DECIDIDO:** compra única, permanente, de 30 para 60 espaços; vale na confirmação, sem item; mesma janela com
barra de rolar. **PROVISÓRIO:** o preço de 200 moedas.

- Produto `mochila-60` (`mochilaExpansao`) em `premium-config.mjs`; a compra marca `p.mochilaExpandida` (no save e no estado enviado à tela).
- `slotsDaMochila(p)` diz quantos espaços o personagem tem e é o padrão de todas as funções de espaço. Quem montar um objeto parcial
  (`{ inventory, slots }`) precisa levar `mochilaExpandida`, senão a conta volta para 30.
- Não aumenta o peso: no Auto Hunt a mochila costuma encher antes pelo peso (12 a 14 tipos de item por hunt).
- Testes em `tests/mochila-60.test.mjs`.

## Teto da cura da comida comum — 29/12/2026

Ramo `feature/teto-cura-comida`. **DECIDIDO:** a comida de 12 zeni não pode curar mais que a vida por segundo de um set bom.
**PROVISÓRIO:** o teto de 10.

- Comida comum (Presunto): `min(10, 2 × cura)` de vida por segundo (`curaComidaComum`, `CONFIG.foodHealMaximo`), igual para todas as classes.
  Chega ao teto perto do nível 50; antes disso nada muda. Era 21 no nível 120, 56 no 340 e 138 no 850. Sets: Nail 11, Freeza 12,2.
- A aba Consumíveis do Auto Hunt mostrava "+2 HP/s" fixo; agora mostra a cura real do personagem.
- Preço, duração, carnes, Fruta de Namek, poções e Cura de Vida não mudam.

| Nível | Goku antes | Goku depois | Piccolo antes | Piccolo depois |
|---:|---|---|---|---|
| 120 | 728 / 375 | 810 / 420 | 585 / 188 | 720 / 315 |
| 205 | 473 / 23 | 660 / 120 | 600 / 60 | 765 / 203 |
| 340 | 600 / 0 | 660 / 0 | 525 / 0 | 705 / 0 |
| 850 | 0 / 0 | 0 / 0 | 465 / 0 | 660 / 0 |

- Poções de Ki por hora com set fraco / bom, só com peças que têm fonte. Auto Hunt, 1 simulação de 8 min por caso, começando com 30% do Ki,
  com poções e Cura de Vida automáticas. Ninguém morreu. A vida que falta vem da Cura de Vida, que gasta Ki; a poção de energia segue sem uso.
- Sem nenhuma poção (forma base, 10 min por caso, oito hunts do 45 ao 570): com set fraco e Cura de Vida automática (o padrão), as mortes
  ficam quase iguais (do 230 em diante, 0 antes e depois). Com a Cura de Vida desligada o jogador já morria e morre mais (Goku no 230: 7 → 9).
  Só com a roupa inicial no 570, o Goku passa de 0 para 2 mortes; por isso a simulação da Cratera de Nail nos testes agora veste um set fraco.
- Em aberto: poções melhores e mais caras.
- Testes em `tests/teto-comida.test.mjs`.

## Custo de Ki do Goku e do Vegeta — 29/12/2026

Ramo `feature/custo-ki-goku-vegeta`. **DECIDIDO:** no começo e no meio do jogo, quem tem set fraco gasta mais poção que quem tem set bom, em
todas as classes; o dinheiro precisa sair do servidor. A regra de Ki do Auto Hunt é a mesma para todas as classes. **PROVISÓRIO:** os valores.

- Auto Hunt sem combo: o Goku guardava 35% do Ki para as técnicas e as outras classes não. A trava saiu em todos os níveis (vale também para
  Ryuken e Super Kamehameha). A Rajada segue só acima de 15% do Ki, em todas as classes.
- Kamehameha: era 25 de Ki em todos os níveis; agora 15 até o nível 99 e 40 do 100 em diante (`custoKame`). Sem a trava e com 25, o Goku do
  nível 85 com set bom gastava 345 poções de Ki por hora; com 15, 225.
- Alternativa medida e descartada: a trava de 35% para todas as classes até o 99. No 85 o Vegeta com set fraco cairia de 675 para 338 poções
  de Ki por hora e o Piccolo de 518 para 210, o contrário da regra acima.
- Big Bang Attack 120 → 50 e Final Flash 180 → 80.

| Nível | Goku antes | Goku depois | Vegeta antes | Vegeta depois |
|---:|---|---|---|---|
| 120 | 225 / 15 / 15 | 630 / 375 / 398 | 1.245 / 945 / 953 | 773 / 488 / 503 |
| 160 | 0 / 8 / 0 | 360 / 360 / 158 | 1.035 / 1.028 / 840 | 593 / 585 / 390 |
| 205 | 75 / 0 / 0 | 488 / 293 / 0 | 1.755 / 1.553 / 1.148 | 900 / 698 / 293 |
| 265 | 0 / 0 / 0 | 143 / 0 / 0 | 1.403 / 885 / 698 | 593 / 120 / 0 |
| 340 | 0 / 0 / 0 | 75 / 0 / 0 | 1.058 / 863 / 608 | 255 / 60 / 0 |

- Poções de Ki por hora com set fraco / médio / bom (duas faixas abaixo, uma abaixo, da faixa). Auto Hunt, 1 simulação de 8 min por caso,
  começando com 30% do Ki, poções automáticas ligadas.
- Em aberto: as peças do nível 96 ao 175 dão pouco Ki/s (no 120 o set bom gasta o mesmo que o médio); no 340 Piccolo e Boo não gastam
  nem com set fraco; a comida comum cura quase tudo no nível alto (~146 de vida/s no 850).
- Testes em `tests/custo-ki-goku-vegeta.test.mjs`.

## Custo de Ki fixo em todas as técnicas — 29/12/2026

Ramo `feature/custo-ki-fixo`. **DECIDIDO:** todas as técnicas de todas as classes cobram Ki fixo, no lugar da % do Ki máximo com teto
(`kiLimite`, 28/12/2026); cada técnica tem o seu valor. **PROVISÓRIO:** os valores.

| Técnica | Antes | Depois |
|---|---|---|
| Mystic Attack | 8%, até 40 | 15 |
| Regeneração Namekuseijin | 14%, sem teto (~400 no nível 250, ~1.300 no 850) | 400 |
| Hellzone Grenade / Light Grenade | 20%, até 100 / 30%, até 180 | 100 / 180 (já cobravam isso) |
| Clones / Supernova / Angry Explosion | 25%, até 150 / 20%, até 120 / 30%, até 180 | 150 / 120 / 180 (já cobravam isso) |

- Mystic Attack: era 62% do Ki do Piccolo no nível 35. Com a poção de Ki automática ligada (o padrão é desligada), do nível 35 ao 85 o
  gasto cai de ~150 a 170 poções por hora para 0, com o mesmo XP/h (30 min de Auto Hunt por nível).
- Regra do jogo (pedido de 29/12/2026): set bom serve para gastar menos poção; quem está mal equipado tem que sofrer mais. Piccolo com
  set fraco segue gastando 310 (nível 35), 460 (85), 640 (265) e 555 (850) poções de Ki por hora; com set bom, 0.
- Big Bang Attack do Vegeta: ajustado em 29/12/2026 (seção acima).
- Em aberto: Goku mal equipado não gasta poção do nível 265 em diante, nem o Boo no 850; nenhuma classe usa poção de vida na caça
  (quase tudo vem da comida comum).
- Testes em `tests/custo-ki-fixo.test.mjs`.

## Dano das formas dos níveis 100 e 200 do Piccolo e do Boo — 29/12/2026

Ramo `feature/dano-formas-nivel-100-200`. **DECIDIDO:** aumento médio nas três formas abaixo do nível 300. **PROVISÓRIO:** os números.

| Classe | Forma (nível) | Antes | Depois | XP/h em relação ao Vegeta, antes → depois |
|---|---|---|---|---|
| Piccolo | Fusão com Nail (100) | 1,1× | 1,4× | 79 → 95% (120), 53 → 65% (205), 61 → 76% (265) |
| Boo | Evil Boo (100) | 1× | 1,4× | 73 → 87% (120) |
| Boo | Super Boo (200) | 1× | 1,6× | 48 → 67% (205), 57 → 76% (265) |

- Motivo: SSJ dá 1,5× no nível 100; SSJ2 (2,25×) e Majin (3,4×) saltam no 200. Até o nível 85 as duas classes já fazem 84% ou mais.
- No Boo vale só para soco e rajada. Os valores ficam abaixo das formas do 300 (Kami-Sama 2× e Buutenks 1,8×).
- Medido no Auto Hunt, na hunt de cada faixa, mesmo equipamento para as classes, sem Forja nem Prey, 3 simulações de 6 min por caso.
- **DECIDIDO:** a Rajada de Ki libera no nível 30 em todas as classes; acabou a exceção do Piccolo (nível 1), que gastava ~137 poções
  de Ki/h no nível 5. Piccolos de 1 a 29 ficam sem ela até o 30, sem migração. O aviso de nível 30 agora vale também para ele.
- Em aberto: no nível 200 seguem bem atrás do Majin.
- Testes em `tests/dano-formas-piccolo-boo.test.mjs`.

## Luvas do Super C17: 5% → 10% — 29/12/2026

Ramo `feature/luvas-super-c17-chance`. **DECIDIDO:** dobrar a chance no Super C17 (o da Passagem Infernal e o lendário da hunt), no
lugar dos 5% aprovados em 20/12/2026. **PROVISÓRIO:** o valor. Atributos, fragmento e os outros drops não mudam.

| Classe | Androides por hora | Horas por Super C17 | Luvas com 5% | Luvas com 10% |
|---|---:|---:|---:|---:|
| Goku | 613 | 66 | 1.311 h | 655 h |
| Vegeta | 551 | 71 | 1.427 h | 713 h |
| Piccolo | 444 | 84 | 1.684 h | 842 h |
| Boo | 427 | 87 | 1.733 h | 867 h |

- São 27 a 36 dias caçando 24 h por dia. Medido no Auto Hunt, nível 760, com o set do Trunks e a Espada Z, sem bônus de loot. A conta
  de 20/12 (94 a 112 dias com 5%) usava 222 a 294 androides por hora; nesse ritmo, 10% dão 47 a 56 dias.
- Contra a Espada Z: até +11% de XP/h na hunt (Piccolo) e Freeza BOSS 15% a 30% mais rápido (nível 850).
- Ordem de dificuldade: Broly 130 a 255 h, Espada Z ~350 a 375 h, Luvas 655 a 867 h, Força Freeza 3.000 h ou mais.

## Dano das formas altas do Piccolo e do Boo — 28/12/2026

Ramo `feature/dano-formas-piccolo-boo` (em cima do `feature/limite-ki-piccolo-boo`). **DECIDIDO:** aumentar o dano das formas altas para
as duas classes chegarem mais perto do Vegeta, e não mexer nas fusões do Goku (há planos futuros). **PROVISÓRIO:** os números.

| Classe | Forma | Antes | Depois | XP/h na hunt antes → depois (nível) |
|---|---|---|---|---|
| Piccolo | Fusão com Kami-Sama | 1,2× | 2× | 222 → 313 mil (350) |
| Piccolo | Potencial Despertado | 1,3× | 2,3× | 418 → 623 mil (850) |
| Piccolo | Orange Piccolo | 1,3× | 2,6× | 387 → 529 mil (950) |
| Boo | Buutenks | 1× | 1,8× | 197 → 284 mil (350) |
| Boo | Buuhan | 1× | 2,1× | 248 → 323 mil (520) |
| Boo | Kid Boo | 1× | 2,4× | 344 → 601 mil (850) |

- Referência do Vegeta: 392 mil (350), 362 mil (520), 695 mil (850) e 563 mil (950).
- No Boo o valor vale só para soco e rajada: as formas dele nunca tinham aumentado esses golpes. As técnicas já crescem por forma.
- Em aberto: PvP não simulado; abaixo do nível 300 as duas classes também ficam atrás do Vegeta (ajustado em 29/12/2026, seção acima).
- Testes em `tests/dano-formas-piccolo-boo.test.mjs`.

## Limite de Ki do Piccolo e do Boo — 28/12/2026

Ramo `feature/limite-ki-piccolo-boo`. As técnicas do Goku e do Vegeta custam Ki fixo (7 a 180); seis do Piccolo e do Boo custavam só
% do Ki máximo e encareciam com o nível (Mystic Attack ~790 e Light Grenade ~2.950 de Ki no nível 850).
**DECIDIDO:** elas ganham um teto fixo (`kiLimite`) e vale o menor entre a % e o teto; a Regeneração Namekuseijin não muda (cura 30%).
**PROVISÓRIO:** os tetos: Mystic Attack 40, Hellzone Grenade 100, Light Grenade 180, Supernova 120, Invocação de Clones 150, Angry
Explosion 180.

- Simulação (nível 850, Grande Cratera, set do Broly, 1 h): poções de Ki de ~3.500/h (Piccolo) e ~3.000/h (Boo) para 0; saldo de −850 mil
  para +36 mil e de −718 mil para +30 mil zeni/h. O XP quase não sobe (421 → 431 mil e 358 → 377 mil).
- Em aberto: a diferença de XP para o Goku (~730 mil/h) vem do dano das técnicas, não do Ki.
- Substituído em 29/12/2026 pelo custo fixo (seção acima); os testes agora estão em `tests/custo-ki-fixo.test.mjs`.

## Drops da Grande Cratera — 28/12/2026

Ramo `feature/grande-cratera-drops`. **DECIDIDO:** o set do Broly é o principal da hunt, exclusivo dele, com identidade de força
bruta (ataque fixo na armadura) que vale também no PvP. **PROVISÓRIO:** os números, com ~130 Brolys por hora no Auto Hunt:

| Peça | Nível | Defesa | Ki/s | Ataque | Chance | Preço base |
|---|---|---|---|---|---|---|
| Traje de Broly Super | 145 → 830 | 27 → 47 | 2,3 → 6,2 | +60 | 0,028% → 0,003% (~255 h) | 2.850 → 16.000 |
| Calça de Broly | 132 → 830 | 15 → 29 | 1,4 → 5,6 | +35 | 0,0624% → 0,006% (~130 h) | 1.280 → 10.000 |
| Botas de Broly | 135 → 830 | 15 → 32 | 1,6 → 5,8 | +25 | 0,052% → 0,004% (~190 h) | 1.550 → 13.000 |

- Set completo: +120 de ataque, ~5% (Goku) e ~5,6% (Piccolo) no nível 850.
- **Set do Vegeta. DECIDIDO:** é o set de entrada da hunt, abaixo do Trunks, com identidade de ritmo (menos recarga), e a task do
  Dodoria (Cânions) dá a Calça Roxa de Gohan no lugar da Calça de Vegeta. **PROVISÓRIO:** os números (nível 470, porque também cai
  do Oozaru Dourado, cujas chances não mudam; ~175 Reis Vegeta por hora):
  Armadura nv 125 → 470, def 22 → 31, Ki/s 1,85 → 4,3, −1% de recarga, 0,0464% → 0,012% (~48 h), preço base 2.850 → 7.000;
  Calça nv 112 → 470, def 11 → 18, Ki/s 1,2 → 3,3, −0,5%, 0,13% → 0,02% (~29 h), Rara → Épica, preço base 1.710 → 4.500;
  Botas nv 120 → 470, def 17 → 20, Ki/s 2,15 → 3,8, −0,5%, 0,0496% → 0,015% (~38 h), preço base 2.200 → 6.000.
- Calça Roxa de Gohan (antes sem fonte): nível 62 → 112, def 7 → 11, Ki/s 1,35 → 1,2, os atributos que a do Vegeta tinha.
- **Set da Força Freeza. DECIDIDO:** é o set mais resistente e tem o mesmo ataque do set do Broly (+120: armadura 60, cintura 35,
  botas 25), porque na simulação da hunt o set só de resistência perdia em XP; Ki/s e vida/s escolhidos pelo usuário. **PROVISÓRIO:** os
  números. Nível 116–140 → 570 nas quatro (faixa da Cratera de Nail, onde o Freeza 3ª Forma aparece); defesa fixa e chances iguais:
  Armadura Ki/s 7,5 → 9, vida/s 5 → 7, defesa do personagem 2% → 4%; Proteção de Cintura Ki/s 6,6 → 8,4, defesa 0 → 2%;
  Botas Ki/s 7,2 → 8,6, vida/s 3 → 5,2, defesa 0 → 2%; Capacete Ki/s 6 → 7,5, defesa 2% (igual).
- **DECIDIDO:** a Proteção de Cintura passa de Rara a Épica: valia 195 zeni no NPC e entrava no "Vender Tudo".
- Resolvido depois (seção "Limite de Ki do Piccolo e do Boo"): a poção de Ki automática dava prejuízo ao Piccolo e ao Boo na simulação (250 zeni por 50 de Ki).
- Em aberto na hunt: a Lâmina da Grande Cratera
  (sem fonte e com a arte da Espada Z).
- Testes em `tests/grande-cratera-drops.test.mjs`.

## Drops das Montanhas Nevadas — 28/12/2026

Ramo `feature/montanhas-nevadas-drops`. **DECIDIDO:** as Botas do Futuro (arte própria, antes sem fonte) caem do Androide 16 no
lugar das Botas do Montanhista, que usam a arte das Botas Brancas de Treino e seguem no catálogo sem fonte.
**PROVISÓRIO:** nível 123 → 690, defesa 11 → 26, Ki/s 2,05 → 4,8, Raro → Épico, +3% de dano contra chefes
(`danoChefes`, soma com a Calça de Goku e a Proficiência), preço base 1.750 → 8.500 e chance de 0,01%
(~180 h, com ~55 Androides 16 por hora no Auto Hunt, nível 720).

- **Calça de Trunks** (antes sem fonte) na Androide 18, 0,01% (~70 h, com ~147 por hora): nível 120 → 690, defesa 11 → 19, Ki/s
  1,9 → 3,5, Raro → Épico, +2% de dano contra chefes, preço base 1.420 → 5.500. Tudo **PROVISÓRIO**.
- **Jaqueta de Trunks** (antes sem fonte) no Androide 17, 0,005% (~150 h, com ~135 por hora): nível 145 → 690, defesa 17 → 32,
  Ki/s 3,03 → 4,6, +3% de dano contra chefes, preço base 3.400 → 8.500. O set do Trunks soma +8% contra chefes.
  A Armadura do Androide 17 não muda (também cai na Ilha da Arena). Tudo **PROVISÓRIO**.
- A dificuldade das Luvas do Super C17 foi resolvida em 29/12/2026 (10%, seção acima).
- Testes em `tests/montanhas-nevadas-drops.test.mjs`.

## Drops da Cratera de Nail — 28/12/2026

Ramo `feature/cratera-nail-drops`. **DECIDIDO:** a força segue a dificuldade de conseguir; as peças ficam entre Bardock e Goku;
Botas de Piccolo só da Neva; task da Neva repetível. **PROVISÓRIO:** os valores.

| Peça (nível 570, Épica) | Defesa | Ki/s | Extra | Fonte | Tempo médio |
|---|---:|---:|---|---|---:|
| Botas de Faixas Azuis | 5 → 14 | 0,58 → 2,6 | +4 vida/s | Nail 0,004%, Daimaoh 0,008% | ~56 h |
| Calça Roxa de Treino | 3 → 15 | 0,51 → 2,7 | +5 vida/s | Nail 0,003%, Daimaoh 0,006% | ~75 h |
| Botas de Piccolo | 4 → 18 | 0,68 → 3,4 | +6 vida/s, −1% recarga | Neva BOSS 10% | ~185 h |

- Tempos estimados com ~165 Nails e ~140 Daimaohs por hora (Auto Hunt, nível 600), sem bônus de loot.
- Task da Neva: 3.050 Nails (~18 h), 100.248 Z e 173.708 de XP só no primeiro resgate. Save sem o contador da Neva em
  `missoes.chefesTaskEncontros`: quem cumpriu a task e não a venceu mantém o encontro; quem já venceu refaz a task.
- Kimono, Manto, Turbante e Calça de Piccolo também caem no Campo de Batalha e não mudaram.
- Pendente na hunt (o nível do set da Força Freeza foi resolvido na Grande Cratera, 28/12/2026): as peças fracas que ainda caem dela.
- Testes em `tests/cratera-nail-drops.test.mjs`.

## Set do Goku rebalanceado — 28/12/2026

Ramo `feature/rebalanceia-set-goku`. **DECIDIDO:** o set do Goku fica acima do set do Cell, por ser mais difícil de conseguir;
a vida é do Cell e o Goku tem ataque de Ki e cura. A armadura e a calça mantêm os atributos e ganham um novo cada; nas botas
muda tudo. **PROVISÓRIO:** os valores.

| Peça | Nível | Defesa | Ki/s | Novo |
|---|---:|---:|---:|---|
| Armadura do Goku | 470 | 42 | 5,2 | `danoKi` +5% (técnicas, menos o soco) |
| Calça de Goku | 235 | 23 | 4,55 | `danoChefes` +6% |
| Botas de Goku | 70 → 470 | 6 → 22 | 1,38 → 4,2 | `curaVida` +10%; Raro → Épico; preço base 750 → 6.800 |

- Os três atributos ficam em `EXTRAS_EQUIPAMENTO` e em `p.stats`. `danoKi` e `danoChefes` valem só contra monstros e somam com
  os da Proficiência de Armas (`Game.hit`). `curaVida` soma com o treino da Cura de Vida (`fatorTreinamento`) e não vale para
  poções, comida, sementes nem para a Regeneração Namekuseijin.
- **Medido (Goku nível 480, Campos de Lava, Auto Hunt):** a cura extra não muda abates por hora (~375; ~195 sob a Lua) e,
  fora da Lua, ninguém morre com nem sem ela. Cura no nível 470: ~596 → ~656 de vida/s no máximo teórico. As técnicas são
  ~34% do dano do Goku na caça automática, então +5% nelas dá ~+1,7% no total.
- Quem já tem as Botas de Goku abaixo do nível 470 fica com o bônus suspenso até alcançá-lo.
- Testes em `tests/set-goku.test.mjs`.

## Lua de Sangue nos Campos de Lava — 23/12/2026

Ramo `feature/lua-de-sangue`. Evento dos Campos de Lava (`vegeta-lava`). Regras em `public/shared/sistemas/lua-de-sangue.mjs`
e `lua-cheia.mjs`; visual em `public/render/mapa/lua-de-sangue.mjs`.

- **Mapa (DECIDIDO):** fora da Lua, a lava dorme. A arte é `assets/vegeta/lava-adormecida.webp`: a textura da própria lava
  escurecida em crosta, sobreposta ao retângulo da lava. Os três vulcões usam `-apagado.webp`. Para voltar ao mapa
  original, basta apagar a sobreposição em `client/game.mjs` (`camposDeLavaAdormecidos`). Na Lua, a lava acende, a tela
  fica vermelha (tinta e vinheta) e brasas sobem e cinzas caem. Não há lua no céu. A densidade das partículas é
  provisória.
- **Mobs:** Oozaru, Oozaru Guerreiro e o Oozaru Dourado BOSS, só na cópia da hunt de quem está com a Lua. Eles recebem
  2× de vida e de ataque, 1,5× de XP e um contorno vermelho. O mob influenciado da Fenda multiplica por cima. A marca é
  `m.luaDeSangue`, refeita a cada tick (`aplicarLuaDeSangue`, que guarda os valores sem a Lua em `m.semLua`).
- **Evento semanal (DECIDIDO):** a cada fase da lua (7 d 9 h), dura 2 h, para todos. A âncora é **PROVISÓRIA**
  (25/12/2026, 21h de Brasília). Avisa 15 min antes, no início e no fim. Comandos de dev: `/lua` (só você) e
  `/lua todos`. A "Lua de Sangue Cheia" a cada 29 dias fica para depois.
- **Drops (DECIDIDO 23/12/2026):** as peças do Goku caem só de Oozaru sob a Lua, inclusive do boss. O ritmo é o do
  Oozaru Dourado (Raro, 1,5% por hora de caça, ~67 h): Botas 0,008%, Armadura do Goku 0,006%, Calça 0,004% por abate,
  com os bônus de loot. A ~250 abates/h sob a Lua (estimativa), isso dá em média ~50 h, ~67 h e ~100 h por peça, e
  ~137 h para o conjunto (~68 Luas). O Gi de Goku com Kanji não entra.
- **Armadura do Goku fora da task (DECIDIDO 23/12/2026):** saiu da recompensa da task dos Oozarus. A task segue com
  70.150 Z e 123.900 de XP. A armadura vem do Oozaru Dourado BOSS (drop de sempre) e da Lua.
- **Item Lua Cheia:** forjado no Dr. Brief, aba Selos. Custa 100 cristais azuis, 100 esmeralda, 100 vermelhos e
  **20.000 Z** (zeni provisório, mantido em 23/12/2026). É usado pela mochila só na zona segura dos Campos de Lava. Liga a
  Lua por 2 h só para quem usou, ou soma +2 h à Lua ativa, e é gasto. Fica salvo em `p.luaDeSangueAte`. O ícone
  `inventario/novos/lua-cheia.png` é **provisório**; a arte do Pedro vem do ChatGPT.
- **Desempenho do contorno (23/12/2026):** o contorno dos mobs (Lua vermelho, Fenda roxo) usa `ctx.shadowColor`/
  `shadowBlur`, nunca `ctx.filter = 'drop-shadow(...)'`. Com 10 Oozarus da Lua, o filtro levava a GPU 3D de ~14% para
  ~91% (RTX 2060 SUPER, 28 fps); com a sombra fica em ~15% (98 fps). A sombra tem uma cor só: o Guardião perdeu o
  dourado e o Oozaru da Lua que também é da Fenda fica vermelho. Cores e desfoques são provisórios.
- **Timer:** "LUA DE SANGUE h:mm:ss" ao lado da logo. Só aparece com a Lua ativa para o jogador.
- **Contas (nível 480, ~458 abates/h fora da Lua):** 100 azuis em ~55 min, 100 vermelhos em ~5 h, 100 esmeralda em
  ~1 h nos Androides. Uma Lua Cheia custa ~6 h de caça. A XP por hora sob a Lua deve cair para ~75% (dobro de vida,
  1,5× de XP).
- **Pendente:** âncora definitiva; ícone definitivo.
- Testes em `tests/lua-de-sangue.test.mjs`; `armadura-goku` ajustado (sem task); contagens do catálogo em `novos-itens`.

## Saga do Cell repetível e loot do Cell 10 pontos menor — 20/12/2026

Pedido de 20/12/2026: a Saga do Cell só podia ser feita uma vez. Agora repete "como a dos Androides", mas pedindo outro
Bilhete de Ouro e refazendo tudo do começo. Decisões do usuário: recompensas das etapas **só na primeira vez**; Ilha da
Arena **liberada para sempre** depois da primeira vez que o jogador chega nela; loot do Cell **10 pontos menor** em cada
peça, nos dois chefes.

- saga-cell.mjs: ao resgatar a etapa 5, `concluidas++` e `etapa = 0` (volta a pedir o bilhete). `ilhaLiberada` grava
  `s.ilhaLiberada` ao chegar na etapa 3 e a função exportada `ilhaLiberada(p)` olha a etapa ou a marca (portal da Ilha
  em game.mjs e task de hunt usam ela). Com `concluidas > 0`, `listarSagaCell` manda `recompensa: {}` e `repetivel`,
  e a etapa 1 explica a repetição. Save antigo com a saga fechada (etapa 5) vira etapa 0, `concluidas: 1` e Ilha liberada.
- missoes.mjs: sem recompensa, o aviso é "Etapa concluída: …" em vez de "Recompensa recebida: …".
- missoes-hud.mjs: sem recompensa, o botão é "Concluir etapa" ("Concluir" fora de saga) e a etapa feita mostra
  "Concluída" em vez de "Recompensa resgatada" (vale também para a task repetida do C17 Infernal). Conferido no navegador.
- progresso-bestiario.mjs: `abatesDeChefeUnico` soma `concluidas` nos abates dos Cell (Bosstiário).
- catalogo-itens.mjs (provisório, −10 pontos): Semiperfeito Botas 17 → 7%, Calça 22 → 12%; Perfeito Armadura 29 → 19%,
  Botas 26 → 16%, Calça 32 → 22%, Capacete 30 → 20%.
- Contas (simulador, equipado): uma saga ~54 h (Goku), ~57 h (Vegeta), ~59 h (Boo); ~40 h são o bilhete (C20 incomum
  5%/h × 50%). Por saga: Botas 27,3%, Calça 39,6%, Capacete 20%, Armadura 19%. Conjunto completo: média ~8,3 sagas
  (~19 dias a 24 h/dia), mediana 7 (~16 dias), 90% em até 15 (~34 dias). Antes: média ~5,2 sagas (~12 dias).
- Meta de Cell Jr. da etapa 2: 1.000 → 2.000 (pedido de 20/12/2026; provisório). O tempo da saga quase não muda: os
  abates saem juntos e o gargalo segue o Cell Imperfeito (1.200 em ~7,7 h Goku, ~10 h Vegeta, ~10,5 h Boo); 2.000 Cell Jr.
  levam ~5 h, ~5,4 h e ~7,8 h.
- Testes em tests/saga-cell.test.mjs (repetição sem recompensa, save antigo, tabela de loot).

## Cartão da Saga dos Androides: caminho até o Super C17 — 20/12/2026

Pedido de 20/12/2026: o cartão da task só explicava o C17 Infernal. Agora `listarSagaAndroides` manda `caminho`
(saga-androides.mjs, `caminhoSuperC17`) e o painel de Missões (missoes-hud.mjs, `caminho`) mostra o bloco "Como enfrentar
o Super C17": os 4 passos (androides, C17 Infernal com o fragmento, forja no Dr. Brief, Sala Infernal), a barra
"Fragmentos do Inferno X / 5" com o que está na mochila, as Passagens na mochila e uma nota (recompensa só na 1ª vez,
task repetível, Super C17 no sorteio lendário; depois do resgate, quantas vezes venceu o C17 Infernal). Os números
vêm de `PASSAGEM_INFERNAL`. A descrição da task voltou a ser só a base (o texto extra foi para a nota).

## Núcleo da Forja 3% em todos os chefes e fendas no Hunt Analyzer — 20/12/2026

- **Núcleo da Forja**: decisão do usuário, 3% padrão para todos os chefes. O Rei Piccolo BOSS (era 25%) e o Super C17
  (era 25% desde o PR #223) voltaram para `FORJA.chanceNucleoChefe`; `JARRA_SELADA.chanceNucleo` e
  `PASSAGEM_INFERNAL.chanceNucleo` saíram. A Poção de XP +10% (2%) do Super C17 continua.
- **Hunt Analyzer**: conta as Fendas Dimensionais que o personagem entrou na sessão (ver docs/sistemas/FENDA_DIMENSIONAL.md).
  Linha "Fendas" no painel pequeno (index.html, `data-hunt="fendas"`) e "Fendas Dimensionais" no Resumo, com a divisão
  por tipo. Conferido no navegador (4 fendas: 2 normais, 1 influenciada, 1 com Guardião).
- **Correção do Fragmento do Inferno**: o C17 Infernal invocado pelo God Mode (`teste`) não derrubava o fragmento (0%),
  embora derrubasse os outros itens. Agora derruba como o da task (medido: ~50% em 2.000 abates de cada jeito). Nenhum
  dos outros 51 tipos de monstro derruba o fragmento (teste com todo drop forçado).

## Drops do Super C17 e Prey Card fora do Rei Piccolo — 20/12/2026

Revisão pedida depois da saga do Super C17 (a Passagem custa ~7 dias de caça e a luta devolvia pouco). Decisões do
usuário: o **Prey Card sai do Rei Piccolo BOSS** (só recompensa diária e Store); o **Núcleo da Forja** do Super C17
sobe para **25%** (voltou a 3% no mesmo dia, ver acima); entra a **Poção de XP +10% com 2%** no Super C17.
Valem para todo Super C17 (o da passagem e o lendário da hunt) e passam pelos bônus de loot, como os outros drops.

- Config em `PASSAGEM_INFERNAL.chanceNucleo` e `PASSAGEM_INFERNAL.pocaoXp`; a poção entra em `DROPS_EM_QUANTIDADE`
  (catalogo-itens.mjs), que agora acha o nome também em `ITENS_PREMIUM`. `JARRA_SELADA.chancePreyCard` saiu.
- Sem mudança: Luvas do Super C17 5%, Armadura do Androide 17 5,4% e Cristal Vermelho 100%.

## Saga do Super C17: Passagem Infernal e task do C17 Infernal repetível — 20/12/2026

Pedido de 20/12/2026, no estilo da Jarra Selada do Rei Piccolo. Decisões do usuário: o Super C17 fica **nos dois
lugares** (sorteio lendário da hunt e Passagem); a task repete com **recompensa só na 1ª vez**; a passagem é forjada
no **Dr. Brief com zeni**; o Super C17 da passagem tem **a força dele** (a da hunt das Montanhas Nevadas, Nv. 830).

- **Drop**: o C17 Infernal pessoal (também o de teste do God Mode, desde a correção de 20/12/2026) derruba Fragmento do Inferno em **50% exatos**, sem
  bônus de loot (game.mjs, no abate, logo depois do Fragmento de Selo). O Bestiário do C17 Infernal mostra o drop.
- **Forja**: `forjarPassagem` (shared/sistemas/passagem-infernal.mjs), espelho do `selarJarra`: 5 fragmentos +
  10.000 Z (PROVISÓRIO) por passagem, 1 a 10 por vez; rota `aba: 'passagem'` no server.mjs. Na tela do Dr. Brief a
  seção fica embaixo da Jarra Selada, na aba Selos.
- **Sala Infernal**: `SALA_INFERNAL`/`idSalaInfernal` em config.mjs, cópia da Sala do Selo com outro nome e cor.
  `areaDaSalaSelo` vale para as duas salas, então portal, instâncias e zona segura seguem iguais. Em game.mjs a sala
  é genérica: `p.salaSelo.tipo` (`jarra` | `infernal`) escolhe textos e tempos (`SALAS_DE_CHEFE`); o mob tem
  `infernal: true` (o do Rei Piccolo segue com `jarra: true`; `mobDeSalaDeChefe` cobre os dois). Ação nova
  `usarPassagem` ("Usar passagem" no menu da mochila, clique direito), bloqueada na Sala de Treino; salva o
  personagem, como `abrirJarra`.
- **Contagem**: o Super C17 da sala conta em `superVencidos` e na ficha `terra-neve:superC17` (`chaveBestiario`
  manda todo Super C17 para essa ficha).
- **Task repetível** (saga-androides.mjs): campos novos `repetindo` e `infernalVencidos`. Depois do resgate a task
  fica `disponivel` com `recompensa: {}`; aceitar zera as contagens; vencer o C17 Infernal numa repetição soma
  `infernalVencidos`, desfaz o aceite e zera as contagens (nunca fica `concluida`, então não há 2ª recompensa).
  Saves de quem já tinha resgatado (aceita para sempre) voltam com a task disponível, sem C17 Infernal sozinho.
- **Balanceamento aprovado em 20/12/2026** (o usuário achou bons os números; mantidos 50% de fragmento, 5% da
  Armadura do C17 Infernal e 5% das Luvas do Super C17). Referência com `ferramentas/simular_economia_hunts.mjs`
  (Auto Hunt, nível 760, equipamento de referência, caça 24 h por dia): 222 a 294 androides por hora, ou seja,
  17 a 22,5 h por repetição de 5.000. Médias: 1ª Passagem ~7 a 9,4 dias (10 repetições; só 62% a têm na 10ª);
  Armadura do C17 Infernal ~14 a 18,7 dias (20 repetições); Luvas do Super C17 ~94 a 112 dias somando a Passagem
  (1 Super C17 a cada 10 repetições) e o sorteio lendário da hunt (0,3% por hora). Antes só pelo sorteio: ~278 dias.
  Bônus de loot e equipamento melhor encurtam esses tempos.
- **Arte** (30/12/2026: os dois fragmentos ganharam ícone próprio; o texto a seguir é o histórico): ícones PROVISÓRIOS gerados por recolor (fragmento-selo → fragmento-inferno, bilhete-laboratorio →
  passagem-infernal). Falta a arte do Pedro.
- Testes: tests/passagem-infernal.test.mjs; conferido no navegador (forja, menu da mochila, Sala Infernal, portal
  de desistir, volta após vencer e cartão da task repetível).

## Extensor de mochila consumível e aba Consumíveis do Auto Hunt — 20/12/2026

Pedido de 20/12/2026. O **extensor de mochila** (+10% e +20%) deixou de ser equipamento: agora é usado pela mochila
(clique ou atalho), some e dá o bônus de capacidade por **8 horas online** (valores iguais aos de antes). Um extensor
ativo por vez (decisão: igual à poção de XP, o segundo é recusado). Ao expirar, a capacidade que ele dava fica retida
até o jogador liberar peso (`capacidadeRetida`, regra antiga). Estado novo: `bonusPremium.extensor = {id, segundos}`.

- **Conversão de saves**: o extensor equipado vira efeito ativo com o tempo que restava; o formato mais antigo
  (`bonusPremium.capacidade`) vira efeito inteiro. A conversão lê o save original, porque o filtro de encaixes
  descartaria o item. Extensores guardados na mochila seguem como itens (os parcialmente usados voltam inteiros).
- **Aba Consumíveis** no Auto Hunt, ao lado de Combo e Buff: poção de XP e extensor automáticos (o jogador escolhe
  qual; a lista mostra só o que há na mochila) e a comida automática, que saiu de Recuperação. O Auto Hunt renova o
  item escolhido quando o efeito acaba, e só gasta conectado, vivo, dentro de uma hunt, fora do God Mode e com a
  opção marcada (começa desligada). Verificar, descontar 1 e ativar acontecem no mesmo passo do servidor.
- **Comida escolhida**: a janela lista as comidas da mochila e "Automática". A escolhida é comida com 90% de HP ou
  70% de Ki (ou menos), como antes; se acabar, a ordem automática assume e o jogo avisa uma vez (decisão).
- Ações: `toggle` aceita `autoPocaoXp`/`autoExtensor`; `escolherConsumivelAuto` {campo: pocaoXp|extensor|comida,
  item|null}. Persistem no save. Snapshot: `extensorAtivo`, `pocaoXpAtiva` (com `pausada`) e as escolhas.
- Testes: `tests/consumiveis-auto-hunt.test.mjs` (uso único, um por vez, nenhum gasto fora das condições, manual +
  automático no mesmo instante, validação, save, comida) e `tests/bonus-premium.test.mjs` (conversão de saves).

## Floresta do Sudeste: Tao Pai Pai, Tenshinhan, Chaos e três chefes — 04/12/2026

Decisão do Pedro. A Floresta do Sudeste (Terra) passa a ter só **Tao Pai Pai, Chaos e Tenshinhan** (5 / 4 / 3, nessa
ordem de força: Chaos < Tao < Tenshinhan); o Zarbon sai. Tabela própria `terra-floresta` em `enemies.mjs` (antes a
Floresta lia a dos Cânions). Três chefes, regras em `public/shared/sistemas/chefes-floresta.mjs`:

- **Tao Pai Pai Cyborg BOSS** (pessoal): aparece a cada **300 Tao Pai Pai** derrotados na Floresta. A task da hunt
  passou a ser "300 Tao Pai Pai" (recompensa igual: Botas do Batedor), então a primeira vez coincide com a task.
- **Tenshinhan BOSS** (raro do mundo): ponto sorteado da Floresta, respawn de chefe raro (45–90 min). **Tempo
  PROVISÓRIO**, o Pedro vai definir no balanceamento. A vitória conta para quem recebe o crédito do abate.
- **Mestre Tsuru BOSS** (pessoal): só aparece para quem venceu o Cyborg **e** o Tenshinhan. Vencido, as duas
  vitórias zeram; para ele voltar, vença os dois de novo (a ideia é segurar o jogador na hunt).
- Os três estão no God Mode (invocar chefe). Números, drops (Cristal Vermelho 60% e Minério) e alturas: PROVISÓRIOS.
- **Arte**: todas com folhas do Pedro. Tenshinhan e Chaos: 4 folhas, recorte padrão. Chefes: 5 folhas (a 5ª é o
  especial). Tenshinhan BOSS e Mestre Tsuru no recorte padrão; **Tao Pai Pai Cyborg no `conectado`** (a túnica rosa some no
  padrão), com tolerância **220** (o fundo escurecido sob os pés ficava) e **160 no Super Dodonpa** (com 220 o brilho rosa
  do raio, da mesma cor do fundo, sumia). Próximos efeitos rosa: pedir ao ChatGPT fundo verde (`chroma_verde.py`).
- **Especiais** (`ESPECIAIS_FLORESTA`, mesmo sistema do C17 Infernal): Super Dodonpa (Cyborg, rosa), Kikoho (Tenshinhan
  BOSS, amarelo maior) e Dodonpa (Tsuru, amarelo fino e rápido); aviso com a pose da folha 5 e projétil que persegue o
  alvo. Números PROVISÓRIOS.

## Vegetto com arte própria — 03/12/2026

- Pedro mandou 5 folhas do Vegetto (zip no Discord; originais em `~/idle-dbz/referencias/vegetto/`): parado, caminhada
  revisada, soco, rajada de palma e Big Bang Kamehameha. Recorte limpo (0 px magenta), corpo 266–280 px.
- **Cabelo preto bem escuro (decisão do Pedro):** veio vinho; escurecido por `ferramentas/escurecer_cabelo.py` (só a
  mancha do cabelo; `--energia` no Big Bang protege o estouro vermelho). Cópias em `referencias/vegetto/cabelo-preto/`.
- Ramo `feature/vegetto-aparencia` (empilhado sobre o Purificador): forma `vegito` usa parado, andar, soco e rajada
  próprios (`FOLHAS_GOKU_VEGETTO`); **Kamehameha e Genki Dama** chegaram no mesmo dia (zip do Pedro, já com cabelo
  preto) e também são próprias — as seis poses do Vegetto são dele.
- **Big Bang Kamehameha** (ramo `feature/big-bang-kamehameha`, empilhado sobre o Vegetto): exclusivo da forma Vegetto;
  ×45 do ataque, 75 Ki, 18 s, alcance 10 tiles — PROVISÓRIO, escolhido pelo Pedro. Id `bigBangKame` (não confundir com
  o `bigBangAttack` do Vegeta). Mesmo fluxo do Purificador: carga 0,9 s nas colunas 0–2 da folha do Vegetto (braços
  abertos, uma esfera em cada mão, juntas no peito), disparo na coluna 3, esfera persegue e acerta, impacto de 8
  quadros (0,64 s) com o **anel nos pés do mob e a explosão no meio do corpo**, escala pela altura dele.
  Efeitos do ChatGPT em fundo VERDE (o efeito tem preto); `ferramentas/chroma_verde.py` tira o verde e o contorno
  amarelado da borda. Originais em `~/idle-dbz/referencias/vegetto/bigbang-efeitos/`.

## Cratera de Nail — quarta hunt de Namekusei (09/11/2026)

- **DECIDIDO:** quarta hunt na ilha norte, ID `norte`, nome Cratera de Nail,
  faixa 30–40 provisória. Oito Nails e oito Piccolos Daimaoh terrestres, ataque
  curto e rajada TARGET; Neva raro com magia da mão de perto e rajada de longe.
- **ÁREA:** caixa em px do solo `(2058,72,1322,568)`, cortes 3380/640 preservam
  Planalto/Planícies. Chegada `(2600,570)`, entrada da Vila `(600,1050)`, saída
  a −60/−60 unidades dentro da safe zone. Sem travessia a pé. Solo/máscara intactos.
- **ARTE:** nove folhas 5×4 originais do Pedro; modo conectado com tolerâncias
  210/150 para fundo/buracos, sem recolorir. Os três têm altura 87,5 (1,25× Goku,
  Pedro 10/11/2026); corpos 20/22/25, passo próprio (Nail 148, Piccolo 100, Neva 67); chefes com "BOSS" no nome
  e folha PARADO; andar do Nail e do Neva refeito (detalhes em NAMEK_4A_HUNT.md). Escala única entre poses, espelho por SHEET_VIEWS.
- **PROVISÓRIO:** Nail HP2200/ATK64/DEF24/XP260; Piccolo HP4900/ATK120/DEF40/XP1100;
  Neva HP40000/ATK200/DEF65/XP35000. Aggro comuns 250, perseguição 650; Neva 570/560.
  Neva no círculo `(2730,400,r100)` px, respawn 45–90 min, teste em 10 s.
- **MEDIDO:** duelos base/sem consumíveis: Nail no 30 cai em 13,7 s; Piccolo vence
  jogador 30 e 35, cai no 40 em 31,7 s; Neva conserva 89% HP contra jogador 40.
  Auto Hunt cinco minutos/início 30/kit padrão: norte 17 abates e 8 mortes (10/11, corpos menores; antes 15 e 11);
  Vegeta Planícies Vermelhas 16 e 5. Cenários determinísticos, semente 12345,
  sem God Mode ou equipamento; metodologia completa e tabela em NAMEK_4A_HUNT.md.
- **VERIFICADO:** após atualizar com a main, 495 testes e sintaxe de 202 módulos aprovados. Chrome com prints de portal/transição,
  safe zone, mapa/minimapa, Bestiário (24 fichas), nascimento de Neva, nove
  animações nas oito direções e combate sem os gigantes ocuparem o centro do Goku.
- **ENTREGA LOCAL:** ramo `feature/namek-4a-hunt` baseado em `71104d0`, worktree
  separado, prévia `http://localhost:3003`, galeria `/namek-norte.html`, teste nível35.
  Save principal preservado. Commit e push autorizados pelo Pedro em 09/11/2026; sem PR/merge.
  Branch atualizada com origin/main, que já contém o Kaioken (PR #75).
- **PENDENTE — CAMINHADA:** as três imagens substitutas enviadas na conversa ainda
  aguardam PNGs locais para recorte. Mantidas as folhas anteriores, incluindo o erro
  de direção na quarta linha do Neva e os ciclos que precisam de revisão.


## Kaioken e nova regra das transformações — 09/11/2026

**Esta decisão substitui custo, recarga e duração de transformação descritos nas
seções históricas abaixo.** Ramo `feature/goku-kaioken`, base `71104d0` com PR #74.
Documento detalhado: `docs/tecnicas/GOKU_KAIOKEN.md`.

- **DECIDIDO PELO PEDRO:** todas as transformações são grátis, sem recarga e sem
  duração fixa. Uma forma por vez; repetir a técnica volta à base, outra forma
  substitui a atual. Drenam Ki; zerar avisa “Ki esgotado. Forma base.”. Morte,
  viagem e desconexão limpam a forma. Sem recuperação natural de Ki transformado
  e sem persistência da forma no save.
- **PROVISÓRIO:** `CONFIG.transformacao.drenoKi = 3.5` comum a todas as formas;
  desbloqueios mantidos em 2/5. Automação atual não ativa formas, como antes;
  chamadas automáticas só podem entrar na base acima de 50% Ki, nunca desligam
  nem substituem forma ativa. God Mode preserva Ki cheio.
- **IMPLEMENTADO:** `p.forma` único com alias `transformed` para SSJ; snapshots
  incluem a forma para todos no mesmo lugar. Kaioken ×1,4 em soco, rajada,
  Kamehameha e Genki, sem acumular com SSJ. SSJ conserva seus multiplicadores.
  HUD com ATIVO visível, botão clicável para desligar e detalhes novos.
- **ARTE DO PEDRO:** seis PNGs 1024×1536 do ZIP Kaioken, recortados em
  `conectado verde` e gerados pelas ferramentas existentes. Atlas/JSON em
  `assets/goku/kaioken/`, seis módulos e `FOLHAS_GOKU_KAIOKEN`; prioridades iguais
  às da base, escala comum `70/253`, oito direções por `SHEET_VIEWS`.
  Zero pixels opacos com verde predominante nos seis atlas. Sem aura nova;
  círculo vermelho removido na revisão do Pedro, inclusive nos observadores.
  SSJ mantém arte antiga.
- **VERIFICADO:** sintaxe e 466 testes passaram. Chrome com prints das seis ações
  nas oito direções, trocas base/Kaioken/SSJ, combate na hunt, esgotamento com
  aviso e conta observadora recebendo/desenhando Kaioken. Prévia em worktree,
  sem copiar o save original. Resultado final detalhado no documento Kaioken.
- **ENTREGA LOCAL:** prévia `http://localhost:3002`, galeria `/kaioken.html`;
  conta de teste no nível 60. Pedro revisou a prévia e autorizou commit e push
  em 09/11/2026, incluindo a remoção do círculo vermelho. PR e merge aguardam pedido.

Data: 27/10/2026. Base executável: **0.4.0**. Documento preparado a partir desta conversa, do conceito registrado e da leitura do código incluído no ZIP. Não representa alterações feitas em computadores aos quais não temos acesso.

## Auto Hunt: controle principal da automação — 07/11/2026

- **DECIDIDO:** com Auto Hunt OFF, ataque, técnicas, cura, poção de Ki, semente e comida automáticos ficam pausados, mesmo com suas opções marcadas.
- Preferências e porcentagens são mantidas. Uso manual continua disponível; efeitos já aplicados e projéteis já lançados terminam normalmente.
- Carga de Kamehameha iniciada automaticamente é cancelada ao desligar; carga manual é preservada. Movimento manual e clique em destino, que já desligavam a caça, também pausam as automações.

## Colisão dos inimigos — 07/11/2026

- **DECIDIDO:** Pedro pediu corpos próprios para os inimigos, sem atravessar estruturas nem empilhar mobs.
- **DECIDIDO:** o jogador atravessa os corpos dos mobs para evitar traps; apenas mobs bloqueiam outros mobs. Teste específico cobre sair de um cerco e ocupar o mesmo ponto de um gigante sem ser empurrado.
- **IMPLEMENTADO:** servidor bloqueia movimento contra outros mobs vivos do mesmo planeta/área e valida terreno/estruturas em passos de até 4 unidades. Separação iterativa corrige corpos sobrepostos, respeitando o terreno.
- **PROVISÓRIO:** raio no chão de 22 unidades + `corpo` do mob; até 32 rodadas de separação por tick. A arte pode cobrir outro sprite pela perspectiva; a colisão representa a base no chão.
- **VERIFICADO:** 163 testes passaram, incluindo quatro novos testes de colisão; `npm run check` passou. Conferência visual pendente: navegador de teste indisponível nesta sessão.

## Barreira de Ki — VFX em revisão (07/11/2026)

Implementação local em `feature/barreira-ki-vfx`: arte fornecida em grade 4×4;
frames 0–3 uma vez, 4–9 em ciclo durante a proteção, 10–15 uma vez após o fim.
120 ms/frame, mesma arte em todos os níveis, posição ligada aos pés do personagem.
Preservados custo (30 Ki), proteção (2,5 s), recarga (8 s) e multiplicador de dano (0,28).
169 testes e sintaxe passaram. Conferência visual pendente por bloqueio do controle
do navegador. Prévia sem save em `/barreira-ki.html`; detalhes em `docs/tecnicas/BARREIRA_KI.md`.
Usuário revisou e aprovou o resultado, autorizando o commit em 07/11/2026.
Push e merge aguardam autorização.

## Nuvens nos teleports — 07/11/2026

Pedido do usuário: substituir todos os círculos de TP pela Nuvem Voadora fornecida
em `nuvem_voadora_16_frames.zip`. Implementado em `art/terrain.mjs` e `art/assets.mjs`:
PNG RGBA original em `assets/teleports/nuvem.png`, grade 4×4, células 443×221,
16 frames em loop a 100 ms/frame. Largura provisória de 2,8 vezes o raio do TP,
proporção preservada, sombra no chão e texto do destino mantido.
Destinos e raio de interação não mudaram. A nuvem vale para Terra, vilas e hunts.
Pedido adicional: saídas das oito hunts movidas para dentro da safe zone,
no canto superior esquerdo, 60 unidades à esquerda e 60 acima da chegada.
Isso deixa o spawn a cerca de 85 unidades, fora do gatilho de 55 que abre o menu,
evitando reabertura automática após viajar. Os TPs da Terra e das vilas mantêm
suas posições. Teste cobre o centro do TP dentro do quadrado, spawn fora do gatilho, chão caminhável
e viagem a partir da chegada protegida em todas as hunts.
Transição atualizada com os 16 quadros de 414×231 extraídos de
`Animação da Nuvem Nimbus e Logo Dragon Ball.gif`; os arquivos anteriores foram removidos.
Ajustado para teste a 1,5 s no total, 93,75 ms/frame, sem loop.
Envia a viagem no frame 9 (0,84375 s), segura no 12 até
confirmar destino/solo e revela o mapa com saída suave. Preserva o servidor e as
regras atuais. Detalhes e tratamento de erros em `docs/mundo/TELEPORTES.md`.
175 testes e verificação de sintaxe passaram. Revisão visual no navegador pendente;
Servidor reiniciado para teste do usuário. Commit autorizado em 07/11/2026;
push e merge aguardam autorização.

## Cura de Vida universal — implementação local (07/11/2026)

Branch `feature/cura-de-vida`, baseada na `origin/main` com os TPs mergeados.
Pedido esclarecido: cura **HP** usando Ki; evolução nos níveis 1/20/50/100/150+,
respectivamente 2%/2,5%/3%/3,5%/4% do HP máximo por 10/12/14/16/18 Ki.
Recarga universal de 0,7 s, limitada ao HP máximo. Uso manual e automático passam
pelo mesmo fluxo autoritativo; preferência e recarga persistidas no save.
Autocura habilitada por padrão durante caça ou técnicas automáticas, abaixo de
70% HP; jogador pode desligar e configurar o limite (1–100%).
HUD com ícone fornecido, custo e recarga. Cura na tecla 1; habilidades anteriores
passam para 2–6; semente 7/R e poção de Ki 8/Q; transformação 5/T.
Sem alterar as regras das outras habilidades ou elevar o limite atual de nível 100.
Detalhes e cobertura dos testes em `docs/tecnicas/CURA_DE_VIDA.md`.
Animação simplificada do pacote `cura_de_ki_simplificada.zip` integrada:
24 frames 256×256 em grade 8×3, 40 FPS, 0,6 s sem loop, escala 0,34 e alfa 0,55.
Segue os pés e sobrepõe o corpo como uma aura, com timestamp autoritativo por
ativação para não duplicar. Marcas numéricas dos cantos removidas na cópia de render.
190 testes passaram; `npm run check` passou.
Captura automatizada pendente por indisponibilidade do host do navegador.
Usuário testou e aprovou o resultado, autorizando o commit em 07/11/2026.
Push e merge aguardam autorização.

## HUD Auto Hunt — implementação local (07/11/2026)

Branch `feature/hud-auto-hunt`, criada de `origin/main` após merge da cura.
Um botão Auto Hunt no canto inferior direito abre painel não modal com caça,
ataque, técnicas, cura, poção de Ki, semente/potência e comida automáticos.
Limites de recuperação configuráveis no servidor (inteiros 1–100%): cura 70% HP,
poção 25% Ki e semente 30% HP por padrão. Compara estritamente abaixo do limite.
Preferências de recuperação, limites e potência persistem; caça não reativa ao
reconectar. Custos, estoques e recargas anteriores preservados.
197 testes e `npm run check` passaram. Detalhes em `docs/sistemas/AUTO_HUNT.md`. Captura visual pendente por indisponibilidade
do navegador. Painel compacto com rolagem e arrasto pelo cabeçalho; posição final
persistida no navegador. Usuário revisou e aprovou, autorizando o commit em 07/11/2026.
Push e merge aguardam autorização.

## Minimapa interativo — implementação local (07/11/2026)

Branch `feature/ajustes-minimapa`. Clique envia destino ao movimento existente do
servidor; −/+ ajustam o tamanho da HUD entre 1× e 2×, crescendo para baixo/esquerda.
Zoom do minimapa via scroll é independente da câmera (100–400%, sem faixas inertes).
Arrasto pelo botão esquerdo explora a visão; clique simples move o personagem.
Botão ◎ restaura o acompanhamento do personagem.
Informação de zoom do jogador acompanha a altura real da HUD do mapa. Clique usa
o recorte exibido, respeita o lugar atual e ignora transição ou imagem de outro lugar.
Cliques inacessíveis agora têm destino e rota corrigidos no servidor para a margem
alcançável; a ordem termina ao chegar, sem insistir na água ou em estruturas.
209 testes e `npm run check` passaram. Detalhes em `docs/sistemas/MINIMAPA.md`.
Conferência visual automatizada pendente: host do navegador indisponível.
Commit autorizado em 07/11/2026; push e merge aguardam autorização.

## Genki-Dama Ultimate — implementação local (07/11/2026)

Branch `feature/genki-dama-vfx`. Três folhas do pacote final: canalização de 16
frames em 1,92 s, voo em loop de 16 frames até impacto, explosão de 16 frames em
1,76 s. Render independente do personagem, rotação com célula inteira e ancoragem
da esfera. Custo 60 Ki, cooldown 45 s, dano ×10/×14 e área secundária de 45% no
raio 72 preservados. Removida expiração de voo por 2,35 s para permitir distância
longa; alvo acompanha posição atual no mesmo lugar. Cancelamentos impedem efeitos
órfãos, dano em safe zone ou entre lugares. Detalhes em `docs/tecnicas/GENKI_DAMA.md`.
Suíte de 217 testes e sintaxe passaram. Captura visual
pendente por indisponibilidade do navegador. Canalização atualizada com o GIF
`Carga de Energia Azul Suprema.gif`, energia em V ancorada na cabeça; voo e
explosão preservados. Commit autorizado em 07/11/2026; push e merge aguardam autorização.

## Como interpretar este documento

- **DECIDIDO:** pedido explícito do usuário; preservar até nova orientação.
- **IMPLEMENTADO / PROVISÓRIO:** comportamento e números reais do código 0.4; não significa aprovação definitiva de balanceamento.
- **IDEIA / NÃO DEFINIDO:** proposta ou questão sem decisão; não tratar como requisito aprovado.
- Quando houver divergência histórica, requisitos mais recentes do usuário prevalecem. Para saber o que o programa realmente executa, conferir `public/shared/` (regras), `server.mjs`, `public/render/camera.mjs` e `public/art/`.

## 1. Visão do jogo

RPG idle de Dragon Ball, 2D visto de cima, com mundo explorável e regiões de dificuldades diferentes.
O jogador fortalece seu personagem, libera poderes por nível e derrota monstros e jogadores mais fortes.
Pode controlar movimento e técnicas manualmente ou acompanhar uma caça automática com o jogo aberto.

**DECIDIDO:** navegador; teclado ou toque; jogadores visíveis no mesmo mapa; PvP somente em regiões específicas. Começar pelo Goku. Referência estética: RPG clássico em pixel art, com cenário detalhado e interface compacta, inspirado na referência de idle de Naruto enviada pelo usuário, adaptado a Dragon Ball.

**Público:** faixa etária, persona, alcance geográfico e público comercial **não definidos**. Interesse em jogadores/fãs do tema é contexto, não pesquisa de público.

**Uso/publicação:** execução atual local para desenvolvimento e testes. Publicação, monetização, domínio, hospedagem, escala e autorização de uso comercial da propriedade intelectual **não definidos**. Não publicar automaticamente. A escolha de Dragon Ball não equivale a uma autorização de licenciamento comercial.

## 2. Stack técnica

| Item | Estado real |
| --- | --- |
| Linguagem | JavaScript ESM (`.mjs`), HTML e CSS; sem TypeScript |
| Cliente | Canvas 2D nativo; módulos ES no navegador; DOM para interface |
| Servidor | Node.js, HTTP nativo; SSE para transmitir snapshots; POST para intenções |
| Framework/engine externo | Nenhum |
| Bibliotecas/dependências | Nenhuma dependência npm; sem CDN e sem `node_modules` |
| Versão do projeto | `package.json`: `0.4.0`, `private: true`, `type: module` |
| Node mínimo declarado | `>=22` |
| Node efetivamente verificado | `v24.22.1`; usuário verificou npm `11.19.1` no Windows; testes desta entrega também executados em Node `v24.22.1` |
| Banco | Arquivo JSON local; não há banco externo |
| Build/bundler | Não existe etapa de build nem script `build` |

No Mac, já com Node instalado, executar dentro da pasta extraída:

```bash
cd dragon-ball-idle
node --version
npm --version
npm run check
npm test
npm start
```

Abrir `http://localhost:3000`. Prévia de animações: `http://localhost:3000/animacoes.html`. Encerrar com `Ctrl+C`.

**Instalação de dependências:** nenhuma. Não é necessário `npm install`, `npm ci` ou baixar pacotes. Não existe lockfile necessário nesta base. A instalação do próprio Node é pré-requisito externo, não um arquivo contido no projeto.

Alternativas existentes:

```bash
# Mac: alternativa ao npm start; pode exigir permissão de execução local.
chmod +x INICIAR_MAC.command
./INICIAR_MAC.command
# Outro host/porta, quando desejar testar na rede local:
npm start -- --host 0.0.0.0 --port 3000
# scripts.dev também aceita conexões da rede local:
npm run dev
```

Windows: `INICIAR_WINDOWS.bat`. Porta também pode vir de `PORT`; padrão 3000. Host padrão `127.0.0.1`. `npm run build` NÃO existe; o servidor serve os arquivos de `public/` diretamente. Gerar ZIP é empacotamento de fontes, não compilação.

Simulação: `setInterval(...,50)` com `game.tick(0.05)` = 20 passos/s nominais; transmissão a cada dois passos = 10 snapshots/s nominais. Sem medição de escala em produção. O cliente recebe o mundo completo; não há divisão por salas/shards.

API: `GET /api/health`; `POST /api/join`; `GET /api/events?session=...`; `POST /api/input`, `/api/action`, `/api/save` com Bearer token. Token aleatório de 20 bytes em hexadecimal (40 caracteres); é identificação do protótipo, não conta de produção. Corpo máximo 8192 caracteres; limite de 65 POSTs autenticados por segundo por token. Não expor tokens nem o save em Git.

## 3. Estrutura de pastas

| Caminho | Função |
| --- | --- |
| `package.json` | Versão, Node mínimo e comandos de execução/verificação |
| `server.mjs` | HTTP, arquivos estáticos, sessões, SSE, simulação e persistência |
| `AGENTS.md` | Invariantes e instruções para agentes de programação |
| `CLAUDE.md` | Entrada das instruções do Claude; aponta para esta passagem e demais documentos |
| `LEIA_PRIMEIRO.md` | Execução, atualização, controles e limites do protótipo |
| `INICIAR_WINDOWS.bat` / `INICIAR_MAC.command` | Inicializadores locais |
| `.gitignore` | Ignora `data/`, `node_modules/` e logs |
| `public/index.html` | Canvas, HUD (desde 30/10: topo com menus, cartão, alvo, minimapa, técnicas, automação) e diálogos |
| `public/style.css` | Interface; a HUD escala com a janela (`--e`) e tem faixas de largura (1400px e 1100px) |
| `public/client/game.mjs` | Entrada por teclado/toque/clique, rede, interface e renderização/interpolação |
| `public/shared/` | Regras autoritativas divididas: config, math, characters, enemies, game (classe Game) e index |
| `public/art/` | Carregamento dos PNGs, recortes, direções, cenário e desenho das entidades (por assunto) |
| `public/art/sprite-data.mjs` | Manifesto exato de recortes e âncoras dos sprites |
| `public/render/camera.mjs` | Zoom, câmera, coordenadas do clique, oito direções e seleção dos quadros |
| `public/animacoes.html` | Inspeção independente de caminhada/ataque/repouso, 16 quadros e oito direções |
| `public/assets/` | Todos os PNGs usados no jogo; pode conter folhas antigas não referenciadas |
| `tests/game.test.mjs` | Regras, diagonais, golpes e duas sessões HTTP reais |
| `tests/view.test.mjs` | Câmera, zoom, direção, passada e sincronização visual |
| `tests/sprites.test.mjs` | Manifestos, 16 recortes distintos e limites dos PNGs |
| `docs/processo/CONCEITO.md` | Histórico das decisões e propostas; ler se houver dúvida de origem |
| `docs/processo/VALIDACAO.md` | Testes e verificações históricas realizadas |
| `docs/arte/ARTES_V0_4.md` | Organização, origem e limites das artes |
| `docs/processo/PASSAGEM_CLAUDE.md` | Cópia deste documento dentro do projeto |
| `MANIFEST_SHA256.txt` | Relação dos arquivos entregues e hashes; exclui o próprio manifesto |
| `data/save.json` | Criado ao rodar; estado local, propositalmente fora do ZIP |

Não há configuração externa de engine, arquivo `.env`, segredo de API, servidor de banco ou asset remoto necessário para executar esta base.

### Pacote idle-dbz-assets e arquivos de outros computadores

O pacote **`idle-dbz-assets_v1.zip` existe nos arquivos disponíveis do usuário, mas NÃO está integrado ao código 0.4**. Não há importação dele no renderizador desta base e não se deve afirmar que seus tiles já aparecem no mapa. Sua integração e auditoria de conteúdo permanecem pendentes. Por ser condicional à integração no pedido, não foi anexado silenciosamente como dependência ativa do jogo.

Arquivo disponível separadamente: [idle-dbz-assets_v1.zip](https://chatgpt.com/library?file_id=libfile_68c1ae8ace6881918a188c5f73f25e65&account_id=personal). Seu conteúdo binário não foi auditado nesta passagem; não assumir tamanho de grade ou qualidade seamless a partir do nome. Existem pedidos em outra conversa para folhas de tiles/vegetação, mas não são especificação já implementada neste código.

**Fora desta entrega por serem locais do usuário:** `data/save.json` com o progresso real e os tokens `dbi-session`/`dbi-last-session` do navegador. Não temos o save real do computador do usuário. Quaisquer alterações feitas apenas no Mac/PC ou pelo Claude e não enviadas aqui também não estão disponíveis; nomes desses arquivos **não definidos/desconhecidos**. Não há outro arquivo conhecido indispensável para rodar que esteja faltando.

## 4. Histórico de versões

| Versão | Implementação registrada |
| --- | --- |
| 0.1 | Primeiro executável: servidor compartilhado, Goku, mapa, combate manual/automático, caça, XP/nível, consumíveis, mochila, loja NPC, loot, PvP delimitado e save. Dez testes. |
| 0.2 | Primeira revisão de pixel art: Goku, árvores, pedras, terreno, Saibaman, alienígena e vendedor; minimapa; painel recolhível. Dez testes. Poses ainda limitadas. |
| 0.3 | Ciclos de dois quadros para caminhada/ataque, forma SSJ, estradas/junções suavizadas, pedras assentadas, barra compacta com atalhos maiores, zoom pela roda e botões. Treze testes. |
| 0.4 | Dezesseis quadros de caminhada e ataque para todos os mobs atuais e Goku/SSJ; diagonais específicas, passada por distância, orientação de mobs e recuperação após impacto; prévia `animacoes.html`. Dezenove testes. |
| Reenvio 0.4 | ZIP anterior estava incompleto; foi refeito e sua extração verificada. Não foi uma versão de gameplay nova. |
| Esta passagem | Documentação, manifesto e pacote completo de colaboração sobre a 0.4.0; não incrementa versão de gameplay. |

Não há versão posterior conhecida desta implementação. Trabalho externo não sincronizado não pode ser declarado mais novo sem inspecionar os arquivos.

## 5. Loop principal

**DECIDIDO:** fortalecer personagem → desbloquear poderes por nível → vencer inimigos mais fortes → acessar desafios e PvP mais fortes. Manual e automático devem coexistir; desafios difíceis devem recompensar habilidade de movimento e uso de técnicas.

**Primeiro minuto, comportamento disponível:** entrar com nome, aparecer na vila em `(430,440)`, conferir HP/Ki/consumíveis, mover por WASD/setas/clique/toque, ir aos Campos ou ativar caça por região. Caça liga ataque e técnicas automáticas. Comida automática consome uma unidade quando a caça está ativa e o efeito anterior acabou, se houver estoque.

**Primeira hora:** não há roteiro/metas de nível validados. É possível repetir caça, subir de nível, coletar materiais, usar técnicas liberadas, visitar mercado, explorar cratera, tentar chefe e área PvP. Não prometer determinado nível em uma hora.

**Primeiro dia:** conteúdo/endgame, ritmo, metas, sessões diárias, eventos, recompensas de login e retenção diária **não definidos**.

**Offline:** não há ganho offline implementado. Ao perder a última conexão (WebSocket ou SSE), a entrada de movimento é zerada na hora, mas o personagem continua no mundo, com a caça automática ligada, por `TOLERANCIA_RECONEXAO_MS` (`server.mjs`; **3 minutos, valor provisório**, pedido de 20/12/2026). Se o cliente reconectar nesse prazo, nada muda; se não, a sessão congela: a caça é desligada e `connected=false` impede atualização do jogador. Sair, voltar à seleção, trocar de personagem e entrar em outro lugar congelam na hora, sem tolerância. Antes a queda congelava imediatamente e a reconexão automática do cliente (1,2 s depois) era recusada. No save os timers são timestamps absolutos: comida e recargas podem ter expirado ao voltar. Portanto não há simulação de caça offline nem crédito retroativo de XP, mas duração de buff não é uma reserva de 300 segundos de tempo conectado. Comportamento definitivo desses timers offline **não definido**.

## 6. Sistemas

### 6.1 Personagens, atributos e progressão

**DECIDIDO:** personagens marcantes de Dragon Ball como escolhas de classe/personagem; foram citados Goku, Vegeta, Freeza, Majin Boo, Cell, Bills e Gohan. Começar pelo Goku. Demais classes devem ser construídas gradualmente. Técnicas e transformações liberam por nível. Atributos aumentam automaticamente conforme classe, sem distribuição manual.

**IMPLEMENTADO:** só Goku é jogável; não há seletor funcional de todas as classes nem curvas diferentes por classe. Para nível `L`, definir `n=max(0,L-1)`:

```js
HPmax = 120 + 22*n
KImax = 80 + 10*n
ATK = 12 + 2.8*n
DEF = 2 + 0.65*n
CURA = 1 + 0.08*n
CAPACIDADE_KG = 20 + 1.3*n
CHANCE_LOOT = min(0.8, 0.35 + 0.008*n)
VELOCIDADE = 175 + min(60, 2*n)
XP_PARA_PROXIMO_NIVEL(L) = Math.round(30 * Math.pow(L, 1.35))
```

O XP é subtraído a cada nível dentro de um `while`; nível máximo atual 100. Ao subir, HP e Ki recebem o aumento de seus máximos, limitados ao máximo novo; não há restauração total garantida. Na carga: nível limitado a 1..100, XP a 0..XPnecessário−1, estoque por item 0..99999, Zeni 0..9999999. O comportamento do XP acumulado no nível 100 merece revisão; não há progressão final definida.

### 6.2 Transformação e técnicas

**IMPLEMENTADO / PROVISÓRIO:** Super Saiyajin no nível 5; alternância manual por T; para ativar exige pelo menos 10 Ki, mas não desconta 10 Ki de entrada. Consome `3.5*dt` Ki por passo de simulação e termina em Ki zero. Não existe multiplicador global de todos os atributos: os multiplicadores estão nos ataques da tabela abaixo. Não há Kaioken/Genkidama implementados.

| Ação | Nível | Custo Ki | Intervalo | Dano bruto base / SSJ | Geometria/tempo |
| --- | --- | --- | --- | --- | --- |
| Combo básico | 1 | 0 | 0.45 s | ATK / 1.5×ATK | Um alvo até 70 unidades; dano imediato no servidor |
| Rajada de Ki | 2 | 7 | 0.7 s | 1.4×ATK / 2.1×ATK | Velocidade 470, vida 0.95 s; colisão por distância ao segmento <19 |
| Kamehameha | 3 | 25 | 5 s | 4.2×ATK / 6×ATK | Carrega 0,65 s; alcance por estágio: 128/192/256/320/384 unidades; largura acompanha o sprite; um dano por alvo/disparo |
| Imagem Residual | 2 | 0 | 4 s | Sem dano | Velocidade 620 por 0.18 s; imunidade a dano enquanto `time<dashUntil`; interrompe carga |

Durante carga, movimento manual usa `0.35*VELOCIDADE`. A carga não impõe esse fator no ramo de condução automática: é comportamento do código, não promessa de regra final. Dash usa direção da entrada se seu módulo >0.1; senão usa mira/direção disponível. Não há treino de técnica por repetição, upgrades compráveis de técnicas ou árvore de talentos.

#### Começar só com o soco; Rajada de Ki no nível 30 — 01/12/2026

- Ramo `feature/rajada-ki-nivel-30`, a partir da main #155.
- **DECIDIDO (Pedro):** todas as vocações começam só com o **soco** como ataque; a **Rajada de Ki libera no nível 30**
  para Goku, Vegeta e Majin Boo (`CONFIG.skills.ki = 30`). **Valor a rever no balanceamento futuro.** A Cura de Vida
  continua no nível 1 e a Imagem Residual do Goku no 20 (só a rajada muda).
- **DECIDIDO (Pedro):** personagens abaixo do nível 30 que já usavam a rajada (Vegeta e Boo de 1 a 29, Goku de 20 a 29)
  **perdem a rajada até chegar ao 30**. O save não guarda técnica aprendida, só o nível: não há migração.
- **IMPLEMENTADO:** antes a trava só valia para o Goku (nível 20); Vegeta e Boo tinham a rajada no nível 1. A trava é
  no servidor (`executarTecnica`, skill `ki`): o Auto Hunt (#84) dispara a rajada por `cast(…, true)` e esbarra nela, e
  o pedido manual recebe "Rajada de Ki libera no nível 30.". A rajada da vocação nova (#82) usa o mesmo caminho. O
  aviso de subir de nível já anuncia "Rajada de Ki" no 30 para as três vocações.
- **DECIDIDO (Pedro), reverte o #122:** o #122 (Final Flash, 22/11) tinha tirado a rajada do catálogo e da barra (ficou
  só no Ataque automático). A rajada **volta à aba Técnicas das três vocações e à action bar**, e o Ataque automático
  continua usando a rajada como antes.
- **IMPLEMENTADO:** ícone `public/assets/skills/rajada-ki/icone.png` com a **arte do Pedro** (efeito de ki em fundo
  magenta, `~/idle-dbz/referencias/icones/rajada-ki-original.png`): magenta removido com borda suave e desmistura, cores
  preservadas, dentro da **moldura dourada da Cura** sobre fundo azul-escuro em degradê (opção B escolhida pelo Pedro;
  a A era só o efeito sem moldura). `TECNICA_RAJADA_KI` no catálogo (`RAJADA_KI_NA_BARRA = true`), na aba Técnicas de
  Goku, Vegeta e Boo; disponibilidade confere nível, Ki (7) e recarga (`shotRemaining`); detalhe da técnica em
  `detalhes-habilidades.mjs`; a barra salva do Vegeta passou a aceitar `skill:ki` (`characters.mjs`). O prompt de ícone
  em `prompts-chatgpt.md` fica como modelo; o Pedro já tinha a arte.
- Testes: `skills-desbloqueio` (29 recusa, 30 libera, nas três vocações; Auto Hunt não usa antes do 30); o teste do
  #122 "Rajada de Ki sai do catálogo e da barra" virou "volta ao catálogo e à barra das três vocações"; ajustados
  `kamehameha`, `vegeta-transformacoes-hud` e a lista de técnicas do Boo em `majin-boo`.
- **VERIFICADO:** `npm run check` passou; `npm test` 1052 testes, 35 falhas, todas da main #155 (o "catálogo lista
  habilidades…" da main passou a passar). Navegador (cópia separada, Dev nível 50): rajada na aba Técnicas com o ícone,
  "Nv. 30 · 7 Ki · recarga 0,7 s · Disponível", e na action bar (tecla 3).

#### Goku: Barreira de Ki no 40, Kamehameha no 80 e barreira mais longa por forma — 01/12/2026

- Ramo `feature/goku-kame-barreira`, **em cima de `feature/rajada-ki-nivel-30`** (os dois mudam a linha de
  `CONFIG.skills`; o PR da rajada entra primeiro).
- **DECIDIDO (Pedro):** níveis invertidos: **Barreira de Ki libera no 40** e **Kamehameha no 80** (antes 80 e 40).
- **DECIDIDO (Pedro):** a barreira dura **+2 s por transformação**: Base 4 s · Kaioken 6 · SSJ 8 · SSJ2 10 · SSJ3 12 ·
  SSJ4 14 · Gogeta 16 · Vegetto 18 (antes 2,5 s em todas). A **recarga de 8 s começa quando a barreira acaba**, para
  nunca ficar ligada sem parar. Valores PROVISÓRIOS para o balanceamento. A redução de dano (28%) e o custo (30 Ki) não
  mudaram.
- **IMPLEMENTADO:** `public/shared/tecnicas/barreira-ki.mjs` (`duracaoBarreira(forma, vocacao)` pela ordem das formas
  da vocação); `executarTecnica` usa a duração da forma atual no momento da ativação e põe `barrierReady` = fim + 8 s.
  A animação já repetia o laço enquanto durasse. Detalhe da técnica mostra a duração na forma atual. Os estágios
  visuais do Kamehameha continuam em 40/80/120/160/200: como ele libera no 80, o primeiro disparo já sai no estágio 80 e
  o estágio 40 deixa de aparecer.
- Testes: `barreira-ki` (4 s + recarga após o fim; durações por forma), `skills-desbloqueio`, `game`,
  `detalhes-habilidades` e os de mecânica do `kamehameha` passaram a usar o nível de liberação (80).
- **VERIFICADO:** `npm run check` passou; `npm test` 1052 testes, falhas = as da main. Navegador (cópia separada, Dev
  nível 50): aba Técnicas com Barreira "Nv. 40" liberada e Kamehameha "Nv. 80" bloqueado; na barra, Kamehameha apagado.

### 6.3 Combate e automação

Dano aplicado:

```js
DEF_ALVO = jogador ? stats.defense : (mob.zone === 'cratera' ? 5 : 1)
DANO = max(1, Math.round(DANO_BRUTO * 100 / (100 + 3*DEF_ALVO)))
HPnovo = max(0, HP - DANO)
```

PvP exige ambos conectados/vivos na mesma região com `pvp=true`, jogadores diferentes. Vale também para projétil e feixe, não só para soco. Mundo compartilhado já permite encontros; clãs, ranking, punição por morte, duelo e recompensas PvP **não definidos**.

Manual: 1 Combo; 2 Rajada; 3 Kame; 4/Espaço esquiva; T forma; F comida; Q poção; R semente; H caça. Clique em entidade seleciona alvo; clique no chão solicita movimento. A escolha automática de alvo da técnica ainda pode selecionar o inimigo próximo quando não houver um alvo válido; não é mira livre absoluta em todas as condições.

Ataque automático e técnicas automáticas têm flags separadas. Movimento manual encerra caça/condução; não necessariamente desliga essas flags. `hunt` liga ambas e escolhe Campos/Cratera. Condução usa desvio local de obstáculos, não A*.

Automação atual:

```js
// Caça: ao entrar na região, mantém alvo vivo da região ou busca o mais próximo até 2000.
// Aproxima enquanto distância >49.
if (autoAttack && target && distance < 70) cast('basic')
if (autoSkills && target) {
  if (level>=3 && ki>0.35*KImax && distanciaAoCorpo<alcanceDoEstagio+20 && target.hp>1.6*ATK) cast('kame')
  else if (ki>0.15*KImax && distance<390) cast('ki')
}
```

Alvo auxiliar no update: mais próximo até 320; no `cast`, até 70 para básico e 430 para outras técnicas. Não há interface de prioridade arbitrária nem configuração de todas as técnicas; isso permanece ideia.

#### Barreira de Ki no combo do Auto Hunt — 02/12/2026

- Ramo `feature/barreira-no-combo`. Pedido do Pedro: barreira no combo com % de vida, por ser defensiva.
- **DECIDIDO (Pedro):** só no Goku (é a única vocação com a barreira); campo **"Vida abaixo de X%"**, padrão **50%**;
  **prioridade** sobre as técnicas de ataque (sai antes, em qualquer posição da lista); **não respeita a reserva de Ki**
  (basta o custo de 30). Precisa de "Técnicas automáticas" ligado; nível, recarga e Ki o próprio cast confere.
- **IMPLEMENTADO:** `DEFENSIVAS_COMBO` em `combo-auto-hunt.mjs` (linha `{ id: 'barrier', ki: 0, vida }`, vida 1–100);
  `Game.defesaDoCombo` roda no laço do Auto Hunt antes do buff/ataque, fora das cargas; o laço de ataque pula as
  defensivas. Combo padrão do Goku já traz a barreira a 50%; combos salvos antes não ganham a barreira sozinhos (o
  jogador adiciona em "Adicionar técnica…"). Painel: linha com "Vida abaixo de %" e nota, sem setas de ordem.
- **VERIFICADO:** `npm test` 1069/1069. Simulação (Goku nível 230 no Planalto do Porunga, vida 70%): sai a 69% e
  depois a cada 12 s (4 s + 8 s). Navegador: painel com a linha e "Barreira de Ki ativada!" a 67% de vida.

### 6.4 Recuperação, itens e mochila

**DECIDIDO:** HP ao longo do tempo depende de comida; semente é cura instantânea, rara/cara, com potências e cooldown para impedir spam; poção recupera Ki. Todas as potências de semente compartilham cooldown como regra operacional adotada para impedir troca abusiva.

**IMPLEMENTADO / PROVISÓRIO:**

```js
// Comida: 1 presunto, duração 300 s, um efeito ativo inclusive em combate.
HPnovo = min(HPmax, HP + 2*CURA*dt) // só enquanto foodUntil > time
// Nova comida é bloqueada se foodUntil > time+1; há janela de renovação no último segundo.
// Semente, potência P em [15,30,50,100]:
HPnovo = min(HPmax, HP + HPmax*P/100)
seedReady = time + 20 // todas as potências
// Poção:
KInovo = min(KImax, KI + 0.45*KImax)
kiReady = time + 8
```

Não gasta semente em HP cheio nem poção em Ki cheio. Sem HP gratuito fora da comida; Ki recupera `4*dt` quando `!transformed && !autoHunt && !charge && time-shotReady>1.5 && time-basicReady>1.5`. Isso não exige que o personagem esteja parado: “Ki em repouso” nos textos é uma simplificação, não um teste de velocidade.

Autofood padrão ligado, só renova durante caça; autoKi e autoSeed padrão desligados. AutoKi usa poção abaixo de 25% do Ki; autoSeed usa semente selecionada abaixo de 30% HP, com estoque e cooldown liberado.

Peso: `PESO = Σ(inventory[item]*itemWeights[item])`; entrada bloqueada se peso novo > capacidade +0.0001. Itens que não cabem continuam no chão e XP é mantido.

| Item | Peso kg | Compra Zeni |
| --- | --- | --- |
| Presunto | 0.35 | 12 |
| Poção Ki | 0.20 | 18 |
| Semente 15% | 0.08 | 90 |
| Semente 30% | 0.08 | 210 |
| Semente 50% | 0.08 | 480 |
| Semente 100% | 0.08 | 1400 |
| Sucata | 0.70 | Não comprável; vende por 8 |
| Cristal | 0.45 | Não comprável; vende por 15 |

Kit inicial: 200 Zeni; 5 comidas; 4 poções; 2 sementes15, 1 semente30, 1 semente50, 1 semente100; sucata/cristal zero. Loja NPC em `(430,300)` exige distância ≤180. Venda: `8*scrap + 15*crystal`; esvazia os dois estoques. Não há equipamentos, crafting, mercado entre jogadores ou raridades de equipamentos definidos.

#### Loot caindo no chão com cap livre — 01/12/2026

- Ramo `fix/loot-direto-na-mochila`, a partir da main #155. Bug do Discord: personagem nível 92 com 51,61/138,3 kg
  matou de longe com Kamehameha e a carne ficou no chão.
- **Causa:** o drop sempre caía no chão (`this.loot`) e só entrava na mochila se o jogador passasse a menos de
  `CONFIG.pickupRadius` (60) dele em 45 s; o Auto Hunt não vai buscar loot. Não era cap, espaço nem empilhamento.
  **Não veio do #81 nem do #88/#90:** a regra é da reorganização em módulos (`b12194a`). O #88 só tornou visível (o
  Loot Tracker contava o drop quando caía, não quando entrava na mochila) e o #129 multiplicou os drops por espécie.
- **DECIDIDO (Pedro, 01/12/2026):** matou o mob, a qualquer distância, e tem peso **e** espaço livres → o loot vai direto
  para a mochila, com as chances de sempre. **Não existe mais item no chão**, em nenhuma ocasião: se não couber (falta
  peso ou espaço na grade), o item **se perde** e não há como pegá-lo depois. Objetivo: obrigar o jogador a manter
  capacidade e espaço livres.
- **IMPLEMENTADO:** `Game.entregarDrop` põe o drop na mochila de quem matou ou o descarta; `avisarLootPerdido` dá um aviso
  por abate listando o que se perdeu ("Mochila cheia: … se perdeu. Libere peso e espaço para não perder loot."), no máximo
  a cada 8 s (`lastBagNotice` começa em `-Infinity` para o primeiro aviso sempre sair). A coleta por proximidade saiu do
  `updatePlayer`; `this.loot` fica sempre vazio (o cliente ainda desenha `snapshot.loot`, que chega vazio). O Loot
  Tracker passa a contar só o que entrou na mochila (texto da janela atualizado).
- Testes: `tests/loot-mochila.test.mjs` (morto a 450 unidades com espaço → mochila e tracker; sem peso → perde, nada no
  chão, aviso, e liberar peso depois não devolve; grade cheia → item novo perde, item com pilha empilha) — falham na
  main e passam no ramo. Atualizados os testes que procuravam o drop no chão (`novos-itens`, `bestiario`, `hunt-analyzer`).
- **VERIFICADO:** `npm run check` passou; `npm test` 1054 testes, 37 falhas = as mesmas da main #155. Navegador (cópia
  separada, Dev nível 50, Auto Hunt no Vale): com espaço, tracker e mochila batem; com a mochila cheia, aviso na tela,
  tracker em 0 e nada no chão.

#### Autoloot: itens que não são mais recolhidos — 02/12/2026

- Ramo `feature/autoloot-ignorar`. Pedido do Discord: "adicionar autoloot remove, para dar opção aos jogadores de não
  recolher mais certo item".
- **DECIDIDO (Pedro):** clique direito num item da mochila → **"Não recolher mais"**. O drop desse item **some sem aviso**
  (não ocupa peso nem espaço, não gera "Mochila cheia", não conta no Loot Tracker). Vale para **qualquer item que cai de
  mob** (materiais, consumíveis de loot, cristais, sementes e equipamentos). Lista **por personagem**, salva no save
  (`lootIgnorado`, até 200 ids válidos, sem repetidos). Desfazer pela **aba "Autoloot" do Hunt Analyzer** (painel do Auto Hunt;
  ficava na mochila e o Pedro pediu para mudar, 02/12), com "Voltar a recolher" (necessária porque o item marcado some da
  mochila). No menu do item, o botão alterna: "Não recolher mais" ou,
  se o item já estiver marcado, "Voltar a recolher" (pedido do Pedro, 02/12).
- **IMPLEMENTADO:** ação `autoloot` { item, recolher } no servidor (salva o personagem); `entregarDrop` descarta antes de
  tentar a mochila; snapshot manda `lootIgnorado`. Teste `tests/autoloot.test.mjs`.
- **VERIFICADO:** `npm test` 1067/1067. Navegador (cópia separada, Dev nível 50, Auto Hunt no Vale): menu com "Não
  recolher mais", aba Autoloot com a Carne de Dinossauro, e mais 25 s de caça com Zeni subindo e a carne parada em 3.

### 6.5 Mobs, recompensas e mundo

| Mob | HP Campos / Cratera | ATK Campos / Cratera | XP por morte | Velocidade |
| --- | --- | --- | --- | --- |
| Saibaman | 42 / 90 | 8 / 15 | 10 / 18 | 115 |
| Sentinela | 60 / 105 | 12 / 12 | 17 / 17 | 108 |
| Guardião (Cratera) | — / 650 | — / 30 | 140 | 80 |

São 14 mobs nos Campos, 8 na Cratera e 1 chefe. Respawn: comuns 12 s; chefe 75 s. Ataque de área: Saibaman aviso0.65 s, raio43, alcance para iniciar62; chefe aviso1.15 s, raio125, alcance150. Sentinela inicia até235, aviso0.8 s; projétil velocidade250 e vida2 s. Após impacto: recarga comum0.95 s, chefe1.5 s. Aggro: até300 comuns,460 chefe; retorna para casa quando se afasta >470; dentro de10 da origem deixa de retornar. Vila é protegida contra seleção/dano dos mobs.

Recompensas ao jogador que finaliza: `Zeni=100` chefe ou `5+floor(random()*5)` comum. Um teste de drop usa `random()<CHANCE_LOOT`; tipo cristal se outro `random()<0.3`, senão sucata; uma unidade. Teste separado `random()<0.008` gera uma semente15. Não há drop natural de semente30/50/100 nesta base. Loot dura45 s, exclusivo do responsável15 s, coleta por distância<60. Sem divisão de XP/loot por participação.

Mundo 3300×2200 unidades; raio de colisão padrão do ator15; obstáculos circulares definidos em `OBSTACLES`.

**Colisão atual (28/10/2026; substitui o que diz o parágrafo acima sobre colisão):** Namekusei tem 4608×3072 unidades. Onde dá para pisar é decidido em `public/shared/passagem.mjs`: a máscara do mar (`namek-passagem.mjs`) mais a pegada das casas e ruínas (`casaBloqueia` em `config.mjs`), conferidas nos pés do ator (`pesLivres`). **Pegada das casas:** a base vista de cima é uma elipse, e a curva de baixo do desenho é a metade da frente dela; `public/shared/pegadas-casas.mjs` guarda essa curva por coluna, gerada dos PNGs por `ferramentas/gerar_pegadas.py` (trocou um desenho, gere de novo). A casa ocupa o chão de trás da elipse até a frente, inclusive nas laterais; quem pisa à frente da curva é desenhado na frente da casa (`profundidade` em `client/game.mjs`), mesmo acima da linha da base. Nas ruínas a borda de baixo é escombro, então a profundidade é fixa por ruína (`PROFUNDIDADE_RUINA` na ferramenta). Um passo de movimento é sempre `deslocar()`, a mesma função no servidor (`Game.move`, jogadores e mobs) e na predição local do cliente. **Regra:** obstáculo novo entra em `podeAndar`/`deslocar`, nunca numa checagem separada no cliente; se servidor e cliente divergirem, o personagem treme ao encostar no obstáculo (foi o que acontecia na beira da água e nas casas antes de 28/10). Regiões:

| ID | Nome | x,y | largura,altura | PvP |
| --- | --- | --- | --- | --- |
| vila | Vila do Lago | 70,70 | 650,540 | Não |
| campos | Campos da Terra | 800,120 | 1780,1070 | Não |
| cratera | Cratera Rubra | 700,1320 | 1880,700 | Não |
| arena | Fronteira de Combate | 2720,220 | 490,1750 | Sim |

Morte do jogador: volta à vila em4 s, HP/Ki máximos, sem perda de XP; caça e transformação desligadas. Essa regra é provisória.

**Mundo em áreas fechadas (desde 03/11/2026; substitui a tabela de regiões acima e o seletor de mundos do PR #15).** **DECIDIDO (Pedro, respostas de 03/11):** o jogador nasce na Terra (lobby simples, por enquanto só uma praça com o portal) e vai a Namekusei por portal. Em Namekusei aparece na **Vila** (área própria e segura, só a praça com as casas, o mercador e os portais). Da Vila saem **3 portais, um por hunt**: inicial (Planícies, nível 1–10), média (Campo de Batalha, 10–20) e difícil (Planalto, 20–30). O nível é **só recomendação**: entra quem quiser, com aviso. Cada hunt é **fechada**: não se anda de uma para outra. A **saída fica no ponto de chegada** e leva à Vila ou às outras duas hunts; para ir à Terra passa-se pela Vila. Chegada num ponto fixo, **protegido por alguns segundos**. **Morte volta ao começo da mesma hunt** (pode mudar). **Caça automática roda a hunt inteira** (saiu o seletor de região). Mobs: inicial só básicos; média, sentinelas e um subchefe; difícil, o chefe e mobs mais fortes. **Sem PvP nesta versão** (o Planalto fica, como hunt difícil). O que sobra do mapa (ilha norte, ilha noroeste, ilhotas) fica para uma **4ª área no futuro**. O menu **Mapa só consulta** (onde estou, áreas, portais), sem teleportar. Todos os planetas futuros seguem o mesmo modelo.

Como está no código:
- `ZONES` em `config.mjs` são as áreas (`vila`, `inicial`, `media`, `dificil`): caixa em px da imagem, `chegada`, `nivel`, `segura`, `pvp` (nenhuma é pvp). Proposta desenhada em `~/idle-dbz/referencias/mapas/namek/proposta-divisao-namek.png`.
- Jogador e mob têm `planet` e `area`. **Regra:** tudo o que interage confere `Game.mesmoLugar` (mesmo planeta e mesma área): dano (`hit`), alvo, aggro, projéteis, feixe do Kamehameha, loot e o snapshot (cada jogador só recebe o próprio lugar, o que também diminui o tráfego). Sistema novo que toca outra entidade tem de passar por ela.
- Andar: `deslocar`, `podeAndar`, `pesLivres` e `caminhoPorTerra` recebem a área; fora da caixa não se anda, mesmo onde o chão continua (os cortes retos entre ilhas). O cliente passa a mesma área na predição, para não tremer na borda.
- Portais: `PORTAIS` e `RAIO_PORTAL` em `config.mjs`; destino por `lugar(id)`. Ação `portal` no servidor confere se o jogador está no portal e se o destino é dele (`Game.usePortal`). `Game.levar` põe na chegada e dá `CONFIG.chegadaSegura` (3 s, provisório) de proteção; `Game.protegido` vale também na Terra e na Vila. Saiu a ação `travelPlanet`.
- **Vários planetas de hunt (04/11, ramo `planetas-geral`):** o código não tem mais Namekusei fixo nas regras. Cada planeta de hunt tem ficha em `PLANETS` (`config.mjs`: tamanho, `escala`, `solo` = chave da imagem em `art/assets.mjs`, `soloUrl`, `fundo`, `imagem` do cartão do portal, `vila`, `hunts` em ordem de dificuldade); `PLANETAS_DE_HUNT` lista os que têm hunts. Áreas em `ZONES` levam `planet` e `cor` (ids únicos no jogo inteiro: planeta novo usa prefixo, ex. `vegeta-…`; `zonasDe(planet)`). Casas, decoração, mercadores (`MERCADORES`, `mercadorPerto`) e obstáculos levam `planet`; `casaBloqueia`/`decoracaoBloqueia` recebem o planeta. Portais de cada planeta saem de `portaisDoPlaneta(planet, entradas)`; o portal da Terra lista a Vila de todos. Máscara por planeta em `passagem.mjs` (`MASCARAS`, `temMascara`); mob herda o planeta da área; chefe raro por área em `CHEFES_RAROS` (`enemies.mjs`). Cliente: desenho, minimapa, nome no portal e menu Mapa pela ficha do planeta. **Para um planeta novo:** ficha em `PLANETS` + áreas em `ZONES` + máscara em `MASCARAS` + mobs em `enemies.mjs` (`ATRIBUTOS` e `spawnPoints`) + entradas dos portais + imagem em `art/assets.mjs`; `tests/planetas.test.mjs` confere a ficha sozinho. **DECIDIDO (Pedro, 04/11):** o 2º planeta de hunt é o **Planeta Vegeta**, no mesmo modelo de Namekusei, com **5 hunts** e níveis 30–60 (30–36 / 36–42 / 42–48 / 48–54 / 54–60), chefe raro na última; mapa pelo mesmo processo (mapa-múndi aprovado → 36 partes). Ainda sem arte nem código próprio.
**Planeta Vegeta no jogo (04/11, ramo `planeta-vegeta`):** solo = mapa de 36 partes do Pedro (`public/assets/vegeta/solo.webp`, 8192×5461, 16 MB, carregado só ao chegar ao planeta: `soloDe` em `art/assets.mjs`). Cidade dos Saiyajins (centro, segura, mercador) + 5 hunts, cada uma uma ilha cercada de abismo: Planícies Vermelhas 30–36 (O), Cânions 36–42 (NO), Floresta Seca 42–48 (NE), Campos de Lava 48–54 (SE), Grande Cratera 54–60 (S, chefe raro). **Nomes e temas são proposta, a confirmar.** Portais nas 5 estradas da cidade; o portal da Terra lista as duas Vilas. Máscara: `ferramentas/gerar_mascara_vegeta.py` (abismo, roxo do paredão + faixa acima de paredão virado para o sul, poças largas de lava; veio fino não bloqueia, decisão do Pedro) + `~/idle-dbz/referencias/mapas/vegeta/bloqueios.json` (mesas, vulcões, pé das árvores, cristais, pontes, só o chão de baixo da cratera) → `gerar_modulo_vegeta.py` → `shared/vegeta-passagem.mjs`, que guarda também a área de cada célula (as caixas das ilhas se cruzam; `naArea` confere a célula). Pontes das estradas bloqueadas (hunt fechada, viagem por portal). **Planícies Vermelhas com mobs definitivos (DECIDIDO pelo Pedro, 05/11, ramo `vegeta-mobs-planicies`):** Tsufurujin Guerreiro (o mais fraco), Tsufurujin General (o mediano) e Hatchiyack (o mais forte, 92 de altura contra 70 do Goku), 8 / 5 / 3 misturados (`PLANICIES_VERMELHAS` em `enemies.mjs`). Os três socam de perto e disparam ki de longe (`SOCA_E_ATIRA` em `game.mjs`, como o Veterano); arte em `art/lutadores.mjs` (folhas de andar, soco e ki). **Balanceamento (pedido: um nível 30 não mata com facilidade)**, duelo 1×1: nível 30 vence o Guerreiro em 11 s (sobra 69% da vida), o General em 20 s (sobra 30%) e perde para o Hatchiyack; nível 36 vence o Hatchiyack em 23 s (sobra 18%). Caça automática 5 min: nível 30 → ~19 abates e ~5 mortes; nível 36 → ~23 e ~4 (mais mortes que em Namek, porque todos atiram de longe). Números provisórios. **Cânions (DECIDIDO pelo Pedro, 05/11):** Nappa (o mais fraco, 84 de altura), Raditz (o mediano, 80) e Bardock (o mais forte, 76), mesmo critério um degrau acima (nível 36 não mata com facilidade); 10 mobs, 5 / 3 / 2 (`CANIONS`), porque o chão dos Cânions é menos da metade do das Planícies e com 16 a caça morria ~9 vezes em 5 min. Duelo: nível 36 vence o Nappa em 13 s (sobra 65%), o Raditz em 21 s (sobra 26%) e perde para o Bardock; nível 42 vence o Bardock em 25 s (sobra 14%). Caça 5 min: nível 36 → ~12 abates e ~7 mortes (a maioria para o Bardock); nível 42 → ~15 e ~5. **Campos de Lava (DECIDIDO pelo Pedro, 05/11, ramo `vegeta-oozarus-lava`):** Oozaru (o mais fraco, 120 de altura) e Oozaru Guerreiro (o mais forte, 128), 11 mobs (2 Oozarus para 1 Guerreiro); folha de ki = rugido com rajada pela boca. Duelo: nível 48 vence o Oozaru em 16 s (sobra 60%) e perde por pouco para o Guerreiro (ele fica com 10%); nível 54 vence o Guerreiro em 27 s (sobra 15%). **Chefe raro Oozaru Super** (175 de altura): volta entre **6 e 12 h** (`TEMPO_CHEFE_RARO`), num ponto sorteado em **qualquer lugar da hunt** (`CHEFES_RAROS['vegeta-lava'].todaHunt`), começa morto quando o servidor liga. Vida 30 000, ataque 180, defesa 60. Pedido: um nível 48–54 sozinho e **sem equipamento** (o set ainda não existe) não o mata. Medido: 1 jogador nível 54 deixa o chefe com 78%; nível 60 com 71%; 3 de nível 54 com 50%; 5 de nível 54 com 6%; 4 de nível 60 com 3%. Ou seja, hoje só cai com grupo grande + itens de cura, e cai com o set quando ele existir; recalibrar quando os equipamentos entrarem. `CHEFES` (`game.mjs`) generaliza o tratamento de chefe (golpe maior e mais lento, fora da caça automática, conta em `bossKills` por ser `raro`). **Correções (05/11, relato do Pedro):** (1) andar dos Oozarus "bugado" = mob que soca chegava a 55 do centro do alvo, um gigante ficava em cima do Goku e virava de lado a cada passo; agora cada mob tem `corpo` (Oozaru 34, Guerreiro 38, Super 62), somado ao alcance do soco dele (`62 + corpo`) e ao do soco do jogador (`distanciaAoCorpo`); passo da caminhada proporcional à altura (`lutadores.mjs`). (2) vulcões bloqueavam chão plano (elipses grandes): agora só o pé do cone bloqueia e o cone é recortado do solo (`ferramentas/recortar_vulcoes.py` + `referencias/mapas/vegeta/vulcoes.json`) e redesenhado na ordem de profundidade, como as árvores. Floresta e Cratera continuam com os provisórios. **Mobs PROVISÓRIOS:** os de Namek com números da mesma curva no nível do meio de cada hunt (`mobsDaFaixa` em `enemies.mjs`), 16 por hunt; chefe raro Porunga BOSS × 2,7 na Cratera. Simulação 5 min no nível mínimo recomendado: 47–61 abates, 1–2 mortes, sem trava.
- Cliente: o portal é desenhado no chão (`drawPortal`, provisório até o desenho ser escolhido), na cor do destino (verde, laranja, vermelho; azul para Vila, Terra e saídas). Encostar abre a janela de destinos (`abrirPortal` em `hud.mjs`), uma vez por entrada no círculo, e **não abre com a caça automática ligada** (perseguindo mob, ela passava por cima da saída). **Limite da área (DECIDIDO pelo Pedro, 03/11):** sem borda, sem escurecimento e sem névoa ("não quero nas limitações essa borda escura"; testadas e reprovadas: faixa escura quadrada e névoa de borda macia). O limite é só de regra: não se anda para fora da área e a troca é por portal. A câmera fica presa exatamente à área (`cameraView` recebe `limite`), então a tela termina onde a área termina; o minimapa segue o mesmo limite. O mapa de consulta mostra as áreas pelo nome, sem molduras.
- **Mapa de 36 partes (03/11, decisão do Pedro):** `public/assets/namek/solo.webp` agora é o mapa redesenhado em 36 partes (8192×5461, ~19 MB, dobro de nitidez), montado por `ferramentas/montar_mapa.py` (costura) depois de `igualar_mar.py`; fontes e LEIAME em `~/idle-dbz/referencias/mapas/namek/36-partes/`. Posições continuam em px do solo de 4608 (`SOLO_NAMEK`). A máscara de passagem **não** foi regerada: a costa do mapa novo bate com a antiga (diferença de poucos px) e o gerador automático confunde mata escura com água; a máscara atual tem correções à mão. Divisão em blocos testada (ramo local `teste-blocos`) e adiada pelo Pedro.
- **Decoração de Namekusei (03–04/11):** só **110 árvores** da folha do Pedro (qualidade melhorada, cores dele; arbustos e pedras foram tirados a pedido dele). Posições em `shared/decoracao-namek.mjs` (geradas por `ferramentas/gerar_decoracao.mjs`): na borda da mata, em grupos de 1 a 3, só nas áreas jogáveis, longe de portais, chegadas, mercador, ruínas, lugar das casas guardadas e círculo do chefe. Tamanho: base `DECORACAO_ESCALA` × variação; modelos pequenos 5, 9, 10 em 2× e 4, 6, 7, 8, 11 em 1,5× (`config.mjs`), para nenhuma árvore ficar do tamanho do Goku (menor 130, maior 229; Goku 70). **Integração (Pedro: não parecer artificial, sem mudar a arte dele):** tufos azuis do pé tirados no atlas do jogo; o próprio chão do mapa é redesenhado por cima do pé com borda irregular (`chaoPorCima` em `art/terrain.mjs`); sombra = silhueta do objeto deitada para baixo/direita (`drawSombraDecoracao`), sem círculo. **Bloqueio:** só o tronco (raio 10; 14 nas árvores dobradas), via `decoracaoBloqueia` em `podeAndar` (servidor, predição e caminho iguais). Caça automática sem travas em 9 rodadas de 10 min.
- **Hunt difícil = Planalto do Porunga (DECIDIDO pelo Pedro, 03/11):** primeiro mob novo, o Porunga (`porunga`, o mais fraco da hunt, voa como o Pássaro, ataca de perto com garra, o dobro do tamanho do Goku); folhas de voo e ataque definitivas, borda rosada do magenta limpa. O Planalto tem **só Porungas** (16; sentinelas saíram). **Chefe raro (DECIDIDO, 03/11):** nasce num ponto sorteado dentro do círculo do planalto (`CIRCULO_DO_CHEFE`, centro 4065,1150 px da imagem, raio 190) em tempo sorteado entre 45 e 90 min (`CHEFE_RARO`), inclusive na primeira vez depois que o servidor liga; quem está na hunt recebe aviso quando ele aparece. Chefe = **Porunga BOSS** (`boss`): voa, ataque de perto por ora, 3× o Goku (medido com a aura de fumaça), folhas de voo e ataque definitivas. As folhas dele vieram com **fundo verde** (a fumaça lilás sumiria com o magenta): `fatiar_caminhada.py` aceita o 7º argumento `verde`, e o verde que sobra preso na fumaça sai por cor (g alto e bem acima de r e b; o bigode oliva fica).
- **Hunt média (DECIDIDO pelo Pedro, 03/11):** metade Guerreiros de Namek (`guerreiro`, colete, ataque de perto, folhas de andar e soco definitivas) e metade Veteranos de Namek (`veterano`, turbante e capa: dispara ki de longe e soca a menos de 62; folhas de andar, soco e ki definitivas — o golpe leva `strike.kind` para o cliente escolher a folha), mais o subchefe. Só a hunt média muda; as outras ficam como estão.
- **Hunt fácil (DECIDIDO pelo Pedro, 03/11):** mobs Pássaro de Namek (`passaro`) e Inseto de Namek (`inseto`), metade de cada, os dois atacando de perto; 20 mobs (16 + 25%). Até as folhas deles chegarem, o desenho é provisório (Pássaro = Saibaman, Inseto = sentinela).
- **PROVISÓRIO:** atributos dos mobs por hunt e quantidade (16 comuns em cada; subchefe na cratera grande do Campo de Batalha; chefe no centro da arena do Planalto) em `enemies.mjs`. Simulação de 5 min de caça automática no nível recomendado: inicial nv 1 → 101 abates e 0 mortes; média nv 10 → 36 abates e 3 mortes; difícil nv 20 → 49 abates e 6 mortes, quase todas pelo chefe, porque a caça automática ataca o mob mais próximo, chefes inclusive (decisão em aberto). Arte provisória: básico = Saibaman, sentinela = alienígena, subchefe = sentinela grande, chefe = Freeza; a lore pede namekuseijins e o Piccolo de chefe. **Em aberto:** limite de jogadores por hunt (vai existir, número a decidir), densidade, desenho do portal, NPCs da Vila.
- **Freeza BOSS (05/11, ideia do Pedro; ramo `vegeta-freeza-boss`):** nasce EM PÉ e solta o **Death Beam** (aviso curto numa linha fina, raio rápido e fino, `FREEZA.beamVelocidade`); ao chegar a **40% da vida** entra na **nave** (`formaFreeza`): 1,2 s de transição parado (aura roxa, clarão e onda de energia pelo evento `freezaNave`, aviso para a hunt), depois ataque ×1,35, defesa ×1,25, mais lento, e passa a soltar a **Supernova**: marca a área no chão onde está o alvo, a bola (`assets/mobs/freeza-supernova-bola.webp`, imagem à parte) cresce acima da mão por 1,7 s (diâmetro 26 → 125, `NOVA` em `client/game.mjs`), voa 0,45 s e explode (raio 150, dano ×1,6). A troca de forma é efeito do jogo, sem folha própria (decisão do Pedro). Renascer volta em pé. Folhas: em pé andar e Death Beam; nave flutuar e Supernova (sem bola), fundo verde. **PROVISÓRIO:** lugar (chefe raro da Grande Cratera, no lugar do Porunga BOSS), tempo (6–12 h, como o Oozaru Super) e números (vida 85 000, ataque 230, defesa 70). Medido sem equipamento e sem renascer: 1 nível 60 deixa com 94%; 3 nível 60 com 63%; 5 nível 60 com 22% (entra na nave); 8 nível 60 derrubam. Na mesma regra o Oozaru Super cai com 5 de nível 54.
- **Grande Cratera (DECIDIDO pelo Pedro, 06/11):** Rei Vegeta (o mais fraco, 82 de altura) e Broly (o mais forte, 96) no lugar dos Porungas provisórios; 10 mobs, 60% Rei Vegeta e 40% Broly (6 e 4, Pedro, 06/11); Rei 98 de altura (+20%), Broly 130 (+35%); os dois socam e atiram ki. Duelo: nível 54 vence o Rei Vegeta em 18 s (sobra 56%) e perde para o Broly; nível 57 vence o Broly em 31 s (sobra 7%); nível 60, sobra 23%. Caça 5 min nível 54: ~8 abates, ~8 mortes (com 40% de Brolys; eram 13 e 6 com 1/3). **Supernova mira o personagem (Pedro, 06/11):** a área marcada acompanha o alvo durante a carga e o voo e explode em cima dele (`telegraph.alvoId`); o visual não muda. Chefes raros continuam onde estão; **os tempos de volta de todos serão reorganizados depois para ficarem raros (pendência do Pedro).**
- **Oozaru Dourado substitui o Oozaru Super na Lava (Pedro, 06/11):** o dourado DE ARMADURA passa a se chamar Oozaru Super e sai da Lava (atributos e folhas guardados para outro planeta); entra o **Oozaru Dourado** (sem armadura, como no GT; folhas andar, pancada, laser), mesma força e tempo (6–12 h) por ora. Golpes (`turnoOozaruDourado`, `OOZARU_DOURADO`): de perto, **pancada com os dois punhos** — aviso 0,95 s, área de raio 150 à frente dele, dano ×1,3, rachadura e poeira pelo evento `pancada`; de longe (até 620), **laser negro** — carga 1 s em que a mira acompanha o personagem (linha escura tracejada), depois raio reto da boca até o alcance, largura 46, dano ×1,4, desenhado pelo jogo (`laserNegro` em `client/game.mjs`: miolo preto, borda roxo-avermelhada, pulsando; **opção A** escolhida pelo Pedro; a opção B, textura de pixel art do ChatGPT, troca só essa função).
- **Troca Cânions × Floresta Seca (DECIDIDO pelo Pedro, 06/11):** Cânions (36–42) = **Dodoria** (o mais fraco, 78 de altura) e **Zarbon** (o mais forte, 84), 10 mobs (6/4), com os números que o Nappa e o Bardock tinham ali; Floresta Seca (42–48) = **Nappa, Raditz e Bardock**, mais fortes, 16 mobs (8/5/3). Duelos: Cânions nível 36 vence o Dodoria em 13 s (sobra 65%) e perde para o Zarbon; nível 42 vence o Zarbon (sobra 14%). Floresta nível 42 vence o Nappa (16 s, sobra 57%) e o Raditz (25 s, sobra 19%) e perde para o Bardock; nível 45 vence o Bardock por pouco (3%), nível 48 com 17%. Caça 5 min no nível mínimo: Cânions ~17 abates/6 mortes; Floresta ~9/8. Com isso **as 5 hunts do Vegeta têm mobs definitivos**.
- **Aggro dos mobs (05/11, pedido do Pedro, ramo `vegeta-oozarus-lava`):** antes, o mob perseguia o jogador mais próximo a menos de 300 (fixo) e desistia a 470 da origem; atacar de longe não provocava nada, e nos mapas do Vegeta mobs a 400–500 do jogador não reagiam. Agora cada mob tem tabela de ameaça (`m.ameaca`, `Game.somarAmeaca`/`alvoDoMob`): dano do jogador soma ameaça (em `hit`, vale também para mob neutro), proximidade dá ameaça mínima ao mob agressivo; alvo = maior ameaça com folga de 20% (não troca de alvo à toa). Configurável por mob em `ATRIBUTOS` (`enemies.mjs`), com padrão `AGGRO_PADRAO`: `agressivo` (true; false = neutro, só reage se atacado), `aggro` (380; +80 para chefe; +2×`corpo` para mob grande), `perseguicao` (650 da origem; chefe 560). Passou do limite: `voltando` (larga o alvo, volta 25% mais rápido, ignora aggro) e cura ao chegar. Ameaça some quando o jogador morre, desconecta, sai do lugar, fica protegido ou passa de 2× o raio sem bater por 6 s. Testes em `tests/aggro.test.mjs`. **Efeito no equilíbrio** (caça automática 5 min no nível mínimo, antes → depois): Namek fácil 81/0 → 85/0 abates/mortes; média 43/0,7 → 50/0,7; difícil 65/1,0 → 69/2,0; Planícies 18/5,3 → 17/6,3; Cânions 11/7,7 → 11/9,0; Lava 10/5,0 → 10/7,7 — mais mortes no Vegeta, porque agora os mobs em volta de fato atacam; recalibrar se o Pedro achar pesado.
- **Trava da caça automática (corrigida em 03/11, relato do Pedro: "mira pro norte e fica bugado"):** o Goku entrava numa fresta sem saída na beira do penhasco e o caminho começava numa célula livre do outro lado da parede. Agora o caminho só começa de célula alcançável em linha reta (`retaLivre`); a caça prefere o mob mais próximo com caminho por terra (`alvoAlcancavel`, confere os 6 mais próximos — a hunt média tem bolsões ligados por passagens mais estreitas que a grade de busca); e há rede de segurança: 3 s sem chegar mais perto → ignora o alvo por 10 s. 9 rodadas de 10 min: travas >2 s 0 (antes até 28 s); rodada que fazia 15 abates fez 108. Custo: 12 jogadores caçando = 0,12 ms por passo.
- **Veterano de Namek se aproxima enquanto ataca** (relato: "não segue o personagem"): parava no alcance do tiro (235) e só atirava; agora avança até a distância do soco entre um ataque e outro.
- **Trava na quina (corrigida em 03/11):** a condução por clique travava na quina de casa e em recortes de penhasco. Causa: o caminho passava rente ao obstáculo e cortava quina na diagonal; o personagem entrava num cantinho com os dois eixos bloqueados. Correção em duas camadas: `caminhoPorTerra` prefere grade com folga 24 (cai para o raio 15 se não houver caminho) e não corta quina na diagonal; `Game.steer` tenta desviar 45° e 90° quando o passo não sai do lugar. Medido em 240 destinos sorteados (60 por área): 7 travas → 0 (a 1 restante é um bolsão da máscara só ligado por fresta mais estreita que o pé). Testes de regressão protegem os casos.

#### Drops de Dodoria e Zarbon sem peças do Freeza e do Janemba — 01/12/2026

- Ramo `fix/drops-dodoria-zarbon`, a partir da main #155.
- **DECIDIDO (Pedro):** Dodoria e Zarbon não derrubam peças do Freeza nem do Janemba. Ficam só com Fragmento de Armadura
  Saiyajin, Poção de Energia e Scouter Saiyajin Danificado (chances sem mudança).
- **DECIDIDO (Pedro):** `botas-blindadas-roxas` e `capacete-chifres` são do **set do Janemba** e passam a se chamar
  **Botas do Janemba** e **Chifres do Janemba**. Como a Espada de Janemba, viram fonte futura `@Janemba`: saíram também
  do Freeza BOSS e ficam **sem fonte até o mob Janemba entrar** (o Pedro escolheu assim). Ids mantidos para não mexer no
  save de quem já tem as peças; mercado e save guardam só o id e leem o nome do catálogo.
- **IMPLEMENTADO:** a Proteção de Cintura da Força Freeza saiu de Dodoria (0,30%) e Zarbon (0,55%) e continua só no
  Freeza BOSS (22% → 9,9% calibrado). Freeza BOSS fica com 4 peças (armadura, botas, capacete e cintura da Força Freeza).
  Teste em `novos-itens` confere as tabelas, os nomes e a fonte futura. `docs/ITENS_E_EQUIPAMENTOS.md` e as linhas de
  Dodoria, Zarbon, Freeza e Janemba de `docs/AUDITORIA_LOOT_E_RECOMPENSAS.md` atualizados; os totais em texto da
  auditoria já estavam desatualizados antes (diz 55 com sorteio e 35 futuros; a main #155 tem 62 e 30) e não foram
  mexidos.
- **VERIFICADO:** `npm run check` passou; `npm test` 1051 testes, 37 falhas = as mesmas da main #155. Navegador (cópia
  separada): fichas do Bestiário de Dodoria, Zarbon e Freeza BOSS com os drops acima; aba Itens mostra Botas do Janemba,
  Chifres do Janemba e Espada de Janemba.

### 6.6 Sistemas sem implementação

Treino separado da caça, prestígio/rebirth, missões, conquistas, crafting, equipamentos, pets, guildas, ranking, história, eventos, recompensa diária e monetização: **não implementados; regras e fórmulas não definidas**. Não inventar custos ou apresentar como compromissos. Poderes futuros como Kaioken e Genkidama foram sugestões de repertório, não conteúdo pronto.

#### Armadura do Goku no lugar da Couraça Vulcânica — 01/12/2026

- **ATUALIZADO 23/12/2026:** a armadura saiu da task dos Oozarus; agora vem do Oozaru Dourado BOSS e da Lua de Sangue
  (ver a seção da Lua de Sangue no topo).
- Ramo `feature/armadura-do-goku`, a partir da main #155.
- **DECIDIDO (Pedro):** a Couraça Vulcânica deixa de existir. A recompensa da task dos Oozarus (Campos de Lava, 1000
  Oozarus) passa a ser a **Armadura do Goku**: é o antigo "Gi de Goku" (id `gi-goku` e arte mantidos), renomeado e com
  os atributos da Couraça (nível 470, +42 de defesa, 5,2 Ki/s, épica, 6,8 kg, preço base 9.600). Deixa de ser drop
  futuro do mob Goku. **Fontes exclusivas:** a task e o **Oozaru Dourado BOSS, 2% por abate** (valor do Pedro,
  PROVISÓRIO para o balanceamento; no catálogo `.044445`, que a escala de chefe `.45` leva a 2%).
- **IMPLEMENTADO:** save versão 2 (`SAVE_SCHEMA = 2`): `migrarSave` troca `couraca-vulcanica` por `gi-goku` em todo o
  save (mochila somando quantidades, equipados, espaços da grade e qualquer registro com o id). O mercado restaura
  anúncios antigos da Couraça como Armadura do Goku (`ITENS_RENOMEADOS`, mesma tabela). Peça épica não é vendida ao NPC,
  então o preço de venda não muda. Teste novo `tests/armadura-goku.test.mjs`; contagens do catálogo em `novos-itens`
  (105 → 104 itens, 85 → 84 equipamentos). Auditoria: Gi de Goku saiu da lista "Goku" e o Oozaru Dourado BOSS conta 4
  equipamentos (a linha dizia 0, já desatualizada).
- **Pendência vista:** o ícone do "Gi de Goku com Kanji" (`gi-goku-costas`) é o traje do Goku Black (cinza e preto, faixa
  vermelha), não combina com o nome. Avisado ao Pedro; não mexido.
- **VERIFICADO:** `npm run check` passou; `npm test` 1054 testes, 36 falhas = as da main #155. Navegador (cópia
  separada): ficha do Oozaru Dourado com Armadura do Goku 2%, aba Itens e task do Campos de Lava com "1 × Armadura do Goku".

## 7. Balanceamento

Todas as fórmulas numéricas da seção6 são as atuais do protótipo, não curvas aprovadas para lançamento. Não há custo de subir nível em Zeni, distribuição de pontos, compras de atributo ou fórmula de prestígio.

Exemplos verificáveis da curva atual:

| L | HP | Ki | ATK | DEF | Cura | kg | Loot | Velocidade | XP próximo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 120 | 80 | 12.0 | 2.00 | 1.00 | 20.0 | 35.0% | 175 | 30 |
| 2 | 142 | 90 | 14.8 | 2.65 | 1.08 | 21.3 | 35.8% | 177 | 76 |
| 3 | 164 | 100 | 17.6 | 3.30 | 1.16 | 22.6 | 36.6% | 179 | 132 |
| 5 | 208 | 120 | 23.2 | 4.60 | 1.32 | 25.2 | 38.2% | 183 | 263 |
| 10 | 318 | 170 | 37.2 | 7.85 | 1.72 | 31.7 | 42.2% | 193 | 672 |
| 50 | 1198 | 570 | 149.2 | 33.85 | 4.92 | 83.7 | 74.2% | 235 | 5898 |
| 100 | 2298 | 1070 | 289.2 | 66.35 | 8.92 | 148.7 | 80.0% | 235 | 15036 |

Mobilidade atinge235 no nível31; loot atinge80% no nível58. Metas de tempo para níveis, primeiro SSJ, chefe, primeira hora ou primeiro dia: **não definidas**. O teste de caça de60 s com RNG fixo valida progressão funcional (≥10 mortes, nível≥3 e vivo), não uma meta universal nem um balanceamento de produção.

### Arma estilo Tibia — 02/12/2026 (substitui o bônus fixo de 01/12)

- Ramo `feature/arma-estilo-tibia`. Pedido do Pedro: "uma sword 30 tem que bater mais que uma 12", como no Tibia (lá o Atk
  da arma multiplica o skill: dano máx ≈ 0,085 × modo × Atk × skill + nível ÷ 5).
- **DECIDIDO (Pedro):** sem skill no jogo ainda, a base é o **ataque do personagem**: dano físico = ataque × forma ×
  **(1 + Atk ÷ 50)** (`fatorArma`, `DIVISOR_ATK_ARMA`). Atk 30 → ×1,6; Atk 12 → ×1,24. **Só golpes físicos** (soco do
  Goku/Vegeta e do Boo, e a estimativa do Auto Hunt); técnicas de Ki não usam a arma. **Variação continua ±10%.**
  **Atk das armas mantido** (Bastão 7, Espada de Janemba 49, Espada Z 53, Lâmina 80), PROVISÓRIO para o balanceamento.
  **22/12/2026:** Espada Z passou a Atk 40 e 4,5 Ki/s e a cair do Porunga BOSS (2%); as medidas abaixo são da Atk 53.
  **Luvas/manoplas (braço) continuam somando ataque fixo.** Crítico, roubo de vida e demais atributos: rodada futura.
- **IMPLEMENTADO:** `statsFor` guarda `atkArma` (arma do nível alcançado) e não soma mais a arma em `attack`; perfil
  mostra "Ataque físico" com o fator e o efeito "Arma: Atk N · ataque físico ×F"; descrição da arma mostra o fator.
- **Efeito medido (soco, variação no meio):** nível 30 Bastão 40 → 46 (+15%); nível 300 Espada Z 366 → 754 (+106%);
  nível 830 Lâmina 1006 → 2615 (+160%). Com os números atuais a arma mais que dobra o soco — conferir no balanceamento.
- **VERIFICADO:** `npm test` 1070/1070; navegador: perfil com Ataque físico 1.749 (849 × 2,06) e a linha da arma.

### Arma equipada e dano — 01/12/2026

- Ramo `test/dano-da-arma`, a partir da main #155 (só teste e registro; nenhuma mudança de jogo).
- Relato: "com a espada (ou qualquer arma) equipada, o dano base não sobe". **Conferido: não é erro de cálculo.** Desde o
  #129 (24/11) `statsFor` soma o ataque da arma (se o nível do personagem alcança o da arma) e todos os golpes usam
  `p.stats.attack`; a janela de stats (#86) mostra o mesmo valor. Os #86 e #92 são de 12/11, de antes das armas.
- **Causa da impressão:** o bônus é fixo e pequeno perto da variação de ±10% do dano (#92). Medido (variação no meio):
  soco no Oozaru nível 300, 366 sem arma → 389 com a Espada Z (+53 de ataque, +6%); nível 830, 1006 → 1040 com a Lâmina
  da Grande Cratera (+3%). No nível 1000 do God Mode a Espada Z vale +1,9% de ataque.
- **DECIDIDO (Pedro):** deixar o equilíbrio das armas como está por agora. **IDEIA-NÃO-DEFINIDO** para a rodada de
  balanceamento: arma em % do ataque (ex.: Bastão 10%, Manoplas/Luvas 5%, Espadas 20%, Lâmina 25%) ou números fixos
  maiores.
- Teste `tests/dano-arma.test.mjs`: sem arma → com arma soma o bônus no ataque e aumenta o dano (366 → 389 registrado).

## 8. Arte e animação

**DECIDIDO:** melhorar visual mantendo a jogabilidade considerada funcional pelo usuário; pernas com movimento visível; 16 quadros para mobs e quatro diagonais; estradas com curvas, pedras assentadas, skills compactas e atalhos legíveis; scroll para zoom.

**Pronto:** caminhada e ataque básico de Goku/SSJ, Saibaman, Sentinela e Guardião em16 quadros/ciclo. PNG RGBA com transparência. Guardião reutiliza Sentinela ampliada. As oito direções são S, SW, W, NW, N, NE, E, SE; diagonais dianteiras/traseiras usam folhas específicas em três quartos. Direções opostas espelhadas para manter consistência; não rotacionar sprite frontal para representar diagonal.

Não são spritesheets uniformes perfeitas: algumas saídas geradas do Goku têm17 colunas, mas o manifesto seleciona16 recortes distintos. O Saibaman diagonal usa partes válidas de uma folha e ataque em folha separada. **Não dividir PNG em grade presumida nem substituir nomes sem atualizar manifesto.** Cada quadro é `[sourceX,sourceY,width,height,anchorX,anchorY]`. Escala de desenho `alturaDesejada/referenceHeight`; âncora junto ao chão. Arquivos finais e dimensões estão no inventário ao fim; as dimensões são dos PNGs reais, não do tamanho do personagem em tela.

Goku desenhado com altura70; mob comum58, Guardião105 na chamada do jogo. Marcha por distância:

```js
cycle = ((travelled/stride + phase)%1 + 1)%1
frame = floor(cycle*16)%16
// stride: Goku96; Saibaman80; Sentinela80; Guardião136 unidades/ciclo
// phase do mob = (número do id %16)/16
```

A interpolação acumula distância realmente percorrida enquanto `moving`; teleporte>250 reinicia acumulador. Direção persiste ao parar. Ataque visual do jogador dura0.36 s; dano básico do servidor é imediato, portanto não afirmar sincronização perfeita dos 16 quadros do jogador com o instante de dano. Mobs: primeira metade do ciclo durante aviso, segunda metade durante0.32 s de recuperação após release; não altera dano/recarga. Os16quadros não significam16FPS: frequência depende de deslocamento e renderização.

Terreno usa texturas grass/earth, clareiras arredondadas e união suavizada em máscara de resolução4 com blur6px e limiar alpha128. Isso é visual; colisão continua em `OBSTACLES`. Árvores/pedras ordenadas por profundidade; pedra tem sombra de contato. Minimap acompanha entidades/câmera.

Escala do mundo de Namekusei (desde 28/10/2026; substitui as dimensões de mundo citadas acima): `ESCALA_MUNDO` e `ESCALA_CONSTRUCOES` em `public/shared/config.mjs`. **1 px da imagem do solo (4608×3072) vale `ESCALA_MUNDO` = 1,8 unidades**, então o mundo tem 8294×5530. Ela amplia terreno, regiões, chegada, posição do mercador, pontos de nascimento dos mobs, posição do chefe e a máscara de passagem. As posições continuam escritas em px da imagem (as mesmas das ferramentas) e passam por `naEscala`. **Não amplia** personagens (Goku 70), velocidades, alcances, tempos nem distâncias de interação. As casas e ruínas têm escala própria, `ESCALA_CONSTRUCOES` = 2 sobre o desenho original: o vão das portas fica com 1,0–1,1 vez a altura do Goku. Mudou uma das duas escalas? Gere o solo de novo com `ferramentas/assentar_casas.py`, com a largura das casas em px da imagem = w × ESCALA_CONSTRUCOES ÷ ESCALA_MUNDO, para terreiro e contato acompanharem. O save não guarda posição (o jogador sempre começa na Terra), então mudar a escala não exige migração.

**DECIDIDO (Pedro, 28/10):** mundo ampliado com personagens do mesmo tamanho; testado 2× e escolhido **1,8×**; casas na proporção aprovada no teste de 2×. Medido com o Goku nível 1 (velocidade 175): praça da Vila → entrada das Planícies 4,6 s (1×) → 8,2 s (1,8×); → centro das Planícies 10,6 s → 18,9 s. **Efeito conhecido, em aberto:** os mesmos 16 mobs nas Planícies ficam mais espalhados; em 10 min de caça automática a partir do nível 1, 277 mortes e nível 11 (1×) contra 108 e nível 7 (1,8×). Decidir se a quantidade de mobs aumenta.

HUD (desde 30/10/2026, pelo modelo do Pedro): o HTML fica em `public/index.html`; tudo o que mexe na página (atualizar barras, ligar botões, notificações, loja, janelas de mundo e caçada) fica em `public/client/hud.mjs`; `client/game.mjs` fica com mapa, rede, teclado, joystick e minimapa. Na HUD, `$` devolve um elemento vazio quando o id não existe e avisa no console uma vez por id: dá para tirar ou trocar peças sem derrubar o jogo, e os avisos listam o que falta ligar. Tamanho: tudo em múltiplos de `--u` = 1px × `--e`, com `--e` = min(largura/1600, altura/950) entre 0,6 e 2,2. Faixas: abaixo de 1400px os menus ficam só com ícone; abaixo de 1100px viram o botão ≡ e o chat some. Celular fica para depois (decisão do Pedro). Minimapa mostra a região em volta do jogador (decisão do Pedro), não o planeta inteiro. Teclas novas: 6 = Semente, 7 = Recuperar Ki (R e Q continuam). O canvas `#world` **precisa** de `image-rendering:pixelated` (sem isso a pixel art borra em tela Retina). Ícones em emoji são provisórios; das telas dos menus só Loja e Mapa existem.

Câmera e zoom (desde 28/10/2026): todos os valores ficam em `CAMERA`, em `public/render/camera.mjs`; para calibrar, mexer só ali. Zoom de 80% a 200%, padrão 100%. Roda: `z'=clamp(z*exp(-deltaPixels*0.0012),0.8,2)`, linhas×16, páginas×600; botões −/+ dividem/multiplicam por 1,2.

O campo de visão é medido em **unidades do mundo**, não em pixels de tela: com zoom 100%, qualquer tela mostra a mesma área de mundo (1200×750 = 900 mil unidades²), com teto de 1300 no lado maior e piso de 600 no lado menor; o piso vence o teto. Escala = `min(max(√(largura·altura/900000), ladoMaior/1300), ladoMenor/600) * zoom`. Clique converte pela câmera e escala atuais.

**DECIDIDO (Pedro, 02/12/2026, ajusta o parágrafo abaixo): a câmera PARA ONDE O DESENHO DO MAPA ACABA.** A câmera
sempre centralizada (#165) mostrava fundo liso além do desenho em 13 das 18 áreas (auditoria em todos os pontos
andáveis, tela 1920×1080: Floresta do Sudeste até 71% da tela, Vila Namekiana e Porunga ~45%, Clareira, Floresta Seca,
Planícies Vermelhas, Campos de Lava, Neve, Cratera de Nail, Cânions, Campo de Batalha, Descampado, Deserto). Agora:
centralizada no personagem e presa ao retângulo da imagem do chão (`retanguloDoDesenho`: o chão da área na Terra
Selvagem, o planeta inteiro em Namek/Vegeta). Auditoria depois: 0 pontos com faixa lisa em telas de computador (zoom
100% e 80%) e todas as chegadas centralizadas. Única exceção: celular em pé na Clareira do Centro (desenho de 982 de
altura, mais baixo que a tela), que já acontecia antes; celular fica para depois.

**DECIDIDO (Pedro, 02/12/2026), substitui a câmera presa à área de 03/11:** a câmera fica **sempre centralizada no
personagem**. Antes ela parava na borda da área da hunt; como os portais de chegada ficam perto da borda, o personagem
saía do centro e o portal sumia da visão (relato no Discord, Planalto do Porunga). Agora, perto da borda, aparece o resto
da arte do mapa além dela (que não dá para andar) e, fora do mundo inteiro, a cor de fundo do planeta (`PLANETS[].fundo`).
`cameraView(position, width, height, zoom)` não recebe mais limite; o minimapa continua recortado na área.

**DECIDIDO (Pedro, 28/10):** câmera mais próxima da ação e limitada: monitor grande não vê mais mapa que notebook, e o jogador descobre o cenário avançando nas hunts, sem ver uma região inteira afastando a câmera. **DECIDIDO:** piso de 600 no lado menor, para nenhum ataque vir de fora da tela (Sentinela ataca de 235, mob percebe a 300). Efeito aceito: celular e tablet passaram a ver um pouco mais de mapa do que na versão anterior. Os demais números (área 1200×750, teto 1300, zoom 0,8–2) são calibração provisória.

| Tela | Zoom 100% | Zoom 80% (máximo afastamento) |
|---|---|---|
| Notebook 1366×768 | 1265×711 | 1582×889 |
| Monitor 1920×1080 ou 2560×1440 | 1265×712 | 1581×889 (antes: até 3751×2110) |
| Ultralargo 3440×1440 | 1433×600 | 1792×750 |
| Celular em pé 390×844 | 601×1300 | 751×1625 |

**Falta:** sequências próprias de16quadros para morte, esquiva, item, interação e habilidades especiais; demais personagens; arte exclusiva de chefe; polimento de alinhamento/consistência; integração de `idle-dbz-assets`. Não confundir efeitos de energia já desenhados no Canvas com sequência completa de16sprites para cada técnica.

### Ícone da Carne de Dinossauro — 01/12/2026

- Ramo `feature/icone-carne-dinossauro`, a partir da main #155.
- **DECIDIDO (Pedro):** o ícone do item `carne-dinossauro` é a arte do Pedro (`Dinosaur_Meat.png`, 1254×1254, fundo
  magenta). Substitui o ícone provisório recortado da folha do T-Rex.
- **IMPLEMENTADO:** a arte foi só recortada (fundo magenta conectado à borda vira transparente; na franja de 2 px o
  magenta é desmisturado) e reduzida para 144×144 com a mesma margem dos outros ícones (lado maior de 134 px). Cores
  preservadas. Arquivo: `public/assets/inventario/novos/carne-dinossauro.png`. O caminho continua saindo do catálogo
  (`icone` = `/assets/inventario/novos/<id>.png`), então mochila, loot no chão, Loot Tracker, Hunt Analyzer, Bestiário
  e barra de consumíveis usam a arte nova sem outra mudança de código.
- **VERIFICADO no navegador** (cópia separada, conta dev nível 50, Vale da Cachoeira): mochila, Loot Tracker e carne
  caída no chão (mochila cheia para o drop ficar no chão), com e sem zoom.
- `npm run check` passou. `npm test`: 36 falhas, as **mesmas que já existem na main #155** (formas/God Mode, catálogo de
  técnicas, vegeta-lava etc.); nenhuma tem relação com este ícone.

## 9. Salvamento

`data/save.json` no computador que roda o servidor; escrita em `save.tmp`, seguida de rename para `save.json`. Auto-save a cada5000ms, botão Salvar e encerramento normal SIGINT/SIGTERM. Arquivo JSON associa token da sessão ao resultado de `exportPlayer`:

```js
{name,level,xp,x,y,hp,ki,zeni,inventory,kills,bossKills,foodUntil,seedReady,kiReady}
```

Não persiste mundo completo: mobs, loot no chão e projéteis reiniciam. Também não persiste transformação, cooldowns de skills, configuração de automação, alvo ou sessão autenticada de produção. Stats são recalculados do nível.

Navegador: `sessionStorage['dbi-session']`; `localStorage['dbi-last-session']` e `['dbi-name']`. Abrir aba adicional com token já em uso cria outro personagem. Mudar dispositivo, origem/porta ou limpar armazenamento pode impedir acesso ao save mesmo com `save.json` preservado. O token não deve ser publicado.

Atualizar: salvar → parar servidor → copiar pasta `data` real para backup → extrair novo código separado → copiar `data` para a raiz nova → abrir no mesmo navegador/origem. Transferir `save.json` ao Mac não transfere automaticamente token do navegador do Windows. Procedimento seguro de importação entre dispositivos ainda não implementado.

## 10. Funcionamento, problemas e bugs conhecidos

### Suíte verde de novo — 01/12/2026

- Ramo `fix/testes-da-main`, a partir da main #155: as 37 falhas que a main tinha (36 fixas + 1 intermitente) eram
  **testes que não acompanharam o jogo**, não erros de jogo. `npm test` 1051/1051.
- Formas por vocação: `FORMAS` tem as formas do Vegeta (#121/#122); os testes de transformação usam a vocação de cada
  forma e a escada é a do Goku (`formasDaVocacao`). Vocações jogáveis: Goku, Vegeta e Boo; o Vegeta tem atributos
  próprios. Aba Técnicas conferida por vocação (inclui e exclui), tolerando técnicas novas. `drawGoku` sem `forma` usa a
  skin (o snapshot sempre manda `forma`). God Mode só entrega item premium em desenvolvimento (`beneficiosDeTeste`) e o
  peso compara com tolerância. Passe: o nível 1 gratuito dá a skin Goku Natalino, não 50 Zeni. Testes de HUD: `dataset`
  no diálogo falso e `Image` simulado. Cura concorrente: o laço do servidor fica congelado durante a medição (a
  regeneração de Ki entrava sob carga).
- **Pendência real (IDEIA-NÃO-DEFINIDO):** no Campos de Lava, um poço de lava encosta no sul da zona segura da chegada e o
  único corredor entre o bolsão a oeste e o resto da hunt tem ~30–45 unidades, menos que a célula da grade de busca (~43,
  `PASSO_GRADE` 4). O Auto Hunt não acha rota leste→oeste em volta da chegada. O teste passou a usar norte↔sul nessa hunt.
  Corrigir pede grade mais fina (custo de CPU) ou repintar a máscara; decisão do Pedro.
  **RESOLVIDO em 21/12/2026 (Pedro):** a fresta era diagonal, entre a ponta do poço de lava e o canto da zona segura
  (~50 unidades); subir a chegada 10 px (18 unidades; `chegada.y` 1540 → 1530) abriu a passagem na grade. A borda de
  pedra estreita e sem saída abaixo do bolsão (x 5119–5260, y 2894–3067 no mundo; 73 células) virou bloqueio direto na
  máscara (sem a suavização de `assar_pintura_mapa.mjs`, que mexeria no mapa todo). Rejeitado: grade fina de reserva
  (resolvia sem mexer no mapa, mas a rota até a tripa ia de ~1 ms para ~40 ms e a montagem da hunt de 0,8 s para
  1,7 s). O teste da zona segura voltou a usar leste↔oeste na Lava e ganhou um teste do bolsão.
  **Cânions, mesmo caso (21/12/2026):** varredura de todas as hunts (pontos alcançáveis a pé sem rota do Auto Hunt)
  achou o bolsão ao sul da chegada dos Cânions e o cânion sem saída que desce dele (18 de 462 pontos amostrados): a
  entrada leste era uma fresta diagonal no canto sudeste da zona segura e a oeste um corredor de 35–45 unidades sob um
  bloco de pedra. Chegada subiu 10 px (`chegada.y` 755 → 745). As outras hunts só têm cantinhos soltos (0–4 pontos).

**Verificado nesta passagem:** `npm run check` e19testes passaram em Node24.22.1. Há testes de cura/recarga, XP, peso, PvP, transformação, caça, duas conexões HTTP, diagonais, sincronização de mobs, zoom e manifestos. Documentação histórica registra testes visuais no navegador e recuperação de save0.3→0.4 com sessão, nível, XP e itens preservados. Não foi feita nova sessão visual nesta passagem documental.

**Incidente conhecido de entrega:** ZIP anterior incompleto; reenviado. Esta entrega testa CRC, extração e igualdade de bytes. Isso não altera o gameplay.

**Limitações reais, não bugs novos reproduzidos:** só Goku; mundo pequeno; arte ainda de protótipo; chefe reaproveita arte; falta animação de todas as ações; sem login/contas de produção, servidor publicado ou carga testada; toque não testado em aparelho físico; pathfinding é desvio local e pode demandar revisão; sem ganho offline.

**Pontos identificados por leitura, ainda sem correção nesta entrega:**

- `move()` marca `moving` pela intenção mesmo se colisão impedir deslocamento; o acumulador de distância evita avançar marcha sem deslocamento, mas flag não é prova de movimento real.
- `save()` captura erro e o endpoint ainda pode responder `{ok:true}`; investigar retorno de falha antes de afirmar salvamento robusto.
- JSON de save inválido é silenciosamente ignorado no carregamento (`catch {}`); não há migração/versionamento/backup automático do save.
- Multiplicador0.35 de velocidade carregando Kame é aplicado ao movimento manual, não a toda condução automática.
- XP no nível100 pode crescer em memória, mas é limitado no carregamento; comportamento de teto precisa ser definido.
- Timers absolutos expiram desconectado, sem ganho offline; UI de “repouso” do Ki não corresponde estritamente a estar parado.
- O ataque básico do jogador aplica dano antes de completar a animação de0.36 s; refinamento visual pendente.

Não foi relatado outro bug de gameplay reproduzido após o reenvio. Ausência de falha nos testes não significa inexistência de bugs.

### Kamehameha do Cell com a arte do Galick Gun — 18/12/2026

- **DECIDIDO (Pedro):** substitui a decisão de 01/12/2026 abaixo. A folha do Kamehameha do Goku "quebrava" no Cell
  (o raio encolhido e a explosão saindo depois do raio). O Kamehameha do Cell Perfeito passa a usar a arte do **Galick Gun
  do Vegeta**: carga no aviso, raio das mãos até o alvo (cresce em 0,4 s, segura e se desfaz) e o impacto (explosão e
  fumaça), tudo com a versão 5 da folha e os mesmos tempos do Vegeta (`desenharGalick` / `desenharImpactoGalick`).
  Continua se chamando Kamehameha; o servidor não mudou. As mãos medidas (`MAOS_CELL`) continuam valendo.
- O tiro de Ki comum do Cell Perfeito sai da mão na direção do disparo (`desvioTiroMob`, `MAO_TIRO_MOB`) e vai até o alvo.
- **VERIFICADO:** luta real no navegador (cópia separada, God Mode) com o raio roxo saindo das mãos e o impacto no Dev.

### Kamehameha do Cell com a arte do Goku — 01/12/2026 (substituída em 18/12/2026)

- Ramo `fix/kamehameha-do-cell`, a partir da main #155.
- **DECIDIDO (Pedro):** o Kamehameha do Cell Perfeito usa **a mesma folha e a mesma animação do Kamehameha do Goku**,
  sem arte nova e sem mudar as cores (antes era um traço azul desenhado por código).
- **IMPLEMENTADO (apresentação):** `public/render/vfx/kamehameha-cell.mjs`. Carga no aviso (quadros 0–3 da folha nas mãos,
  como a carga do Goku), raio com o maior estágio do Goku (200) das mãos do Cell até o alvo e a explosão de impacto do
  Goku no contato. O raio é guardado no cliente até o último quadro, mesmo depois que o golpe some do servidor. Para trás
  (norte), o raio fica atrás do corpo, como no Goku. `desenharKame` ganhou três ajustes opcionais (`alcanceAlvo`,
  `escalaCorpo`, `alturaMao`); sem eles (o Goku) o desenho é idêntico ao de antes. O alcance leva o raio até o alvo
  repetindo o corpo do raio entre a origem e a ponta, sem esticar a arte.
- **Explosão de contato (ajuste pedido pelo Pedro no print):** a explosão do Goku (192, 16 quadros de 0,08 s) se abre
  sobre o raio e sumia dentro do raio mais grosso do Cell; passou a escalar pelo corpo (`escalaCorpo` também no impacto) e o
  contato fica na borda do corpo do alvo (12), como o Goku faz com `distanciaContatoKame`. O raio guardado no cliente só
  some quando a explosão termina (`fimDoFeixeCell`), como o Kamehameha do Goku no servidor; antes ela era cortada no meio.
- **Corpo do Cell nas 8 direções:** escala do raio = altura do Cell / altura do Goku (92/70). A origem é a energia que a
  própria folha da pose do Kamehameha do Cell já mostra nas mãos, **medida em cada uma das 8 direções** (`MAOS_CELL`,
  medida na prévia `/kamehameha-cell.html?corpo=1`); a escala simples da mão do Goku deixava o raio nascendo abaixo da
  energia ao sul. Direção: da mão até o alvo. Comprimento: até o alvo.
- **Servidor:** o golpe continua TARGET (persegue e acerta; regra do Pedro para golpe de chefe) e agora **chega em 0,4 s**
  (`CELL_PERFEITO.kameTempoVoo`, = 5 quadros, quando o raio da arte fica do tamanho máximo) em vez de voar a 520/s; a
  pose do Cell segura até o fim do raio (`kamePose` 0,96 s). Dano, aviso, alcance e recarga não mudaram.
- Prévia nova: `/kamehameha-cell.html` (Goku × Cell nas 8 direções, quadro a quadro). Teste novo
  `tests/kamehameha-cell.test.mjs`.
- **VERIFICADO:** `npm run check` passou; `npm test` 1055 testes, falhas = as da main. Navegador: prévia das 8
  direções e luta de verdade contra o Cell Perfeito (cópia separada, God Mode, Cell parado só para fotografar) com o
  raio saindo das mãos e explodindo no Dev.

## 11. Ideias em aberto e alternativas descartadas

| Assunto | Classificação e motivo |
| --- | --- |
| HP regenerando gratuitamente | Substituído pela decisão de comida temporária; não reintroduzir sem pedido |
| Gastar várias sementes seguidas sem intervalo | Rejeitado explicitamente: anula dinâmica da batalha |
| Distribuição manual de atributos | Rejeitada pelo modelo de crescimento automático por classe |
| PvP em qualquer lugar | Fora da decisão: restrito a regiões específicas |
| Copiar tema/personagem Naruto | Referência visual apenas; jogo deve ser adaptado para Dragon Ball |
| Ciclo curto/deslizamento sem pernas | Insatisfação explícita; usuário pediu16quadros e diagonais |
| Estradas em ângulo reto, pedra flutuando, barra extensa | Insatisfação visual explícita; tratado na0.3, continuar refinando se necessário |
| Phaser + TypeScript e Colyseus | Sugestões iniciais não adotadas para entregar protótipo sem dependências; migração futura possível, não decidida |
| Kaioken, Genkidama, concentração de Ki | Ideias de repertório; regras, custos e marcos não definidos |
| Transformação automática e prioridades de técnicas | Ideias; ativação manual SSJ e automação simples já existem, interface completa não existe |
| Economia definitiva, duração/tiers de comida, sementes e obtenção | Valores de teste existem, aprovação final não definida |
| Classes adicionais, equipamentos, troca entre jogadores | Desejo/possibilidade futura, especificações não definidas |
| Mapas baseados em cenários do anime / novos lotes de tiles | Trabalho de arte externo em andamento; não integrado nesta base; escolher lote final e validar arquivos |
| Publicação, ganhos offline, endgame e monetização | Não definidos; sem compromisso de escopo ou data |

## 12. Próximos passos por prioridade

**PROPOSTA de execução, não nova decisão do usuário:**

1. Claude abre este pacote no Mac, lê `CLAUDE.md`/esta passagem, roda checks/testes e confirma jogo e prévia local. Preservar save antes de qualquer mudança.
2. Estabelecer repositório Git único e baseline0.4.0; fazer inventário de eventuais mudanças que existam só em outros computadores antes de sobrepor pastas.
3. Inspecionar o pacote `idle-dbz-assets_v1.zip` e lotes aprovados de chão/vegetação; definir quais substituirão terreno e objetos. Importar em tarefa separada, mantendo colisão e escala coerentes.
4. Revisar alinhamento dos sprites e as diagonais na prévia e no mapa; só depois expandir outras ações/classes. Não presumir que16quadros de caminhar resolvem todas as animações.
5. Tratar confiabilidade/importação do save e os pontos da seção10, com testes direcionados e migração quando necessária.
6. Ajustar pathfinding e experiência de toque após observar problemas reais; testar em aparelho físico.
7. Discutir próximos personagens, marcos e economia com o usuário; adicionar conteúdo com metas e números aprovados, em vez de inventar sistemas de prestígio/missões.
8. Planejar hospedagem/autenticação/segurança e direitos de uso caso publicação venha a ser decidida.

## 13. Divisão de trabalho e transferência de mudanças

**PROPOSTA:** Claude Code implementa e executa no Mac; ChatGPT ajuda a definir regras, revisar diffs, investigar bugs, planejar conteúdo e produzir/revisar artes/documentação. O usuário decide prioridades e mudanças de design. Isso não cria comunicação automática entre os agentes: cada um só vê os arquivos/contexto que recebe.

Preferir um Git remoto único (serviço não definido). Não foi criado remoto nesta entrega. Inicialização opcional no Mac, depois de verificar que a pasta ainda não é um repositório:

```bash
git init
git add .
git commit -m "Base Dragon Ball Idle 0.4.0 e passagem"
git tag v0.4.0
```

Em cada tarefa: partir de commit conhecido; criar branch (`git switch -c melhoria/nome-curto`); implementar um escopo; rodar `npm run check` e `npm test`; validar no navegador o que mudou; atualizar documentação/versão quando pertinente; gerar commit com resumo. Não usar `git reset --hard` nem sobrescrever save para resolver divergências. Não editar simultaneamente o mesmo arquivo em cópias sem sincronização.

Passar do Claude para o ChatGPT: enviar ZIP atualizado sem `node_modules`, `data` ou segredos; incluir commit-base, commit final, arquivos alterados, resultados dos checks, bugs/limites e captura do resultado quando útil. Alternativa: patch textual com `git diff COMMIT_BASE..COMMIT_FINAL` para código/documentação; para PNGs alterados, enviar também os binários (ou usar patch binário explicitamente). Não usar só patch textual para transportar artes.

Passar do ChatGPT para o Claude: entregar este documento + ZIP/patch + lista do que foi alterado e base de versão. Claude compara `git status` e diffs antes de aplicar. Se não houver Git: parar as edições, criar backup datado, manter changelog e copiar apenas alterações conferidas; nunca misturar dois ZIPs sem comparar arquivos. Versionar `package.json`, texto da UI e health endpoint juntos quando houver nova versão de jogo.

Save e código são transferências distintas. Fazer backup de `data/` fora do repositório. Não enviar o save real ou tokens a repositório público. O inventário SHA256 do pacote permite conferir integridade dos arquivos, mas não substitui histórico Git.

**Primeira instrução sugerida ao Claude:** “Leia CLAUDE.md e docs/processo/PASSAGEM_CLAUDE.md. Rode npm run check e npm test; inicie npm start e confira /animacoes.html. Não mude regras de balanceamento nem integre assets sem descrever o plano e preservar as decisões. Liste qualquer divergência entre esta base e meus arquivos locais antes de mesclar.”

## Apêndice A — inventário real de sprites e texturas

A tabela a seguir é extraída dos PNGs entregues. Os arquivos sem sufixo16 de versões anteriores podem ser legados; o manifesto e `art.mjs` determinam quais são consumidos. Não apagar `goku-sheet.png` nem estáticos de fallback só porque existem folhas novas.

| Arquivo em public/assets/ | Dimensões px | Bytes |
| --- | --- | --- |
| alien-attack-16.png | 1774 × 887 | 2480125 |
| alien-attack.png | 1774 × 887 | 1319904 |
| alien-diagonals-16.png | 1254 × 1254 | 2336886 |
| alien-walk-16.png | 1774 × 887 | 2307755 |
| alien-walk.png | 1774 × 887 | 1242558 |
| alien.png | 1254 × 1254 | 688764 |
| earth.png | 1448 × 1086 | 2254837 |
| goku-attack-16.png | 1774 × 887 | 2201763 |
| goku-attack.png | 1774 × 887 | 1026823 |
| goku-diagonals-16.png | 1254 × 1254 | 1849159 |
| goku-portrait.png | 1290 × 1219 | 477437 |
| goku-sheet.png | 1254 × 1254 | 1269811 |
| goku-walk-16.png | 1774 × 887 | 2060158 |
| goku-walk.png | 1774 × 887 | 860733 |
| grass.png | 1536 × 1024 | 2410075 |
| rock.png | 1536 × 1024 | 997946 |
| saibaman-attack-16.png | 1774 × 887 | 1926348 |
| saibaman-attack.png | 1774 × 887 | 1124486 |
| saibaman-diagonals-attack-16.png | 1774 × 887 | 1650973 |
| saibaman-diagonals-walk-16.png | 1254 × 1254 | 2051929 |
| saibaman-walk-16.png | 1774 × 887 | 2361136 |
| saibaman-walk.png | 1774 × 887 | 1179277 |
| saibaman.png | 1254 × 1254 | 378871 |
| ssj-attack-16.png | 1774 × 887 | 2664079 |
| ssj-attack.png | 1774 × 887 | 1175342 |
| ssj-diagonals-16.png | 1254 × 1254 | 2205250 |
| ssj-walk-16.png | 1774 × 887 | 2562908 |
| ssj-walk.png | 1774 × 887 | 1044870 |
| tree.png | 1343 × 1171 | 1240321 |
| vendor.png | 1244 × 1264 | 602132 |

## Apêndice B — completude da entrega

O ZIP contém código, inicializadores, instruções, configurações existentes, testes, todos os PNGs locais e esta passagem. Não inclui node_modules, sessão de teste, .git, caches, dados do usuário ou dependências externas. O pacote idle-dbz-assets não é uma dependência desta versão e continua separado, pendente de integração. O histórico detalhado de decisões está em docs/processo/CONCEITO.md.

**Mochila / inventário (04/11/2026, ramo `inventario`).** O menu Mochila do topo, o cartão de peso da HUD e a tecla **B** abrem a janela `#mochilaDialog` (Esc ou ✕ fecham). Ela **não é modal**: o jogo segue andando por trás (o `keydown` de `client/game.mjs` só para com outra janela aberta, `dialog[open]:not(.mochila)`). Visual no modelo do ChatGPT aprovado pelo Pedro: painel translúcido da HUD, moldura dourada, peças de borda azul, tudo em `--u`. **30 espaços** (`CONFIG.mochilaSlots`, ajustável); cada tipo de item ocupa um espaço com a quantidade; clicar num consumível usa (presunto, poção de Ki, sementes por potência). Abas filtram por tipo (equipamento, consumível, material). **Equipamento ainda não existe no jogo:** os 10 espaços em volta da silhueta só mostram o ícone fantasma do tipo. Silhueta e ícones em `public/assets/hud/mochila/`, recortados da imagem do ChatGPT por `ferramentas/recortar_mochila.py`; a posição de cada espaço segue a caixa na imagem (`SLOTS_EQUIP` em `client/hud.mjs`). Ícones dos itens em emoji, provisórios. A janela fica à esquerda, no vão entre o cartão do jogador e as pílulas de comida/conexão (lugar escolhido pelo Pedro, 04/11): `encaixarMochila` põe o topo logo abaixo do cartão e, se não couber, encolhe tudo por igual (`--m`; dentro da janela as medidas são `--um` = `--u` × `--m`).
# Safe zones nas hunts — 07/11/2026

Pedido implementado: proteção permanente no quadrado de chegada de todas as oito hunts, sem causar nem receber dano; entrar nele remove o aggro e cancela Kamehameha em carga. Auto caça sai por rota caminhável antes de selecionar inimigos, inclusive sem mobs próximos. O servidor valida a proteção para socos, projéteis e áreas. O chão mostra rachaduras nas cores do terreno, sem desenhar sobre a água. O aviso “SAFE ZONE” fica abaixo da HUD superior, centralizado; ao sair, desaparece com fade de 0,75 s. Renascimento usa a mesma chegada protegida.

Valor provisório: quadrado de 180 × 180 unidades, centrado na chegada. Mantida a proteção breve de chegada existente. Nenhuma alteração de atributos ou balanceamento dos mobs.

Atualização das safe zones (07/11): inimigos não nascem nem renascem dentro do quadrado. A distribuição, os sorteios/fallbacks de chefes e `Game.addMob` validam o ponto; posições antigas de renascimento são corrigidas para um ponto caminhável fora dele, com margem provisória de 24 unidades. A auto caça usa uma grade de navegação própria que bloqueia o quadrado com folga, inclusive nas arestas e na simplificação dos segmentos: perseguição e patrulha contornam a área e não tentam atravessá-la. A movimentação automática também recusa passos para dentro, e invalida a rota ao passar do modo de saída para o de caça. Ativar auto caça dentro da safe zone ainda permite sair; controle manual, portais, dano e proteção mantêm as regras anteriores. Cobertura de contorno e renascimento nas oito hunts em `tests/safe-zone.test.mjs`.


### HUD: trava de posição e arrasto pelo cabeçalho — 08/11/2026

Pedido do Pedro: janelas com cadeado no cabeçalho (na mochila, ao lado de minimizar), com preferência persistida por janela no navegador. A trava impede arrastar e restaurar posição por duplo clique. Cabeçalhos substituem as bolinhas de arrasto do minimapa, automação, personagem e alvo. A mochila preserva a posição manual ao minimizar e reabrir.


## Kamehameha: alvo selecionado e impacto com dano fragmentado — 08/11/2026

- **DECIDIDO, revisão do Pedro:** Kamehameha passa a ser target: exige mob selecionado na HUD, vivo, na mesma hunt, fora da safe zone e no alcance do estágio. Sem alvo válido, não consome Ki nem inicia recarga. Mantém o alvo do início da carga, acompanha seus movimentos e não é interceptado por outro mob. Alvo morto ou que sai da hunt cancela o disparo antes do impacto.
- **DECIDIDO:** alvo principal recebe dano completo; uma parcela adicional equivalente ao dano base é dividida igualmente entre os demais mobs na área do impacto. Defesa e arredondamento existentes são aplicados por mob. Não há redistribuição da parcela não utilizada quando não existem secundários.
- **SUBSTITUÍDO:** a regra anterior de primeiro mob na linha e os três SQMs atrás não se aplicam mais. A área atual segue a silhueta acumulada dos 16 quadros da sprite: extremos dos pixels com alpha ≥ 32 por linha, incluindo os espaços entre esses extremos. Transformação inversa do desenho (escala, espelhamento e rotação) executada no servidor. O centro do mob precisa estar nessa área. O alcance do estágio limita o alvo principal; a explosão cobre a área da sprite, inclusive quando essa se estende além desse alcance.
- **IMPLEMENTADO:** alcance de 4/6/8/10/12 tiles de 32 unidades, níveis 1/20/50/100/150+. Custo, recarga, multiplicadores e fórmula de dano preservados. Sem PvP, dano entre hunts ou dentro da safe zone. Dano de impacto aplicado uma vez.
- **ARTE DO PEDRO:** `kamehameha_impacto.zip`, PNG RGBA original 1024×1024, grade 4×4, sem alteração de cores. 16 quadros a 80 ms, tamanho visual de 192 unidades. Feixe recortado no contato; impacto mantém posição e direção após colisão, mesmo se o personagem virar ou o alvo morrer.

- **VERIFICADO:** 356 testes passaram e `npm run check` passou. Inclui seleção obrigatória, acompanhamento do alvo, ausência de interceptação, dano completo/fragmentado, silhueta nas oito direções, alvos sobrepostos e isolamento entre hunts. Conferência visual no Chrome nas oito direções; servidor reiniciado em http://localhost:3000.


### Auto Hunt: carga antecipada do Kamehameha — 08/11/2026

- **PEDIDO DO PEDRO:** iniciar carga durante a aproximação para soltar assim que o alvo entrar no alcance, sem esperar corpo a corpo.
- **IMPLEMENTADO:** somente a carga automática pode iniciar fora do alcance, até `alcance do estágio + 20 + mobilidade × 0,65` unidades, enquanto o jogador se move. Seleção da Auto Hunt com técnicas ativas alcança no mínimo essa margem (mantém mínimo anterior de 350). Uso manual continua exigindo alvo no alcance.
- Feixe só sai após 0,65 s e quando a distância à borda do corpo do alvo cabe no alcance real. Se chegar antes, a carga fica pronta aguardando, mantendo visual de carga sem feixe prematuro. Ao disparar, relógio da animação inicia no primeiro quadro de feixe, mesmo após espera longa.
- Alvo inválido, mudança de alvo da Auto Hunt, desligamento da caça e safe zone cancelam a carga automática. Mantidos custo, cooldown, dano, mira target e fragmentação de impacto.
- **MEDIDO:** com mob parado e simulação a 10 ms, distância de saída do feixe antes → depois: nível 3, 49 → 146; nível 20, 73 → 208; nível 50, 120 → 269 unidades. Mesmos cenários e atributos.

- **VERIFICADO:** 362 testes passaram; `npm run check` passou. Conferência visual no Chrome registrou carga a 264 e disparo a 146 unidades no nível 3. Servidor reiniciado para teste em http://localhost:3000.


## Auto Hunt: raio de seleção de 700 unidades — 09/11/2026

- **DECIDIDO PELO PEDRO:** raio base da seleção automática aumenta de 350 para 700 unidades (aproximadamente 22 SQMs). Configuração centralizada em `CONFIG.autoHuntRaio`.
- O novo raio vale com técnicas automáticas ligadas ou desligadas; a preparação do Kamehameha continua usando o maior entre esse raio e sua margem de aproximação. Alcance e aggro próprios dos mobs, alcance das técnicas, exclusão de chefes, safe zones, prioridade do mob próximo e validação de caminho preservados.
- Não havia branch ou PR aberta de aggro: o trabalho antigo já estava integrado à main. Nova branch `feature/alcance-auto-hunt`, baseada em `origin/main` atualizada.
- **COMPARAÇÃO:** simulação com semente 12345, passo de 100 ms e cinco minutos em cada hunt, personagem no nível mínimo, itens iniciais e Auto Hunt ligada. População restrita à hunt simulada. São cenários individuais de regressão, não médias estatísticas; raio maior altera rotas, encontros e sobrevivência.

| Hunt | Nível | Abates antes → depois | Mortes antes → depois |
| --- | --- | --- | --- |
| inicial | 1 | 84 → 102 | 0 → 0 |
| media | 10 | 49 → 16 | 0 → 1 |
| dificil | 20 | 27 → 25 | 1 → 1 |
| vegeta-planicies | 30 | 2 → 2 | 1 → 1 |
| vegeta-canions | 36 | 2 → 1 | 1 → 1 |
| vegeta-floresta | 42 | 1 → 1 | 1 → 1 |
| vegeta-lava | 48 | 1 → 4 | 1 → 1 |
| vegeta-cratera | 54 | 0 → 0 | 1 → 1 |

- **VERIFICADO:** 364 testes passaram, `npm run check` passou e servidor reiniciado em http://localhost:3000. Testes novos confirmam aquisição a 600 unidades com técnicas ligadas/desligadas e rejeição de mobs fora do raio, mortos, em safe zone ou de outra hunt.


## Gogeta com arte própria — 02/12/2026

- Ramo `feature/gogeta-aparencia`. **DECIDIDO (Pedro):** as folhas `Gogeta_Base_5_Folhas.zip` (Gogeta de cabelo preto)
  são a aparência da **transformação Gogeta do Goku** (nível 700, 1 h). Originais em `~/idle-dbz/referencias/gogeta-base/`.
- **IMPLEMENTADO:** parado, andar, soco e rajada recortados com `fatiar_caminhada.py` (halo, magenta; 0 pixel magenta
  sobrando) em `public/assets/goku/gogeta/`, módulos `goku-gogeta-*.mjs` e `FOLHAS_GOKU_GOGETA`. `drawGoku` usa essas
  folhas na forma `gogeta` (antes caía nas do Super Saiyajin); Vegetto continua nas do SSJ. Escala pela altura de
  referência (270, como o Goku de 253 → corpo ~7% maior, Gogeta é mais alto).
- **Caminhada refeita (02–03/12):** a primeira folha repetia o mesmo pé nos quadros 2 e 4 (parecia pular num pé só);
  a nova (`02_Caminhada_v2.png`, prompt com o Goku base como molde) alterna contato direito, passagem, contato esquerdo,
  passagem.
- Kamehameha e Genki Dama do Gogeta chegaram no mesmo dia (prompt em `prompts-chatgpt.md`) e entraram: as seis poses
  são próprias. A folha **Purificador de Almas** ficou guardada para a técnica futura
  (IDEIA-NÃO-DEFINIDO: dano, custo e efeito a definir pelo Pedro).
- Testes: automáticos de espelho/âncora das 4 folhas e `tests/goku-gogeta.test.mjs`. `npm test` 1077/1077. Navegador:
  Dev nível 800 transformado — parado, andando, rajada e caçando com a arte nova.

## Purificador de Almas (Gogeta) — 02/12/2026

- Ramo `feature/purificador-de-almas`, **em cima de `feature/gogeta-aparencia`** (usa a folha 05 do Gogeta).
- **DECIDIDO (Pedro):** técnica **só na forma Gogeta** do Goku; **×35 do ataque, 60 Ki, recarga de 15 s** (PROVISÓRIO);
  esfera que **persegue o alvo selecionado** e sempre acerta (alcance 10 tiles); **só dano** por enquanto.
- **Arte:** pose de carga/lançamento = folha 05 do Gogeta (colunas 0–2 a esfera cresce, 3 lança); esfera em voo
  (16 quadros, loop) e impacto **só da parte A** (8 quadros: estouro, espiral e anel; a parte B, com o pilar de luz subindo, saiu a pedido do Pedro) do ChatGPT, prompt em `prompts-chatgpt.md`. Vieram em fundo
  preto: na integração o preto virou transparência (alfa = luz máxima, cor dividida pelo alfa), porque em modo de soma o
  arco-íris ficava lavado sobre o chão claro. Ícone: esfera na moldura dourada da Cura.
- **IMPLEMENTADO:** `public/shared/tecnicas/purificador.mjs`; servidor `iniciarPurificador` / `atualizarCargaPurificador` /
  `atualizarPurificador` (carga 0,75 s, voo 620/s, impacto 0,64 s); cliente `public/render/vfx/purificador.mjs` (voo
  escala .34; impacto centrado no meio do corpo do mob e no tamanho dele — Pedro, 03/12: antes saía em cima da cabeça) e pose no `drawGoku`. Catálogo/aba Técnicas (só Goku, disponível no
  Gogeta), detalhe, recarga na barra e combo do Auto Hunt.
- **VERIFICADO:** `npm test` (teste `purificador`); navegador com mobs parados (só na prévia): esfera saindo da mão,
  voando até o Estegossauro, clarão, espiral e anel.

## Goku base e espelho das folhas — 09/11/2026

- Branch `feature/espelho-direcoes`, criada a partir de origin/main no repositório solicitado `~/idle-dbz/jogo`; desenvolvimento e prévia em worktree separado, sem copiar o save original.
- **ARTE DO PEDRO:** cinco PNGs de `goku_base_5_folhas.zip`: parado, andar, soco, rajada de Ki e Kamehameha. Recortados pelo `fatiar_caminhada.py` e módulos gerados pelo `gerar_modulo.py`. Atlas transparentes e JSONs em `public/assets/goku/base/`; registro em `art/goku-base.mjs`. Não foram criadas artes espelhadas.
- Goku base permanece com altura de referência de 70 unidades; poses usam a escala da caminhada (referenceHeight 253) para não mudar de tamanho entre ações. Super Saiyajin mantém a arte anterior. Morte continua usando a reserva existente, pois o pacote não contém folha de morte.
- Animação da rajada usa evento visual `kiShot`; não altera dano, custo, cooldown ou projétil. A carga e o disparo do Kamehameha usam as poses próprias sem alterar a simulação da habilidade.
- **AUDITORIA:** `SHEET_VIEWS` já estava correta; passou a ser exportada para os testes. Voadores tinham tabela equivalente duplicada e passaram a usar `drawSheet`, preservando referência de escala do voo e deslocamento vertical. Freeza Boss, lutadores, Saibaman, sentinelas e demais folhas de cinco linhas já passam pelo desenhista comum. Goku antigo, atlas de reserva e Freeza antigo possuem outros formatos; Nimbus possui oito direções próprias. Não são convertidos nem têm arte ou tamanho alterados.
- Teste automático descobre todas as folhas geradas com cinco linhas, confere oito direções e todas as colunas, seleção de recorte, espelho só nas três direções da esquerda, âncora fixa e contexto restaurado. Testes específicos verificam as cinco poses novas e a origem externa do Kamehameha nas diagonais espelhadas.
- **VERIFICADO:** 433 testes passaram e `npm run check` passou. Prévia `/espelho-direcoes.html` mostra cinco ações, oito direções e caminhada em círculo. Chrome: prints de todas as ações, ciclo das oito direções também dentro do jogo com conta de teste. Comparados 60 pares de quadros: geometria espelhada e âncoras coincidentes; diferenças residuais de interpolação do Canvas concentradas em 48 canais de borda (máximo alpha 12/255 e cor opaca 4/255), sem deslocamento geométrico.
- Save original conferido por SHA-256 antes/depois, idêntico. Conta descartável e progresso apenas no worktree. Sem commit, push ou PR.


## Goku novo: folha 6 — Genki Dama (09/11/2026)

- Continuação em `feature/espelho-direcoes`, preservando todas as alterações sem commit das cinco primeiras folhas. Documento completo: `docs/arte/GOKU_NOVO.md`.
- Arte original em `~/idle-dbz/referencias/goku-novo/goku_base_06_genki.png`, recortada em modo halo e gerada pelas ferramentas existentes. Novo `GOKU_GENKI`, atlas/JSON `public/assets/goku/base/genki.*`, registro `genki: [GOKU_GENKI, 'gokuGenki']`. Células 254×315; nenhuma borda corta pixels das mãos. Escala de corpo única 70/253 preservada.
- Apresentação da forma base: prioridade Genki sobre Kamehameha; carga coluna 0 por 0,25 s e coluna 1 parada até terminar a carga; lançamento coluna 2 por 0,15 s e coluna 3 até 0,35 s. SSJ mantém folhas antigas.
- Servidor envia `genkiLancado` e `genkiDirecao` transitórios no snapshot dos jogadores da mesma hunt. Cancelamentos existentes, morte, desconexão, portal e safe zone apagam a pose. Direção aplicada só à apresentação; não altera direção autoritativa, custo, dano, cooldown, velocidade ou área.
- Canalização da forma base ancorada a 58 unidades dos pés do sprite (SSJ continua 62); energia recebe o mesmo deslocamento do corpo na Nimbus. Energia, voo e explosão usam as folhas já existentes.
- 440 testes passaram; `npm run check` passou, incluindo o módulo novo. Chrome: quatro fases nas oito direções, com/sem alvo, montado na Nimbus e cancelando na safe zone. Prévia: http://localhost:3001/genki-goku.html. Save original preservado.
- Sem commit/push/PR/merge. Antes do commit aprovado, atualizar o ramo com `origin/main` (PR #73) e repetir toda a validação. Nenhum stash ou troca de ramo feito no clone original.


### Entrega do Goku novo autorizada — 09/11/2026

Pedro autorizou commit e push de todo o trabalho em `feature/espelho-direcoes`.
Base atualizada com `origin/main` (PR #73), sem perder alterações locais e sem stash
ou troca de ramo. Suíte repetida na cópia separada: **442 testes passaram** e
`npm run check` passou. Save original preservado por verificação de hash.
As seis folhas, espelhamento, Genki e prévias seguem na mesma entrega; sem PR/merge.

## Freeza 3ª Forma — 09/12/2026

- Chefe raro NOVO da Cratera de Nail (hunt do Piccolo Daimaoh, Namek), tipo `freezaTerceira`. Nasce num ponto sorteado
  da hunt (`CHEFE_RARO_POR_TIPO`, para não cair no círculo da Neva); respawn 3–6 h (mais raro que a Neva). PROVISÓRIO.
- Drops: as 4 peças do set da Força Freeza, mais Cristal Vermelho (todo mob precisa de um material).
- **Força e drops (Pedro, 10/12/2026):** a chance da peça do set acompanha a força da forma (mais forte = um pouco mais
  fácil). O 3ª Forma fica ~10% acima do Freeza BOSS em HP, ataque, defesa e XP (`acimaDoFreezaBoss` em `mobStats`; o
  nível mostrado segue 690, teto da hunt) e mantém as chances (reais, com a escala de chefe 0,45: armadura 9%, botas
  10,8%, capacete 11,25%, cintura 9,9%); o Freeza BOSS derruba 10% menos. Set raro de propósito: com o sorteio de
  chefes, ~20 abates de Freeza (~6.700 h de caça) para o set completo — Pedro manteve.
- Ataques: soco, rajada de ki amarela e a **Chuva de Raios da Morte** (`sistemas/freeza-terceira.mjs`): aviso 0,6 s com a
  pose dos dois dedos, depois 8 raios (um a cada 0,25 s), cada um persegue o alvo; dano total ×2,4 o ataque; recarga 9 s.
  Ele fica parado disparando; morto no meio, os raios que faltavam somem. Arte do raio em voo e do impacto
  (ChatGPT, 09/12/2026) em `assets/skills/raio-da-morte/` (fundo preto virou transparência), desenhada por
  `render/vfx/raio-da-morte.mjs`: o raio sai da ponta dos dedos e desce ao peito do alvo; cada acerto emite
  `impactoRaioMorte` e a explosão (16 quadros, 0,5 s) acompanha o alvo.
- **Supernova** (6ª folha, 09/12/2026, `SUPERNOVA_TERCEIRA`): ergue o dedo e a bola cresce em cima dele por 1,4 s
  (ponta do dedo por direção em `DEDO_SUPERNOVA`); ao soltar, a bola PERSEGUE o alvo (projétil target, visual
  `supernovaTerceira`) e explode em área: mesmo dano (×4 o ataque) em quem estiver a até 110 do alvo. Recarga própria
  de 20 s, separada da Chuva; a primeira só 6 s depois de ele ver alguém. A bola reaproveita a arte da Supernova do
  Freeza BOSS; a explosão é arte própria (ChatGPT, 10/12/2026, `assets/skills/supernova-terceira/explosao.png`, fundo preto
  virou transparência), desenhada por `render/vfx/supernova-terceira.mjs` com o diâmetro da área. NÚMEROS PROVISÓRIOS.
- Arte: 5 folhas do Pedro, recorte `conectado` com tolerância 220 e bolsões 90 (a pele rosa e a cabeça roxa somem no
  recorte padrão).

## Hunts instanciadas (etapa 1 de 3) — 10/12/2026

Decisão do Pedro: toda hunt vira **cópia individual** (o quadrado de chegada é parte dela); vilas, cidades e a Terra
seguem compartilhadas. Ninguém entra na cópia de outro jogador, por enquanto. Próximas etapas: 2) chefe por tempo vira
sorteio por hora de caça; 3) cidades em instâncias de até 150 com aba de chat Local.

- `public/shared/mundo/instancias.mjs`: `huntInstanciada(area)` (toda área não segura), `INSTANCIA_HUNT.guarda` = 5 min.
- `Game.populate()` não cria mais mobs de hunt: guarda o molde (`moldesHunt`, de `spawnPoints`). `garantirInstancia(p,
  area)` abre a cópia ao entrar (`levar`) e a cada tick para quem está numa hunt; os mobs levam `instancia = p.id`.
- `sincronizarInstancias()`: cópia de quem saiu (outra área ou desconectou) fica guardada 5 min; depois
  `encerrarInstancia` tira os mobs e guarda o estado do chefe por tempo (`chefesGuardados`: vivo ou tempo de volta), que
  volta igual na próxima cópia (só em memória; a etapa 2 troca isso pelo sorteio salvo no banco).
- `mesmoLugar` compara também a cópia (`instanciaDe`): jogador = ele mesmo; mob = `instancia` ou `dono` (chefe de saga);
  projétil/clone = o dono; evento/efeito = `instancia` marcada. Mob sem cópia (teste, evento) continua de todos.
- `emit` marca a cópia pelo `playerId`/`mobId`/`targetId`/`alvoId` (menos `message` e `chat`); o snapshot filtra.
- `separarMobs` e a colisão de `moverMob` agrupam por lugar e cópia (`agruparMobsPorLugar`), para não crescer com o
  quadrado do número de jogadores.
- `mobsDoMundo()`: catálogo de todos os mobs (os do molde, sem cópia aberta) — o bestiário do servidor usa isso.
- God Mode: invocar chefe por tempo abre a cópia daquela hunt para quem invoca e revive o chefe dela.
- Testes: `tests/hunts-instanciadas.test.mjs`; `tests/_instancias.mjs` (`abrirHunts`) abre todas as cópias para conferir
  a composição das hunts. Testes que usavam um segundo jogador "observando" na mesma hunt agora conferem o efeito no
  snapshot do próprio jogador e que o outro, em outra cópia, não vê.

## Chefe por tempo por sorteio da hora de caça (etapa 2 de 3) — 10/12/2026

Decisão do Pedro. O chefe de task (sagas) não muda. Código em `public/shared/sistemas/sorteio-chefes.mjs` e
`Game.sorteioDeChefes(dt)` (chamado no tick, depois de `sincronizarInstancias`).

- Categorias e chances por sorteio: Frequente 30% (Máquina do Pilaf) · Comum 15% (Tenshinhan BOSS, desde 17/12/2026; Neva e Porunga BOSS viraram chefes de task em 15/12/2026) ·
  Incomum 5% (C20, desde 17/12/2026) · Raro 1,5% (Oozaru Dourado) · Lendário 0,3% (Freeza 3ª Forma, Freeza BOSS).
- Relógio de caça (`p.relogioCaca`, salvo no personagem): total do jogador; anda em hunt com chefe por tempo ou na
  cidade, só até 10 min depois do último mob morto (`p.ultimoAbate`, não salvo). Em hunt sem chefe por tempo não anda.
- Cada hora fechada vira um sorteio (`pendentes`). Ele é usado na hunt com chefe livre em que o jogador está; na
  cidade, ou com os chefes dali já vivos, fica pendente para a próxima hunt com chefe livre (Pedro). Um número por
  sorteio, faixas por chance (o mais raro primeiro) → no máximo um chefe (Cratera de Nail tem dois).
- Chefe sorteado: nasce na cópia do jogador com o aviso de sempre (só ele); Lendário também no chat Global
  (`Sistema`). Fica em `relogioCaca.vivos` até 24 h, mesmo com a cópia desfeita, e não é sorteado de novo enquanto
  vivo. Morto, `deadUntil = Infinity`: só volta em outro sorteio. Hora sem chefe não avisa; o tempo não aparece.
- Bestiário: chefe por tempo mostra "Aparece: Sorteio por hora de caça · categoria (chance)" no lugar do renascimento.
- Modo de teste (`chefeJa` / `DBI_CHEFE_JA`): hora de caça de 10 s e o sorteio sempre dá um chefe.
- `TEMPO_CHEFE_RARO` / `renasceEm` não valem mais para os chefes das hunts (ficam para chefe raro fora de hunt).
- Testes: `tests/sorteio-chefes.test.mjs`.

## Treino de atributos na aba Treinamento — 15/12/2026

Pedido de 15/12/2026, com os valores aprovados no mesmo pedido. Os **números são PROVISÓRIOS** de equilíbrio (ainda não
medidos em caça). Mesmos pontos do Bestiário, custo (1 ponto por rank) e limite (5) das melhorias de técnicas.

| Atributo | Por rank | 5/5 | Aplica sobre |
|---|---|---|---|
| Vida máxima | +2% | +10% | vida da vocação (arredondada) |
| Ki máximo | +2% | +10% | Ki da vocação (arredondado) |
| Defesa | +2% | +10% | defesa da vocação; a dos equipamentos soma depois, sem bônus |
| Capacidade de carga | +2% | +10% | soma ao % do extensor (extensor 20% + treino 10% = +30%), não multiplica |
| Velocidade a pé | +5 | +25 unidades | só a pé; Nimbus 440, Nimbus VIP 550 e God Mode seguem fixos |

- Valores: `TREINAMENTO.atributos` em `public/shared/tecnicas/treinamento-config.mjs`; `bonusAtributosTreino(treino)`.
- Cálculo: `statsFor(level, vocacao, equipamentos, bonusCapacidade, treinamento)` sempre recalcula do zero (nunca soma
  sobre `p.stats`), então não acumula. Todo recálculo do personagem passa `p.treinamento`: criação/restauração, subir
  de nível, morte com perda de nível, equipamento (`atualizarAtributosEquipamento`), capacidade (`atualizarCapacidade`
  e extensor), God Mode. `statsFor` sem treino (Poder de Combate público, previews) não muda.
- Save: ranks em `treinamento.ranks` com chave `atributo:<id>` (`vida`, `kiMaximo`, `defesa`, `capacidade`,
  `velocidade`); `restaurarTreinamento` descarta rank fora de 1–5 e id desconhecido. Saves antigos: rank 0, atributos
  iguais.
- Servidor: `alterarTreinamento` aceita `tecnica:'atributos'` em `comprar` e `resetarTecnica` (este e o reset geral só
  na zona segura, como nas técnicas) e chama `recalcularAtributos(p)` depois de qualquer mudança. Comprar não cura
  (vida/Ki atuais ficam; decidido no pedido); redistribuir limita ao novo máximo. Devolver ranks de capacidade com a
  mochila acima do novo limite retém o limite atual, como quando o extensor expira.
- HUD: grupo "Atributos do personagem" no topo da aba, com bônus atual → próximo, efeito por rank, total em 5/5, custo
  e o valor real calculado pelo servidor; filtro "Atributos do personagem" no Tipo de melhoria. Perfil: linha
  "Treinamento: …" e a linha "Equipamentos" continua só com a defesa dos itens.
- Testes: `tests/treinamento-atributos.test.mjs`.

## Cidades em instâncias de até 150 (etapa 3 de 3) — 10/12/2026

Decisão do Pedro. Terra, Vila Namekiana, Cidade dos Saiyajins e Clareira do Centro viram instâncias compartilhadas de
até 150 jogadores (`INSTANCIA_CIDADE` e `cidadeInstanciada` em `public/shared/mundo/instancias.mjs`: a Terra e as áreas
seguras do mapa; as salas individuais — Treino, Selo, Infernal — ficam de fora).

- Cada chegada (`levar`) vai para a instância mais cheia com vaga; se nenhuma tem, abre uma nova. Não guarda a de antes.
  O número da instância não aparece para o jogador.
- `Game.cidades` (lugar → id → jogadores); `p.instanciaCidade` = `cidade:<planeta>|<área>#n`. `sincronizarCidades()`
  (no tick) dá instância a quem está conectado na cidade e libera a vaga de quem saiu ou desconectou; instância vazia some.
- `instanciaDe` devolve a instância da cidade para jogador (e projétil/efeito dele) na cidade, então `mesmoLugar`,
  eventos e snapshot separam as instâncias como as cópias de hunt. Chat Local leva `instancia` (só a mesma instância);
  Global e Comércio seguem para todos.
- **Pedido de encontro** (`pedirEncontro` / `responderEncontro`): os dois na mesma cidade; o outro tem 1 min para aceitar
  (`self.pedidosEncontro` no snapshot; aviso com Aceitar/Recusar). Aceito: vai para a instância de quem pediu se couber,
  senão a de quem aceitou, senão a mais cheia com 2 vagas. Pedido por: clicar no nome no chat, botão Encontrar na lista
  da guilda, ou `/encontrar Nome` no chat.
- Safe Trade: na cidade, a troca também exige a mesma instância (`mesmoLugar` de `sistemas/troca.mjs` compara
  `instanciaCidade`); mudar de instância por um encontro cancela a troca. Nas hunts nada muda.
- Tolerância de reconexão (3 min): durante ela o jogador segue conectado e não perde a vaga na instância.
- Testes: `tests/cidades-instanciadas.test.mjs`.

## Contato dos mapas: fonte única por planeta (etapa 1 de 4) — 21/12/2026

Decisão do Pedro: o contato estava ruim em vários mapas (pior na Terra Selvagem) e sem como corrigir com segurança.
Plano em 4 etapas: 1) fonte única; 2) camada que mostra o contato no jogo (dev); 3) editor de pincel no jogo (dev);
4) verificador nos testes. No dia a dia quem corrige é o Pedro ou o Eduardo pintando no editor.

- **Fonte:** `mapas/contato/<planeta>.png` (1 px = 1 célula de 6 px da arte; claro = anda) e, em Vegeta e na Terra
  Selvagem, `<planeta>-areas.png` + `.json` (área de cada célula). Recriadas sem perda a partir do código em 21/12 — as
  fontes antigas (`~/idle-dbz/referencias/`) tinham sido apagadas em 09/12. Conferido célula a célula contra a main.
- **Código gerado:** `npm run contato` (`ferramentas/contato/gerar.mjs`) escreve `public/shared/mundo/*-passagem.mjs`;
  `tests/contato-fonte.test.mjs` falha se o código divergir da imagem. PNG lido/escrito só com o Node
  (`ferramentas/contato/png.mjs`), para rodar igual no Mac e no Windows.
- Removidos os scripts que escreviam o código direto (`gerar_mascara*.py`, `converter_mascara.py`,
  `gerar_modulo_vegeta.py`, `assar_pintura_mapa.mjs`) e a imagem antiga `public/assets/namek/passagem.png`.
- Fora da imagem continuam: a planta da Cidade do Oeste (`terra.mjs`), a pegada das casas e a elipse da decoração.

## Contato dos mapas: camada no jogo (etapa 2 de 4) — 21/12/2026

- Aba **Contato** no painel dos criadores, só com o jogo rodando local (`permissoes.contato = devLocal` em
  `server.mjs`; no alpha o God Mode é de todos, então a camada não aparece lá). Caixas: mostrar o contato, grade do Auto
  Hunt, pés do personagem.
- Desenho em `public/render/mapa/contato-dev.mjs`, chamado no fim do desenho do mundo em `client/game.mjs`. Pinta cada
  célula visível pelo motivo do bloqueio: vermelho = imagem de contato (ou planta da Cidade do Oeste), laranja = casa,
  amarelo = árvore/pedra da decoração, azul = fora da área, ciano = obstáculo redondo. Zona segura com as margens de 15
  e 24 que o Auto Hunt evita; grade de rota com pontos verde (folga), amarelo (justo) e vermelho (a rota não usa);
  círculo e 9 pontos do pé. No topo da tela, a posição, a célula e o motivo sob o mouse.
- `passagem.mjs` ganhou `motivoBloqueio` (mesmas regras de `podeAndar`, dizendo quem bloqueia), `celulaDeContato`,
  `celulaDeRota` e `celulaDeRotaLivre` (mesma fórmula da grade de busca, `centroDeRotaLivre`). Teste
  `tests/contato-camada.test.mjs`: em 4.000 pontos sorteados por planeta, "anda" na camada = "anda" no movimento.
- Primeiros achados na prévia: no Descampado do Oeste as pedras brancas não bloqueiam; nos Campos de Lava os rios de
  lava são andáveis.
