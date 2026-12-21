import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { INSTANCIA_CIDADE } from '../public/shared/mundo/instancias.mjs';

// Cidades em instâncias de até 150 (Pedro, 10/12/2026).
function mundo() { return new Game({ now: 1000, populate: false, random: () => 0.5 }); }
function jogador(g, id, onde = 'vila') { const p = g.addPlayer(id, 'N' + id); p.connected = true; g.levar(p, lugar(onde)); return p; }
const tamanhos = (g, l) => [...(g.cidades.get(l)?.values() ?? [])].map(s => s.size);

test('as quatro áreas compartilhadas viram instâncias; até 150 por instância, chegada na mais cheia com vaga', () => {
  const g = mundo();
  for (const onde of ['terra', 'vila', 'vegeta-cidade', 'terra-hub']) assert.ok(jogador(g, 'x-' + onde, onde).instanciaCidade, onde);
  for (let i = 0; i < 151; i++) jogador(g, 'v' + i);
  assert.deepEqual(tamanhos(g, 'namek|vila').sort((a, b) => b - a), [150, 2]);
  // Liberou vaga na primeira: quem chega vai para a mais cheia com vaga.
  const primeira = g.players.get('v0').instanciaCidade; g.levar(g.players.get('v0'), lugar('inicial'));
  const novo = jogador(g, 'novo'); assert.equal(novo.instanciaCidade, primeira);
  assert.equal(INSTANCIA_CIDADE.vagas, 150);
});

test('cada um só vê quem está na mesma instância; o chat Local também fica na instância', () => {
  const g = mundo();
  for (let i = 0; i < 150; i++) jogador(g, 'c' + i);
  const a = g.players.get('c0'), b = jogador(g, 'fora');
  assert.notEqual(a.instanciaCidade, b.instanciaCidade);
  b.x = a.x; b.y = a.y;
  assert.ok(!g.snapshot(a.id).players.some(j => j.id === b.id), 'não vê o da outra instância');
  assert.ok(g.snapshot(a.id).players.some(j => j.id === 'c1'), 'vê o da mesma');
  g.action(b.id, { type: 'chat', canal: 'local', texto: 'oi local' });
  g.action(b.id, { type: 'chat', canal: 'global', texto: 'oi global' });
  const chatDe = id => g.snapshot(id).events.filter(e => e.type === 'chat').map(e => e.texto);
  assert.deepEqual(chatDe(a.id), ['oi global']); assert.deepEqual(chatDe(b.id), ['oi local', 'oi global']);
});

test('quem sai ou desconecta libera a vaga; a instância vazia some; na volta, de novo a mais cheia', () => {
  const g = mundo(), a = jogador(g, 'a'), b = jogador(g, 'b');
  assert.equal(a.instanciaCidade, b.instanciaCidade);
  a.connected = false; g.tick(0.05); assert.equal(a.instanciaCidade, null); assert.deepEqual(tamanhos(g, 'namek|vila'), [1]);
  b.connected = false; g.tick(0.05); assert.deepEqual(tamanhos(g, 'namek|vila'), []);
  a.connected = true; g.tick(0.05); assert.ok(a.instanciaCidade, 'reconectou e ganhou instância');
});

test('pedido de encontro: aceito, quem aceitou vai para a instância de quem pediu', () => {
  const g = mundo();
  for (let i = 0; i < 150; i++) jogador(g, 'c' + i);
  const a = jogador(g, 'a'), b = g.players.get('c0');   // a na instância 2 (1 jogador), b na 1 (lotada)
  assert.notEqual(a.instanciaCidade, b.instanciaCidade);
  assert.equal(g.action(a.id, { type: 'pedirEncontro', nome: b.name.toUpperCase() }).ok, true);
  assert.deepEqual(g.snapshot(b.id).self.pedidosEncontro.map(p => p.de), [a.id]);
  assert.equal(g.action(b.id, { type: 'responderEncontro', de: a.id, aceitar: true }).ok, true);
  assert.equal(a.instanciaCidade, b.instanciaCidade, 'juntos');
  assert.ok(g.snapshot(a.id).players.some(j => j.id === b.id));
  assert.deepEqual(g.snapshot(b.id).self.pedidosEncontro, []);
});

test('encontro: se a de quem pediu está cheia, vai para a de quem aceitou; se as duas estão cheias, mais cheia com 2 vagas', () => {
  const g = mundo();
  for (let i = 0; i < 150; i++) jogador(g, 'c' + i);            // instância 1 lotada
  for (let i = 0; i < 149; i++) jogador(g, 'd' + i);            // instância 2 com 149
  const a = g.players.get('c0'), b = g.players.get('d0');
  g.action(a.id, { type: 'pedirEncontro', nome: b.name }); g.action(b.id, { type: 'responderEncontro', de: a.id, aceitar: true });
  assert.equal(a.instanciaCidade, b.instanciaCidade, 'a foi para a de b (tinha 1 vaga)');
  const c = g.players.get('c1');                                 // instância 1 agora com 149
  jogador(g, 'enche1');                                          // volta a 150
  const d = g.players.get('d1');                                 // instância 2 com 150
  g.action(c.id, { type: 'pedirEncontro', nome: d.name }); g.action(d.id, { type: 'responderEncontro', de: c.id, aceitar: true });
  assert.equal(c.instanciaCidade, d.instanciaCidade);
  assert.ok(tamanhos(g, 'namek|vila').every(n => n <= 150), 'nunca passa de 150');
});

test('encontro só na mesma cidade; recusar avisa; sem resposta em 1 min expira', () => {
  const g = mundo(), a = jogador(g, 'a'), b = jogador(g, 'b', 'vegeta-cidade'), c = jogador(g, 'c', 'inicial');
  assert.equal(g.action(a.id, { type: 'pedirEncontro', nome: b.name }).ok, false);
  assert.equal(g.action(a.id, { type: 'pedirEncontro', nome: c.name }).ok, false, 'o outro está na hunt');
  assert.equal(g.action(a.id, { type: 'pedirEncontro', nome: 'ninguem' }).ok, false);
  assert.equal(g.action(a.id, { type: 'pedirEncontro', nome: a.name }).ok, false);
  const d = jogador(g, 'd');
  assert.equal(g.action(a.id, { type: 'pedirEncontro', nome: d.name }).ok, false, 'já estão juntos');
  for (let i = 0; i < 150; i++) jogador(g, 'e' + i);
  const e = g.players.get('e149'); assert.notEqual(e.instanciaCidade, a.instanciaCidade);
  g.action(a.id, { type: 'pedirEncontro', nome: e.name }); g.action(e.id, { type: 'responderEncontro', de: a.id, aceitar: false });
  assert.ok(g.events.some(x => x.type === 'message' && x.playerId === a.id && /recusou/.test(x.text)));
  g.action(a.id, { type: 'pedirEncontro', nome: e.name });
  g.time += INSTANCIA_CIDADE.prazoEncontro + 1; g.tick(0.05);
  assert.ok(g.events.some(x => x.type === 'message' && x.playerId === a.id && /não respondeu/.test(x.text)));
  assert.equal(g.action(e.id, { type: 'responderEncontro', de: a.id, aceitar: true }).ok, false, 'expirou');
});

test('na hunt a cópia continua individual: o encontro não leva ninguém para a hunt de outro', () => {
  const g = mundo(), a = jogador(g, 'a', 'inicial'), b = jogador(g, 'b');
  assert.equal(g.action(a.id, { type: 'pedirEncontro', nome: b.name }).ok, false);
  assert.ok(!a.instanciaCidade); assert.equal(g.instanciaDe(a), a.id);
});

test('encontro com as duas instâncias lotadas: os dois acabam juntos mesmo se a escolhida encher no caminho', () => {
  const g = mundo();
  for (let i = 0; i < 150; i++) jogador(g, 'c' + i);
  for (let i = 0; i < 150; i++) jogador(g, 'd' + i);
  for (let i = 0; i < 148; i++) jogador(g, 'e' + i);              // terceira instância com 2 vagas
  const a = g.players.get('c0'), b = g.players.get('d0');
  g.action(a.id, { type: 'pedirEncontro', nome: b.name }); g.action(b.id, { type: 'responderEncontro', de: a.id, aceitar: true });
  assert.equal(a.instanciaCidade, b.instanciaCidade); assert.equal(a.instanciaCidade, g.players.get('e0').instanciaCidade, 'a mais cheia com 2 vagas');
  assert.ok(tamanhos(g, 'namek|vila').every(n => n <= 150));
});

test('as salas individuais (Treino, Selo) não viram instância de cidade', async () => {
  const { cidadeInstanciada } = await import('../public/shared/mundo/instancias.mjs');
  const { idSalaTreino, idSalaSelo } = await import('../public/shared/nucleo/config.mjs');
  assert.equal(cidadeInstanciada({ planet: 'sala-treino', area: idSalaTreino('p') }), false);
  assert.equal(cidadeInstanciada({ planet: 'sala-treino', area: idSalaSelo('p') }), false);
  assert.equal(cidadeInstanciada({ planet: 'namek', area: 'inicial' }), false, 'hunt');
  for (const onde of ['terra', 'vila', 'vegeta-cidade', 'terra-hub']) { const l = lugar(onde); assert.equal(cidadeInstanciada({ planet: l.planet, area: l.area }), true, onde); }
});

test('Safe Trade na cidade: só com quem está na mesma instância; o encontro que muda de instância cancela a troca', () => {
  const g = mundo();
  for (let i = 0; i < 149; i++) jogador(g, 'c' + i);
  const a = jogador(g, 'a'), b = jogador(g, 'b');                 // a fecha a instância 1; b abre a 2
  assert.notEqual(a.instanciaCidade, b.instanciaCidade);
  a.x = b.x = 500; a.y = b.y = 500; a.inventory['espada-z'] = 1;
  assert.equal(g.action(a.id, { type: 'trocaOferecer', alvo: b.id, item: 'espada-z', quantidade: 1 }).ok, false, 'outra instância');
  const c = g.players.get('c0'); c.x = a.x; c.y = a.y;
  assert.equal(g.action(a.id, { type: 'trocaOferecer', alvo: c.id, item: 'espada-z', quantidade: 1 }).ok, true, 'mesma instância');
  g.action(c.id, { type: 'pedirEncontro', nome: b.name }); g.action(b.id, { type: 'responderEncontro', de: c.id, aceitar: true });
  assert.notEqual(c.instanciaCidade, a.instanciaCidade, 'c foi para a instância de b');
  g.tick(0.05);
  assert.equal(g.trocas.de(a), null, 'troca cancelada'); assert.equal(a.inventory['espada-z'], 1, 'nada saiu da mochila');
});
