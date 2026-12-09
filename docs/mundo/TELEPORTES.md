# Teleports com Nuvem Voadora

Pedidos de 07/11/2026, implementados localmente em `fix/tps-planetas-hunts`.

## Pontos de viagem

Todos os TPs usam a arte fornecida em `nuvem_voadora_16_frames.zip`:
`public/assets/teleports/nuvem.png`, 16 frames em grade 4×4, células 443×221,
100 ms/frame em loop. Cores e transparência originais preservadas.

Saídas das nove hunts ficam no canto superior esquerdo da safe zone, a 60 unidades
à esquerda e 60 acima da chegada. Distância até o spawn: aproximadamente 85;
gatilho de abertura do menu: 55. Assim, chegar não abre novamente a seleção de TP.
Os testes conferem chão caminhável, acesso por clique e viagem em todas as hunts.

## Transição da viagem

Arte atual do pacote `DBZ-Evolution-Transition.zip`, com a marca DBZ Evolution.
A animação usa os 16 PNGs de 414×231 em `public/assets/teleports/transicao-nimbus/`,
pré-carregados e decodificados antes de iniciar. O GIF do pacote serve como prévia.

O ciclo nominal dura 1,5 s. Os tempos seguem o arquivo de implementação do pacote,
com avanço pelo relógio monotônico e sem reinício por atraso de renderização.

- Nos quadros 0–3, a nuvem está próxima ao chão.
- Nos quadros 4–8, a nuvem se aproxima e cobre a tela.
- Nos quadros 9–12, aparece a logo DBZ Evolution. A viagem é solicitada em 720 ms.
- Nos quadros 13–15, a nuvem se afasta e o mapa é revelado a partir de 1.270 ms, com fade de 230 ms.

O arquivo original tem cenário opaco, mantido sem alteração. Há um fade de entrada
de 90 ms. O quadro principal cabe inteiro na tela, sem deformação ou recorte da
logo. O navegador exibe os PNGs já decodificados sobre um fundo sólido quando
a tela tem outra proporção.

A requisição de viagem é enviada uma única vez no quadro 9, com a tela coberta.
O fade só revela o destino depois da confirmação da viagem, da decodificação do
solo e do primeiro desenho do mapa e do minimapa. Se o preparo demorar, os 16
quadros terminam normalmente e a animação dá lugar ao indicador de carregamento.
O solo ainda inédito é desenhado quando o indicador já cobre a tela, evitando
que esse primeiro desenho concorra com o trecho da logo. Erros e a
espera excessiva liberam a tela com aviso. A falha ao carregar um PNG impede
o envio da viagem.

Durante a transição, o cliente envia movimento zero, ignora comandos de jogo e
não reabre o menu de TP. Ao trocar de lugar, descarta posições interpoladas e
efeitos do mapa anterior. Ao concluir, devolve os controles. Não há nova proteção,
mudança de alcance, destinos, cooldown, combate ou regras autoritativas de portal.

## Validação

`node --test tests/teleporte-vfx.test.mjs` cobre os tempos dos 16 quadros, os atrasos de
renderização, a requisição única, a saída com destino pronto ou em carregamento, falhas, novas tentativas e
o enquadramento em diferentes proporções. `npm run check` valida a sintaxe.
