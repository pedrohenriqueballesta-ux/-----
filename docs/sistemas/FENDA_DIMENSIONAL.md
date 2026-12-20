# Fenda Dimensional

**Situação (19/12/2026):** as três etapas estão implementadas.

É um sistema inspirado nas Echo Raids do Tibia (Summer Update 2026), com nome, arte e regras nossas.

## Decisões do Pedro (19/12/2026)

- **Nome:** do universo DBZ.
  - **Fenda Dimensional:** o rasgo no chão.
  - **Invasão da Fenda:** a raid.
  - **Guardião da Fenda:** o líder raro.
- **Frequência:** por tempo de caça na hunt, entre 20 e 40 minutos. Não é chance por abate.
- **Auto Hunt:** por padrão não ativa a fenda; o jogador ativa passando por cima dela. Opção "Entrar na Fenda Dimensional" (Combate, no painel do Auto Hunt; pedido do Pedro, 19/12/2026): escolha do próprio jogador, que assume o risco (ex.: quem corre atrás do Bestiário, ou um jogador forte numa hunt mais fraca). Sempre começa desmarcada: fica fora do save e volta desmarcada a cada login. Marcada, o Auto Hunt primeiro acaba com os mobs que estão atacando o jogador (pedido do Pedro, 19/12/2026) e depois anda até a fenda aberta, olhando para onde anda, sem mirar nem atacar no caminho, e pisa nela; sem caminho ou travado por 3 s, volta a caçar e tenta de novo em 10 s.
- **Recompensa:** cada invasor tem drop dobrado e conta **3 abates** no Bestiário.
- **Arte:** é nossa, sem copiar a sprite do Tibia.

## Hunt Analyzer: fendas da sessão (pedido de 20/12/2026, IMPLEMENTADO)

Para quem fica AFK saber quantas fendas o personagem entrou: `registrarFenda` (shared/sistemas/hunt-analyzer.mjs),
chamado em `romperFenda` (game.mjs), soma em `huntAnalyzer.fendas` por tipo (`normal`, `influenciado`, `guardiao`).
Conta com o Auto Hunt (opção "Entrar na Fenda Dimensional") e pisando à mão, desde que numa hunt. O painel pequeno mostra
"Fendas" (total) e o Resumo do Auto Hunt mostra "Fendas Dimensionais" com o total e a divisão por tipo. Zera com a sessão.

## Etapa 1: fenda e invasão de mobs normais (IMPLEMENTADA)

1. **Relógio de caça:** anda enquanto o jogador está conectado numa hunt e matou algum mob nos últimos 10 minutos.
   - Ao chegar no tempo sorteado (**20 a 40 min**), a fenda nasce perto do jogador (pedido do Pedro, 19/12/2026): no lugar do último mob comum que ele matou nesta hunt. Sem esse abate guardado, o mob comum vivo mais perto dele vira a fenda. Nunca colada na zona segura da entrada (a menos de 120 dela): o bando nasce inteiro em volta da fenda e o Auto Hunt não fica entrando e saindo da zona.
   - O mob some dali e renasce no tempo normal dele.
   - Com o God Mode, a fenda abre em 15 s, para testar.
2. **A fenda:** existe uma por vez e o relógio fica parado enquanto ela está aberta. Ela espera o jogador na hunt.
   - Na tela: rasgo roxo no chão, com o mob translúcido flutuando em cima.
   - Na placa da região: "FENDA DIMENSIONAL ABERTA".
   - Se a cópia da hunt fechar, a fenda some. A cópia fecha 5 min depois que o jogador sai.
3. **Pisar:** passar a menos de 26 de distância do centro, com o Auto Hunt **desligado** (ou ligado com "Entrar na Fenda Dimensional" marcado), rompe a fenda.
   - Nascem **8 invasores** do mesmo mob, em roda em volta dela, já indo atrás do jogador.
   - Têm a força da própria hunt, como o mob comum dela.
4. **Invasão:**
   - **Marca:** os invasores têm um anel violeta nos pés.
   - **Placa da região:** "INVASÃO DA FENDA · tempo · invasores".
   - **Não renascem:** invasor vencido não volta.
   - **Recompensa por invasor:** drop dobrado, em todos os itens do mob, e 3 abates no Bestiário.
   - **Fim:** vencer o último fecha a invasão. Depois de **10 min**, os que sobraram somem.
   - **Relógio:** parado durante a invasão.

**PROVISÓRIO:**
- Todos os números estão em `public/shared/sistemas/fenda-dimensional-config.mjs`.
- O relógio, a fenda aberta e a invasão ficam só na memória do servidor, guardados por personagem: reiniciar o servidor zera tudo, mas relogar não (pedido do Pedro, 19/12/2026: F5, fechar a aba ou queda de internet não podem fazer perder a invasão). Voltando em até 5 min, a cópia da hunt ainda está lá e tudo continua: mesmos invasores e o mesmo prazo de 10 min, que corre também com o jogador fora. Depois dos 5 min, a invasão some sozinha, como ao trocar de hunt. Por segurança, se não houver estado guardado no login, invasor que tenha sobrado na cópia vai embora.
- **Trocar de hunt:** a fenda aberta ou a invasão ficam na cópia da hunt, guardada 5 min depois que o jogador sai; nesse tempo o relógio fica parado e, voltando, está tudo lá. Passados os 5 min, somem sem aviso (o drop e os abates de quem já caiu ficam) e o relógio volta a contar, do zero, na hunt atual.
- A arte é do canvas, em `public/render/mapa/fenda-dimensional.mjs`.

## Etapa 2: Invasão de influenciados (IMPLEMENTADA)

Ao romper, a fenda sorteia o tipo da invasão (Pedro, 19/12/2026):

| Tipo | Chance | O que vem |
|---|---|---|
| Normal | 60% | 8 invasores |
| Influenciado | 30% | 4 invasores com **3× vida** e **2× ataque** |
| Guardião da Fenda | 10% | o Guardião com o bando de 8 normais (etapa 3) |

- **Recompensa do influenciado:** a mesma do invasor normal, com drop dobrado. Contam 3 abates no Bestiário; o Pedro não
  pediu mais, então ficou igual.
- **Na tela:** os influenciados têm contorno roxo brilhante no corpo e chamas roxas atrás.
- **Placa da região:** "INVASÃO INFLUENCIADA · tempo · invasores".
- **PROVISÓRIO:** as chances, a força e a arte.

## Etapa 3: Guardião da Fenda (IMPLEMENTADA)

Decisões do Pedro (19/12/2026):
- **Quem vem:** o Guardião chega com o bando de 8 normais.
- **Aura:** perto dele, os invasores batem **30% mais forte**.
- **Recompensa do Guardião:** **drop triplo** e **10 abates** no Bestiário.
- **Salvar:** o relógio e a fenda continuam só na memória.

Como ficou:
- **Onde nasce:** no centro da fenda, com o nome "<mob> (Guardião)".
- **Força:** **8× vida** e **2,5× ataque** do mob da hunt.
- **Na tela:** 1,35× maior, com contorno dourado e roxo e a placa laranja dos chefes.
- **Aura:** alcança **200**. No chão aparece o círculo roxo do alcance. O Guardião não se fortalece; só os outros invasores.
- **Ao vencer o Guardião:** a aura acaba e aparece o aviso "O Guardião da Fenda caiu!". A invasão continua até o último invasor ou o fim do prazo.
- **Placa da região:** "GUARDIÃO DA FENDA · tempo · invasores".
- **PROVISÓRIO:** a vida, o ataque, o tamanho, o alcance da aura e a arte. O Pedro não definiu a força do Guardião.
