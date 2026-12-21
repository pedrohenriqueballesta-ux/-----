import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/index.mjs';
import { NOVOS_ITENS, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';

// Pedido do Pedro, 21/12/2026: peças da Floresta Seca (Nappa, Raditz, Bardock) mais fortes e com nível 280; as do Cell
// continuam acima. Valores PROVISÓRIOS.
const valores = id => { const i = NOVOS_ITENS[id]; return [i.nivel, i.defesa, i.kiPorSegundo]; };

test('peças do Bardock e do Raditz: nível 280 e atributos novos', () => {
  assert.deepEqual(valores('armadura-raditz'), [280, 18, 2.9]);
  assert.deepEqual(valores('armadura-bardock'), [280, 23, 3.6]);
  assert.deepEqual(valores('botas-bardock'), [280, 12, 2.1]);
  assert.deepEqual(valores('calca-bardock'), [280, 13, 2.2]);
  assert.deepEqual(valores('scouter-bardock'), [280, 7, 2.6]);
  // Os tiers da Forja seguem a peça base.
  assert.deepEqual(valores('armadura-bardock+3'), [280, 23, 3.6]);
});

test('peças do Cell: Ki/s maior, vida e Ki máximos na armadura e no capacete, velocidade nas botas', () => {
  assert.deepEqual(valores('armadura-cell'), [210, 29, 4]);
  assert.deepEqual(valores('botas-cell'), [195, 16, 3]);
  assert.deepEqual(valores('calca-cell'), [199, 17, 3.1]);
  assert.deepEqual(valores('capacete-cell'), [205, 13, 3.2]);
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 300 }); p.connected = true;
  const antes = { hp: p.stats.hp, ki: p.stats.ki, velocidade: p.stats.mobility };
  for (const item of ['armadura-cell', 'capacete-cell', 'botas-cell']) {
    p.inventory[item] = 1;
    assert.equal(game.action('p', { type: 'equiparItem', item }).ok, true, item);
  }
  assert.equal(p.stats.hp - antes.hp, 1000);
  assert.equal(p.stats.ki - antes.ki, 1000);
  assert.equal(p.stats.mobility - antes.velocidade, 20);
});

test('cada peça do Cell fica acima da peça do mesmo encaixe da Floresta Seca', () => {
  for (const [cell, floresta] of [['armadura-cell', 'armadura-bardock'], ['botas-cell', 'botas-bardock'],
    ['calca-cell', 'calca-bardock'], ['capacete-cell', 'scouter-bardock']]) {
    assert.ok(NOVOS_ITENS[cell].kiPorSegundo > NOVOS_ITENS[floresta].kiPorSegundo, cell);
    assert.ok(NOVOS_ITENS[cell].defesa > NOVOS_ITENS[floresta].defesa, cell);
  }
});

test('Calça de Vegeta e Botas Saiyajins não caem mais na Floresta Seca; as outras fontes ficam', () => {
  for (const mob of ['nappa', 'raditz', 'bardock']) {
    const itens = dropsEspecificos(mob).map(d => d.item);
    assert.ok(!itens.includes('calca-vegeta') && !itens.includes('botas-saiyajin'), mob);
  }
  assert.ok(dropsEspecificos('reiVegeta').some(d => d.item === 'calca-vegeta'));
  assert.ok(dropsEspecificos('oozaruDourado').some(d => d.item === 'calca-vegeta'));
  assert.ok(dropsEspecificos('reiVegeta').some(d => d.item === 'botas-saiyajin'));
  assert.ok(dropsEspecificos('cellImperfeito').some(d => d.item === 'botas-saiyajin'));
  // As outras peças mantêm as chances.
  assert.equal(dropsEspecificos('bardock').find(d => d.item === 'armadura-bardock').chance, 0.00085);
});
