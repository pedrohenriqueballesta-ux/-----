import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { criarComunidadePortal, recuperarGodModeLegado } from '../server/comunidade-portal.mjs';
import { xpForLevel } from '../public/shared/sistemas/progressao.mjs';

test('rankings, perfil e presença usam os dados do jogo, protegem a privacidade e excluem personagens inelegíveis', async () => {
  const app = await createGameServer({ port: 0, ambiente: 'development', dataDir: null, portalDemonstracao: true });
  const base = 'http://127.0.0.1:' + app.port;
  const site = criarServidorSite({ jogo: base });
  site.listen(0, '127.0.0.1');
  await once(site, 'listening');
  const origem = 'http://127.0.0.1:' + site.address().port;
  const senha = 'SenhaComunidadeTestes1!';
  const auth = app.autenticacao;
  const conta = (await auth.registrar({ usuario: 'comunidade_qa', senha }, 'qa')).conta;
  const normal = auth.criarPersonagem(conta, { nome: 'Álvaro QA', vocacao: 'goku' });
  Object.assign(normal.save, {
    level: 120, xp: 250, abatesCacador: 3400, abatesChefesRarosHunt: 8, equipamentos: { arma: 'espada-yamcha' },
    treinamento: { ranks: { 'skill:kame:dano': 2 } }, proficiencia: { armas: { 'espada-yamcha': { xp: 50000 } } },
    bestiarioAbates: { 'terra-cachoeira:triceratops': 3400, 'terra-neve:superC17': 8 }
  });
  const excluido = auth.criarPersonagem(conta, { nome: 'Histórico God' });
  excluido.rankingGodMode = true;
  excluido.save.level = 999;
  const demo = auth.criarPersonagem(conta, { nome: 'Personagem Demo' });
  demo.save.level = 950;
  demo.demonstracaoPortal = true;
  const bot = auth.criarPersonagem(conta, { nome: 'Bot Interno' });
  bot.bot = true;
  bot.save.level = 900;
  const admin = (await auth.registrar({ usuario: 'admin_qa', senha }, 'qa')).conta;
  admin.administrador = true;
  auth.criarPersonagem(admin, { nome: 'Moderador QA' }).save.level = 800;
  const outro = (await auth.registrar({ usuario: 'conta_paginas', senha }, 'qa')).conta;
  const cOutro = auth.criarPersonagem(outro, { nome: 'Vegeta QA', vocacao: 'vegeta' });
  app.game.guildas.lista.set('qa', { nome: 'Grupo QA', sigla: 'GQA', emblema: '★',
    membros: [{ id: normal.save.mercadoId }, { id: excluido.save.mercadoId }, { id: cOutro.save.mercadoId }] });

  const consulta = async (path, status = 200) => {
    const r = await fetch(origem + '/api/comunidade/' + path);
    assert.equal(r.status, status, path);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    return r.json();
  };
  const post = async (url, dados, cookie) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: new URL(url).origin, ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(dados)
  });
  const tokenJogo = 'dbi_session=' + auth.novaSessao(conta);
  try {
    const ranking = await consulta('ranking');
    assert.deepEqual(ranking.linhas.map(l => [l.posicao, l.nome]), [[1, 'Álvaro QA'], [2, 'Vegeta QA']]);
    assert.equal(ranking.categorias.filter(c => !c.indisponivel).length, 11);
    assert.equal((await consulta('ranking?categoria=xp&vocacao=goku&q=alvaro')).linhas[0].valor,
      Array.from({ length: 119 }, (_, i) => xpForLevel(i + 1)).reduce((a, b) => a + b, 250));
    assert.equal((await consulta('ranking?categoria=skills')).linhas[0].valor, 2);
    assert.equal((await consulta('ranking?categoria=proficiencia')).linhas[0].valor > 0, true);
    assert.equal((await consulta('ranking?categoria=bosses')).linhas[0].valor, 8);
    assert.equal((await consulta('ranking?categoria=guildas')).linhas[0].valor, 3400);
    assert.equal((await consulta('ranking?categoria=conquistas')).categoria.indisponivel, true);
    assert.equal((await consulta('ranking?demo=1')).linhas[0].nome, 'Personagem Demo');
    assert.equal((await consulta('personagens?q=alvaro')).total, 1);
    await consulta('ranking?servidor=outro', 400);
    const pessoa = 'personagem?nome=' + encodeURIComponent(normal.save.name);
    const ficha = await consulta(pessoa);
    assert.equal(ficha.equipamentos, null);
    assert.equal(ficha.online, false);
    assert.equal(ficha.guilda.nome, 'Grupo QA');
    assert.ok(ficha.posicoes.some(p => p.categoria === 'xp' && p.posicao === 1));
    assert.doesNotMatch(JSON.stringify(ficha), /"(contaId|personagemId|mercadoId|inventario|planeta|area|email|ip)"\s*:/);
    assert.equal((await post(base + '/api/auth/selecionar', { id: normal.id }, tokenJogo)).status, 200);
    assert.equal((await post(base + '/api/auth/entrar', {}, tokenJogo)).status, 200);
    const conectado = await fetch(base + '/api/events', { headers: { Cookie: tokenJogo } });
    assert.equal(conectado.status, 200);
    const online = await consulta('online');
    assert.equal(online.totalConectados, 1);
    assert.equal(online.recorde, 1);
    assert.equal(online.linhas[0].nome, 'Álvaro QA');
    assert.doesNotMatch(JSON.stringify(online), /"area"|"instancia"|"x"|"y"/);
    assert.deepEqual((await consulta(pessoa)).medalhas, []);

    const login = await post(origem + '/api/conta/login', { usuario: conta.usuario, senha });
    const portalCookie = login.headers.get('set-cookie').split(';')[0];
    const opt = { id: normal.id, perfil: true, online: false, equipamentos: true, medalhas: true };
    assert.equal((await post(origem + '/api/conta/privacidade', { ...opt, id: cOutro.id }, portalCookie)).status, 403);
    assert.equal((await post(origem + '/api/conta/privacidade', opt, portalCookie)).status, 200);
    const privado = await consulta(pessoa);
    assert.equal(privado.online, null);
    assert.equal(privado.equipamentos[0].nome, 'Espada do Yamcha');
    assert.ok(privado.medalhas.length > 0);
    assert.deepEqual((await consulta('online')).linhas, []);
    const p = app.game.players.get('p' + normal.id);
    app.game.derrotarJogador(p);
    assert.equal((await consulta(pessoa)).mortes[0].nivel, 120);
    assert.equal((await post(origem + '/api/conta/privacidade', { ...opt, perfil: false }, portalCookie)).status, 200);
    await consulta(pessoa, 404);
    assert.deepEqual((await consulta('ranking')).linhas.map(l => l.nome), ['Vegeta QA']);
    assert.equal((await post(origem + '/api/conta/privacidade', opt, portalCookie)).status, 200);
    for (let i = 0; i < 2; i++) {
      assert.equal((await (await post(base + '/api/action', { type: 'godmode' }, tokenJogo)).json()).ok, true);
    }
    assert.equal(normal.rankingGodMode, true);
    assert.deepEqual((await consulta('ranking')).linhas.map(l => l.nome), ['Vegeta QA']);
    await conectado.body.cancel();
  } finally {
    await new Promise(resolve => site.close(resolve));
    await app.close();
  }
});

test('histórico existente só associa God Mode ao personagem da conta registrada no evento', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dbz-god-log-'));
  try {
    const c = { id: 'um', save: {} }, d = { id: 'dois', save: {} };
    const dono = { id: 'a', personagens: [c, d] };
    await writeFile(join(dir, 'eventos-2026-12-23.jsonl'), [
      { tipo: 'acao_criador', conta: 'a', personagem: 'um', acao: 'godmodeGrantItem' },
      { tipo: 'acao_criador', conta: 'b', personagem: 'dois', acao: 'godmode' }
    ].map(x => JSON.stringify(x)).join('\n'));
    await recuperarGodModeLegado(new Map([['a', dono]]), dir);
    assert.equal(c.rankingGodMode, true);
    assert.equal(d.rankingGodMode, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('paginação preserva posição e o tempo só cresce em conexões observadas', () => {
  let agora = 1_000;
  let conectados = [];
  const meta = {};
  const personagens = Array.from({ length: 23 }, (_, i) => ({
    id: String(i), save: { name: 'Teste de página ' + i, level: i + 1, vocacao: 'goku', mercadoId: 'qa' + i }
  }));
  const comunidade = criarComunidadePortal({
    contas: new Map([['qa', { personagens }]]),
    jogo: { guildas: { lista: new Map() }, players: new Map() },
    conectados: () => conectados, eventos: { perfil: () => ({ colecao: [], destaques: [] }) },
    metadados: meta, excluir: () => false, agora: () => agora
  });
  const p2 = comunidade.consulta('ranking', new URLSearchParams('pagina=2'));
  assert.equal(p2.total, 23);
  assert.equal(p2.linhas[0].posicao, 21);
  const achado = comunidade.consulta('ranking', new URLSearchParams('q=pagina%200'));
  assert.equal(achado.linhas[0].posicao, 23);
  assert.equal(comunidade.consulta('ranking', new URLSearchParams('categoria=tempo')).total, 0);
  conectados = [{ contaId: 'qa', personagemId: '0' }];
  comunidade.medir();
  agora += 2000;
  comunidade.medir();
  conectados = [];
  agora += 2000;
  comunidade.medir();
  assert.equal(personagens[0].tempoPortalMs, 2000);
  assert.equal(meta.recorde, 1);
  comunidade.invalidar();
  assert.equal(comunidade.consulta('ranking', new URLSearchParams('categoria=tempo')).linhas[0].valor, 2);
});
