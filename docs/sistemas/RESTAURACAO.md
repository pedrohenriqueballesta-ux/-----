# Restauração da Bulma

Pedido do Pedro em 17/12/2026. Peças danificadas que caem dos monstros viram, na Bulma, a peça original restaurada.

## Decisões

- **Onde:** com a Bulma, na porta da Corporação Cápsula, ao lado do Dr. Brief. Falar com ela (tecla E) abre a janela "Restauração da Bulma".
- **Como funciona:** junta os materiais e o zeni e clica em Restaurar. Não há sorteio: tendo tudo, a restauração sempre dá certo.
- **A peça é uma só:** a peça restaurada é exatamente a mesma que cai dos monstros (mesmo id). Vale no market e pode ir à Forja.
- **Os drops continuam:** a Armadura Saiyajin e o Scouter Verde de Raditz continuam caindo dos monstros com as chances de antes.
- **Tooltip:** o Fragmento de Armadura Saiyajin e o Scouter Saiyajin Danificado mostram "Pode ser restaurado: Na Bulma, em <peça>" e o custo.
- **Nível:** o nível para usar as peças não muda (Armadura 65, Scouter 82). Restaurar não exige nível.

## Receitas (valores provisórios)

Quantidades aumentadas em 21/12/2026 (pedido do Pedro): eram 50 peças danificadas + 200 Aglomerados de Minério.

| Resultado | Materiais | Zeni |
|---|---|---|
| Armadura Saiyajin | 100 Fragmentos de Armadura Saiyajin + 300 Aglomerados de Minério | 10.000 Z |
| Scouter Verde de Raditz | 100 Scouters Saiyajins Danificados + 300 Aglomerados de Minério | 10.000 Z |

## Atributos novos das peças (valores provisórios)

Valem para todas as cópias, inclusive as que já tinham caído.

| Peça | Antes | Agora |
|---|---|---|
| Armadura Saiyajin | defesa 12, 0,7 Ki/s | defesa 15, 1,5 Ki/s, 2 de vida/s |
| Scouter Verde de Raditz | defesa 5, 1,22 Ki/s | defesa 5, 1,22 Ki/s, 2 de vida/s |

## Drops ajustados junto (17/12/2026, valores provisórios)

Para alimentar a restauração, no mesmo dia:

- Fragmento de Armadura Saiyajin: novo no Cell Imperfeito (11%); Dodoria de 19,2% para 15%; Zarbon de 24% para 19%.
- Aglomerado de Minério: novo no Zarbon (22%) e no Dodoria (25%).
- Armadura Saiyajin: drop de sorte de 0,02% no Dodoria e no Zarbon (~1 a cada 5.000 abates). Com a receita de 17/12, restaurar levava ~850 abates nos Cânions (uns 15% pegavam a armadura por sorte enquanto juntavam o material); com a de 21/12, ~1.280 abates, uns 23%. Os drops antigos dela (Rei Vegeta 0,21%, Nappa 0,135%, Raditz 0,11%, Bardock 0,085%) ficam como estavam.

Todas são chances exatas, sem o ajuste de raridade do catálogo (`DROPS_SEM_AJUSTE`).

## Tempo estimado

**Receita de 21/12/2026** (conta a partir das chances; Cânions meio a meio Dodoria e Zarbon, 310 a 390 abates/h, sem mortes): o minério segue como gargalo (~1.280 abates para 300; fragmentos ~590 abates para 100; scouters danificados ~810 para 100). A peça sai em 3,3 a 4,1 h; na prática ~4,5 a 6 h. As duas peças juntas pedem 600 minérios (~2.550 abates, 6,5 a 8 h). O scouter danificado fica perto de virar o gargalo se o minério ficar mais fácil.

**Receita de 17/12/2026 (simulação daquele dia):**

Hunt automática com Goku e equipamento inicial, sem mortes: nos Cânions (nível 145 a 175), ~310 a 390 abates por hora; a peça sai em 2 a 2,7 h, com o Aglomerado de Minério como gargalo. No Deserto das Mesas (só a Armadura), 3 a 3,5 h, com os fragmentos como gargalo. Na prática, com mortes, poções e disputa, 3 a 4 h por peça.

## Técnico

- Regras e receitas: `public/shared/sistemas/restauracao.mjs` (`RECEITAS_RESTAURACAO`, `restaurarItem`).
- Rota: `/api/hud` com `aba: 'restauracao'` e `resultado: <id da peça>`.
- Janela: `public/render/hud/restauracao-hud.mjs` e `#restauracaoDialog` em `public/index.html`.
- Zeni: mesma regra da Forja e da loja (no God Mode sem zeni infinito, cobra do saldo real).
- Testes: `tests/restauracao.test.mjs` e `tests/drops-17-12.test.mjs`.
