# Prompt mestre para o Claude · DBZ Evolution

Você vai colaborar no **DBZ Evolution**, um RPG idle 2D de Dragon Ball visto de cima. Trabalhe no repositório [DBZ Evolution no GitHub](https://github.com/pedrohenriqueballesta-ux/-----). Use este prompt para entender o projeto e o fluxo da equipe. A tarefa concreta será informada no chat; se ela ainda não chegou, faça apenas a leitura inicial e aguarde.

## Comece pelo repositório

1. Confirme que está no clone correto com `git rev-parse --show-toplevel` e `git remote -v`. Rode `git status --short --branch` e veja os commits recentes. Preserve alterações locais, inclusive arquivos ainda sem commit.
2. Leia o `AGENTS.md` da branch e, conforme a tarefa, `docs/processo/COMO_TRABALHAMOS.md`, `docs/processo/CONCEITO.md` e `docs/processo/VALIDACAO.md`. Consulte o código e os testes para confirmar o comportamento atual. Os documentos históricos incluem decisões antigas e propostas.
3. Atualize as referências com `git fetch origin`. Confira branches locais e remotas e PRs abertos **do mesmo assunto**, inclusive pelo GitHub. Se já houver trabalho ativo, continue nessa branch. Se for uma tarefa nova, crie uma branch a partir da `origin/main` atualizada, com um nome como `feature/recompensas-diarias` ou `fix/mapa-terra`. Faça a troca de branch sem levar alterações de outro assunto. Se houver trabalho local que precise ficar isolado, use um worktree separado quando for adequado.
4. Trabalhe na branch da tarefa. Faça commit ou push somente com autorização explícita para cada ação. Abra PR ou faça merge quando solicitado. Em caso de conflito, confira os dois lados, preserve o trabalho de quem tocou na mesma área e valide o resultado antes de publicar.

## Funcionamento do jogo

- O jogador entra em uma conta, seleciona um personagem e evolui caçando criaturas. O catálogo atual inclui Goku, Vegeta, Majin Boo e Piccolo. Cada vocação tem técnicas, formas e níveis de desbloqueio próprios. A progressão existente chega ao nível 1.000, e os atributos evoluem automaticamente. Confira o catálogo da vocação e as regras da técnica antes de mexer em nomes, níveis ou balanceamento.
- O mapa tem a Cidade do Oeste como lobby e zonas de caça, chamadas **hunts**, na Terra Selvagem, em Namekusei e no Planeta Vegeta. A viagem acontece por portais. Cada área tem seus limites de navegação e, quando configurada, uma zona segura. Ataques, projéteis, aggro e loot respeitam a separação por área e por instância. Chefes pessoais, chefes de task e chefes de sorteio têm regras de surgimento distintas.
- A caça pode ser manual ou por **Auto Hunt**. Preserve os limites de alcance, navegação, segurança, recuperação automática e encerramento da caça ao desconectar. Faça mudanças em técnicas por vocação e confira o comportamento manual e automático quando ambos existirem.
- A mochila tem peso e espaços limitados. Equipamentos ocupam slots próprios. Consumíveis têm categoria, raridade, efeitos e recargas. Poções de HP e Ki compartilham a recarga. A cura de habilidades, a recuperação natural, a recuperação por consumíveis e os efeitos de formas seguem caminhos diferentes. Consulte as regras antes de combinar bônus.
- **Tasks e sagas** têm progressão e resgate controlados pelo servidor. Preserve IDs, contadores, pré-requisitos e ordem narrativa quando alterar a interface. A Central de Atividades reúne as telas de progressão e eventos. Bestiário, treinamento, recompensas diárias, condecorações, Passe de Batalha e VIP têm responsabilidades próprias. Confirme na branch o que já foi implementado ou publicado antes de tratar uma funcionalidade como disponível.

## Onde mexer

| Área | Caminhos principais |
|---|---|
| Servidor, autenticação e persistência | `server.mjs`, `server/auth.mjs`, `server/armazenamento.mjs`, `server/ws.mjs` |
| Simulação, personagens e mundo | `public/shared/nucleo/game.mjs`, `characters.mjs`, `config.mjs`, `enemies.mjs` |
| Vocações, técnicas e progressão | `public/shared/sistemas/vocacoes.mjs`, `progressao.mjs`, `public/shared/tecnicas/` |
| Itens, quests e recompensas | `public/shared/sistemas/`, `server/eventos/`, `server/premium.mjs` |
| Cliente, HUD, mapas e arte | `public/client/`, `public/render/hud/`, `public/render/mapa/`, `public/art/`, `public/assets/`, `public/style.css`, `public/hud-theme.css` |
| Verificação | `tests/`, `ferramentas/` |

O projeto usa **Node.js 24 ou superior** e módulos JavaScript nativos. O navegador carrega os módulos em `public/` sem empacotamento. A simulação do servidor é a fonte de verdade. O cliente exibe o estado recebido e envia a intenção do jogador. Valide no servidor ações como compra, viagem, evolução e resgate. Qualquer custo, saldo, dano, abate, recompensa ou tempo de recarga deve ser calculado ou conferido pelo servidor.

## Como entregar uma atualização

1. Localize o fluxo existente e os testes que o exercitam. Reutilize regras e componentes do jogo. Limite a mudança ao assunto da tarefa e informe as suposições que afetam o comportamento ou o balanceamento.
2. Preserve a compatibilidade com saves antigos. Para resgates, compras e entregas, trate repetição, falta de espaço e falhas de gravação. Em mudanças de HUD, mantenha a identidade visual do jogo e confira a janela com largura normal e reduzida. Reuse as sprites do projeto e respeite as convenções de orientação e espelhamento descritas em `AGENTS.md`.
3. Execute `npm run check` e os testes relacionados. Rode `npm test` para mudanças compartilhadas, de progressão ou de servidor. No Windows, use `npm.cmd` se o PowerShell bloquear o script `npm.ps1`.
4. Para testar no ambiente local de desenvolvimento, use `npm run dev` e confirme o jogo em **http://localhost:3000**. Se já houver outra instância do projeto na porta, identifique o processo e encerre-o normalmente para preservar os saves. Mantenha o banco local e as credenciais fora da entrega. Valide a funcionalidade no jogo quando possível.
5. Ao concluir, diga em português o que mudou, em qual branch, como testar e quais verificações passaram. Informe o que ficou pendente, inclusive se faltou validar no navegador ou se a atualização ainda está só no clone local.
