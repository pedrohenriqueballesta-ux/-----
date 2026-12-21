import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { Game } from '../public/shared/index.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';

const url = app => 'http://127.0.0.1:' + app.port;
const dev = async (app, rota, options) => fetch(url(app) + '/api/' + rota, options);
async function entrar(app, token) {
  const sessao = await reentrarSessaoTeste(url(app), token);
  app.game.players.get(sessao.playerId).connected = true;
  return sessao;
}
async function permissoes(app, token) {
  const controle = new AbortController();
  const r = await dev(app, 'events', { headers:{Authorization:'Bearer '+token}, signal:controle.signal });
  const reader = r.body.getReader();
  try {
    const decoder = new TextDecoder();
    let texto = '';
    while (!texto.includes('data: ') || !texto.slice(texto.indexOf('data: ')).includes('\n\n')) {
      const { done, value } = await reader.read();
      assert.equal(done, false);
      texto += decoder.decode(value, { stream:true });
    }
    return JSON.parse(texto.split('data: ')[1].split('\n\n')[0]).permissoes;
  } finally {
    controle.abort();
  }
}

test('atalho de login só aparece no desenvolvimento local explícito', async () => {
  for (const ambiente of ['production', 'staging', 'development']) {
    const app = await createGameServer({ port:0, dataDir:null, ambiente, permitirAtalhoDev:true });
    try {
      const esperado = ambiente === 'development';
      assert.equal((await (await dev(app, 'entrada')).json()).devSkip, esperado);
      assert.equal((await dev(app, 'auth/dev')).status, esperado ? 200 : 404);
      assert.equal((await dev(app, 'auth/dev', { headers:{'x-forwarded-host':'localhost'} })).status, 404);
    } finally {
      await app.close();
    }
  }
});

test('alpha libera God Mode para todos e mantém a moderação restrita aos criadores', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dbi-criadores-alpha-'));
  let app;
  try {
    app = await createGameServer({ port:0, ambiente:'production', dataDir:dir, idsCriadores:'' });
    const criador = await criarSessaoTeste(url(app), 'Criador QA');
    const jogador = await criarSessaoTeste(url(app), 'Jogador QA');
    const p = app.game.players.get(jogador.playerId);
    p.connected = true;
    assert.equal((await postTeste(url(app), 'action', {type:'godmode'}, jogador.token)).dados.ok, true);
    assert.ok(p.level > 1);
    assert.equal((await postTeste(url(app), 'action', {type:'godmodeLimparEfeitos'}, jogador.token)).dados.ok, false);
    assert.equal((await postTeste(url(app), 'action', {type:'godmode'}, jogador.token)).dados.ok, true);
    assert.equal(p.level, 1);
    await app.close();

    const config = { port:0, ambiente:'production', dataDir:dir, idsCriadores:criador.conta.id };
    app = await createGameServer(config);
    await entrar(app, criador.token);
    const j = await entrar(app, jogador.token);
    assert.equal(app.game.players.get(j.playerId).godmode, false);
    assert.equal(app.game.players.get(j.playerId).level, 1);
    assert.equal((await postTeste(url(app), 'action', {type:'godmode'}, criador.token)).dados.ok, true);
    assert.equal((await postTeste(url(app), 'action', {type:'godmodeLimparEfeitos'}, criador.token)).dados.ok, false);
    const painel = (token, op = {}) => postTeste(url(app), 'hud', {aba:'criadores', ...op}, token);
    assert.equal((await painel(jogador.token)).res.status, 403);
    assert.equal((await painel(criador.token)).dados.ambiente, 'production');
    assert.deepEqual(await permissoes(app, criador.token), {criador:true, ferramentasDev:true, contato:false});
    await entrar(app, criador.token);
    assert.equal((await painel(criador.token, {operacao:'silenciar', personagem:'Jogador QA'})).dados.ok, true);
    for (const canal of ['local', 'global', 'trade']) {
      assert.equal((await postTeste(url(app), 'action', {type:'chat', texto:'Teste', canal}, jogador.token)).dados.ok, false);
    }
    assert.deepEqual(await permissoes(app, jogador.token), {criador:false, ferramentasDev:true, contato:false});
    await app.close();

    app = await createGameServer(config);
    await entrar(app, criador.token);
    await entrar(app, jogador.token);
    assert.deepEqual((await painel(criador.token)).dados.silenciados, ['Jogador QA']);
    assert.equal((await postTeste(url(app), 'action', {type:'chat', texto:'Teste'}, jogador.token)).dados.ok, false);
    assert.equal((await painel(criador.token, {operacao:'liberar', personagem:'Jogador QA'})).dados.ok, true);
    assert.equal((await postTeste(url(app), 'action', {type:'chat', texto:'Teste'}, jogador.token)).dados.ok, true);
    await app.close();

    app = await createGameServer({ ...config, idsCriadores:'' });
    await entrar(app, criador.token);
    assert.equal((await painel(criador.token)).res.status, 403);
    assert.deepEqual(await permissoes(app, criador.token), {criador:false, ferramentasDev:true, contato:false});
    await app.close();
    app = null;

    const pasta = join(dir, 'telemetria');
    const logs = (await Promise.all((await readdir(pasta)).map(nome => readFile(join(pasta,nome),'utf8')))).join('');
    const moderacao = logs.trim().split('\n').map(linha => JSON.parse(linha))
      .filter(e => e.tipo === 'acao_criador' && e.conta === criador.conta.id && e.alvo === jogador.conta.id);
    assert.deepEqual(moderacao.map(e => e.acao), ['silenciar', 'liberar']);
    assert.ok(moderacao.every(e => Number.isFinite(e.t)));
  } finally {
    if (app?.server.listening) await app.close();
    await rm(dir, { recursive:true, force:true });
  }
});

test('staging libera ferramentas só para os UUIDs autorizados e revoga ao reiniciar', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dbi-criadores-staging-'));
  let app;
  try {
    const config = { port:0, ambiente:'staging', dataDir:dir };
    app = await createGameServer({ ...config, idsCriadores:'' });
    const cadastro = await postTeste(url(app), 'auth/cadastro', {usuario:'staging_cookie', senha:'TesteSeguro!123'});
    assert.match(cadastro.res.headers.get('set-cookie'), /^dbi_staging_session=/);
    const criador = await criarSessaoTeste(url(app), 'Staging QA');
    const jogador = await criarSessaoTeste(url(app), 'Visitante QA');
    await app.close();
    app = await createGameServer({ ...config, idsCriadores:criador.conta.id });
    await entrar(app, criador.token);
    await entrar(app, jogador.token);
    assert.equal((await postTeste(url(app), 'action', {type:'godmode'}, jogador.token)).res.status, 403);
    assert.equal((await postTeste(url(app), 'action', {type:'godmode'}, criador.token)).dados.ok, true);
    assert.equal((await postTeste(url(app), 'action', {type:'godmodeLimparEfeitos'}, criador.token)).dados.ok, true);
    assert.equal(app.economiaPremium.pagamentos.habilitado, false);
    assert.deepEqual(await permissoes(app, criador.token), {criador:true, ferramentasDev:true, contato:false});
    await app.close();

    app = await createGameServer({ ...config, idsCriadores:'' });
    const c = await entrar(app, criador.token);
    assert.equal(app.game.players.get(c.playerId).godmode, false);
    assert.equal((await postTeste(url(app), 'action', {type:'godmode'}, criador.token)).res.status, 403);
    assert.equal((await postTeste(url(app), 'hud', {aba:'criadores'}, criador.token)).res.status, 403);
  } finally {
    if (app?.server.listening) await app.close();
    await rm(dir, { recursive:true, force:true });
  }
});

test('valida a lista de criadores e impede staging de abrir a pasta do alpha', async () => {
  await assert.rejects(createGameServer({ dataDir:null, idsCriadores:'jogador' }), /quatro UUIDs/);
  const dir = await mkdtemp(join(tmpdir(), 'dbi-criadores-isolamento-'));
  const anterior = process.env.DBI_DATA_DIR;
  try {
    process.env.DBI_DATA_DIR = dir;
    await assert.rejects(createGameServer({ ambiente:'staging', dataDir:dir }), /diretórios de dados separados/);
    assert.deepEqual(await readdir(dir), []);
  } finally {
    if (anterior === undefined) delete process.env.DBI_DATA_DIR;
    else process.env.DBI_DATA_DIR = anterior;
    await rm(dir, { recursive:true, force:true });
  }
});

test('observação segue alvo e chefe pessoal sem expor a cena aos terceiros nem entrar em combate', () => {
  const game = new Game({populate:false});
  const admin = game.addPlayer('admin', 'Criador QA');
  const alvo = game.addPlayer('alvo', 'Jogador QA');
  const outro = game.addPlayer('outro', 'Outro QA');
  for (const p of [admin, alvo, outro]) p.connected = true;
  const origem = {x:admin.x, y:admin.y, planet:admin.planet, area:admin.area};
  const hunt = lugar('terra-deserto');
  game.levar(alvo, hunt);
  game.levar(outro, hunt);
  const pessoal = game.addMob('cellPerfeito', alvo.x + 200, alvo.y + 200, alvo.area);
  const privado = game.addMob('cellPerfeito', outro.x + 250, outro.y + 250, outro.area);
  pessoal.dono = alvo.id;
  privado.dono = outro.id;

  game.iniciarObservacaoCriador(admin, alvo);
  const vista = game.snapshot(admin.id);
  assert.equal(vista.planet, alvo.planet);
  assert.equal(vista.area, alvo.area);
  assert.deepEqual(vista.mobs.map(m => m.id), [pessoal.id]);
  assert.equal(vista.players.find(p => p.id === admin.id).x, alvo.x);
  assert.deepEqual(game.snapshot(outro.id).mobs.map(m => m.id), [privado.id]);
  assert.ok(!game.snapshot(alvo.id).players.some(p => p.id === admin.id));
  assert.equal(game.hit(null, admin, admin.hp * 10), false);
  assert.equal(game.hit(admin, pessoal, pessoal.hp * 10), false);
  game.setInput(admin.id, {x:1,y:0});
  assert.deepEqual(admin.input, {x:0,y:0});
  assert.equal(game.action(admin.id, {type:'hunt'}).ok, false);

  admin.observacaoCriador.invisivel = false;
  assert.ok(game.snapshot(alvo.id).players.find(p => p.id === admin.id)?.observador);
  game.levar(alvo, lugar('inicial'));
  assert.equal(game.snapshot(admin.id).area, 'inicial');
  const salvo = game.exportPlayer(admin);
  assert.equal(salvo.area ?? null, origem.area ?? null);
  assert.equal(salvo.x, origem.x);
  assert.equal(salvo.y, origem.y);
  assert.equal(salvo.observacaoCriador, undefined);
});

test('comandos do painel e do chat exigem conta autorizada, encerram com a saída do alvo e deixam auditoria', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dbi-observacao-criadores-'));
  let app;
  try {
    const config = {port:0, ambiente:'production', dataDir:dir};
    app = await createGameServer({...config, idsCriadores:''});
    const criador = await criarSessaoTeste(url(app), 'Observador QA');
    const jogador = await criarSessaoTeste(url(app), 'Jogador QA');
    await app.close();

    app = await createGameServer({...config, idsCriadores:criador.conta.id});
    const c = await entrar(app, criador.token);
    const j = await entrar(app, jogador.token);
    const p = app.game.players.get(c.playerId);
    const alvo = app.game.players.get(j.playerId);
    const chat = (token, texto) => postTeste(url(app), 'action', {type:'chat', texto, canal:'global'}, token);
    const painel = (token, operacao, personagem) => postTeste(url(app), 'hud', {aba:'criadores', operacao, personagem}, token);
    assert.equal((await chat(jogador.token, '/nc')).res.status, 403);
    assert.equal((await chat(jogador.token, '/tp Observador QA')).res.status, 403);
    assert.equal((await painel(jogador.token, 'observar', 'Observador QA')).res.status, 403);
    assert.equal((await chat(criador.token, '/tp Jogador Ausente')).dados.ok, false);
    assert.equal((await chat(criador.token, '/nc')).dados.estado.invisivel, true);
    assert.equal((await chat(criador.token, '/nc')).dados.estado, null);
    assert.equal((await chat(criador.token, '/tp Jogador QA')).dados.estado.personagem, 'Jogador QA');
    assert.equal((await painel(criador.token, 'alternarVisibilidade')).dados.observacao.invisivel, false);
    assert.equal((await postTeste(url(app), 'action', {type:'hunt'}, criador.token)).dados.ok, false);
    assert.equal((await chat(criador.token, '/sairtp')).dados.estado, null);
    assert.equal((await painel(criador.token, 'observar', 'Jogador QA')).dados.observacao.invisivel, true);
    assert.equal((await postTeste(url(app), 'auth/sair', {}, jogador.token)).dados.ok, true);
    for (let tentativas = 0; p.observacaoCriador && tentativas < 30; tentativas++)
      await new Promise(resolve => setTimeout(resolve, 16));
    assert.equal(p.observacaoCriador, null);
    assert.ok(!app.game.events.some(e => e.type === 'chat' && e.texto.startsWith('/')));
    await app.close();
    app = null;

    const pasta = join(dir, 'telemetria');
    const logs = (await Promise.all((await readdir(pasta)).map(nome => readFile(join(pasta,nome),'utf8')))).join('');
    const acoes = logs.trim().split('\n').map(linha => JSON.parse(linha))
      .filter(e => e.tipo === 'acao_criador' && e.conta === criador.conta.id && e.alvo === alvo.personagemId);
    assert.deepEqual(acoes.map(e => e.acao), ['observar', 'alternarVisibilidade', 'encerrarObservacao', 'observar', 'alvo_saiu_da_observacao']);
  } finally {
    if (app?.server.listening) await app.close();
    await rm(dir, {recursive:true, force:true});
  }
});
