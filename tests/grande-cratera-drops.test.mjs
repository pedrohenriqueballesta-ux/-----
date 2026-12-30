import test from 'node:test';
import assert from 'node:assert/strict';
import { NOVOS_ITENS as N, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { tasksHunt } from '../public/shared/sistemas/tasks-hunt.mjs';

const SET = { peito: 'traje-broly-super', calca: 'calca-broly', botas: 'botas-broly' };

// Set do Broly (pedido de 28/12/2026): força bruta, exclusivo do Broly da Grande Cratera.
test('Set do Broly: atributos e chance exata só do Broly', () => {
  const esperado = {
    'traje-broly-super': ['peito', 830, 'epico', 47, 6.2, 60, .00003],
    'calca-broly': ['calca', 830, 'epico', 29, 5.6, 35, .00006],
    'botas-broly': ['botas', 830, 'epico', 32, 5.8, 25, .00004]
  };
  for (const [id, [slot, nivel, raridade, defesa, ki, ataque, chance]] of Object.entries(esperado)) {
    const i = N[id];
    assert.deepEqual([i.slot, i.nivel, i.raridade, i.defesa, i.kiPorSegundo, i.ataque, i.precoNpc], [slot, nivel, raridade, defesa, ki, ataque, null], id);
    assert.deepEqual(i.origem, { drops: { broly: chance } }, id);
    assert.equal(dropsEspecificos('broly').find(d => d.item === id).chance, chance, id);
  }
});

test('cada peça fica entre a do Goku e a da Força Freeza', () => {
  for (const [broly, goku, freeza] of [['traje-broly-super', 'gi-goku', 'armadura-freeza'], ['calca-broly', 'calca-goku', 'saia-freeza'], ['botas-broly', 'botas-goku', 'botas-freeza']])
    for (const a of ['defesa', 'kiPorSegundo']) assert.ok(N[goku][a] < N[broly][a] && N[broly][a] < N[freeza][a], broly + ' ' + a);
});

test('o set da Força Freeza dá o mesmo ataque que o do Broly', () => {
  const freeza = { peito: 'armadura-freeza', calca: 'saia-freeza', botas: 'botas-freeza' };
  assert.ok(Math.abs(statsFor(850, 'goku', freeza).attack - statsFor(850, 'goku', SET).attack) < 1e-9);
});

test('o set soma +120 no ataque do personagem, só a partir do nível 830', () => {
  for (const vocacao of ['goku', 'piccolo']) {
    const com = statsFor(830, vocacao, SET), sem = statsFor(830, vocacao);
    assert.ok(Math.abs(com.attack - sem.attack - 120) < 1e-9, vocacao);
    assert.equal(com.atkArma, 0, 'não conta como ataque da arma');
    assert.equal(statsFor(829, vocacao, SET).attack, statsFor(829, vocacao).attack, vocacao);
  }
});

test('o ataque do set vale contra monstros, chefes e no PvP', () => {
  const golpe = (equipamentos, tipo) => {
    const g = new Game({ now: 1000, random: () => .5 }), p = g.addPlayer('p', 'P', { level: 850, equipamentos });
    p.connected = true; Object.assign(p, { x: 4400, y: 2250 });   // fora do Depot, que é zona segura
    let alvo;
    if (tipo) { alvo = g.addMob(tipo, p.x + 30, p.y, p.area); Object.assign(alvo, { hp: 1e9, maxHp: 1e9, area: p.area, planet: p.planet }); }
    else {
      alvo = g.addPlayer('q', 'Q', { level: 850 });
      Object.assign(alvo, { connected: true, seguroAte: 0, x: p.x + 30, y: p.y, area: p.area, planet: p.planet, dashUntil: 0 });
      g.canPvp = () => true; g.protegido = () => false;
    }
    const antes = alvo.hp; assert.ok(g.hit(p, alvo, p.stats.attack), tipo || 'pvp'); return antes - alvo.hp;
  };
  const razao = tipo => golpe(SET, tipo) / golpe({}, tipo);
  for (const tipo of ['broly', 'subboss', null]) {
    // No PvP o dano é um inteiro pequeno (~70): o arredondamento move a razão em até ~1,5 ponto.
    const r = razao(tipo), folga = tipo ? .005 : .015;
    assert.ok(Math.abs(r - 1.05) < folga, (tipo || 'pvp') + ' ' + r);
  }
});

// Set do Vegeta (pedido de 28/12/2026): entrada da hunt, com menos recarga; também cai do Oozaru Dourado.
test('Set do Vegeta: atributos, recarga e chances exatas do Rei Vegeta e do Oozaru Dourado', () => {
  const esperado = {
    'armadura-vegeta': ['peito', 470, 'epico', 31, 4.3, .01, .00012, .099],
    'calca-vegeta': ['calca', 470, 'epico', 18, 3.3, .005, .0002, .153],
    'botas-vegeta': ['botas', 470, 'epico', 20, 3.8, .005, .00015, .1395]
  };
  for (const [id, [slot, nivel, raridade, defesa, ki, recarga, rei, oozaru]] of Object.entries(esperado)) {
    const i = N[id];
    assert.deepEqual([i.slot, i.nivel, i.raridade, i.defesa, i.kiPorSegundo, i.reducaoRecarga, i.precoNpc], [slot, nivel, raridade, defesa, ki, recarga, null], id);
    assert.deepEqual(i.origem, { drops: { reiVegeta: rei, oozaruDourado: oozaru } }, id);
  }
  const set = { peito: 'armadura-vegeta', calca: 'calca-vegeta', botas: 'botas-vegeta' };
  assert.ok(Math.abs(statsFor(470, 'vegeta', set).reducaoRecarga - .02) < 1e-12);
});

test('cada peça do Vegeta fica entre a do Cell e a do Trunks', () => {
  for (const [vegeta, cell, trunks] of [['armadura-vegeta', 'armadura-cell', 'jaqueta-trunks'], ['calca-vegeta', 'calca-cell', 'calca-trunks'], ['botas-vegeta', 'botas-cell', 'botas-futuro']])
    for (const a of ['defesa', 'kiPorSegundo']) assert.ok(N[cell][a] < N[vegeta][a] && N[vegeta][a] < N[trunks][a], vegeta + ' ' + a);
});

test('a task do Dodoria dá a Calça Roxa de Gohan, com os atributos que a Calça de Vegeta tinha', () => {
  assert.deepEqual(tasksHunt().find(t => t.area === 'vegeta-canions').recompensa.itens, { 'calca-gohan': 1 });
  const c = N['calca-gohan'];
  assert.deepEqual([c.slot, c.nivel, c.raridade, c.defesa, c.kiPorSegundo], ['calca', 112, 'raro', 11, 1.2]);
  assert.deepEqual(c.origem, { recompensa: 'task-vegeta-canions' });
});
