# Contato dos mapas

Estas imagens são a **fonte** de onde se anda em cada planeta de hunt. O jogo usa o código gerado delas
(`public/shared/mundo/<planeta>-passagem.mjs`), que **não se edita à mão**.

| Arquivo | O que é |
|---|---|
| `namek.png`, `vegeta.png`, `terra-hunts.png` | 1 pixel = 1 célula de contato (6 px da arte do solo; 10,8 unidades do mundo em Namek e Vegeta). **Claro = anda, escuro = bloqueia.** |
| `<planeta>-areas.png` + `<planeta>-areas.json` | Só em Vegeta e na Terra Selvagem: a cor de cada célula diz a que área (hunt) ela pertence; a legenda liga cor ↔ área. |

## Como corrigir um contato

1. Pinte a imagem: pelo editor de contato do jogo (modo dev) ou em qualquer editor de imagem, **sem mudar o tamanho**
   e sem suavizar a borda (pincel duro, sem antisserrilhado).
2. Gere o código: `npm run contato` (é o mesmo que `node ferramentas/contato/gerar.mjs`).
3. `npm test`: ele falha se a imagem e o código divergirem (alguém editou o código à mão ou esqueceu o passo 2).

A Cidade do Oeste (`terra`) não usa imagem: o contato dela vem da planta em `public/shared/mundo/terra.mjs`.
Casas e decoração (árvores, pedras) bloqueiam por forma própria, além da imagem.
