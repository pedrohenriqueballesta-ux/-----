# Proposta: três novos jeitos de enfrentar chefes

**Situação (19/12/2026):** a Jarra Selada (seção 1) está implementada; a Lua Cheia e as Esferas do Dragão ainda são propostas.

**Decidido pelo Pedro (19/12/2026):**

- **Forja:** o chefe da Jarra Selada é o **Rei Piccolo BOSS**. É a primeira das três a ser implementada.
- **Lua Cheia:** acontece na **Floresta Seca**, **uma vez por dia**.
- **Esferas do Dragão:** existe **um conjunto só no servidor**, e todos disputam.
Os números marcados **PROVISÓRIO** são pontos de partida para teste.

## Por que

Hoje os chefes surgem de duas formas:

- **por sorte:** chance por hora de caça (C20, Tenshinhan, Oozaru Dourado…);
- **por contagem:** tasks de abates (Porunga, Neva, Tao Pai Pai…).

A Saga do Cell variou um pouco, porque o Bilhete de Ouro libera a etapa. As três ideias abaixo mudam
**como o chefe aparece** e **o que o jogador faz antes da luta**:

| Ideia | Sensação | O que o jogador faz |
|---|---|---|
| Chefe invocado na Forja | controle | junta material e escolhe quando lutar |
| Lua Cheia | compromisso | marca horário e vai com os outros |
| Esferas do Dragão | exploração | roda o mapa, troca e disputa |

Ordem sugerida de implementação, da mais simples para a maior: **Forja → Lua Cheia → Esferas**.

---

## 1. Chefe invocado na Forja (Jarra Selada): IMPLEMENTADO

**Ideia:** o jogador transforma drops comuns num item que invoca um chefe só para ele.

**Decisões do Pedro (19/12/2026):**
- **Onde abre:** a jarra é aberta **numa zona segura**: a cidade da Terra, uma vila ou o quadrado de chegada de uma hunt.
- **Sala do Selo:** quem abre vai para a **Sala do Selo**, uma cópia só sua com o cenário da Sala de Treino, para variar o cenário do jogo.
- **Volta:** no fim da luta, o jogador volta **ao mesmo ponto onde estava**.
- **Força do chefe:** acompanha a **hunt indicada para o nível de quem abre** (opção 1). Um nível alto não enfrenta um chefe fraco.
- **Jarra única:** fica **uma jarra só**, em vez de Bronze, Prata e Ouro.

**Fluxo**

1. **Material:** todo mob comum de hunt derruba **Fragmento de Selo** com **1%** de chance por abate, com os bônus de loot
   (PROVISÓRIO). Chefes não derrubam. O fragmento aparece nos drops do Bestiário.
2. **Receita:** no Dr. Brief, a Forja ganhou as abas **Fusão** e **Selos**. A aba Selos troca **20 fragmentos + 10.000 Z**
   por uma **Jarra Selada** (PROVISÓRIO; cerca de 2.000 abates por jarra).
3. **Invocação:** botão direito na jarra da mochila → **Abrir jarra**.
   - **Onde abre:** numa zona segura.
   - **Onde não abre:** fora da zona segura, na Sala de Treino e já dentro da Sala do Selo.
   - **Ao abrir:** o jogador vai para a Sala do Selo e o Rei Piccolo BOSS aparece no meio dela.
4. **Força:** a da hunt de maior nível inicial que o jogador já alcança. Por exemplo:
   - nível 455 → Planalto do Porunga (chefe Nv. 470);
   - nível 999 → Grande Cratera (Nv. 1000);
   - abaixo do nível 25 → Planícies de Namekusei.

   O Vale da Cachoeira fica de fora porque a escala dele é outra.
5. **Regras da luta:**
   - na sala se luta: não há zona segura, valem poções, comida e Auto Hunt;
   - vale a cura do chefe sem dano;
   - **10 minutos** para vencer.
6. **Fim:**
   - **Vitória:** o jogador volta ao ponto onde abriu a jarra **4 s** depois de vencer.
   - **Derrota:** **morrer, deixar o tempo acabar, desconectar ou sair pelo portal** ("Desistir — Sala do Selo") faz o chefe fugir e a jarra se perder, e o jogador também volta ao ponto de onde saiu.

**O chefe:** **Rei Piccolo BOSS**, com a base de um chefe de task como a Neva, escalada pela hunt da força. Na faixa da
Cratera de Nail ele tem a mesma força da Neva.
- **Ataques:** soca de perto e atira Ki de longe, como o Piccolo Daimaoh.
- **Selo:** a cada 12 s (o primeiro aos 6 s), um círculo verde de 150 de raio fecha em volta dele em 1,4 s. Quem ficar
  dentro leva 60% do ataque e fica **paralisado 2 s**: não anda nem usa técnicas, mas poções e comida ainda funcionam.
  Na tela aparece "Selado!" com um redemoinho verde (PROVISÓRIO).
- **Arte provisória:** a folha do Piccolo Daimaoh, 1,2× maior e com outra cor. Os ícones do fragmento e da jarra também são provisórios.

**Recompensa** (PROVISÓRIO)

- **Bosstiário:** ficha única "Rei Piccolo BOSS", com os marcos padrão de pontos.
- **Itens:** Núcleo da Forja **25%** (os outros chefes têm 3%) e Prey Card **20%**.
- **Combate:** XP e zeni de chefe da faixa.
- **Manto de Piccolo Daimaoh** (peito, raro; Pedro, 19/12/2026): cai do Rei Piccolo BOSS (**1,5%** exato) e da Neva
  (**0,99%**); saiu do Piccolo Daimaoh comum. Como qualquer nível enfrenta o chefe, só tem bônus em porcentagem que
  valem do nível 25 ao máximo: nível 25, defesa 8, **3 Ki/s**, defesa **+3%**, vida do personagem **+3%** (atributo novo
  `vidaPercentual`, que soma ao treino de Vida) e recarga das técnicas **−0,5%** (as Luvas do Super C17 seguem com a
  maior recarga do jogo, −1%). Valores PROVISÓRIOS.
- **God Mode:** o chefe é de teste e não conta para o Bestiário, o Bosstiário nem a proficiência.

**Itens:** o Fragmento (incomum, vende ao NPC) e a Jarra (épica, sem venda ao NPC) são negociáveis no Mercado e no Safe Trade.

---|---|---|---|
| Jarra de Bronze | hunts 1–230 | faixa da hunt média | PROVISÓRIO |
| Jarra de Prata | hunts 230–570 | idem | PROVISÓRIO |
| Jarra de Ouro | hunts 570–1000 | idem | PROVISÓRIO |

**O chefe**

- **Sugestão:** **Rei Piccolo BOSS**, porque é o vilão selado na jarra pelo Mafuba.
- **Golpe próprio:** de tempos em tempos, tenta **selar o jogador de volta na jarra** (paralisa 2 s). Quem estiver correndo ou longe escapa.

**Recompensa**

- Pontos de Boss (Bosstiário).
- Chance de Núcleo da Forja.
- Um item exclusivo por grau. A arte fica por definir.

**Por que funciona**

- Dá valor ao drop comum da caça idle.
- Os Fragmentos e a Jarra são negociáveis, então movimentam o Safe Trade e o Mercado.

---

## 2. Lua Cheia (Oozaru)

**Ideia:** num horário fixo, a lua cheia nasce na **Floresta Seca** (Nappa, Raditz e Bardock, faixa 300–380)
e os saiyajins viram **Oozaru**. O jogo já tem as sprites de Oozaru da Lava.

**Quando**

- **Uma vez por dia** (decisão do Pedro). Horário e duração são PROVISÓRIOS: às **21h** (horário de Brasília), durando **15 minutos**.
- **5 minutos antes**, um aviso vai para todos: "A lua cheia nasce na Floresta Seca em 5 minutos".
- O painel de eventos mostra a contagem.

**O que muda durante a lua**

- **Visual:** a tela da Floresta Seca escurece e aparece uma lua no céu.
- **Mobs:**
  - Nappa vira Oozaru e Raditz vira Oozaru;
  - Bardock vira **Oozaru Guerreiro**;
  - vida ×3, ataque ×1,5, XP ×2 (PROVISÓRIO).
- **Chefe:** surge **um Oozaru Bardock BOSS** por lua, num ponto sorteado da hunt, com bolinha dourada no minimapa.
- **Fim da lua:** os Oozaru voltam à forma normal. O chefe vivo foge sem drop.

**Cortar a cauda**

- **Item:** **Lâmina de Ki**, consumível vendido na loja (PROVISÓRIO).
- **No mob:** jogada num Oozaru, faz ele voltar à forma normal com a mesma % de vida. Serve para "desarmar" um mob perigoso.
- **No chefe:** fica **atordoado 3 s** e perde 20% do ataque até o fim da luta, uma vez por luta.

**Recompensa**

- **Drop exclusivo da lua:** **Pelo de Oozaru**, material para um item ou uma receita da Forja.
- **Chefe:** pontos de Boss e um item próprio.

**Por que funciona**

- Cria um encontro marcado de jogadores, que é a sensação de evento de servidor.
- Reaproveita mapa, mobs e sprites que já existem.

---

## 3. Esferas do Dragão (Shenlong)

**Ideia:** as 7 Esferas do Dragão da Terra ficam **escondidas no chão** das hunts da Terra. O jogador usa o
**Radar do Dragão** para achá-las, junta as 7 e invoca o Shenlong. Antes do desejo, um vilão aparece para roubá-las.

**Achar as esferas**

- **Onde nascem:** em ponto sorteado (chão livre) de uma hunt da Terra sorteada.
- **Quem pode pegar:** a primeira pessoa que pisar em cima.
- **Radar do Dragão:** item novo, vendido pelo Dr. Brief.
  - Com ele na mochila, um ponteiro na borda do minimapa indica a **direção da esfera mais próxima** no planeta.
  - Mostra também em qual hunt ela está.
- **Ao pegar:** a esfera vai para a mochila. É **negociável** (Safe Trade e Mercado).

**Duas formas possíveis (DECISÃO DO PEDRO)**

| | A) Um conjunto por servidor | B) Conjunto por jogador |
|---|---|---|
| Como | Existem só 7 esferas no mundo; todos disputam | Cada um tem as próprias esferas escondidas, só ele vê |
| Depois do desejo | As 7 viram pedra e somem por **1 dia** (PROVISÓRIO), depois nascem de novo espalhadas | As dele somem por 1 dia |
| Sensação | Corrida, comércio, rivalidade, muito "Dragon Ball" | Exploração tranquila, sem disputa |
| Risco | Um jogador forte pode monopolizar | Perde a graça da troca |

**Decidido pelo Pedro (19/12/2026): A, um conjunto por servidor.** É o que dá sentido ao radar e ao Safe Trade.

**Invocar**

1. **Onde:** com as 7 na mochila, o jogador vai ao **altar** num ponto fixo da Terra Selvagem (a definir no mapa) e clica em "Invocar Shenlong".
2. **O vilão:** antes do desejo, aparece **Garlic Jr. BOSS** (ele quer as esferas para ficar imortal), forte e escalado pela faixa do jogador.
3. **Se vencer:** o Shenlong aparece e o jogador escolhe **1 desejo entre 3 sorteados** de uma lista, por exemplo:
   - um item raro da faixa;
   - um pacote de XP;
   - Prey Cards;
   - zeni;
   - Núcleos da Forja.
4. **Se perder ou fugir:** as esferas se espalham de novo pelo mundo. É o risco da invocação.

**Por que funciona**

- É exploração de verdade, e o minimapa e o radar ganham uso.
- A esfera é o item mais desejado do servidor, então dá vida ao Safe Trade e ao Mercado.
- O desejo dá um momento memorável que nenhum outro chefe dá.

---

## O que falta decidir

1. **Lua Cheia:** o horário (21h?) e a duração (15 min?).
2. **Esferas:** quanto tempo as esferas ficam como pedra depois do desejo (1 dia?).
3. **Arte:** Rei Piccolo, Oozaru Bardock, Garlic Jr., Shenlong, esferas, jarra e radar precisam de sprite ou ícone (prompts em `docs/processo/prompts-chatgpt.md`).
4. **Forja:** o ajuste dos valores provisórios depois dos testes.
