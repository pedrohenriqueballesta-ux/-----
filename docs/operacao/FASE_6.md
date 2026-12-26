# DBZ Evolution — relatório técnico da Fase 6

O portal e o jogo usam as mesmas contas, o mesmo catálogo e um único escritor SQLite por ambiente. A configuração proposta começa com um servidor de simulação e um portal separado. A autorização de lançamento depende de homologação em Linux, carga sustentada e regularização operacional, comercial e de conteúdo.

A prévia de desenvolvimento usa o portal em http://localhost:3100 e o jogo de demonstração em http://localhost:3207, com recargas simuladas e banco temporário. O ensaio desta fase verificou a sintaxe dos scripts shell e testou o aplicativo no Windows. A execução Docker Compose, o Nginx com TLS, o agendamento systemd e o envio de backup criptografado não foram exercitados nesta máquina e precisam ser validados em staging.

## Arquitetura atual

~~~mermaid
flowchart LR
    Jogador["Navegador do jogo"] -->|"HTTP e WebSocket, intenções"| J["Node · simulação autoritativa"]
    Visitante["Navegador do portal"] --> P["Node · portal e intermediário de API"]
    P -->|"HTTP interno, mesma conta e economia"| J
    J --> I["Instâncias lógicas no mesmo processo"]
    I --> C["Cidades compartilhadas por canal"]
    I --> H["Hunts por personagem, moldes compartilhados"]
    I --> E["Eventos e chefes coletivos"]
    J --> S["SQLite WAL · contas, saves, transações e auditoria"]
    J --> T["JSONL · métricas e eventos operacionais"]
    G["Gateway sandbox"] -. "webhook e consulta do pagamento" .-> P
~~~

O navegador envia intenções de movimento, combate, técnica, entrada e compra. O servidor calcula velocidade, colisão, alcance, dano, cura, Ki, recarga, transformação, XP, loot e saldos. A presença, efeitos e entidades são filtrados pelo mesmo canal ou pela instância do jogador. Chat, inspeção, encontro e comércio preservam as regras existentes. O registro central de instâncias reúne canais, moldes e hunts e expõe contagem de participantes e entidades. O limite de 150 por canal é a configuração histórica, agora ajustável. A Fase 6 não valida esse valor para produção.

Cada hunt divide o molde estático, com monstros, combate e respawn próprios. Um índice por lugar e instância reduz a varredura de monstros para o envio de snapshots. A verificação de visibilidade do servidor continua aplicada. Cópias inativas ficam guardadas por cerca de cinco minutos de simulação. A tolerância existente de até três minutos durante uma queda pode manter o Auto Hunt até o congelamento. O congelamento salva o personagem e desliga a caça. Reiniciar descarta monstros, projéteis, fendas e outros estados transitórios, e recria a hunt a partir do progresso salvo. Mudar o comportamento da caça no momento da queda exige decisão de produto.

O gerenciador de eventos existente valida inscrição, contribuição e recompensas. Dano e objetivos são registrados pela simulação, com recibos de entrega em SQLite. Eventos e chefes coletivos usam ambientes compartilhados. Dungeons cooperativas, hunts em grupo e distribuição de salas entre processos ficam para uma evolução posterior.

## Auditoria, severidade e plano

| Gravidade | Área | Resultado e ação |
| --- | --- | --- |
| Crítica | God Mode e ferramentas | A regra antiga do alpha liberava God Mode em produção. Agora produção rejeita as ações e entra com o progresso real de saves antigos. Desenvolvimento local mantém as ferramentas. A lista de criadores continua autorizando testes em staging, com MFA no perfil gerenciado. |
| Alta | Administração, sessões e contas | Administradores e funções operacionais exigem TOTP em produção e staging gerenciado. O segredo fica fora do SQLite, o contador já usado é persistido e a janela tem limite de tentativas. A sessão privilegiada dura até oito horas, perde validade após reinício e é exigida para todos os poderes do titular. Operações críticas continuam pedindo senha atual. |
| Alta | Persistência e concorrência | SQLite WAL com transações duráveis para operações críticas. A persistência ainda serializa agregados grandes no processo da simulação. O perfil gerenciado identifica o ambiente e impede um segundo escritor. Linhas idênticas deixam de ser regravadas. Meça custo por escrita antes de introduzir outro banco. |
| Alta | Store, cupons, Mercado Pago e Bazaar | Pagamento sandbox só credita após validar notificação, consultar o gateway e conferir referência, método, recebedor, moeda e valor. Reserva, entrega, recibos e estornos usam o estado comum. Pagamentos duplicados e estornos com moedas já usadas ficam para conciliação administrativa. Homologue as credenciais de teste e a política de conciliação antes de oferecer pagamentos reais. |
| Alta | WebSocket, origem e abuso | Origem e sessão são verificadas, quadros de clientes exigem máscara e têm limites de mensagens e fragmentos. O servidor descarta snapshots para conexões congestionadas. Cabeçalhos de IP e protocolo só são aceitos de intermediário autenticado. Preserve essa proteção atrás do Nginx e do CDN. |
| Alta | Backup e disponibilidade | Snapshot consistente, manifesto de integridade e restauração em diretório novo. O ensaio local abriu outra instância e verificou conta, inventário, carteira, pedido e oferta. Falta homologar transferência offsite e simular perda total da máquina. |
| Média | Fórum, suporte e privacidade | As publicações usam texto, anexos têm limites de formato e tamanho, acesso pelo proprietário ou suporte e download autenticado. Revisar retenção e exclusão de anexos, papéis internos, migração de contas e exposição de logs antes do beta público. |
| Média | Capacidade | IA, consultas de entidades, serialização e tráfego crescem com o número de hunts. Priorize perfil de CPU, métricas por sala e carga sustentada. Testes curtos não aferem vazamentos de memória. |
| Média | Dependências | Node e SQLite embarcado, sem pacotes npm externos. Validar imagem base, versões de Nginx e sistema operacional, inventário de componentes e política de atualizações no ambiente homologado. |

Referências do segundo fator [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) e [NIST SP 800-63B](https://pages.nist.gov/800-63-3/sp800-63b.html).

## Arquitetura recomendada

~~~mermaid
flowchart TB
    V["Jogadores e equipe"] --> CF["DNS e Cloudflare opcional · Full (strict)"]
    CF --> N["Nginx · HTTPS e WSS"]
    N -->|"dbzevolution.com.br"| P["Portal · rede privada"]
    N -->|"play.dbzevolution.com.br"| J["Jogo · um escritor"]
    P --> J
    J --> D[("Volume NVMe exclusivo do ambiente")]
    J --> M["Métricas, auditoria e alertas"]
    D --> B["Backup SQLite · manifesto e age"]
    B --> O["Cópia externa com acesso separado"]
    W["GitHub Actions · staging e promoção manual"] --> P
    W --> J
~~~

A referência de homologação é Ubuntu Server 24.04 LTS, 4 vCPUs, 8 GB RAM, Node 24, NVMe e Docker Compose. Os domínios são exemplos configuráveis. Dois hosts lógicos bastam para iniciar. Adicione domínio de API ou de administração quando clientes independentes ou requisitos de rede justificarem. Reserve espaço para SQLite/WAL, telemetria, imagens e temporários.

Nginx negocia HTTPS, encaminha Upgrade para WebSocket e desliga buffer nas rotas de transporte contínuo. Com Cloudflare, use Full (strict), certificado válido na origem e exclusão de cache em API e WS. Só habilite IP real do CDN com intervalos de origem confiáveis e firewall; o template atual usa o endereço observado pelo Nginx. Calibre os limites para NAT, CDN e fallback SSE em staging. [Nginx WebSocket](https://nginx.org/en/docs/http/websocket.html) · [Cloudflare Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) · [Ubuntu LTS](https://ubuntu.com/about/release-cycle).

**Custo de referência:** US$ 48/mês por VM básica de 4 vCPUs e 8 GiB e US$ 5/mês na faixa inicial de armazenamento de objetos. Uma VM e armazenamento somam US$ 53/mês; duas VMs equivalentes para staging e produção mais armazenamento somam US$ 101/mês. Os valores excluem domínio, impostos, câmbio, e-mail, tráfego adicional e trabalho de operação. Confirme região, disco e transferência incluída no fornecedor. São comparações, não contratação. [VMs](https://www.digitalocean.com/pricing/droplets) · [Armazenamento](https://www.digitalocean.com/pricing/spaces-object-storage).

## Carga

A ferramenta carga-local.mjs inicia portal e jogo em loopback com SQLite temporário. Inclui quatro logins scrypt por patamar, seleção e entrada normais, sessões e conexões WebSocket independentes, movimentação, aproximadamente um terço dos jogadores em hunts, Auto Hunt, chat, transação de mercado e consultas do portal. Registra tempo de resposta, p95 de simulação, broadcast e SQLite, uso de CPU e RAM, atraso do loop e bytes de snapshots. O gerador e os dois serviços compartilham o processo durante a medição.

### Execução de referência

Windows, Ryzen 7 5700X, 16 processadores lógicos, 31,93 GiB de RAM e Node 24.22.1. Janela de cerca de oito segundos por patamar.

| Conexões | Hunts | CPU de um núcleo | RSS pico | Simulação p95 | Loop p95 | WebSocket |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 3 | 16,4% | 114 MiB | 3,4 ms | 33,9 ms | 24,3 MiB |
| 50 | 16 | 64,3% | 180 MiB | 18,4 ms | 64,2 ms | 170,4 MiB |
| 100 | 33 | 91,3% | 275 MiB | 58,9 ms | 125,0 ms | 310,3 MiB |
| 250 | 83 | 101,2% | 326 MiB | 214,8 ms | 358,9 ms | 305,6 MiB |

A execução manteve as conexões durante a janela, com zero erros HTTP de transporte e zero desconexões. O p95 do ranking passou de aproximadamente 32 ms em 50 conexões para 2,04 s em 250. O p95 de gravação observado no patamar de 250 foi 38,4 ms. A ferramenta registrou 3, 16 e 16 usos de habilidade aceitos nas três primeiras etapas. Na etapa de 250, todas as 16 tentativas de habilidade retornaram recusa de regra. A janela não produziu abates nem mediu um ciclo de respawn. O patamar de 250 excedeu o limite de proteção, e 500 e 1.000 foram pulados. Execute em Linux com gerador externo, latência real, teste sustentado de combate, respawn e reconexão. A capacidade pública continua por medir. Consulte os [dados brutos da execução](carga-local.json).

## Implantação e manutenção

1. Após aprovação, provisione hosts privados, projetos Compose, bancos, serviços, arquivos de configuração, chaves SSH e certificados separados. Os exemplos em infra descrevem as variáveis. Em Linux, conceda ao UID do Node leitura dos segredos montados e escrita no volume de seu ambiente. Preserve a permissão de execução de infra/nginx/12-ler-segredo.envsh.
2. Valide banco existente em uma cópia com **node ferramentas/backup-jogo.mjs inventario caminho/jogo.db**. Identifique o volume gerenciado com o arquivo ambiente-dbz contendo staging ou production após confirmar a origem. Uma trava deixada após queda abrupta só deve ser liberada depois de confirmar que nenhum escritor está em execução. O volume nunca é apagado pelo script de deploy.
3. Monte segredos via Compose. Provisione um segredo TOTP aleatório por conta em DBI_ADMIN_TOTP_FILE, como mapa JSON de UUID para Base32. Entregue o segredo ao titular por canal protegido e guarde a cópia no cofre do ambiente. Teste login, revogação, recuperação e rotação. [Docker Compose Secrets](https://docs.docker.com/compose/how-tos/use-secrets/).
4. Teste configuração, build, Nginx, HTTPS e WSS em staging. Configure GitHub Environments com revisores obrigatórios em produção, restrição de branches, chaves separadas e fingerprints SSH verificadas. O workflow manual usa o digest da imagem. Promova o digest aprovado em staging. Restrinja o executor de implantação e trate acesso ao socket Docker como privilégio administrativo.
5. Antes da troca, faça snapshot verificado e programe uma janela. Na falha de smoke, o procedimento retorna à imagem anterior. Mantenha o banco corrente para rollback compatível. Se a mudança impedir compatibilidade, congele a operação e decida a restauração e a conciliação de eventos posteriores ao snapshot separadamente.

Para manutenção, publique atomicamente manutencoes-site.json no volume. Cada item contém titulo, inicio e fim em ISO 8601, descricao opcional e bloquear verdadeiro para janelas que fecham entradas. Portal e tela de entrada apresentam a janela. O servidor avisa sessões a 15, 5 e 1 minuto, bloqueia novas entradas e salva personagens ao iniciar. O portal é um processo separado e mantém páginas estáticas e status mesmo que o jogo esteja em atualização. Após retirar a janela, os jogadores podem entrar de novo; Auto Hunt exige reativação.

O painel protegido mostra CPU, heap/RSS, latência, instâncias, entidades, tempo de atividade, gravações e espaço em disco. A telemetria registra alertas de persistência, atraso do loop e pouco espaço. /api/health é liveness do jogo, /api/ready informa indisponibilidade para novas entradas e /healthz verifica o portal. Configure monitor externo para indisponibilidade e encaminhe alertas para um destino que permaneça acessível durante incidentes.

## Backup e recuperação

- **Criar:** execute **node ferramentas/backup-jogo.mjs criar diretório-do-jogo destino-novo**. A API de backup produz snapshot consistente do SQLite, com manifesto e verificação de integridade. Banco inclui contas, personagens, inventários, equipamentos, moedas, guildas, missões, Store, mercado, Bazaar, suporte e auditoria. A cópia abrange também configurações persistentes conhecidas e linhas completas da telemetria. Segredos externos seguem política separada.
- **Automatizar:** infra/backup-periodico.sh e as unidades systemd preparam execução horária, criptografia age e envio opcional por rclone para outra conta ou região. Política inicial proposta de 14 dias localmente, 30 cópias diárias e 12 mensais offsite, com chaves em cofre distinto. O destino remoto e a entrega de alertas ainda precisam de homologação.
- **Restaurar:** confira o hash do arquivo criptografado e extraia em diretório protegido após decifrar com a chave de recuperação. Execute **node ferramentas/backup-jogo.mjs restaurar pasta-snapshot destino-novo**. Compare inventário e hashes e suba uma instância isolada para verificar conta, personagem, saldos e economia. Só troque o volume operacional com mundo congelado e após reconciliar transações posteriores ao snapshot. O ensaio com o banco da prévia reproduziu o hash lógico e recuperou 9 contas, 9 personagens, 6 ofertas, 2 guildas, 2 pedidos e 4 registros do Bazaar. A instância restaurada aceitou login e listou pedidos, ofertas, guildas e tópicos.

## Escalabilidade e migração

Mantenha um escritor SQLite enquanto os SLOs aprovados forem atendidos. Observe p95 de commit, CPU de simulação, tamanho de WAL, tráfego e conflitos. Para avaliar PostgreSQL, inventarie chaves e integre uma cópia somente leitura. Modele contas, personagens e estoque por ID, lançamentos financeiros, ofertas, pedidos e recibos com restrições e transações. Preserve campos legados até validar equivalência. Compare contagens, hashes semânticos e invariantes de carteira, inventário, reservas e vínculos. Teste login, batalha, mercado, Guildas, Store e Bazaar na cópia. Congele o escritor no corte, gere backup e repita as verificações. Para rollback, preserve o SQLite original e reconcilie escritas posteriores à virada. Esta fase mantém o SQLite em uso.

Antes de adicionar Redis ou múltiplos processos, reduza buscas e serialização, rode um teste sustentado em Linux e identifique se o gargalo é simulação, banco ou rede. Só depois avalie banco dedicado, roteamento com posse explícita de cada sala, serviços de cidades e hunts e cache distribuído. Operações financeiras continuam vinculadas à persistência autoritativa.

## Checklist de prontidão

| Marco | Aprovação necessária |
| --- | --- |
| Alpha fechado | Linux, HTTPS/WSS, MFA, restore, rollback, contas de teste e suporte validados. Confirmar capacidade inicial com usuários restritos. |
| Beta fechado | Carga sustentada, NAT/CDN, limites de canais, alertas externos e exercício de falha do banco. Validar revogação e recuperação administrativa. |
| Beta público | Revisão de segurança independente, políticas de retenção e privacidade, termos de uso, licenciamento de assets e marcas, moderação e resposta a incidentes. |
| Lançamento | Critérios aprovados de latência, disponibilidade, RPO/RTO, capacidade, verificação offsite e plantão de suporte. |
| Store real futura | Preços, regularização comercial e fiscal, termos de cobrança, política de estornos e chargebacks, Pix/cartão e webhooks homologados no sandbox e autorização expressa. |
