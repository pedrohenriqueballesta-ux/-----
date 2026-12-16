# Daily Reward do DBZ Evolution

## Entrega

A branch local `feature/daily-reward-system` parte do commit `8455a15` e inclui as alterações locais que já estavam em andamento na branch anterior. A Central de Atividades passa a ter **Missões**, **Recompensas Diárias**, **Eventos**, **Desafios** e **Histórico**. Missões continua abrigando os filtros de tasks e sagas. O indicador reutiliza o ícone de Missões. A notificação de disponibilidade abre Recompensas Diárias.

## Auditoria e pontos de integração

| Área | Implementação reaproveitada |
|---|---|
| Conta e personagem | `server/auth.mjs` valida a sessão e o personagem selecionado. O estado de frequência é compartilhado pela conta e a entrega entra na mochila desse personagem. |
| Persistência | A conta e os saves dos personagens são serializados juntos pelo servidor e gravados na transação SQLite existente. O resgate usa essa gravação síncrona e restaura os campos alterados se ela falhar. |
| Inventário, consumíveis e Zeni | Catálogo existente, verificação de peso e espaços, reconciliação de slots e limite de Zeni. As poções mantêm seus efeitos e recarga. |
| Materiais, cristais e equipamentos | Usa minério e cristal vermelho já disponíveis no catálogo. A auditoria não encontrou uma forja genérica de aprimoramento de equipamentos. Nenhum equipamento novo é emitido pelo ciclo. |
| Recuperação, XP, loot e efeitos | Reutiliza taxas naturais de Ki, o caminho de XP de combate, a recompensa normal de Zeni e a rolagem de drops. O perfil apresenta os efeitos vigentes. O jogo não possui recuperação natural de HP, portanto o marco correspondente aparece indisponível. |
| Eventos, Bestiário, Passe e VIP | O recebimento diário não avança objetivos do Passe nem o Bestiário. Bônus de loot do combate não multiplicam prêmios de evento ou de task. O XP de combate recebe as porcentagens Daily somadas às já aplicadas por VIP e poção de XP. |
| HUD e idiomas | Reutiliza moldura, botões, tipografia, sprites dos itens, localização pt-BR/en/es e o indicador de atividades. |
| Condecorações | Família Frequência Diária no registro existente, com seis graus pelo recorde da conta. A vitrine usa o mecanismo existente por personagem, sem bônus de atributos. |

## Ciclo e persistência

`conta.dailyReward` contém a versão do formato, último resgate legado, sequência, recorde, total, ciclos, primeiro e último resgate em milissegundos UTC e prazo/percentual do XP temporário. A posição no ciclo (a trilha) vem do **total** de resgates da conta, não da sequência, como a Reward Lane do Tibia (decisão do Pedro, 16/12/2026): só anda resgatando e nunca zera, então o Dia 7 continua exigindo os seis anteriores, mas não em dias seguidos. Um resgate no Dia 7 fecha um ciclo, e o resgate seguinte entrega o Dia 1.

Cada janela começa às 00h de Brasília no fuso IANA `America/Sao_Paulo`. A sequência continua até o jogador perder uma janela inteira. Depois de uma falta, a sequência recomeça (e com ela os bônus de frequência), mas o próximo resgate entrega o dia seguinte da trilha: resgatou o Dia 1 na quarta, faltou na quinta, pega o Dia 2 na sexta. Os Reward Jokers do Tibia (proteger a sequência) ficaram para depois. Recorde, ciclos e condecorações persistem. O XP temporário já entregue possui o próprio prazo. Saves legados não ganham sequência retroativa e um resgate legado no dia UTC corrente bloqueia um novo resgate durante esse dia UTC.

A interface mostra a estimativa do tempo restante a partir da hora fornecida pelo servidor. O servidor calcula a janela, a recompensa, a elegibilidade e o destinatário. A ação de resgate ignora datas, recompensas e identificadores de personagem enviados no corpo do pedido. Inventário cheio impede a entrega sem consumir o direito diário. A primeira tentativa bem-sucedida marca a conta antes que outra solicitação possa resgatar a mesma janela. O diagnóstico local `dailyRewardDiagnostico` aceita uma sequência e um deslocamento em dias para devolver uma prévia isolada. Falhas persistentes podem ser simuladas pelo teste com gravador injetado.

## Ciclo de recompensas (decisão do Pedro, 16/12/2026)

O ciclo antigo (poções avulsas, 500 Z, materiais, pacote e +5% XP por 60 min) foi trocado. Os **bônus de frequência não mudaram** e ficam para revisão futura.

| Dia | Entrega | Observação |
|---|---|---|
| 1 | 50 poções, divididas pelo jogador entre Poção de Energia e Poção de Ki | Controle deslizante no painel; o servidor só aceita inteiros não negativos que somem 50 (`escolha` na ação `resgatarRecompensaDiaria`). Divisão inválida devolve `escolha` e não consome o dia. |
| 2 | 1 Prey Card | Item novo `prey-card` na mochila, guardado para o sistema de prey que ainda virá. Épico para não ter venda ao NPC nem cair no Vender Tudo. **Ícone provisório** (carta roxa com mira, gerada por código). |
| 3 | 1 Poção de XP · +10% | Item já existente (`pocao-xp-10`), entra na mochila. |
| 4 | 100 Sementes dos Deuses 15% | `seed15`. |
| 5 | 1 Prey Card | Igual ao Dia 2. |
| 6 | 1 ponto de treino | Vai para o personagem que resgata (`creditoTreinoDaily`, salvo no personagem) e soma ao saldo do Treinamento, gasto onde o jogador quiser. |
| 7 | 1 Poção de XP · +15% | Item já existente (`pocao-xp-15`), entra na mochila. |

O código do XP temporário (`xpAte`/`xpPercentual`) continua para não cortar bônus já entregues pelo ciclo antigo, mas nenhum dia novo o usa.

Os percentuais de frequência são acumulados por estágio. O Ki multiplica apenas a recuperação natural em repouso. A chance de loot multiplica relativamente cada rolagem elegível por 1,05, com teto de 100%. Zeni de abates usa arredondamento probabilístico para manter a média de +5% mesmo para ganhos pequenos. A frequência chega a +10% de XP de combate. God Mode e Sala de Treino suspendem os efeitos Daily. O marco de +10% de HP permanece configurado e sem efeito até existir uma taxa natural de HP aprovada.

## Arquivos da entrega

- Adicionados `public/shared/sistemas/daily-reward-config.mjs`, `public/shared/sistemas/daily-reward.mjs`, `public/render/hud/daily-reward-hud.mjs`, `tests/daily-reward.test.mjs` e os dois relatórios Daily Reward em `docs/processo`.
- Alterados `server.mjs`, `server/eventos/condecoracoes.mjs`, `server/eventos/integracao.mjs`, `public/shared/nucleo/game.mjs`, `public/shared/sistemas/missoes.mjs`, `public/shared/sistemas/perfil.mjs`, `public/shared/sistemas/regeneracao.mjs`, `public/client/tutorial.mjs`, `public/render/hud/abas-hud.mjs`, `public/render/hud/atividades-hud.mjs`, `public/render/hud/missoes-hud.mjs`, `public/style.css` e `tests/hud-abas.test.mjs`.

## Validação e pendências

Os testes cobrem limites da janela de Brasília, alternância de personagem, resgate simultâneo, retomada após reiniciar, tentativa de forjar a solicitação, circuito de sete dias e retorno ao Dia 1, perda de sequência, falha de persistência, inventário cheio, repouso e condecorações. A suíte completa passou com 1.261 testes. A execução direcionada passou com oito testes, incluindo as duas verificações adicionadas de composição de XP e estados do painel. A validação visual em navegador e as screenshots reais estão pendentes porque o host de acesso ao navegador estava indisponível.

Os valores propostos devem passar por avaliação econômica após uso real, em especial a soma do XP de frequência com VIP e o valor de revenda dos consumíveis. As artes finais da família e do baú estão descritas no relatório artístico. O Dia 5 usa materiais existentes até haver uma definição de forja. A entrega está na branch local para teste.
