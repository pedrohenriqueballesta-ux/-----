import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/index.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';
import { restaurarItem, receitaRestauracao, bulmaPerto } from '../public/shared/sistemas/restauracao.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste } from './auth-helper.mjs';

// Restauração da Bulma (pedido do Pedro, 17/12/2026; quantidades de 21/12/2026): 100 peças danificadas + 300 Aglomerados de Minério + 10.000 Z.
const ARMADURA = 'armadura-saiyajin', SCOUTER = 'scouter-raditz';
const materiaisArmadura = { 'fragmento-saiyajin': 100, minerio: 300 };

function naBulma(itens = {}, zeni = 1e6) {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.connected = true;
  p.planet = 'terra'; p.area = null; p.x = 1320; p.y = 2060;
  p.zeni = zeni;
  Object.assign(p.inventory, itens);
  return p;
}

test('receitas: Armadura Saiyajin e Scouter Verde de Raditz', () => {
  assert.deepEqual(receitaRestauracao(ARMADURA).materiais, materiaisArmadura);
  assert.deepEqual(receitaRestauracao(SCOUTER).materiais, { 'scouter-danificado': 100, minerio: 300 });
  assert.equal(receitaRestauracao(ARMADURA).zeni, 10000);
  assert.equal(receitaRestauracao(SCOUTER).zeni, 10000);
  assert.equal(receitaRestauracao('espada-janemba'), null);
});

test('atributos novos das peças restauradas valem para todas as cópias', () => {
  const a = NOVOS_ITENS[ARMADURA], s = NOVOS_ITENS[SCOUTER];
  assert.deepEqual([a.nivel, a.defesa, a.kiPorSegundo, a.hpPorSegundo], [65, 15, 1.5, 2]);
  assert.deepEqual([s.nivel, s.defesa, s.kiPorSegundo, s.hpPorSegundo], [82, 5, 1.22, 2]);
  // Continuam caindo dos monstros (decisão do Pedro).
  assert.ok(Object.keys(a.origem.drops).includes('reiVegeta'));
  assert.ok(Object.keys(s.origem.drops).includes('raditz'));
});

test('restaurar consome os materiais e o zeni e entrega a peça', () => {
  const p = naBulma({ 'fragmento-saiyajin': 110, minerio: 350 }, 15000);
  const r = restaurarItem(p, { resultado: ARMADURA });
  assert.equal(r.ok, true, r.reason);
  assert.equal(p.inventory[ARMADURA], 1);
  assert.equal(p.inventory['fragmento-saiyajin'], 10);
  assert.equal(p.inventory.minerio, 50);
  assert.equal(p.zeni, 5000);
});

test('recusa sem gastar nada: longe da Bulma, faltando material, faltando zeni ou peça inválida', () => {
  const longe = naBulma(materiaisArmadura); longe.x = 1480 + 400;
  assert.equal(bulmaPerto(longe), false);
  assert.equal(restaurarItem(longe, { resultado: ARMADURA }).ok, false);
  const falta = naBulma({ 'fragmento-saiyajin': 99, minerio: 300 });
  assert.match(restaurarItem(falta, { resultado: ARMADURA }).reason, /Faltam 1 Fragmento de Armadura Saiyajin/);
  const pobre = naBulma(materiaisArmadura, 9999);
  assert.match(restaurarItem(pobre, { resultado: ARMADURA }).reason, /Zeni insuficiente/);
  const invalida = naBulma(materiaisArmadura);
  assert.equal(restaurarItem(invalida, { resultado: 'espada-janemba' }).ok, false);
  for (const p of [longe, falta, pobre, invalida]) {
    assert.equal(p.inventory[ARMADURA], undefined);
    assert.equal(p.inventory.minerio, 300);
  }
  assert.equal(pobre.zeni, 9999);
});

test('a rota da Restauração no servidor restaura e salva', async () => {
  const app = await createGameServer({ port: 0, dataDir: null });
  try {
    const base = 'http://127.0.0.1:' + app.port;
    const { playerId, token } = await criarSessaoTeste(base, 'Restauracao');
    const p = app.game.players.get(playerId);
    p.planet = 'terra'; p.area = null; p.x = 1320; p.y = 2060; p.zeni = 1e6;
    Object.assign(p.inventory, { 'scouter-danificado': 100, minerio: 300 });
    const { dados } = await postTeste(base, 'hud', { aba: 'restauracao', resultado: SCOUTER }, token);
    assert.equal(dados.ok, true, dados.reason);
    assert.equal(p.inventory[SCOUTER], 1);
    assert.equal(p.inventory['scouter-danificado'], undefined);
  } finally { await app.close(); }
});

test('tooltip do fragmento e do scouter danificado avisa que pode ser restaurado; o minério não', async () => {
  const { detalhesItem } = await import('../public/render/hud/detalhes-habilidades.mjs');
  const linhas = id => Object.fromEntries(detalhesItem(id, { inventory: {} }, 'mochila').linhas);
  assert.equal(linhas('fragmento-saiyajin')['Pode ser restaurado'], 'Na Bulma, em Armadura Saiyajin');
  assert.equal(linhas('fragmento-saiyajin').Custo, '100 × esta peça + 300 × Aglomerado de Minério + 10.000\u00a0Z');
  assert.equal(linhas('scouter-danificado')['Pode ser restaurado'], 'Na Bulma, em Scouter Verde de Raditz');
  assert.equal(linhas('minerio')['Pode ser restaurado'], undefined);
});
