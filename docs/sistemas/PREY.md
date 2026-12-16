# Sistema de Prey

Pedido do Pedro em 16/12/2026: Prey como o do Tibia, com as diferenças abaixo. Aba **Prey** na Enciclopédia, depois de Itens.

## Decisões do Pedro (16/12/2026)

- **1 slot de prey** por personagem (o Tibia tem 3 slots).
- **2º slot pago na Store (pedido do Pedro, 16/12/2026):** 200 moedas premium, permanente e do personagem que comprou, como o slot permanente do Tibia. Antes da compra o slot aparece trancado na aba Prey, com o botão que abre a Store em "Itens especiais". Com os dois slots, o jogador escolhe 2 criaturas.
- A lista sorteia **3 criaturas** (o Tibia mostra 9) entre **todos os mobs e chefes** do jogo (52 espécies hoje), e o jogador escolhe 1.
- **Prey Card = Prey Wildcard do Tibia:** 1 card troca o bônus (as estrelas nunca caem), 5 cards escolhem a criatura direto, 5 cards renovam a prey com o lock quando o tempo acaba.
- **Prey Cards na Store** (pedido do Pedro, 16/12/2026): pacote de 10 cards por 100 moedas premium, em "Bônus e extensores". Pode comprar vários pacotes de uma vez; os cards vão direto para a mochila do personagem. Sem peso ou espaço, a Store recusa antes de cobrar (não fica entrega pendente).
- **Trocar o bônus volta o tempo a 2 h** (pedido do Pedro, 16/12/2026).
- **Acompanhar o tempo na tela** (pedido do Pedro, 16/12/2026): caixa "Acompanhar o tempo na tela" no rodapé da aba Prey (salva no personagem). Mostra no painel de acompanhamento (o mesmo da task e do Bestiário, sempre embaixo deles, para nada se sobrepor) uma linha por prey ativa: retrato, nome, bônus e barra com o tempo ("pausado" fora da caça). Só acompanha: trocar, renovar e girar continuam na Enciclopédia. O × no canto do painel para de acompanhar (desliga a mesma caixa da aba Prey).
- **O card sempre troca o tipo de bônus** (pedido do Pedro, 16/12/2026): a troca e a caixa "Renovar com bônus novo" sorteiam entre os outros 3 tipos, nunca o atual. As estrelas continuam sem cair (com 10, fica 10 no tipo novo).
- **Janela vertical como a do Tibia** (pedido do Pedro, 16/12/2026): criatura, bônus com estrelas, barra de tempo, caixas de renovação e 3 botões embaixo (nova lista com preço e tempo do giro grátis, escolher direto, trocar bônus). A caixa "Usar as cartas sem confirmação" fica só no navegador (localStorage). No rodapé, como no Tibia, ficam o saldo de Zeni (o mesmo que paga o giro; no God Mode sem Zeni infinito, o saldo real) e os Prey Cards.
- **Tempo: 2 h caçando, como no Tibia** (corrigido pelo Pedro em 16/12/2026). Desce matando **qualquer** monstro, em **qualquer** hunt, não só a da criatura. Para na cidade, na zona segura, deslogado, morto, ou depois de 2 min sem matar nada (janela PROVISÓRIA, `janelaCaca`).

## Regras (como no Tibia)

- Bônus sorteado entre quatro tipos: dano causado, dano recebido, experiência e chance de loot, de 1 a 10 estrelas.
- Nova lista: grátis a cada 20 h (tempo real); antes disso custa Zeni, e **cada giro pago dobra o preço** (decisão do Pedro, 16/12/2026: com poucos mobs, girar até achar um chefe ficaria barato). O giro grátis volta o preço ao base. A lista nova **descarta a prey ativa**.
- Caixa "Renovar com o mesmo bônus" (lock): ao acabar o tempo, gasta 5 cards e renova a mesma criatura com o mesmo bônus. Sem cards, a prey termina.
- Caixa "Renovar com bônus novo": ao acabar o tempo, gasta 1 card e renova a mesma criatura com bônus sorteado (estrelas nunca caem). As duas caixas não ficam ligadas juntas.
- Sem nenhuma caixa ligada, a prey termina e sai uma lista nova de 3.
- Com 2 slots: cada slot tem lista, giro grátis de 20 h e preço dobrado próprios; os Prey Cards e a caixa de confirmação são os mesmos. A mesma criatura não fica nos dois slots (como no Tibia): a lista de um não oferece o que está no outro, e escolher direto a prey do outro slot é recusado. O tempo desce nos dois juntos, com a mesma regra de caça.
- Os bônus valem só contra a espécie da prey (pelo tipo; a mesma espécie em duas hunts conta nas duas).
- **Prey de chefe (decisão do Pedro, 16/12/2026):** o tempo corre caçando qualquer coisa, mesmo sem o chefe vivo. É proposital: prey de chefe raro é uma aposta e costuma acabar antes de o chefe aparecer. Exemplo: Capacete da Força Freeza no Freeza BOSS vai de 10,1% para 14,2% com loot de 10 estrelas (o bônus multiplica a chance; não soma pontos).

## Valores PROVISÓRIOS (para medir em jogo)

| Bônus | 1 estrela | Por estrela | 10 estrelas |
|---|---|---|---|
| Dano causado | +7% | +2% | +25% |
| Dano recebido | −12% | −2% | −30% |
| Experiência | +13% | +3% | +40% |
| Chance de loot (relativa) | +13% | +3% | +40% |

- Prey nova sai com 1 a 7 estrelas; trocar o bônus sorteia entre as estrelas atuais e 10.
- Nova lista antes das 20 h: nível × 10 Zeni no primeiro giro pago, dobrando a cada giro (nível 64: 640, 1.280, 2.560…).

## Código

- `public/shared/sistemas/prey-config.mjs`: números. `prey.mjs`: sorteio, ações, tempo e bônus. `prey-estado.mjs`: estado salvo (`p.prey.slots`, `p.prey.segundoSlot`; o save da primeira versão, de 1 slot, vira o 1º slot).
- Ganchos em `game.mjs`: dano (`hit`), XP (`awardXp`, recebe o tipo abatido), loot (`fatorLoot`), tempo (`passarTempoPrey` no `updatePlayer`) e snapshot (`self.prey`).
- Servidor: `/api/hud` com `aba: 'prey'`; a lista completa para escolher direto vem em `/api/bestiario` (`prey`).
- Store: produtos `prey-slot` e `prey-cards-10` (`pacote`, entregue na mochila) em `premium-config.mjs`; `server/premium.mjs` chama `liberarSegundoSlotPrey` na compra e recusa a segunda compra.
- HUD: `public/render/hud/prey-hud.mjs` (uma janela por slot). Testes: `tests/prey.test.mjs`.

## Pendente

- Arte final do Prey Card (o ícone atual é provisório).
- Reward Jokers e outros usos de card ficaram fora.
