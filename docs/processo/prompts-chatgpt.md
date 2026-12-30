# Prompts prontos para o ChatGPT (jogo idle DBZ)

Modelos de prompt que já funcionaram, do mais novo para o mais antigo. Os caminhos `~/idle-dbz/referencias/...` e `~/Desktop/...` são da máquina do Pedro (as imagens de referência ficam fora do repositório). O jeito de pedir e conferir está em `docs/processo/COMO_TRABALHAMOS.md`.










## Passagem Infernal — ícones do Fragmento do Inferno e da Passagem Infernal (20/12/2026), SUBSTITUÍDO em 30/12/2026 (o fragmento virou um bloco do portal; não usar este prompt)

Hoje os dois itens usam ícones PROVISÓRIOS feitos por recolor (`public/assets/inventario/novos/fragmento-inferno.png` e
`passagem-infernal.png`). Anexar `ANEXAR 1` (cópia de `public/assets/inventario/novos/fragmento-selo.png`) e
`ANEXAR 2` (cópia de `public/assets/inventario/novos/bilhete-laboratorio.png`), referências de estilo e de objeto.

```
Vou precisar de 2 ÍCONES de item para a mochila do meu jogo de Dragon Ball. Gere UM ícone por vez e, depois do primeiro, espere eu escrever "próxima".

Imagens anexas:
- ANEXAR 1 (Fragmento de Selo): ícone que já está no jogo. Referência EXATA de estilo e do formato do ícone 1.
- ANEXAR 2 (Bilhete de Ouro do Dr. Gero): ícone que já está no jogo. Referência EXATA de estilo e do formato do ícone 2.
Os dois ícones novos precisam parecer da mesma coleção das anexas: mesmo traço, mesmo contorno e mesma iluminação.

ÍCONE 1 — Fragmento do Inferno:
um caco de pedra vulcânica escura, quebrado em 5 ou 6 lados, parecido com o formato da ANEXAR 1, mas de rocha preta-avermelhada com rachaduras de onde sai um brilho de lava laranja e vermelho. No meio, um símbolo em relevo brilhando em vermelho vivo, como uma marca infernal (uma chama estilizada), sem letras. Pequenas faíscas laranja saindo das bordas. Sensação de algo quente e perigoso, ligado ao Androide 17 do inferno.

ÍCONE 2 — Passagem Infernal:
um bilhete/passe dobrado no formato da ANEXAR 2, mas em tons de vermelho-escuro e preto, com as bordas chamuscadas e pequenas brasas laranja. No centro, um lacre redondo de cera preta com o símbolo da Red Ribbon em vermelho (pode ser simplificado, sem texto legível). Um brilho de fogo saindo das dobras, como se o bilhete abrisse um portal para o inferno.

Regras para os dois:
- Imagem quadrada 1024x1024.
- Fundo inteiro em magenta puro (#FF00FF), liso, sem degradê, sem textura, sem sombra no chão: eu recorto esse fundo para virar transparente. Não use magenta, rosa ou roxo no objeto.
- O objeto centralizado, ocupando cerca de 80% da imagem, com uma margem de magenta em volta, sem encostar nas bordas.
- Sem moldura, sem quadrado ou círculo de fundo atrás do objeto: só o objeto sobre o magenta.
- Legível em tamanho bem pequeno: o ícone aparece com cerca de 40 px no jogo. Formas grandes e simples, poucos detalhes finos.
- Sem texto, letras, números ou marca d'água.
- A partir do segundo, use o primeiro que você gerou como referência de traço e acabamento.
```

Integração: recortar o magenta, reduzir para 144×144 (o tamanho dos ícones de `inventario/novos`) e salvar por cima de
`public/assets/inventario/novos/fragmento-inferno.png` e `passagem-infernal.png`; tirar o "Ícones PROVISÓRIOS" do
comentário em `public/shared/sistemas/catalogo-itens.mjs`.

## Prey — ícones de alvo (escolher criatura) e dados (trocar bônus) (16/12/2026), FEITA em 17/12/2026 — pasta `~/Desktop/Prey - alvo e dados - pedir ao GPT/`

Anexar `ANEXAR 1 - referencia do alvo.jpg`, `ANEXAR 2 - referencia dos dados.jpg` e `ANEXAR 3` (cópia de
`public/assets/hud/bestiario.png`, referência de estilo: pixel art da HUD). Fundo magenta para recortar.

```
Vou precisar de 2 ÍCONES para os botões de uma janela do meu jogo de Dragon Ball. Gere UM ícone por vez e, depois do primeiro, espere eu escrever "próxima".

Imagens anexas:
- ANEXAR 1 (alvo de dardos): referência do OBJETO do ícone 1.
- ANEXAR 2 (dois dados): referência do OBJETO do ícone 2.
- ANEXAR 3 (livro do Bestiário): referência EXATA do ESTILO. É um ícone que já está no jogo. Os dois ícones novos precisam parecer da mesma coleção dele.

Estilo (igual à ANEXAR 3): pixel art de jogo retrô, pixels grandes e bem definidos, contorno preto grosso em volta de todo o objeto, cores vivas e saturadas, sombreamento simples em 2 ou 3 tons e um brilho claro no alto. NÃO é ilustração pintada nem foto realista: use as ANEXAR 1 e 2 só para saber como é o objeto, e desenhe tudo no estilo da ANEXAR 3.

ÍCONE 1 — Alvo com dardos (botão "escolher a criatura"):
um alvo de dardos redondo visto de frente, como na ANEXAR 1: anel externo preto, gomos alternando preto e branco-creme, anéis finos alternando vermelho e verde, e o centro (mosca) vermelho com borda verde. Dois dardos cravados bem na mosca, vindo do canto superior direito, inclinados, com as penas (aletas) em vermelho e amarelo-dourado. SEM os números em volta do alvo e sem nenhum texto. Simplifique: no máximo 10 gomos e os anéis grossos o bastante para continuar legíveis pequenos.

ÍCONE 2 — Dois dados (botão "trocar o bônus"):
dois dados brancos de cantos arredondados, como na ANEXAR 2, um um pouco atrás e acima do outro, inclinados como se tivessem acabado de rolar. Pontos pretos bem marcados: o da frente mostrando 5 na face de cima, o de trás mostrando 6 na face da frente. Sombra cinza-azulada nas faces laterais para dar volume e um brilho branco no alto. Duas ou três pequenas linhas de movimento atrás deles, mostrando que estão rolando. Sem texto.

Regras para os dois:
- Imagem quadrada 1024x1024.
- Fundo inteiro em magenta puro (#FF00FF), liso, sem degradê, sem textura, sem sombra no chão: eu recorto esse fundo para virar transparente. Não use magenta, rosa ou roxo no objeto.
- O objeto centralizado, ocupando cerca de 80% da imagem, com uma margem de magenta em volta, sem encostar nas bordas.
- Sem moldura, sem quadrado ou círculo de fundo atrás do objeto: só o objeto sobre o magenta.
- Legível em tamanho bem pequeno: o ícone aparece com cerca de 32 px no jogo. Formas grandes e simples, poucos detalhes finos.
- Sem texto, letras, números ou marca d'água.
- Os dois com o mesmo tamanho de pixel, a mesma grossura de contorno e a mesma iluminação (luz vindo de cima à esquerda). A partir do segundo, use o primeiro que você gerou como referência de traço e acabamento.
```

Integração: recortar o magenta, reduzir para 128×128 e salvar em `public/assets/prey/alvo.png` e `dados.png`; trocar o
🎯 e o ✦ dos botões da aba Prey (`public/render/hud/prey-hud.mjs`). Feito em 17/12/2026: magenta recortado pela diferença entre R/B e G, 128×128 em `public/assets/prey/`; o botão mostra 32 px e fica cinza quando desabilitado.

## Freeza 3ª Forma — explosão da Supernova (09/12/2026), FEITA (veio 1024×1024 certinho) — pasta `~/Desktop/Freeza 3a Forma - Supernova - pedir ao GPT/`

A 6ª folha (pose) já chegou e está no jogo; a bola reaproveita `freeza-supernova-bola.webp` do Freeza BOSS. Falta só a
explosão: 1024×1024, 4×4, 16 quadros, fundo preto, centro no centro da célula, ~230 px no maior quadro (= raio de 110
do jogo). Anexar a bola e o molde de escala (Freeza, Goku e a área). Prompt completo em `PROMPT.txt` da pasta.

## Freeza 3ª Forma — 6ª folha, Supernova (09/12/2026), FEITA

Só a pose (5×4, 1024×1536, magenta, mesmo formato das 5 folhas dele): ergue o braço com o dedo para o céu, junta
energia (brilho pequeno na ponta do dedo) e arremessa para frente. A bola gigante fica para uma folha de efeito à parte.
Anexar o Repouso (identidade) e a folha da Chuva de Raios (modelo de formato). Prompt completo em `PROMPT.txt` da pasta.

## Freeza 3ª Forma — Chuva de Raios da Morte: impacto e raio em voo (09/12/2026) — pasta `~/Desktop/Freeza 3a Forma - pedir ao GPT/`

Duas folhas num chat só: impacto (1024×1024, 4×4, 16 quadros, centro da explosão no centro da célula, ~140 px no maior
quadro) e, depois de "próxima", raio em voo (1024×512, 4×2, loop, horizontal para a direita, ponta no centro). Anexar a
folha do especial do Freeza, o molde de escala (Freeza e Goku do jogo, linha do dedo ao peito) e o print do raio
provisório. **Fundo preto** (o rosa sumiria no recorte magenta). Vieram em 1254×1254 e 1774×887; na integração foram
reduzidas ao tamanho pedido e o preto virou transparência. Prompt completo em `PROMPT.txt` da pasta.

## Purificador de Almas (Gogeta) — esfera em voo e impacto (02/12/2026) — pasta `~/idle-dbz/referencias/gogeta-base/purificador-enviar-ao-chatgpt/`

Três folhas num chat só: esfera em voo (1024×1024, 4×4, loop, rastro para a esquerda), impacto parte A e parte B
(1536×1024 cada, 4×2, 16 quadros no total, centro no corpo do mob). Anexar a folha 05 do Gogeta, o molde de escala
(Gogeta + T-Rex do jogo) e o exemplo do Pedro. **Fundo preto**, não magenta: o arco-íris tem rosa/lilás, que o recorte
de magenta apagaria; o jogo desenha esses efeitos de luz em modo de soma ('lighter'), então o preto some sozinho.
Prompt completo em `PROMPT.txt` da pasta. A pose de carga/lançamento já existe (folha 05 do Gogeta).

## Gogeta — Kamehameha e Genki Dama (02/12/2026) — pasta `~/idle-dbz/referencias/gogeta-base/enviar-ao-chatgpt/`

Anexar no mesmo chat: `1-gogeta-referencia.png` (identidade), `2-molde-kamehameha.png` e `3-molde-genki-dama.png`
(folhas do Goku base como molde de pose). Prompt completo em `PROMPT.txt` da pasta. Integração: recortar com
`fatiar_caminhada.py` em `public/assets/goku/gogeta/kamehameha|genki.png`, gerar os módulos e trocar as duas linhas
`kamehameha`/`genki` de `FOLHAS_GOKU_GOGETA` (hoje apontam para as folhas do Super Saiyajin).

## Ícone da Rajada de Ki (01/12/2026) — anexar `~/idle-dbz/referencias/icones/referencia-cura.png` e `referencia-final-flash.png`

Os ícones de técnica do jogo **não são pixel art**: são ilustrações pintadas, 1254×1254, com moldura dourada arredondada
e fundo pintado dentro (Final Flash, Big Bang, Cura, Raio de Chocolate). O magenta vai só nos cantos, fora da moldura.

```
Use as duas imagens anexas como referência EXATA de estilo: são ícones de técnica do nosso jogo de Dragon Ball.
Crie um NOVO ícone no mesmo estilo para a técnica "Rajada de Ki".

Estilo (igual às referências): ilustração pintada no estilo do anime Dragon Ball Z, cores vivas e brilhantes, contorno escuro, quadrado com cantos arredondados e a mesma moldura dourada grossa e brilhante, fundo pintado dentro da moldura.

Conteúdo: uma mão aberta, de frente, disparando uma esfera de ki azul-clara e branca com rastro de energia e faíscas, saindo em diagonal para o canto superior direito. Fundo dentro da moldura em azul escuro com raios de energia azul. NÃO mostrar rosto nem personagem: é a rajada básica de TODOS os personagens (Goku, Vegeta e Majin Boo), então só a mão e a energia. Sem texto.

Formato: imagem quadrada 1254x1254, o ícone ocupando a imagem inteira como nas referências. Do lado de fora da moldura, nos 4 cantos arredondados, fundo magenta puro (#FF00FF) liso, para recortar.
```

Integração: recortar o magenta dos cantos (transparente), salvar em `public/assets/skills/rajada-ki/icone.png` e trocar
`RAJADA_KI_NA_BARRA` para `true` em `public/shared/tecnicas/barra-tecnicas.mjs`.

## Oozaru de armadura — 3 folhas num chat só (05/11/2026) — anexar `~/idle-dbz/referencias/mobs/oozaru-armadura-referencia.png`

```
Vou precisar de 3 FOLHAS DE SPRITES do mesmo personagem para o meu jogo. Gere UMA folha por vez, nesta ordem: FOLHA 1 (andar), FOLHA 2 (soco), FOLHA 3 (rugido com rajada pela boca). Depois de cada uma, espere eu escrever "próxima". As 3 seguem EXATAMENTE as mesmas regras abaixo; só muda o que acontece nas colunas. Nas folhas 2 e 3, use a FOLHA 1 que você gerou como referência: mesmo personagem, mesmo tamanho dentro da célula, mesmas cores, mesmo traço.

Use a imagem anexada como referência EXATA do personagem: Oozaru de armadura, macaco gigante Saiyajin de Dragon Ball: corpo enorme e musculoso de pelo marrom; rosto de macaco com olhos vermelhos e presas; armadura Saiyajin branca com ombreiras grandes e abas amarelo-douradas; macacão azul-marinho nos braços e pernas; luvas brancas e botas brancas; cauda longa marrom. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, títulos, rótulos (N, NE, PARADO, ANDANDO, ATACANDO, RUGINDO, MORRENDO etc.), as linhas de grade, o desenho grande ao lado e o fundo preto da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe no pelo (tufos bem definidos), nos músculos, no rosto (olhos, presas), nas mãos, na cauda e nas placas da armadura (se houver).
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.
- O CORPO GRANDE, OS BRAÇOS E A CAUDA LONGA CABEM INTEIROS DENTRO DA CÉLULA em todos os quadros: nada encosta na borda nem invade a célula vizinha. Ele é um gigante, mas na folha fica do tamanho que couber na célula (o jogo amplia).

REGRAS DAS 3 FOLHAS:
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a nuca e a cauda; SEM rosto e SEM olhos)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada pesada de gigante, corpo curvado): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços grandes balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — ergue o punho enorme para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

FOLHA 3 — RUGIDO COM RAJADA PELA BOCA. Colunas: 1 preparação — abre os braços e enche o peito, boca fechada; 2 carga — boca começando a abrir, um brilho de energia surge dentro da boca; 3 disparo — boca escancarada rugindo, virada na direção da linha, com só um clarão de energia pequeno saindo da boca (sem raio longo, sem bola grande, sem aura em volta do corpo); 4 recuperação — fecha a boca e volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

## Oozaru dourado — 3 folhas num chat só (05/11/2026) — anexar `~/idle-dbz/referencias/mobs/oozaru-dourado-referencia.png`

```
Vou precisar de 3 FOLHAS DE SPRITES do mesmo personagem para o meu jogo. Gere UMA folha por vez, nesta ordem: FOLHA 1 (andar), FOLHA 2 (soco), FOLHA 3 (rugido com rajada pela boca). Depois de cada uma, espere eu escrever "próxima". As 3 seguem EXATAMENTE as mesmas regras abaixo; só muda o que acontece nas colunas. Nas folhas 2 e 3, use a FOLHA 1 que você gerou como referência: mesmo personagem, mesmo tamanho dentro da célula, mesmas cores, mesmo traço.

Use a imagem anexada como referência EXATA do personagem: Oozaru dourado, macaco gigante Saiyajin dourado de Dragon Ball: corpo enorme e barrigudo coberto de pelo amarelo-dourado, juba dourada espetada; rosto de macaco roxo-escuro com olhos vermelhos e presas; armadura Saiyajin branca aberta no peito, com ombreiras grandes e arredondadas de borda creme e detalhes vermelhos; braçadeiras e caneleiras vermelhas listradas; luvas e botas creme; cauda longa dourada. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, títulos, rótulos (N, NE, PARADO, ANDANDO, ATACANDO, RUGINDO, MORRENDO etc.), as linhas de grade, o desenho grande ao lado e o fundo preto da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe no pelo (tufos bem definidos), nos músculos, no rosto (olhos, presas), nas mãos, na cauda e nas placas da armadura (se houver).
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.
- O CORPO GRANDE, OS BRAÇOS E A CAUDA LONGA CABEM INTEIROS DENTRO DA CÉLULA em todos os quadros: nada encosta na borda nem invade a célula vizinha. Ele é um gigante, mas na folha fica do tamanho que couber na célula (o jogo amplia).

REGRAS DAS 3 FOLHAS:
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a nuca e a cauda; SEM rosto e SEM olhos)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada pesada de gigante, corpo curvado): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços grandes balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — ergue o punho enorme para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

FOLHA 3 — RUGIDO COM RAJADA PELA BOCA. Colunas: 1 preparação — abre os braços e enche o peito, boca fechada; 2 carga — boca começando a abrir, um brilho de energia surge dentro da boca; 3 disparo — boca escancarada rugindo, virada na direção da linha, com só um clarão de energia pequeno saindo da boca (sem raio longo, sem bola grande, sem aura em volta do corpo); 4 recuperação — fecha a boca e volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

## Oozaru — 3 folhas num chat só, FEITO (05/11/2026): folha 3 = rugido com rajada pela boca — anexar `~/idle-dbz/referencias/mobs/oozaru-referencia.png`

```
Vou precisar de 3 FOLHAS DE SPRITES do mesmo personagem para o meu jogo. Gere UMA folha por vez, nesta ordem: FOLHA 1 (andar), FOLHA 2 (soco), FOLHA 3 (rugido com rajada pela boca). Depois de cada uma, espere eu escrever "próxima". As 3 seguem EXATAMENTE as mesmas regras abaixo; só muda o que acontece nas colunas. Nas folhas 2 e 3, use a FOLHA 1 que você gerou como referência: mesmo personagem, mesmo tamanho dentro da célula, mesmas cores, mesmo traço.

Use a imagem anexada como referência EXATA do personagem: Oozaru, macaco gigante Saiyajin de Dragon Ball: corpo enorme, curvado e muito musculoso, todo coberto de pelo marrom-escuro desgrenhado; peito e barriga de pele bege; rosto de macaco com olhos vermelhos brilhantes, presas afiadas e orelhas pontudas; cauda longa marrom; mãos e pés grandes de pele bege; sem roupa nem armadura. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, títulos, rótulos (N, NE, PARADO, ANDANDO, ATACANDO, RUGINDO, MORRENDO etc.), as linhas de grade, o desenho grande ao lado e o fundo preto da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe no pelo (tufos bem definidos), nos músculos, no rosto (olhos, presas), nas mãos, na cauda e nas placas da armadura (se houver).
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.
- O CORPO GRANDE, OS BRAÇOS E A CAUDA LONGA CABEM INTEIROS DENTRO DA CÉLULA em todos os quadros: nada encosta na borda nem invade a célula vizinha. Ele é um gigante, mas na folha fica do tamanho que couber na célula (o jogo amplia).

REGRAS DAS 3 FOLHAS:
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a nuca e a cauda; SEM rosto e SEM olhos)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada pesada de gigante, corpo curvado): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços grandes balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — ergue o punho enorme para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

FOLHA 3 — RUGIDO COM RAJADA PELA BOCA. Colunas: 1 preparação — abre os braços e enche o peito, boca fechada; 2 carga — boca começando a abrir, um brilho de energia surge dentro da boca; 3 disparo — boca escancarada rugindo, virada na direção da linha, com só um clarão de energia pequeno saindo da boca (sem raio longo, sem bola grande, sem aura em volta do corpo); 4 recuperação — fecha a boca e volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

## Hatchiyack — 3 folhas num chat só, FUNDO VERDE (05/11/2026) — anexar `~/idle-dbz/referencias/mobs/hatchiyack-referencia.png`

Fundo verde porque o corpo é vermelho/roxo (perto do magenta); recorte com `fatiar_caminhada.py ... 5 4 conectado verde` (o modo conectado preserva as joias verdes, cercadas de contorno) + limpeza do fio verde-limão até 3 px do contorno (o verde-água das joias fica).

```
Vou precisar de 3 FOLHAS DE SPRITES do mesmo personagem para o meu jogo. Gere UMA folha por vez, nesta ordem: FOLHA 1 (andar), FOLHA 2 (soco), FOLHA 3 (rajada de ki). Depois de cada uma, espere eu escrever "próxima". As 3 seguem EXATAMENTE as mesmas regras abaixo; só muda o que acontece nas colunas. Nas folhas 2 e 3, use a FOLHA 1 que você gerou como referência: mesmo personagem, mesmo tamanho dentro da célula, mesmas cores, mesmo traço.

Use a imagem anexada como referência EXATA do personagem: Hatchiyack, androide guerreiro de Dragon Ball: corpo alto e musculoso; armadura vermelha brilhante em placas (ombros, peito, antebraços, quadril e canelas) sobre um corpo roxo-escuro; capacete vermelho com dois chifres grandes curvados para cima; joia verde-água redonda na testa e outra no peito; olhos sem pupila; cauda longa, grossa e segmentada, roxa-escura, saindo das costas; mãos e pés roxos com garras. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, rótulos (PARADO, ANDANDO, SOCO etc.), paletas, o fundo xadrez e a aura rosa de transformação da imagem anexada: SEM aura nas folhas.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe nas placas da armadura, nos chifres, nas joias verdes, na cauda segmentada e nas mãos.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.
- OS CHIFRES E A CAUDA LONGA CABEM INTEIROS DENTRO DA CÉLULA em todos os quadros: nada encosta na borda nem invade a célula vizinha. Se precisar, deixe o personagem um pouco menor para caber.

REGRAS DAS 3 FOLHAS:
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo VERDE puro (#00FF00) liso em toda a imagem (não use magenta: o personagem é vermelho e roxo), sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a parte de trás do capacete com os chifres e a cauda; SEM rosto e SEM joia da testa)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — puxa o punho para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

FOLHA 3 — RAJADA DE KI. Colunas: 1 preparação — puxa as mãos para o lado do corpo; 2 carga — uma pequena esfera de energia azul brilha entre as mãos; 3 disparo — braços esticados na direção da linha, mãos abertas, com só um clarão azul pequeno na ponta das mãos (sem raio longo, sem bola grande, sem aura em volta do corpo); 4 recuperação — volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

## Soldado roxo (exército do Freeza) — faltam andar e soco (05/11/2026) — anexar a FOLHA DE KI PRONTA `~/idle-dbz/referencias/mobs/soldado-roxo-ki-folha.png`

```
Vou precisar de 2 FOLHAS DE SPRITES do personagem da imagem anexada para o meu jogo. Gere UMA folha por vez: FOLHA 1 (andar) e depois FOLHA 2 (soco). Depois da primeira, espere eu escrever "próxima".

A imagem anexada é uma folha de sprites que JÁ ESTÁ PRONTA deste mesmo personagem (a rajada de ki). Use-a como referência EXATA: soldado alienígena do exército do Freeza: pele roxa-clara, cabeça careca e arredondada, olhos vermelhos, armadura dourada com ombreiras grandes e abas douradas sobre o quadril, macacão roxo-escuro por baixo, luvas brancas e botas brancas com ponta dourada. Mantenha o MESMO personagem, as MESMAS cores, o MESMO traço, o MESMO TAMANHO dele dentro da célula e o MESMO formato da folha anexada. Só muda o que acontece nas colunas.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.

REGRAS DAS 2 FOLHAS (iguais às da folha anexada):
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a armadura e a parte de trás da cabeça; SEM rosto e SEM olhos)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — puxa o punho para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

## Nappa — faltam andar e soco (05/11/2026) — anexar a FOLHA DE KI PRONTA `~/idle-dbz/referencias/mobs/nappa-ki-folha.png`

Referência = a própria folha do Nappa (mantém tamanho e traço).

```
Vou precisar de 2 FOLHAS DE SPRITES do personagem da imagem anexada para o meu jogo. Gere UMA folha por vez: FOLHA 1 (andar) e depois FOLHA 2 (soco). Depois da primeira, espere eu escrever "próxima".

A imagem anexada é uma folha de sprites que JÁ ESTÁ PRONTA deste mesmo personagem (a rajada de ki). Use-a como referência EXATA: Nappa, guerreiro Saiyajin careca, com bigode preto, scouter verde no olho esquerdo, armadura Saiyajin preta com ombreiras grandes e abas marrom-douradas sobre o quadril, braçadeiras e botas pretas com detalhes dourados, corpo grande e muito musculoso. Mantenha o MESMO personagem, as MESMAS cores, o MESMO traço, o MESMO TAMANHO dele dentro da célula e o MESMO formato da folha anexada. Só muda o que acontece nas colunas.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.

REGRAS DAS 2 FOLHAS (iguais às da folha anexada):
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a armadura e a careca; SEM rosto)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — puxa o punho para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

## Raditz — mob que anda, 3 folhas num chat só (05/11/2026) — anexar `~/idle-dbz/referencias/mobs/raditz-referencia.png`

Pasta do Pedro: `~/Desktop/Raditz - folhas de movimento/`. Mesmo prompt único do Bardock + regra do cabelo longo dentro da célula. Hunt: a decidir.

```
Vou precisar de 3 FOLHAS DE SPRITES do mesmo personagem para o meu jogo. Gere UMA folha por vez, nesta ordem: FOLHA 1 (andar), FOLHA 2 (soco), FOLHA 3 (rajada de ki). Depois de cada uma, espere eu escrever "próxima". As 3 seguem EXATAMENTE as mesmas regras abaixo; só muda o que acontece nas colunas. Nas folhas 2 e 3, use a FOLHA 1 que você gerou como referência: mesmo personagem, mesmo tamanho dentro da célula, mesmas cores, mesmo traço.

Use a imagem anexada como referência EXATA do personagem: Raditz, guerreiro Saiyajin (irmão do Goku): cabelo preto ENORME, espetado e muito longo, caindo pelas costas até abaixo dos joelhos; scouter verde sobre o olho esquerdo; armadura Saiyajin preta com ombreiras grandes marrom-douradas e abas marrom-douradas sobre o quadril; cauda marrom enrolada na cintura como cinto; pernas de fora, musculosas; braçadeiras azul-marinho nos antebraços; botas azul-marinho com ponta e frente marrom-douradas; corpo musculoso. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, rótulos (PARADO, ANDANDO, SOCO etc.), paletas e o fundo xadrez da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe na armadura, nas ombreiras, nas braçadeiras, nas botas, no scouter, no rosto e nas mãos; mechas do cabelo bem definidas.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.
- O CABELO LONGO CABE INTEIRO DENTRO DA CÉLULA em todos os quadros: nenhuma mecha encosta na borda nem invade a célula vizinha. Se precisar, deixe o personagem um pouco menor para o cabelo caber.

REGRAS DAS 3 FOLHAS:
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas cobertas pelo cabelo longo; SEM rosto e SEM scouter)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — puxa o punho para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

FOLHA 3 — RAJADA DE KI. Colunas: 1 preparação — puxa as mãos para o lado do corpo; 2 carga — uma pequena esfera de energia azul brilha entre as mãos; 3 disparo — braços esticados na direção da linha, mãos abertas, com só um clarão azul pequeno na ponta das mãos (sem raio longo, sem bola grande, sem aura em volta do corpo); 4 recuperação — volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

## Bardock — mob que anda, 3 folhas: andar, soco, rajada de ki (05/11/2026) — andar: anexar `~/idle-dbz/referencias/mobs/bardock-referencia.png`; soco e ki: anexar a FOLHA DE ANDAR NOVA

Pasta do Pedro: `~/Desktop/Bardock - folhas de movimento/`. Hunt do Vegeta ainda não definida (Pedro: primeiro os movimentos, depois a hunt). Modelo completo do mob que anda (texto do chat de 03/11) com a descrição do Bardock.

### PROMPT ÚNICO (preferido, 05/11): as 3 folhas num chat só — anexar a referência, colar, e escrever "próxima" depois de cada folha
```
Vou precisar de 3 FOLHAS DE SPRITES do mesmo personagem para o meu jogo. Gere UMA folha por vez, nesta ordem: FOLHA 1 (andar), FOLHA 2 (soco), FOLHA 3 (rajada de ki). Depois de cada uma, espere eu escrever "próxima". As 3 seguem EXATAMENTE as mesmas regras abaixo; só muda o que acontece nas colunas. Nas folhas 2 e 3, use a FOLHA 1 que você gerou como referência: mesmo personagem, mesmo tamanho dentro da célula, mesmas cores, mesmo traço.

Use a imagem anexada como referência EXATA do personagem: Bardock, guerreiro Saiyajin (pai do Goku): cabelo preto, espetado e volumoso; bandana vermelha na testa; cicatriz na bochecha esquerda; armadura Saiyajin verde-clara e verde-escura, sem ombreiras, com abas verdes caindo sobre o quadril; macacão azul-marinho por baixo; braçadeiras vermelhas nos pulsos; caneleiras vermelhas; botas verdes com ponta branca; corpo musculoso. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, rótulos, paletas e o fundo xadrez da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe na armadura, nas braçadeiras, nas botas, no rosto (bandana e cicatriz) e nas mãos.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.

REGRAS DAS 3 FOLHAS:
Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a armadura e o cabelo; SEM rosto)

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.

FOLHA 1 — ANDAR. Colunas (ciclo de caminhada): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços balançam ao contrário das pernas, punhos fechados.

FOLHA 2 — SOCO. Colunas: 1 preparação — puxa o punho para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

FOLHA 3 — RAJADA DE KI. Colunas: 1 preparação — puxa as mãos para o lado do corpo; 2 carga — uma pequena esfera de energia azul brilha entre as mãos; 3 disparo — braços esticados na direção da linha, mãos abertas, com só um clarão azul pequeno na ponta das mãos (sem raio longo, sem bola grande, sem aura em volta do corpo); 4 recuperação — volta à postura de luta.

Comece agora pela FOLHA 1 (andar).
```

### ANDAR
```
Use a imagem anexada como referência EXATA do personagem: Bardock, guerreiro Saiyajin (pai do Goku): cabelo preto, espetado e volumoso; bandana vermelha na testa; cicatriz na bochecha esquerda; armadura Saiyajin verde-clara e verde-escura, sem ombreiras, com abas verdes caindo sobre o quadril; macacão azul-marinho por baixo; braçadeiras vermelhas nos pulsos; caneleiras vermelhas; botas verdes com ponta branca; corpo musculoso. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, rótulos, paletas e o fundo xadrez da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe na armadura, nas braçadeiras, nas botas, no rosto (bandana e cicatriz) e nas mãos.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.

Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a armadura e o cabelo; SEM rosto)

Colunas (ciclo de caminhada): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem). Os braços balançam ao contrário das pernas, punhos fechados.

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.
```

### SOCO
```
Use a imagem anexada como referência EXATA do personagem: Bardock, guerreiro Saiyajin (pai do Goku): cabelo preto, espetado e volumoso; bandana vermelha na testa; cicatriz na bochecha esquerda; armadura Saiyajin verde-clara e verde-escura, sem ombreiras, com abas verdes caindo sobre o quadril; macacão azul-marinho por baixo; braçadeiras vermelhas nos pulsos; caneleiras vermelhas; botas verdes com ponta branca; corpo musculoso. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, rótulos, paletas e o fundo xadrez da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe na armadura, nas braçadeiras, nas botas, no rosto (bandana e cicatriz) e nas mãos.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.

Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a armadura e o cabelo; SEM rosto)

Colunas (ataque, soco): 1 preparação — puxa o punho para trás, corpo girado; 2 avanço — dá um passo à frente; 3 impacto — braço esticado ao máximo na direção da linha, é o quadro mais forte; 4 recuperação — volta à postura de luta.

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.
```

### RAJADA DE KI
```
Use a imagem anexada como referência EXATA do personagem: Bardock, guerreiro Saiyajin (pai do Goku): cabelo preto, espetado e volumoso; bandana vermelha na testa; cicatriz na bochecha esquerda; armadura Saiyajin verde-clara e verde-escura, sem ombreiras, com abas verdes caindo sobre o quadril; macacão azul-marinho por baixo; braçadeiras vermelhas nos pulsos; caneleiras vermelhas; botas verdes com ponta branca; corpo musculoso. Mantenha o mesmo personagem, as mesmas cores, o mesmo estilo e a mesma qualidade. Se a imagem anexada for uma folha de sprites deste mesmo personagem, mantenha também o MESMO TAMANHO dele dentro da célula. Ignore textos, rótulos, paletas e o fundo xadrez da imagem anexada.

MELHORE A QUALIDADE:
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o personagem.
- Detalhe na armadura, nas braçadeiras, nas botas, no rosto (bandana e cicatriz) e nas mãos.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O personagem ocupa cerca de 80% da altura da célula, sem encostar nas bordas.

Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit, leal ao anime Dragon Ball Z), corpo inteiro.
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula, MESMA ALTURA em todos os quadros e os PÉS SEMPRE NA MESMA LINHA DE BASE da célula.

Linhas (direção para onde ele está virado):
- Linha 1: de frente, vindo para a câmera (vemos o rosto)
- Linha 2: diagonal frente-direita (rosto em três quartos, virado para baixo e para a direita)
- Linha 3: perfil, virado para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas; o rosto quase não aparece)
- Linha 5: de costas, indo para cima (vemos as costas, a armadura e o cabelo; SEM rosto)

Colunas (ataque, rajada de ki): 1 preparação — puxa as mãos para o lado do corpo; 2 carga — uma pequena esfera de energia azul brilha entre as mãos; 3 disparo — braços esticados na direção da linha, mãos abertas, com só um clarão azul pequeno na ponta das mãos (sem raio longo, sem bola grande, sem aura em volta do corpo); 4 recuperação — volta à postura de luta.

Cada quadro desenhado de verdade, com braços e pernas mudando de posição; não repita o mesmo desenho e não gire o personagem para fingir movimento.
```

## Planeta Vegeta em 36 partes (04/11/2026) — anexar UM molde por vez: `~/idle-dbz/referencias/mapas/vegeta/36-partes/moldes/parte_L_C.png`

Teste primeiro com 3_3 e 3_4 (a cidade). Pasta do Pedro: `~/Desktop/tudo/Vegeta 36 partes/`. Colar o prompt inteiro a cada parte.

```
Esta imagem é um pedaço do mapa do meu jogo: visto de cima, pixel art, Planeta Vegeta de Dragon Ball (o planeta dos Saiyajins).
REDESENHE ESTA MESMA IMAGEM, nítida e com muito mais detalhe, em 1536×1024 (paisagem).

NÃO mude o desenho: é uma ampliação com mais detalhe, não uma imagem nova. Cada paredão, beira de abismo, estrada, clareira, mesa de pedra, árvore seca, cristal, vulcão, veio de lava e cratera fica exatamente no mesmo lugar, com o mesmo formato e o mesmo tamanho — a imagem nova precisa encaixar perfeitamente por cima desta. O desenho continua até as quatro bordas, porque será emendado com os pedaços vizinhos do mapa.

Mais detalhe é: rachaduras e grãos no chão de terra, pedrinhas, tufos de capim seco, estrias e camadas nos paredões de rocha, galhos das árvores secas, facetas dos cristais, brilho e crosta da lava, sombra dentro do abismo. Pixel art nítida, pixels bem definidos, sem borrão.

Mesmas cores: chão laranja, vermelho-ferrugem e marrom; paredões alaranjados com sombra roxa; abismo quase preto com tons de roxo escuro; cidade de pedra bege-clara com clareira de areia; estradas de terra amarelada; cristais roxos; rocha escura com lava laranja e amarela brilhante. Mesma luz, vinda de cima.

Proibido: casas, construções, pessoas, animais, água, objetos novos, texto, moldura, borda, vinheta, sombra nas bordas, mudança de ângulo de câmera.
```

## Mapa-múndi do Planeta Vegeta — 2º mundo de hunts, Vila + 5 hunts (04/11/2026) — anexar `~/idle-dbz/referencias/estilo-namek-1536.png`

Pasta do Pedro: `~/Desktop/tudo/Vegeta - mapa-múndi/`. Depois de aprovado, sai em 36 partes como Namekusei.

```
Use a imagem anexa (mapa de Namekusei do nosso jogo) APENAS como referência de ESTILO: mesmo traço de pixel art, mesma vista de cima levemente inclinada, mesma paleta saturada, mesma textura de chão, rocha e vegetação, mesma luz vinda de cima.

Desenhe agora o MAPA-MÚNDI DO PLANETA VEGETA de Dragon Ball (o planeta dos Saiyajins), para um jogo RPG visto de cima.
Formato: imagem horizontal 1536x1024, vista de cima, pixel art nítida, sem texto, sem personagens, sem animais, sem interface, sem bordas nem moldura.
SÓ TERRENO, sem construções (as construções serão colocadas depois).

Aparência do planeta: chão de terra e rocha em tons de laranja, vermelho-ferrugem e marrom; pouca vegetação, só plantas secas e alienígenas. Nada de mar azul.

O mapa tem 6 REGIÕES, cada uma com aparência própria e bem reconhecível:
- CENTRO: a CIDADE DOS SAIYAJINS. Um planalto de rocha clara e plana com uma CLAREIRA GRANDE E REDONDA no meio (onde ficará a cidade) e CINCO ESTRADAS de terra batida saindo dela, uma em direção a cada região abaixo. Área segura.
- OESTE: PLANÍCIES VERMELHAS. Terra vermelha plana e aberta, com pedras baixas espalhadas. A região mais fácil de andar.
- NOROESTE: CÂNIONS. Trilhas largas de chão plano entre paredões de rocha alaranjada.
- NORDESTE: FLORESTA SECA. Chão marrom com árvores alienígenas retorcidas e secas e grupos de cristais roxos.
- SUDESTE: CAMPOS DE LAVA. Rocha escura e rachada, rios finos de lava brilhante e pequenos vulcões.
- SUL: a GRANDE CRATERA. Uma cratera gigante e redonda, de chão rachado e escuro, a região mais ameaçadora do mapa.

Regras importantes:
- Cada região é SEPARADA das vizinhas por BARREIRAS NATURAIS bem visíveis e contínuas: abismos escuros e profundos, paredões altos de rocha ou rios largos de lava. Não deve existir nenhuma passagem de chão entre duas regiões. Só as cinco estradas saem da cidade e terminam na entrada de cada região.
- Dentro de cada região, o chão é LARGO E ABERTO para personagens andarem e lutarem; os obstáculos ficam espalhados, sem formar labirinto nem corredores estreitos.
- As cinco regiões de caça têm tamanhos parecidos entre si; a cidade é menor.
- As bordas da imagem são abismo escuro em volta de tudo.

Entregue em PNG.
```

## Decoração do mapa — VERSÃO EM USO (03/11/2026): só qualidade, cores do Pedro — anexar só `~/idle-dbz/referencias/vegetacao-referencia.png`
Pedro: "não quero que altere nada nas imagens além da qualidade". O prompt de cores do mapa (abaixo) mudou as cores e foi
descartado. Agora: mesma imagem, mesmas cores (copas azuis), mesmos 18 objetos na mesma posição; só nitidez/contorno; fundo
magenta no lugar do preto (só para o recorte); 1536x1024 horizontal. Texto completo no chat de 03/11.

## Decoração do mapa — árvores, arbustos e pedras (03/11/2026) — anexar DUAS imagens:
`~/idle-dbz/referencias/vegetacao-referencia.png` (formato) + `~/Desktop/tudo/referencia do mapa - estilo arvores e pedras.png` (estilo/cores do mapa novo).
Copas azul-petróleo com verde-limão (não azul royal), troncos bege, pedras bege/caramelo/marrom; 1024x1536 magenta,
4×4: árvores grandes / médias-pequenas / arbustos / pedras; base na mesma linha, sem chão nem grama nem sombra.
Texto completo no chat de 03/11.

## Porunga BOSS — chefe raro do Planalto, 3× o Goku, voa, de perto (03/11/2026) — anexar `~/idle-dbz/referencias/mobs/porunga-boss-referencia.png`
FUNDO VERDE PURO (#00FF00), não magenta: a aura de fumaça lilás seria apagada junto com o magenta. Fumaça obrigatória
em todos os quadros, dentro da célula. Folhas de voo e ataque no padrão do Porunga. Texto completo no chat de 03/11.
Recorte: fatiar_caminhada.py precisa aceitar fundo verde.

## Porunga — hunt difícil, mob mais fraco, 2× o Goku (03/11/2026) — anexar `~/idle-dbz/referencias/mobs/porunga-referencia.png`
Voador (padrão do pássaro): folha de VOO (5 direções × 4 colunas de ondulação da cauda/braços/bigodes) e de ATAQUE
(garra + mordida: preparação, avanço, impacto, recuperação; anexar a folha de voo nova). Linha 5 = costas sem rosto.
Texto completo enviado ao Pedro no chat de 03/11. Pergunta aberta: ataca também de longe?

## MODELO para mob que ANDA (hunt média em diante, 03/11/2026) — 2 folhas por mob: andar e ataque
Andar: anexar a referência do mob. Ataque: anexar a FOLHA DE ANDAR NOVA (mantém o tamanho).
Trocar [DESCRIÇÃO DO PERSONAGEM] e o bloco das colunas. Texto completo do modelo e dos 3 blocos: ver a seção do Bardock (05/11), que é o modelo preenchido; a estrutura é a mesma dos prompts do pássaro/inseto + "pés sempre na mesma linha de base".
Referências da hunt média em `~/idle-dbz/referencias/mobs/namek-guerreiro-colete-referencia.png` (colunas
Norte/Sul TROCADAS nessa folha) e `namek-turbante-capa-referencia.png`.
Descrições: guerreiro de colete = pele verde, careca com antenas, orelhas pontudas, colete marrom aberto, camisa e
calça roxas, faixa branca, braçadeiras listradas, botas marrons. Turbante e capa = turbante branco e roxo, capa
branca com ombreiras largas, roupa roxa com faixa azul, braços com manchas rosadas, sapatos marrons.

## Inseto de Namek — ataque (03/11/2026) — anexar a FOLHA DE VOO NOVA `~/idle-dbz/referencias/mobs/inseto-voo-folha.png`
Mesmo padrão do ataque do pássaro. Colunas: 1 preparação (encolhe tentáculos, asas no alto) · 2 avanço ·
3 impacto (tentáculos esticados à frente, quadro mais forte) · 4 recuperação. Texto completo no chat de 03/11.

## Pássaro de Namek — ataque (03/11/2026) — anexar a FOLHA DE VOO NOVA `~/idle-dbz/referencias/mobs/passaro-voo-folha.png`
Anexar a folha nova (não a antiga) para manter desenho, qualidade e TAMANHO na célula iguais aos do voo.
Colunas: 1 preparação (recua, asas abertas) · 2 avanço · 3 impacto (bico esticado, quadro mais forte) · 4 recuperação.
Texto completo enviado ao Pedro no chat de 03/11. Conferir tamanho igual ao do voo antes de baixar.

## Inseto de Namek — voo, COM PEDIDO DE QUALIDADE (03/11/2026) — anexar `~/idle-dbz/referencias/mobs/inseto-de-namek-referencia.png`
Mesmo padrão do pássaro (que funcionou de primeira). Diferenças: detalhes de asa com nervuras e transparência,
tentáculos separados; linhas descrevem para onde a cabeça vira e quantos olhos aparecem (a folha antiga ficava
quase igual em todas as direções); fecha com "A cabeça precisa VIRAR de verdade de uma linha para a outra".
Texto completo enviado ao Pedro no chat de 03/11.

## Pássaro de Namek — voo, COM PEDIDO DE QUALIDADE (03/11/2026) — anexar `~/idle-dbz/referencias/mobs/passaro-de-namek-referencia.png`
```
Use a imagem anexada só como referência do personagem: Pássaro de Namek (corpo verde, asas roxas com pontas verdes, bico e pés amarelos, barriga bege, olhar bravo). Mantenha o mesmo personagem, as mesmas cores e o mesmo estilo.

MELHORE A QUALIDADE em relação à imagem anexada: redesenhe com mais definição e mais detalhe.
- Pixel art nítida, pixels bem definidos e quadrados, sem borrão, sem desfoque, sem granulado, sem artefato de compressão, sem serrilhado sujo nas bordas.
- Contorno escuro limpo e contínuo em volta de todo o pássaro.
- Mais detalhe nas penas das asas (penas separadas, com luz e sombra), no peito, no bico e nos pés.
- Sombreado com 3 tons por cor (claro, médio e escuro), luz vindo de cima à esquerda, igual em todos os quadros.
- O pássaro deve ocupar bem a célula (cerca de 80% da altura da célula), maior que na imagem anexada, sem encostar nas bordas.

Folha de sprites para jogo 2D visto de cima (estilo RPG 16-bit).
Formato: imagem VERTICAL 1024x1536, fundo magenta puro (#FF00FF) liso em toda a imagem, sem sombra no chão, sem cenário, sem texto, sem rótulos, sem paleta de cores, sem moldura, sem linhas de grade.
Grade de 5 linhas x 4 colunas, um quadro por célula, o pássaro centralizado na célula, MESMO TAMANHO e mesma altura em todos os quadros.

Linhas (direção para onde ele voa):
- Linha 1: de frente, vindo para a câmera (vemos a cara, os olhos e o bico)
- Linha 2: diagonal frente-direita (cara em três quartos, bico apontando para baixo e para a direita)
- Linha 3: perfil, voando para a direita (só um olho, bico apontando para a direita)
- Linha 4: diagonal costas-direita (vemos mais as costas e a nuca; o bico quase não aparece)
- Linha 5: de costas, voando para cima (vemos as costas, a nuca e a cauda; SEM cara, SEM olhos, SEM bico)

Colunas (batida de asa, ciclo completo):
- Coluna 1: asas bem levantadas, no alto
- Coluna 2: asas na metade, descendo
- Coluna 3: asas bem abaixadas, embaixo do corpo
- Coluna 4: asas na metade, subindo

Cada quadro desenhado de verdade: as ASAS mudam de posição de um quadro para o outro, o corpo fica no mesmo lugar e do mesmo tamanho. Não repita o mesmo desenho e não gire o pássaro para fingir movimento.
```
Próximos (mesmo padrão de qualidade): pássaro-ataque, inseto-voo, inseto-ataque.

## Mobs da hunt fácil — VERSÃO EM USO (03/11/2026): 4 folhas, uma por animação

Substitui a "folha única" abaixo (40 quadros numa imagem saem menores e com mais erro de direção).
Cada folha: VERTICAL 1024x1536, magenta, 5 linhas (frente, diag. frente-dir., perfil dir., diag. costas-dir., costas
SEM cara) × 4 colunas. Arquivos: passaro-voo, passaro-ataque, inseto-voo, inseto-ataque.
Voo: colunas = asas no alto / metade descendo / embaixo / metade subindo. Ataque pássaro: recua / avança / bica / volta.
Ataque inseto: encolhe tentáculos / avança / golpeia com tentáculos à frente / volta.
Texto completo dos 4 prompts enviado ao Pedro no chat de 03/11 (base = seções abaixo, com cores e "não gire para fingir movimento").

## Mobs da hunt fácil — FOLHA ÚNICA por bicho (voo + ataque), versão preferida (03/11/2026)

Mesmo conteúdo das seções abaixo, mas numa imagem só por bicho: horizontal 1536x1024, 5 linhas (direções:
frente, diagonal frente-direita, perfil direita, diagonal costas-direita, costas) × 8 colunas (1–4 voo, 5–8 ataque).
Os prompts completos foram mandados ao Pedro no chat de 03/11; conferir a linha 5 (costas, sem cara/olhos).

## Mobs da hunt fácil — Pássaro e Inseto de Namek (03/11/2026) — anexar a folha de referência do bicho (`~/idle-dbz/referencias/mobs/`)

As primeiras folhas (8 direções × 1 quadro, fundo preto) não serviram: norte/nordeste/noroeste mostravam a cara,
só 1 quadro por animação (sem bater asa) e o inseto quase igual em todas as direções. Pedir no formato do jogo:
5 linhas (frente, diagonal frente-direita, perfil direita, diagonal costas-direita, costas) × 4 quadros, fundo magenta.
O lado esquerdo sai espelhado no jogo.

Pássaro — voo:
```
Use a imagem anexada só como referência do personagem (Pássaro de Namek: corpo verde, asas roxas, bico amarelo).
Folha de sprites de pixel art para jogo 2D visto de cima (estilo RPG 16-bit, traço limpo).
Formato: imagem vertical 1024x1536, fundo magenta puro (#FF00FF) liso, sem sombra, sem cenário, sem texto, sem paleta de cores.
Grade de 5 linhas x 4 colunas, um quadro por célula, o pássaro centralizado na célula, mesmo tamanho em todos os quadros:
- Linha 1: voando de frente (vindo para a câmera — vemos a cara e o bico)
- Linha 2: diagonal frente-direita
- Linha 3: perfil, voando para a direita
- Linha 4: diagonal costas-direita (vemos mais as costas que a cara)
- Linha 5: de costas (indo para cima — vemos as costas e a cauda, SEM cara e SEM bico)
Colunas (batida de asa): 1 asas no alto, 2 asas na metade descendo, 3 asas embaixo, 4 asas na metade subindo.
Cada quadro desenhado de verdade, com as asas mudando de posição; não repita o mesmo desenho.
```
Pássaro — ataque: o mesmo, trocando a linha das colunas por
`Colunas (bicada): 1 recua a cabeça com as asas abertas, 2 avança o corpo, 3 bica com o bico à frente, 4 volta à posição.`

Inseto — voo:
```
Use a imagem anexada só como referência do personagem (inseto de Namek: cabeça azul-clara redonda, olhos vermelhos grandes, antenas, asas lilases, tentáculos roxos pendurados).
Folha de sprites de pixel art para jogo 2D visto de cima (estilo RPG 16-bit, traço limpo).
Formato: imagem vertical 1024x1536, fundo magenta puro (#FF00FF) liso, sem sombra, sem cenário, sem texto, sem paleta de cores.
Grade de 5 linhas x 4 colunas, um quadro por célula, o inseto centralizado na célula, mesmo tamanho em todos os quadros:
- Linha 1: voando de frente (vemos os dois olhos vermelhos)
- Linha 2: diagonal frente-direita (um olho bem visível, o outro de lado)
- Linha 3: perfil, voando para a direita (só um olho, de lado; tentáculos inclinados para trás)
- Linha 4: diagonal costas-direita (quase sem olhos visíveis, mais costas)
- Linha 5: de costas (indo para cima — vemos a nuca e as asas, SEM olhos)
Colunas (batida de asa): 1 asas no alto, 2 asas na metade, 3 asas embaixo, 4 asas na metade; tentáculos balançando de leve.
Cada quadro desenhado de verdade, com as asas mudando de posição; não repita o mesmo desenho.
```
Inseto — ataque: o mesmo, trocando a linha das colunas por
`Colunas (investida): 1 encolhe os tentáculos, 2 avança o corpo, 3 golpeia com os tentáculos esticados para a frente, 4 volta à posição.`

## Mapa de Namekusei em 36 partes (03/11/2026) — anexar UM molde por vez: `~/idle-dbz/referencias/mapas/namek/36-partes/moldes/parte_L_C.png`

Começar pela parte 3-1 (Vila), como teste. Salvar o que voltar em `36-partes/hd/` com o mesmo nome do molde.
Colar o prompt inteiro a cada parte (não só "agora a próxima"): o ChatGPT esquece as regras ao longo da conversa.

```
Esta imagem é um pedaço do mapa do meu jogo: visto de cima, pixel art, Planeta Namekusei de Dragon Ball.
REDESENHE ESTA MESMA IMAGEM, nítida e com o dobro de detalhe, em 1536×1024 (paisagem).

NÃO mude o desenho: é uma ampliação com mais detalhe, não uma imagem nova. Cada ilha, contorno de praia,
trilha de areia, lago, cratera e grupo de árvores fica exatamente no mesmo lugar, com o mesmo formato e o
mesmo tamanho — a imagem nova precisa encaixar perfeitamente por cima desta. O desenho continua até as
quatro bordas, porque será emendado com os pedaços vizinhos do mapa.

Mais detalhe é: copas e folhas das árvores, grãos e marcas na areia, rachaduras no chão de terra,
ondas e espuma na água rasa, pedrinhas e tufos de grama. Pixel art nítida, pixels bem definidos, sem borrão.

Mesmas cores: mar turquesa (água rasa clara junto da praia, mais escura longe), areia bege,
copas azul-petróleo com verde-limão, terra vermelha rachada no campo de batalha, chão bege rachado no
planalto. Mesma luz, vinda de cima.

Proibido: casas, construções, pessoas, animais, objetos novos, texto, moldura, borda, vinheta,
sombra nas bordas, mudança de ângulo de câmera.
```

## Ícones da HUD nova (29/10/2026) — anexar o MODELO NOVO da HUD (o dourado com 10 menus), não a HUD antiga
```
Use a imagem anexa (modelo da HUD do nosso jogo) como referência de ESTILO dos ícones.
Gere uma FOLHA DE ÍCONES separados, mesmo estilo (pintado, brilhante, contorno escuro, leal a Dragon Ball), em fundo magenta puro (#FF00FF) liso, sem texto, sem molduras, sem sombra no fundo.
Formato: imagem 1536x1024, grade de 6 colunas x 4 linhas, um ícone centralizado por célula, cada ícone ocupando ~80% da célula, todos no mesmo tamanho visual.
Linha 1 (menus): Personagem (rosto do Goku criança), Técnicas (esfera de ki azul), Mochila, Missões (pergaminho), Mapa, Loja (barraca).
Linha 2 (menus): Ranking (troféu), Guilda (emblema de clã), Correio (envelope), Ajustes (engrenagem), Zeni (moeda/pedra dourada), Comida (presunto).
Linha 3 (técnicas, quadradas, com fundo pintado dentro do ícone): Kamehameha, Kaioken, Barreira de Ki, Super Saiyajin, Genki Dama, Semente dos Deuses.
Linha 4: Recuperar Ki (poção azul), Caça automática (mira), Ataque automático (espada/punho), Técnicas automáticas (estrela de ki), Esfera do Dragão de 4 estrelas, Lupa (zoom).
Entregue em PNG.
```

## Mapa-múndi da Terra (28/10/2026) — anexar `~/idle-dbz/referencias/estilo-namek-1536.png`
```
Use a imagem anexa (mapa de Namekusei do nosso jogo) APENAS como referência de ESTILO: mesmo traço de pixel art, mesma vista de cima levemente inclinada, mesma paleta saturada, mesma textura de vegetação, areia, rocha e água.
Desenhe agora o MAPA-MÚNDI DO PLANETA TERRA de Dragon Ball, para ser o lobby do jogo (área segura, sem inimigos).
Formato: imagem horizontal 1536x1024, vista de cima, pixel art, sem texto, sem personagens, sem interface, sem bordas nem moldura.
SÓ TERRENO, sem construções (as construções serão colocadas depois). Nos lugares onde vão as construções, deixe CLAREIRAS PLANAS de terra batida ou grama baixa, bem visíveis, com espaço em volta para os personagens andarem.
Geografia (inspirada no mundo de Dragon Ball):
- Um continente grande no centro, cercado de mar azul.
- Oeste do continente: área plana e ampla para a CIDADE DO OESTE (uma clareira grande, a maior do mapa, com caminhos saindo dela). Este é o centro do lobby.
- Nordeste: MONTE PAOZU, montanhas altas e floresta densa com um rio; uma clareira pequena no meio da floresta para a Casa do Goku.
- Centro: a TERRA SAGRADA, floresta com uma clareira circular para a Torre Karin.
- Sudoeste: um DESERTO de areia e cânions.
- Norte: uma região de NEVE com pinheiros.
- Sul, no mar: uma ILHA PEQUENA com praia e uma clareira de areia para a Kame House.
- Leste, no mar: uma ILHA MÉDIA com uma clareira grande e plana para o Torneio de Artes Marciais.
- Caminhos de terra ligando todas as clareiras pelo continente; as ilhas ficam isoladas pelo mar.
Mantenha as bordas da imagem como mar. Entregue em PNG.
```

## Caminhada de mob (28/10/2026) — mesmo formato das folhas atuais
```
Folha de sprites de pixel art para jogo 2D visto de cima (estilo RPG 16-bit, traço limpo, leal ao anime Dragon Ball Z).
Personagem: guerreiro namekuseijin (pele verde, antenas, orelhas pontudas, roupa típica dos guerreiros de Namekusei), corpo inteiro, mesma altura e proporção em todos os quadros.
Formato: imagem vertical 1024x1536, fundo magenta puro (#FF00FF) liso, sem sombra no chão, sem cenário, sem texto.
Grade de 5 linhas x 4 colunas, um quadro por célula, personagem centralizado na célula com os pés na mesma linha de base:
- Linha 1: andando de frente (vindo para a câmera)
- Linha 2: diagonal frente-direita
- Linha 3: perfil, andando para a direita
- Linha 4: diagonal costas-direita
- Linha 5: de costas (indo para cima)
Colunas (ciclo de caminhada): 1 pé esquerdo à frente, 2 pernas cruzando (passagem), 3 pé direito à frente, 4 pernas cruzando (passagem).
Cada quadro desenhado de verdade, com as pernas mudando de posição; não repita o mesmo desenho.
```

## Inventário (Mochila) — modelo visual da janela (04/11/2026)

Anexar: `1 - HUD atual do jogo.png` e `2 - modelo de inventário.png` (pasta `~/Desktop/Inventário - anexar no ChatGPT/`; cópia do modelo em `referencias/inventario-modelo.png`).
Uso: referência de aparência. A janela é montada no jogo em HTML/CSS (transparência real e responsiva); da imagem saem layout, molduras e ícones.

```
Anexei duas imagens:
1) "HUD atual do jogo": a interface do meu jogo 2D de Dragon Ball. É ESTE o estilo que deve ser seguido.
2) "modelo de inventário": serve SÓ como referência de organização (quais partes a janela tem). Não copie as cores nem o traço dele.

Crie a janela de INVENTÁRIO (Mochila) do meu jogo com a mesma aparência da HUD da imagem 1:
- Painéis azul-marinho escuro SEMITRANSPARENTES (cerca de 55% de opacidade), deixando ver levemente o mapa verde por trás, como no cartão do jogador e no minimapa da imagem 1.
- Moldura externa dourada/laranja fina (#F2B53A) com brilho laranja suave em volta, cantos arredondados, igual ao cartão do jogador e à barra de técnicas.
- Peças internas (slots e botões) com borda azul (#3D5C98) fina e fundo azul ainda mais escuro e translúcido, como os quadrados da barra de técnicas.
- Esfera do Dragão laranja no canto superior esquerdo, como no logo da HUD. Título "MOCHILA" em branco/dourado no topo, com o mesmo tipo de letra forte da HUD.
- Botão de fechar (X) no canto superior direito.

Organização da janela (formato retrato), de cima para baixo:
1) Área de EQUIPAMENTO: silhueta escura do Goku no centro com slots em volta, como no modelo: cabeça, colar/acessório, peito (roupa), braço/munhequeira, cinto/faixa, calça, botas, anel/pulseira, arma (bastão) e mochila. Slots vazios mostram só um ícone fantasma cinza-azulado do tipo de item.
2) Linha com o peso: "Peso 3,0 / 20 kg" com uma barra fina, e "Zeni 200" com uma moeda.
3) GRADE DA MOCHILA com EXATAMENTE 30 slots quadrados iguais: 6 colunas × 5 linhas. Todos vazios. Espaço pequeno e uniforme entre eles.
4) Abas pequenas acima da grade: "Tudo", "Equipamentos", "Consumíveis", "Materiais".

NÃO coloque a coluna de botões grandes da direita que aparece no modelo, nem a barra de baixo dele.

Regras:
- Vista de frente, chapada, sem perspectiva, sem mão ou tela de celular em volta: só a janela, centralizada.
- Fundo atrás da janela: grama verde lisa, igual ao chão da imagem 1, para dar para ver a transparência.
- Nada de texto além dos que pedi. Letras nítidas e legíveis em português.
- Traço limpo, ícones nítidos, mesma paleta da imagem 1 (azul-marinho, dourado, laranja, branco).
- Formato retrato 1024×1536, PNG, em alta qualidade.
```

## Ícones do Treino de atributos — 5 ícones num chat só (15/12/2026), FEITA em 17/12/2026 — anexar `public/assets/skills/cura/icone.png` e `public/assets/skills/final-flash/icone.png`

Mesmo padrão dos ícones de técnica (ilustração pintada 1254×1254, moldura dourada, magenta só nos cantos). Sem rosto:
os atributos valem para todas as vocações.

```
Use as duas imagens anexas como referência EXATA de estilo: são ícones de técnica do nosso jogo de Dragon Ball.
Vou precisar de 5 ÍCONES NOVOS nesse mesmo estilo, para os atributos que o personagem treina. Gere UM ícone por vez, nesta ordem, e depois de cada um espere eu escrever "próxima". Os 5 seguem EXATAMENTE as mesmas regras abaixo; só muda o conteúdo. A partir do segundo, use o primeiro que você gerou como referência de moldura, tamanho, traço e acabamento, para os 5 parecerem da mesma coleção.

Estilo (igual às referências): ilustração pintada no estilo do anime Dragon Ball Z, cores vivas e brilhantes, contorno escuro, quadrado com cantos arredondados e a mesma moldura dourada grossa e brilhante, fundo pintado dentro da moldura. NÃO é pixel art.

Regras para os 5: NÃO mostrar rosto nem personagem reconhecível (os atributos valem para Goku, Vegeta, Majin Boo e Piccolo); no máximo mãos, braços ou silhueta sem rosto. Sem texto, letras ou números. Um símbolo central grande e legível mesmo em tamanho pequeno (o ícone aparece com 34 px no jogo).

ÍCONE 1 — Vida máxima: um coração vermelho brilhante e robusto, envolto por uma aura de energia verde-clara pulsante, com pequenas faíscas. Fundo dentro da moldura em vermelho-escuro com raios de luz.

ÍCONE 2 — Ki máximo: uma esfera grande de ki azul-clara e branca, muito luminosa, com uma aura em chamas de energia azul subindo em volta. Fundo dentro da moldura em azul-escuro com raios de energia azul.

ÍCONE 3 — Defesa: um escudo de energia hexagonal translúcido, azul-ciano e dourado, à frente de dois antebraços cruzados em guarda (com munhequeiras azuis), absorvendo um impacto com estilhaços de luz. Fundo dentro da moldura em azul-acinzentado escuro.

ÍCONE 4 — Capacidade de carga: uma mochila de viagem marrom estufada e bem amarrada, com uma Cápsula da Corporação Cápsula branca e um pequeno brilho dourado de força em volta das alças. Fundo dentro da moldura em verde-escuro com raios suaves.

ÍCONE 5 — Velocidade a pé: uma bota de luta azul e vermelha em pleno passo, com linhas de velocidade brancas e uma trilha de vento e poeira atrás, inclinada para o canto superior direito. Fundo dentro da moldura em laranja-escuro com linhas de movimento.

Formato de cada um: imagem quadrada 1254x1254, o ícone ocupando a imagem inteira como nas referências. Do lado de fora da moldura, nos 4 cantos arredondados, fundo magenta puro (#FF00FF) liso, para recortar.
```

Integração: recortar o magenta dos cantos (transparente) e salvar em `public/assets/treino/atributos/`
(`vida.png`, `ki.png`, `defesa.png`, `carga.png`, `velocidade.png`); na aba Treinamento, cada linha de atributo mostra o
seu ícone (hoje o cartão "Treino de atributos" não tem ícone).
Feito em 17/12/2026: o Pedro trouxe os 5 em pixel art sobre magenta (sem moldura, no estilo dos ícones da Prey), não no estilo pintado pedido acima. Recortados para 128×128 em `public/assets/treino/atributos/`; cada linha mostra o ícone com 34 px.
