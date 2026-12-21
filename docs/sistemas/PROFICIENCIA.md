# Proficiência de Armas

**APROVADA pelo Pedro em 18/12/2026; Etapas 1, 2 e 3 prontas, Etapa 4 a fazer.** Sistema inspirado na Weapon Proficiency do Tibia: a arma
melhora à medida que você a usa. Decisões do Pedro estão marcadas como **DECIDIDO**; o resto é proposta, e os números
marcados **PROVISÓRIO** são o ponto de partida para ajustar depois dos testes.

## Decisões

- **DECIDIDO:** sistema espelhado no Tibia, com a janela do print do Pedro como referência.
- **DECIDIDO:** abre pelo botão direito na arma **na mochila** (desequipada), como uma opção a mais no menu que já tem
  "Não recolher mais" e "Excluir".
- **DECIDIDO:** cada arma tem a **sua própria árvore** de bônus, montada a partir de uma lista comum de bônus.
- **DECIDIDO:** a arma ganha experiência **por abate, pela XP do mob**. Chefes já dão mais XP, então dão mais
  proficiência.
- **DECIDIDO:** trocar os bônus escolhidos é **livre e de graça**, a qualquer momento fora de combate (Aplicar / Resetar).
- **DECIDIDO:** feito em partes, como a Forja.
- **DECIDIDO:** o golpe fatal e o dano dele são **exclusivos da Forja**. A Proficiência usa o **crítico**, que é outra
  coisa (ver "Crítico", abaixo).
- **Proposta — o progresso é do personagem e do tipo de arma.** As variantes de tier da Forja (`espada-z+2`) somam na
  mesma arma (`espada-z`). Não passa para outro personagem nem vai junto quando a arma é vendida.
- **Proposta — só a arma equipada ganha e só a arma equipada dá bônus.** A proficiência guardada de uma arma volta a
  valer quando ela é equipada de novo.
- **Proposta — sem a Maestria (níveis 8 e 9 do Tibia).** Lá ela só dá um título; fica para depois, se o Pedro quiser.

## Níveis e progresso

Sete níveis por arma. A cada nível liberado você escolhe **1 bônus** entre as opções daquela coluna (1 a 3).

A XP de proficiência que um abate dá é a **XP do mob** (a mesma que o personagem recebe, antes de bônus de Prey, poção e
Store). A meta de cada nível é medida em **abates de um mob comum da faixa da arma** (a faixa é o nível exigido da arma;
abaixo de 10 conta como 10). Assim uma arma de nível alto pede mais XP, e caçar mobs mais fortes que a faixa adianta o
progresso. PROVISÓRIO:

| Nível | Abates acumulados (mob da faixa) | Tempo aproximado de caça* |
|---|---|---|
| 1 | 300 | 1 h |
| 2 | 1.000 | 3 h |
| 3 | 2.500 | 8 h |
| 4 | 5.000 | 17 h |
| 5 | 8.500 | 28 h |
| 6 | 13.000 | 43 h |
| 7 | 20.000 | 67 h |

\* Pelo ritmo das simulações de caça (~5 abates por minuto no nível de entrada de cada hunt, sem equipamento).

Exemplos de XP de um mob comum da faixa: nível 10 → 20; nível 60 → 100; nível 268 → 439; nível 830 → 1.405. A Espada
Z (nível 268) pede 20.000 × 439 = 8,78 milhões de XP de proficiência até o nível 7.

Uma arma de nível baixo usada por um personagem alto sobe rápido (o mob dá muito mais XP que o da faixa dela). É o
mesmo no Tibia e não dá vantagem: os bônus da arma de nível baixo são menores (graus, abaixo).

## Bônus

Lista comum de bônus. O valor depende do **grau** da arma, que vem do nível exigido dela: **grau I** até o nível 99,
**grau II** do 100 ao 499 e **grau III** do 500 em diante. O bônus do **nível 7** (a última coluna, de opção única)
vale **o dobro** do valor da tabela. Tudo PROVISÓRIO.

| Bônus | Efeito | Grau I | Grau II | Grau III | Já existe no jogo? |
|---|---|---|---|---|---|
| Chance de crítico | Chance de o golpe ser crítico | +3% | +4% | +5% | Novo |
| Dano crítico | Dano extra do crítico, somado aos +10% da base | +15 pts | +25 pts | +35 pts | Novo |
| Dano físico | Dano do soco | +4% | +6% | +8% | Novo |
| Dano de Ki | Dano das técnicas de Ki | +4% | +6% | +8% | Novo |
| Dano contra chefes | Todo dano contra chefes | +5% | +8% | +12% | Novo |
| Roubo de vida | Parte do dano do soco vira vida | 1,5% | 2% | 3% | Novo |
| Roubo de Ki | Parte do dano do soco vira Ki | 1% | 1,5% | 2% | Novo |
| Regeneração de vida | Vida por segundo | +2/s | +5/s | +10/s | Sim (peças) |
| Regeneração de Ki | Ki por segundo | +0,5/s | +1,5/s | +3/s | Sim (peças) |
| Esquiva | Chance de esquivar do golpe inteiro (o mesmo efeito do peito da Forja) | +0,5% | +0,8% | +1,2% | Sim (Forja) |
| Vida máxima | Como o Chapéu do Mestre Tsuru | +200 | +600 | +1.500 | Sim (chapéu) |
| Ki máximo | Como o Chapéu do Mestre Tsuru | +100 | +300 | +800 | Sim (chapéu) |
| Defesa | Defesa fixa | +3 | +8 | +20 | Sim (peças) |
| Recarga | Recarga de todas as técnicas | −1% | −1,5% | −2% | Sim (peças) |
| Velocidade | Velocidade a pé | +10 | +15 | +20 | Sim (peças) |
| XP extra | XP dos abates | +2% | +3% | +5% | Novo |

## Crítico

Como no Tibia, o crítico tem duas partes separadas, e é diferente do golpe fatal da Forja. PROVISÓRIO:

- **Chance de crítico:** não há chance base (só a que vem dos bônus da arma). Se o golpe for crítico, ele causa **+10%**
  de dano (a base do Tibia) **mais** o "Dano crítico" dos bônus. Exemplo: Dano crítico +25 pts → o crítico causa +35%.
- **Vale para** o soco e as técnicas de Ki, só contra monstros (como o fatal).
- **Crítico e fatal são sorteados separados** e podem cair no mesmo golpe; os dois multiplicam (1,35 × 1,60 = +116%).
- **Número na tela:** o crítico ganha uma cor própria (proposta: laranja), diferente do vermelho maior do fatal.

## Árvores das armas atuais

Cada coluna é um nível; as opções estão separadas por "ou". Coluna 1 e coluna 7 têm opção única, como no Tibia.

| Arma (nível, grau) | 1 | 2 | 3 | 4 | 5 | 6 | 7 (×2) |
|---|---|---|---|---|---|---|---|
| Espada do Yamcha (1, I) | Dano físico | Regen. de vida ou Regen. de Ki | Chance de crítico ou Velocidade | Roubo de vida ou Defesa | Dano físico ou Dano de Ki | Esquiva ou Vida máxima | XP extra |
| Bastão Mágico (22, I) | Dano de Ki | Regen. de Ki ou Ki máximo | Recarga ou Chance de crítico | Roubo de Ki ou Regen. de vida | Dano de Ki ou Dano contra chefes ou Velocidade | Esquiva ou Defesa | Dano de Ki |
| Espada de Tao Pai Pai (60, I) | Chance de crítico | Dano crítico ou Dano físico | Velocidade ou Esquiva | Roubo de vida ou Regen. de Ki | Chance de crítico ou Dano contra chefes | Vida máxima ou Defesa ou Recarga | Dano crítico |
| Espada de Janemba (265, II) | Dano físico | Roubo de vida ou Roubo de Ki | Chance de crítico ou Dano de Ki | Vida máxima ou Ki máximo ou Defesa | Dano contra chefes ou Recarga | Esquiva ou Regen. de vida | Roubo de vida |
| Espada Z (268, II) | Dano físico | Chance de crítico ou Dano de Ki | Defesa ou Vida máxima | Dano crítico ou Dano contra chefes ou XP extra | Recarga ou Regen. de Ki | Esquiva ou Roubo de vida | Dano físico |
| Luvas do Super C17 (690, III) | Dano de Ki | Regen. de Ki ou Roubo de Ki | Recarga ou Velocidade | Dano de Ki ou Chance de crítico ou Dano contra chefes | Vida máxima ou Ki máximo | Esquiva ou Defesa | Recarga |
| Lâmina da Grande Cratera (830, III) | Dano físico | Dano contra chefes ou Dano crítico | Regen. de vida ou Roubo de vida | Chance de crítico ou Dano de Ki ou Defesa | Vida máxima ou Esquiva | Recarga ou XP extra | Dano contra chefes |

Identidade: o Yamcha é a arma de quem está começando (sustento e XP); o Bastão Mágico é de Ki; o Tao Pai Pai é o
assassino (crítico); Janemba é roubo de vida; a Espada Z é equilibrada; as Luvas do C17 são de técnicas de Ki; a
Lâmina da Cratera é de chefes.

## Janela

Como no print do Tibia (Weapon Proficiency):

- **À esquerda:** ícone e nome da arma, a barra "X / Y" e "Faltam N de XP para o próximo nível". Abaixo, a lista das
  armas (todas as armas do jogo; as que você nunca usou aparecem apagadas), para trocar de arma sem fechar a janela.
- **No centro:** 7 colunas, uma por nível, com 1 a 3 ícones de bônus em cada. Coluna ainda não liberada fica escura com
  cadeado; bônus escolhido fica aceso com borda dourada; passar o mouse mostra o efeito e o valor.
- **Embaixo das colunas:** a linha com o bônus escolhido de cada nível (ou o cadeado).
- **Botões:** Aplicar, Resetar (desfaz as escolhas não aplicadas) e Fechar.

Os ícones dos bônus começam provisórios (desenhados por código, um por bônus); a arte definitiva pode vir depois pelos
prompts do ChatGPT, como os ícones do Prey.

## Partes

- **Etapa 1 — progresso no servidor:** guardar a proficiência no save, somar a XP por abate com a arma equipada, calcular
  os níveis. Sem bônus e sem janela. Testes. **PRONTA** (`public/shared/sistemas/proficiencia.mjs`,
  `tests/proficiencia.test.mjs`): o boss invocado no teste e o God Mode não contam; ao subir de nível o jogador recebe aviso.
- **Etapa 2 — janela:** a opção "Proficiência" no botão direito, a janela com a barra, as colunas, a escolha e
  Aplicar/Resetar. Os bônus aparecem com a descrição, ainda sem efeito em combate. **PRONTA**
  (`public/render/hud/proficiencia-hud.mjs`; ação `proficiencia` no servidor, que só aceita escolha em coluna liberada).
  Resetar desfaz o que não foi aplicado; clicar de novo num bônus escolhido tira a escolha.
- **Etapa 3 — efeitos em combate:** primeiro os que reaproveitam o que já existe (esquiva, vida e Ki
  máximos, regenerações, defesa, recarga, velocidade); depois os novos (crítico, dano físico, de Ki e contra chefes, roubos
  e XP extra). **PRONTA:** os bônus de atributo entram em `statsFor` (somem ao tirar a arma ou abaixo do nível
  dela); dano, crítico e roubos em `Game.hit` (soco = ataque básico; o resto conta como técnica de Ki; chefe = lista
  de chefes ou mob raro); a esquiva soma na do peito da Forja (vale contra qualquer golpe, como ela); XP extra soma
  nos bônus de XP do abate. Crítico em laranja (número um pouco maior); fatal continua vermelho e maior.
- **Depois do teste do Pedro (19/12/2026):** roubo de vida mostra o número em amarelo e o de Ki em azul-escuro (a
  poção é verde); com o God Mode ligado, a janela tem um controle de teste para pôr a arma em qualquer nível (0 a 7), e a
  proficiência real volta ao desligar. Pedro aprovou os valores para subir, com a ressalva de reajustar se ficarem fortes demais.
- O nível e as escolhas de teste são salvos por arma e voltam ao relogar ou religar o God Mode. Resetar remove a
  configuração de teste da arma. No progresso normal, Resetar limpa as escolhas e mantém o XP.
- **Etapa 4 — arte e equilíbrio:** ícones definitivos dos bônus e ajuste dos números com o Pedro.
