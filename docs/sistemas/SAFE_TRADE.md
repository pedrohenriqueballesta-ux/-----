# Safe Trade (troca segura entre jogadores)

**APROVADA pelo Pedro em 19/12/2026; Etapas 1 e 2 prontas.** Troca direta entre dois personagens, inspirada no Safe Trade
do Tibia (manual oficial, seção "Face-to-Face Trading With Other Players"). Decisões do Pedro estão marcadas como
**DECIDIDO**; o resto é proposta, e os números marcados **PROVISÓRIO** são o ponto de partida para ajustar nos testes.

## Decisões

- **DECIDIDO:** igual ao Tibia. A troca só acontece quando os dois aceitam, e acontece na hora.
- **DECIDIDO:** todos os itens podem ser trocados; a opção fica no botão direito do item na mochila, junto de
  "Proficiência", "Não recolher mais" e "Excluir".
- **DECIDIDO:** ao escolher a opção, o cursor vira uma mira (como a do Tibia, sem o quadrado azul) e o jogador clica no
  outro personagem.
- **DECIDIDO:** 1 item por lado (uma pilha, com a quantidade escolhida). Para trocar 5 itens, são 5 trocas. Quando o
  jogo tiver uma bolsa (backpack), ela poderá entrar na troca com o que estiver dentro, como no Tibia.
- **DECIDIDO:** só itens. Zeni não entra por enquanto; depois virá o zeni em item (sacar do saldo), e aí ele entra.

## Como funciona

1. **Ofertar:** botão direito no item → **Trocar com…**. Se a pilha tiver mais de 1, escolhe a quantidade antes (o mesmo
   seletor do "Dividir"). O cursor vira a mira; clique esquerdo no outro personagem. Esc, botão direito ou clique fora
   de um personagem cancela a mira.
2. **O outro recebe:** aviso no chat ("Fulano quer trocar com você") e a janela de troca abre com a oferta de quem
   começou e o lado dele vazio.
3. **Responder:** do mesmo jeito que o pedido (Pedro, 19/12/2026): botão direito no item → **Trocar com…**, o cursor
   vira a mira e o clique é em quem começou a troca. Mirar em outro personagem é recusado.
4. **Aceitar:** o botão **Aceitar** só liga com os dois lados preenchidos. A janela mostra quem já aceitou.
5. **Troca:** quando os dois aceitam, os itens trocam de mochila na hora e os dois recebem a mensagem "Troca
   concluída: você deu X e recebeu Y".
6. **Rejeitar:** **Rejeitar** (ou fechar a janela) cancela a troca para os dois.

## Regras de segurança

- **A oferta é fixa** (como no Tibia): não dá para trocar o item depois de ofertar. Se o item ofertado sair da mochila
  ou baixar da quantidade ofertada (usar, vender, excluir, equipar, anunciar no Market), a troca é cancelada.
- **Ver antes de aceitar:** passar o mouse no item da oferta mostra a ficha normal dele (atributos, tier da Forja).
- **Espaço:** na hora da troca o servidor confere peso e espaço na mochila dos dois, contando o item que sai. Se um
  não tiver espaço, nada troca e os dois recebem o aviso de quem precisa liberar espaço.
- **Distância:** para começar, os dois precisam estar no mesmo lugar e perto (até 160 unidades, um pouco mais que o
  alcance do soco; PROVISÓRIO). A troca cancela se eles se afastarem mais de 400 (PROVISÓRIO), se um trocar de área,
  morrer, desconectar, ligar o God Mode ou entrar na Sala de Treino.
- **Uma troca por vez:** quem já está numa troca não recebe outra ("Fulano está numa troca").
- **Pedido sem resposta** expira em 2 minutos (PROVISÓRIO).
- **Fora da troca:** itens equipados (precisa tirar antes), o extensor de mochila parcialmente usado (como no Market) e
  qualquer item no God Mode ou na Sala de Treino (itens de teste).
- Tudo é conferido no servidor; o cliente só mostra e pede.

## Janela

Como a do Tibia (print do Pedro): título **Troca**, duas colunas com o nome de cada personagem e o item ofertado
(ícone com a quantidade e a cor da raridade), marca de "aceitou" em cada lado e os botões **Aceitar** e **Rejeitar**.
Janela pequena e móvel, para não tapar o jogo.

## Mira

Cursor desenhado por código, como no print do Tibia: quatro pontos laranja no centro e quatro setas brancas em volta,
sem o quadrado azul. Vale só enquanto a mira está ativa.

## Partes

- **Etapa 1 — servidor:** estado das trocas, pedido, oferta, aceite, cancelamentos e a troca na hora, com testes.
- **Etapa 2 — tela:** opção no botão direito, seletor de quantidade, mira, clique no personagem e a janela.

**Pronto:** servidor em `public/shared/sistemas/troca.mjs` (ações `trocaOferecer`, `trocaAceitar` e `trocaRejeitar`;
verificação a cada tick; `troca` no snapshot do jogador), tela em `public/render/hud/troca-hud.mjs`, testes em
`tests/troca.test.mjs`. O seletor de quantidade vai de 1 até o total do item na mochila. A janela é móvel e fica
aberta enquanto a troca existe; fechar no × rejeita.
