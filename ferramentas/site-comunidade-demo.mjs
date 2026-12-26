import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Usa sempre um diretório novo. O modo de demonstração nunca abre o banco principal.
const pasta = await mkdtemp(join(tmpdir(), 'dbz-comunidade-demo-'));
process.env.DBI_EMAIL_OUTBOX = '1';
const gamePort = Number(process.env.DBZ_DEMO_GAME_PORT ?? 3202);
const sitePort = Number(process.env.DBZ_SITE_PORT ?? 3100);
const jogo = await createGameServer({ port: gamePort, dataDir: pasta, ambiente: 'development', portalDemonstracao: true });
const base = 'http://127.0.0.1:' + jogo.port;
const sair = async () => {
  await new Promise(resolve => site.close(resolve));
  await jogo.close();
};
const site = criarServidorSite({ jogo: 'http://localhost:' + jogo.port + '/', backend: base });
const exemplos = [
  ['Akira Demo', 'goku', 640, 13220, 28, 'espada-z', 'skill:kame:dano'],
  ['Kairo Demo', 'vegeta', 510, 16200, 15, 'luvas-super-c17', 'skill:galick:dano'],
  ['Yumi Demo', 'piccolo', 490, 9300, 38, 'espada-tao-pai-pai', 'skill:makankosappo:dano'],
  ['Taro Demo', 'boo', 320, 2500, 6, 'bastao-magico', 'skill:supernova:dano']
];
const personagens = [];
const enviar = (rota, token, dados) => fetch(base + '/api/' + rota, {
  method: dados === undefined ? 'GET' : 'POST', headers: { Cookie: 'dbi_session=' + token, 'Content-Type': 'application/json' },
  body: dados === undefined ? undefined : JSON.stringify(dados)
});
try {
  for (const [i, [nome, vocacao, level, abatesCacador, bosses, arma, treino]] of exemplos.entries()) {
    const a = (await jogo.autenticacao.registrar({ usuario: 'exemplo_portal_' + i, senha: randomBytes(20).toString('hex') }, 'demo')).conta;
    a.teste = true;
    const c = jogo.autenticacao.criarPersonagem(a, { nome, vocacao });
    c.teste = true;
    c.demonstracaoPortal = true;
    c.privacidadePortal = { perfil: true, online: true, equipamentos: true, medalhas: true };
    c.tempoPortalMs = (748 + 81 * i) * 60_000;
    if (i === 0) c.mortesPortal = [{ quando: Date.now() - 3600_000, nivel: level }];
    Object.assign(c.save, {
      level, xp: 8200 * (i + 1), abatesCacador, abatesChefesRarosHunt: bosses,
      treinamento: { ranks: { [treino]: i + 1 } },
      bestiarioAbates: { 'terra-cachoeira:triceratops': abatesCacador, 'terra-neve:superC17': bosses },
      proficiencia: { armas: { [arma]: { xp: 840000 * (4 - i) } } },
      equipamentos: { arma }, montaria: i === 0 ? 'nimbus' : null
    });
    personagens.push(c);
    if (i < 2) {
      const token = jogo.autenticacao.novaSessao(a);
      for (const [rota, dados] of [['auth/selecionar', { id: c.id }], ['auth/entrar', {}]]) {
        const resposta = await enviar(rota, token, dados);
        if (!resposta.ok) throw new Error('Falha ao entrar com personagem da demonstração.');
        await resposta.body.cancel();
      }
      const stream = await enviar('events', token);
      if (!stream.ok) throw new Error('Falha ao conectar personagem da demonstração.');
      void (async () => { for await (const _ of stream.body) { /* mantém a conexão ativa */ } })().catch(() => {});
    }
  }
  jogo.game.guildas.lista.set('demo', {
    id: 'demo', nome: 'Patrulha do Oeste', sigla: 'PDO', emblema: '★',
    membros: personagens.slice(0, 2).map(c => ({ id: c.save.mercadoId, cargo: 'membro' }))
  });
  site.listen(sitePort, '127.0.0.1');
  await once(site, 'listening');
  await writeFile(join(pasta, 'LEIA-ME.txt'), 'Banco isolado de demonstração. Pode ser descartado após encerrar o processo.');
  console.log('Portal de demonstração em http://localhost:' + sitePort + '/rankings?demo=1');
  console.log('Jogo de demonstração em http://localhost:' + jogo.port);
  process.once('SIGINT', () => sair().then(() => process.exit(0)));
  process.once('SIGTERM', () => sair().then(() => process.exit(0)));
} catch (e) {
  await jogo.close();
  throw e;
}
