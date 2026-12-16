import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { janelaRenascimento } from '../public/shared/nucleo/enemies.mjs';

// Comandante Sentinela BOSS (pedido do Pedro, 16/12/2026): Calça de Piccolo com 6% exatos e volta a cada 30 minutos.
const chance = (mob, item) => dropsEspecificos(mob).find(d => d.item === item)?.chance;

test('Calça de Piccolo: 6% exatos no Comandante Sentinela; as outras fontes não mudam', () => {
  assert.equal(chance('subboss', 'calca-piccolo'), 0.06);
  assert.equal(chance('nail', 'calca-piccolo'), 0.0011);
  assert.equal(chance('piccoloDaimaoh', 'calca-piccolo'), 0.00165);
  assert.equal(chance('neva', 'calca-piccolo'), 0.02475);
  // A Calça de Artes Marciais do Comandante continua igual.
  assert.equal(chance('subboss', 'calca-artes-marciais'), 0.018);
});

test('Comandante Sentinela volta 30 minutos depois de morrer', () => {
  assert.deepEqual(janelaRenascimento('subboss', 'media'), { minimo: 1800, maximo: 1800 });
  const game = new Game({ populate: false, random: () => 0.5 });
  const p = game.addPlayer('p', 'P', { level: 300 }); p.stats = { ...statsFor(300), hp: 1e9 }; p.hp = p.stats.hp; p.connected = true;
  game.levar(p, lugar('media')); const c = lugar('media').chegada; p.x = c.x + 900; p.y = c.y; p.seguroAte = 0;
  const m = game.addMob('subboss', p.x + 30, p.y, 'media'); m.attackReady = Infinity;
  game.hit(p, m, 1e9);
  assert.ok(m.hp <= 0, 'morreu');
  assert.equal(m.deadUntil - game.time, 1800);
});

test('Comandante Sentinela é subchefe: entra no Bestiário e não no Bosstiário', async () => {
  const { chefeDoCatalogo, estadoBosstiario } = await import('../public/shared/sistemas/bosstiario.mjs');
  const { criarBestiario } = await import('../public/shared/sistemas/bestiario.mjs');
  assert.equal(chefeDoCatalogo({ type: 'subboss' }), false);
  assert.equal(chefeDoCatalogo({ type: 'maquinaPilaf' }), true);
  const ficha = criarBestiario([{ type: 'subboss', area: 'media' }])[0];
  assert.equal(ficha.chefe, false);
  assert.equal(ficha.categoria, 'Subchefe');
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { bestiarioAbates: { 'media:subboss': 50 } });
  assert.equal(estadoBosstiario(p).ganhos, 0, 'abates do Comandante não dão pontos de Boss');
});

test('Calça de Goku Criança cai do Yamcha BOSS com 15% (pedido do Pedro, 16/12/2026)', () => {
  assert.equal(chance('yamchaBoss', 'calca-goku-crianca'), 0.15);
  assert.equal(chance('yamchaBoss', 'espada-yamcha'), 0.15);
  assert.equal(chance('yamchaBoss', 'botas-treino'), 0.4);
});

test('Bandana de Guerreiro: nível 70, defesa 7, 10% no Comandante Sentinela; Bardock e Raditz mantidos', async () => {
  const { NOVOS_ITENS } = await import('../public/shared/sistemas/catalogo-itens.mjs');
  const b = NOVOS_ITENS['bandana-bardock'];
  assert.equal(b.nome, 'Bandana de Guerreiro');
  assert.equal(b.nivel, 70);
  assert.equal(b.defesa, 7);
  assert.equal(chance('subboss', 'bandana-bardock'), 0.1);
  assert.equal(chance('bardock', 'bandana-bardock'), 0.00135);
  assert.equal(chance('raditz', 'bandana-bardock'), 0.0003);
});
