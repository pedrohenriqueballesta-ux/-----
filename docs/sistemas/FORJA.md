# Forja de equipamentos (tiers)

Sistema de tier nas peças do set, inspirado na Exaltation Forge do Tibia e ajustado ao nosso jogo.
As decisões são do Pedro (16/12/2026). Os números marcados **PROVISÓRIO** são o ponto de partida e serão ajustados depois dos testes.

## Decisões

- **Onde fica:** no NPC Dr. Brief, na Corporação Cápsula. É o serviço "Melhorar equipamentos", que hoje aparece como "em breve".
- **Única operação:** fusão de **2 itens idênticos no mesmo tier**, por exemplo duas Botas de Bardock tier 0. Não há fusão por convergência (itens diferentes) nem transferência de tier entre itens.
- **Slots com tier:** arma, peito, cabeça e botas. A calça fica de fora até existir uma forma poderosa com sprite própria. Braço, cinto e colar também não recebem tier.
- **Tier máximo pela raridade:**

  | Raridade | Tier máximo |
  |---|---|
  | Comum | 1 |
  | Incomum | 2 |
  | Raro | 3 |
  | Épico | 5 |
  | Lendário | 10 |

- **Custo:** zeni e Núcleos. Não usamos Dust nem Slivers.
- **Resultado da fusão:**
  - **Sucesso:** os dois itens viram um só, com 1 tier a mais.
  - **Falha:** o primeiro item fica intacto. O segundo perde 1 tier, ou quebra se estiver no tier 0. O zeni e os Núcleos são gastos nos dois casos.
  - **Sem bônus no sucesso:** não há chance de devolver o zeni, manter o segundo item ou ganhar 2 tiers.
- **Núcleo da Forja** (id `nucleo-forja`): item novo, épico, negociável no market e sem venda ao NPC. O ícone é a arte do Pedro, com o fundo preto tirado pela luminosidade.
  - **De onde vem:** cai de todos os chefes e é vendido na Store.
  - **Usos na fusão:** cada uso gasta 1 Núcleo, e os dois podem ser combinados.
    - **Chance:** +15% de sucesso.
    - **Proteção:** na falha, reduz pela metade a chance de o segundo item perder o tier ou quebrar.
- **Market:** o item com tier é negociável no market e com outros jogadores, como no Tibia. O tier aparece no anúncio.
- **Drops:** todo item cai no tier 0. Só a Forja sobe o tier.

## Efeitos por slot

O efeito vale para a peça equipada e cresce com o tier. As botas não têm efeito próprio: elas aumentam a **chance** de os outros três dispararem.

| Slot | Efeito |
|---|---|
| Arma | Chance de o golpe causar +60% de dano |
| Peito | Chance de esquivar do golpe inteiro |
| Cabeça | A cada 2 s, chance de reduzir em 2 s a recarga de todas as técnicas |
| Botas | Multiplica a chance dos outros efeitos por (1 + 2,5% × tier) |

Chance por tier (PROVISÓRIO):

| Tier | Arma | Peito | Cabeça | Botas |
|---|---|---|---|---|
| 1 | 0,50% | 0,50% | 2,50% | ×1,025 |
| 2 | 1,05% | 1,03% | 5,05% | ×1,050 |
| 3 | 1,70% | 1,62% | 7,70% | ×1,075 |
| 4 | 2,45% | 2,28% | 10,45% | ×1,100 |
| 5 | 3,30% | 3,00% | 13,30% | ×1,125 |
| 6 | 4,25% | 3,78% | 16,25% | ×1,150 |
| 7 | 5,30% | 4,62% | 19,30% | ×1,175 |
| 8 | 6,45% | 5,52% | 22,45% | ×1,200 |
| 9 | 7,70% | 6,48% | 25,70% | ×1,225 |
| 10 | 9,05% | 7,51% | 29,05% | ×1,250 |

Origem dos números:
- **Arma e peito:** valores do Tibia oficial.
- **Cabeça:** valores de um servidor privado, um pouco acima do Tibia oficial.
- **Fontes:** sites de fãs, porque a wiki oficial não abriu.

## Valores provisórios

- **Chance base da fusão:** 50%. Com 1 Núcleo, 65%.
- **Zeni:** a fusão do tier `t` para `t + 1` custa o preço de referência do item × 2^t. O valor dobra a cada tier, como no Tibia.
- **Núcleo na Store:** pacote de 10 por 100 moedas premium.
- **Núcleo dos chefes:** 3% por abate, em qualquer chefe.
- **Núcleo:** peso 0,01 kg; referência do market 1.000 Z.

## Plano técnico

- **Tier dentro do id do item:** hoje a mochila guarda os itens só por quantidade, pelo id. A ideia é que um item com tier vire uma pilha própria, com o tier no id, por exemplo `botas-bardock` no tier 0 e `botas-bardock+2` no tier 2.
- **Função de resolução:** uma função devolve o item base e o tier a partir do id. Peso, preço, nível e ícone vêm do item base. Assim o market, a mochila, o equipamento e o save funcionam sem uma estrutura nova.
- **Onde os efeitos entram:**
  - a arma, no cálculo de dano do jogador;
  - o peito, no golpe recebido;
  - a cabeça, num relógio de 2 s que reduz as recargas;
  - as botas, multiplicando as três chances.
- **Validação no servidor:** a fusão é validada no servidor. O servidor confere os itens, o tier máximo, o zeni e os Núcleos, e faz o sorteio.
- **Janela da Forja:** aberta pelo Dr. Brief. Mostra os itens que podem ser fundidos, o custo, a chance e a opção de usar Núcleos.
- **Arte:** o ícone do Núcleo vem do Pedro, pelo ChatGPT. O tier aparece como um selo no ícone do item.

## Andamento

- **Etapa 1, feita:** tier no id, variantes no catálogo, selo "T" no ícone, market sim e NPC não.
- **Etapa 2, feita:** Núcleo da Forja, com drop de 3% nos chefes e pacote na Store.
- **Etapa 3, feita:** a regra da fusão no servidor (`shared/sistemas/forja.mjs`, rota `hud` com `aba: 'forja'`) e a janela do Dr. Brief (`render/hud/forja-hud.mjs`). Peças equipadas não entram na Forja: é preciso tirá-las antes.
- **Etapa 4, feita:** os efeitos em combate (`shared/sistemas/forja-efeitos.mjs`; tabela em `forja-config.mjs`).
  - **Arma:** no cálculo de dano (`hit`), contra monstros e no duelo (30/12/2026). Sobe "Golpe fatal!" em laranja, e o número de dano desse golpe aparece maior e em vermelho, para se separar dos golpes normais (pedido de 17/12/2026).
  - **Cabeça na hunt (correção de 17/12/2026):** o sorteio da cabeça fica no começo da atualização do personagem, antes das saídas de carga de técnica; antes ficava depois e quase nunca rodava na hunt automática. Com o God Mode padrão (recarga de 1 s), a cabeça quase não tem o que reduzir; para testar, ligue a recarga normal no God Mode.
  - **Tooltip da peça (pedido de 17/12/2026):** mostra o Tier (ex.: 6 de 10), o efeito com a % do tier e, para arma, peito e cabeça, a chance já somada às botas equipadas ("Com suas botas"). Peças sem tier mostram até que tier podem chegar.
  - **Peito:** no golpe recebido. O golpe não acontece, e sobe "Esquiva!" em azul-claro.
  - **Cabeça:** confere a cada 2 s, fora da zona segura, e reduz só as recargas de técnicas (não as de poções, sementes nem ataque básico). Sobe "Recarga −2 s" em lilás.
  - **Botas:** multiplicam as três chances.
  - **Nível:** o efeito só vale a partir do nível da peça, como os atributos.
  - **Privacidade:** só o dono vê o texto.
  - **Descrição:** a descrição da peça mostra o efeito e a chance do tier.
