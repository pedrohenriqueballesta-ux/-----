import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar, naZonaSegura } from '../public/shared/nucleo/config.mjs';
import { podeRedistribuir } from '../public/shared/tecnicas/treinamento.mjs';
import { JARRA_SELADA } from '../public/shared/sistemas/jarra-selada.mjs';
import { caminhoPorTerra, deslocar, pesLivres, planejarClique, podeAndar } from '../public/shared/mundo/passagem.mjs';
import { AREA_DEPOT, PORTOES_DEPOT, POSTOS_DEPOT, bloqueioDePosto, corredorDoPosto, lugarNoPosto, noDepot, postoDesenhadoEm, postoEm } from '../public/shared/mundo/depot.mjs';

// Depot (30/12/2026): área murada na Terra, com 54 postos, um jogador por posto.
const passo = 1 / 20, N = POSTOS_DEPOT.length;
function cena(n = 2) {
  const g = new Game({ now: 1000, populate: false });
  const ps = Array.from({ length: n }, (_, i) => {
    const p = g.addPlayer('p' + i, 'P' + i, { level: 100 }); p.connected = true; g.levar(p, lugar('terra')); return p;
  });
  return { g, ps };
}
const rodar = (g, s) => { for (let i = 0; i < s / passo; i++) g.tick(passo); };
const por = (g, p, n) => { Object.assign(p, lugarNoPosto(POSTOS_DEPOT[n])); g.atualizarPostoDepot(p); };

test('o Depot tem pelo menos 50 postos, todos alcançáveis da chegada, com muro em volta', () => {
  assert.ok(POSTOS_DEPOT.length >= 50);
  const { chegada } = lugar('terra');
  for (const p of POSTOS_DEPOT) {
    const q = lugarNoPosto(p), c = corredorDoPosto(p.n);
    assert.equal(postoEm(q.x, q.y), p.n); assert.equal(postoEm(c.x, c.y), null);
    assert.equal(postoDesenhadoEm(p.x, p.y - 60).n, p.n, 'clicar no baú');
    assert.ok(pesLivres('terra', q.x, q.y, 15) && pesLivres('terra', c.x, c.y, 15));
    assert.ok(caminhoPorTerra('terra', chegada, q), 'caminho até o posto ' + p.n);
    assert.deepEqual(planejarClique('terra', chegada, q).destino, q, 'o clique chega ao posto ' + p.n);
  }
  // Só se entra pelos portões: em volta, tudo é muro.
  const portao = (x, y) => PORTOES_DEPOT.some(o => o.y === y && Math.abs(o.x - x) < o.meia);
  for (const y of [2405, AREA_DEPOT.y1]) for (let x = AREA_DEPOT.x0 + 5; x < AREA_DEPOT.x1; x += 10) assert.equal(podeAndar('terra', x, y - 5), portao(x, y), x + ',' + y);
  for (const x of [AREA_DEPOT.x0 + 10, AREA_DEPOT.x1 - 10]) for (let y = 2400; y < AREA_DEPOT.y1; y += 20) assert.equal(podeAndar('terra', x, y), false);
});

test('a rua fechada continua passando: da frente do Karin dá para atravessar o Depot até a ponte', () => {
  const rota = caminhoPorTerra('terra', { x: 4400, y: 2300 }, { x: 3800, y: 3600 });
  assert.ok(rota?.some(p => noDepot(p.x, p.y)), 'por dentro do Depot');
});

test('posto ocupado não deixa outro entrar andando, correndo nem clicando; ao sair, libera', () => {
  const { g, ps: [a, b] } = cena(); por(g, a, 12);
  assert.equal(g.snapshot(a.id).self.postoDepot, 12);
  Object.assign(b, corredorDoPosto(12)); b.input = { x: 0, y: -1 }; b.inputAt = Infinity; rodar(g, 1);
  assert.equal(postoEm(b.x, b.y), null); assert.equal(b.postoDepot, null);
  b.dashDirection = { x: 0, y: -1 }; b.dashUntil = g.time + 1; rodar(g, .5); assert.equal(b.postoDepot, null, 'nem com a arrancada');
  b.dashUntil = 0; b.input = { x: 0, y: 0 };
  assert.match(g.action(b.id, { type: 'moveTo', ...lugarNoPosto(POSTOS_DEPOT[12]) }).reason, /ocupado/);
  assert.equal(g.action(b.id, { type: 'depositoAbrir' }).ok, false);
  Object.assign(a, corredorDoPosto(3)); g.tick(passo); assert.equal(a.postoDepot, null);
  assert.ok(g.action(b.id, { type: 'moveTo', ...lugarNoPosto(POSTOS_DEPOT[12]) }).ok); rodar(g, 2);
  assert.equal(b.postoDepot.n, 12); assert.ok(g.action(b.id, { type: 'depositoAbrir' }).ok);
});

test('quem está no posto fica sem limite de tempo; desconectar libera, e quem volta não divide o lugar', () => {
  const { g, ps: [a, b] } = cena(); por(g, a, 7); rodar(g, 30); assert.equal(a.postoDepot.n, 7);
  a.connected = false; g.tick(passo); assert.equal(a.postoDepot, null);
  por(g, b, 7); assert.equal(b.postoDepot.n, 7);
  a.connected = true; rodar(g, .2);
  assert.equal(b.postoDepot.n, 7); assert.equal(a.postoDepot, null); assert.equal(postoEm(a.x, a.y), null, 'vai para o corredor');
});

test('instâncias diferentes da cidade não se bloqueiam; o encontro não deixa dois no mesmo posto', () => {
  const { g, ps: [a, b] } = cena();
  g.entrarNaCidade(b, null, g.instancias.vagas); assert.notEqual(a.instanciaCidade, b.instanciaCidade);
  por(g, a, 20); por(g, b, 20); g.tick(passo); assert.deepEqual([a.postoDepot.n, b.postoDepot.n], [20, 20]);
  g.pedirEncontro(a, b.name); assert.ok(g.responderEncontro(b, a.id, true).ok); rodar(g, .2);
  assert.equal(a.instanciaCidade, b.instanciaCidade);
  assert.equal([a, b].filter(p => p.postoDepot?.n === 20).length, 1);
  assert.equal([a, b].filter(p => postoEm(p.x, p.y) === 20).length, 1);
});

test('o Depot cheio faz o próximo esperar, e o cliente prevê o mesmo bloqueio do servidor', () => {
  const { g, ps } = cena(N + 1); for (let i = 0; i < N; i++) por(g, ps[i], i);
  g.tick(passo); assert.equal(new Set(ps.slice(0, N).map(p => p.postoDepot.n)).size, N);
  const ultimo = ps[N], ocupados = g.postosOcupadosPorOutros(ultimo); assert.equal(ocupados.size, N);
  for (const p of POSTOS_DEPOT) {
    const c = corredorDoPosto(p.n); Object.assign(ultimo, c); g.move(ultimo, 0, -1, .5, 300);
    const [x, y] = deslocar('terra', c.x, c.y, 0, -1, 150, 15, null, false, bloqueioDePosto(ocupados));
    assert.deepEqual([ultimo.x, ultimo.y], [x, y]); assert.equal(ultimo.postoDepot, null);
  }
  ps[33].connected = false; g.tick(passo); por(g, ultimo, 33); assert.equal(ultimo.postoDepot.n, 33);
});

// Etapa 1 da zona segura da Terra (30/12/2026): só o Depot conta como zona segura; a cidade ainda não tem perigo.
test('o Depot é a zona segura da Terra: chegada, renascimento, treino e jarra', () => {
  const g = new Game({ populate: false }), p = g.addPlayer('zs', 'Seguro'), fora = { x: 4400, y: 2250 };
  const chegada = lugar('terra').chegada;
  g.levar(p, lugar('terra'));
  assert.ok(naZonaSegura(p), 'chega dentro do Depot'); assert.equal(postoEm(chegada.x, chegada.y), null, 'fora dos postos');
  assert.ok(podeRedistribuir(p));
  assert.match(g.action(p.id, { type: 'skill', skill: 'basic' }).reason, /safe zone/);
  p.inventory[JARRA_SELADA.jarra] = 1;
  Object.assign(p, fora); assert.ok(!naZonaSegura(p)); assert.ok(!podeRedistribuir(p));
  assert.match(g.action(p.id, { type: 'abrirJarra' }).reason, /Depot da Terra/);
  assert.equal(p.inventory[JARRA_SELADA.jarra], 1, 'a jarra não é gasta');
  assert.ok(g.protegido(p), 'por enquanto a cidade continua sem perigo');
  Object.assign(p, { hp: 0, respawnAt: g.time }); p.connected = true; g.tick(.05);
  assert.ok(p.hp > 0 && naZonaSegura(p), 'renasce no Depot');
  // Auto Hunt ligado no Depot não quebra o jogo: não há mob nem saída a procurar.
  p.autoHunt = true; for (let i = 0; i < 5; i++) g.tick(.05); p.autoHunt = false;
  Object.assign(p, chegada); assert.ok(g.action(p.id, { type: 'abrirJarra' }).ok);
});
