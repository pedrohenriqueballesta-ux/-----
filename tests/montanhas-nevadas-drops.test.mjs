import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NOVOS_ITENS as N, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';

// Montanhas Nevadas (pedido de 28/12/2026): Botas do Futuro no lugar das Botas do Montanhista.
test('Botas do Futuro: atributos, nível e drop exato só do Androide 16', () => {
  const b = N['botas-futuro'];
  assert.deepEqual([b.nome, b.slot, b.nivel, b.raridade, b.defesa, b.kiPorSegundo, b.precoNpc], ['Botas do Futuro', 'botas', 690, 'epico', 26, 4.8, null]);
  assert.deepEqual(b.origem, { drops: { androide16: .0001 } });
  assert.equal(dropsEspecificos('androide16').find(d => d.item === 'botas-futuro').chance, .0001);
  for (const mob of ['androide17', 'androide18', 'superC17']) assert.ok(!dropsEspecificos(mob).some(d => d.item === 'botas-futuro'), mob);
});

test('ficam acima das Botas de Goku e abaixo das da Força Freeza', () => {
  for (const a of ['defesa', 'kiPorSegundo']) assert.ok(N['botas-goku'][a] < N['botas-futuro'][a] && N['botas-futuro'][a] < N['botas-freeza'][a], a);
});

test('Calça de Trunks: só da Androide 18, entre a Calça Roxa e a de Goku', () => {
  const c = N['calca-trunks'];
  assert.deepEqual([c.slot, c.nivel, c.raridade, c.defesa, c.kiPorSegundo, c.danoChefes, c.precoNpc], ['calca', 690, 'epico', 19, 3.5, .02, null]);
  assert.deepEqual(c.origem, { drops: { androide18: .0001 } });
  assert.equal(dropsEspecificos('androide18').find(d => d.item === 'calca-trunks').chance, .0001);
  for (const a of ['defesa', 'kiPorSegundo']) assert.ok(N['calca-roxa'][a] < c[a] && c[a] < N['calca-goku'][a], a);
  assert.ok(Math.abs(statsFor(690, 'goku', { botas: 'botas-futuro', calca: 'calca-trunks' }).danoChefes - .05) < 1e-12);
});

test('Jaqueta de Trunks: só do Androide 17 da neve, entre a Armadura de Cell e a do Goku; set com +8% contra chefes', () => {
  const j = N['jaqueta-trunks'];
  assert.deepEqual([j.slot, j.nivel, j.raridade, j.defesa, j.kiPorSegundo, j.danoChefes, j.precoNpc], ['peito', 690, 'epico', 32, 4.6, .03, null]);
  assert.deepEqual(j.origem, { drops: { androide17: .00005 } });
  assert.ok(!dropsEspecificos('androide17Pos').some(d => d.item === 'jaqueta-trunks'), 'não cai na Ilha da Arena');
  for (const a of ['defesa', 'kiPorSegundo']) assert.ok(N['armadura-cell'][a] < j[a] && j[a] < N['gi-goku'][a], a);
  const set = { peito: 'jaqueta-trunks', calca: 'calca-trunks', botas: 'botas-futuro' };
  assert.ok(Math.abs(statsFor(690, 'goku', set).danoChefes - .08) < 1e-12);
  assert.deepEqual([N['armadura-c17'].nivel, N['armadura-c17'].defesa, N['armadura-c17'].kiPorSegundo], [155, 19, 3.2]);
});

test('+3% de dano contra chefes, somando com a Calça de Goku', () => {
  assert.equal(N['botas-futuro'].danoChefes, .03);
  assert.ok(Math.abs(statsFor(690, 'goku', { botas: 'botas-futuro', calca: 'calca-goku' }).danoChefes - .09) < 1e-12);
  assert.equal(statsFor(689, 'goku', { botas: 'botas-futuro' }).danoChefes, undefined);
});

test('valem só a partir do nível 690', () => {
  const ganho = nivel => statsFor(nivel, 'goku', { botas: 'botas-futuro' }).defense - statsFor(nivel, 'goku').defense;
  assert.equal(ganho(689), 0); assert.ok(Math.abs(ganho(690) - 26) < 1e-9);
});

test('têm arte própria; as do Montanhista repetem a das Botas Brancas e não caem', () => {
  assert.equal(N['botas-futuro'].icone, '/assets/inventario/novos/botas-futuro.png');
  assert.ok(!readFileSync('public' + N['botas-futuro'].icone).equals(readFileSync('public' + N['botas-brancas'].icone)));
  assert.equal(N['botas-montanhista'].icone, N['botas-brancas'].icone);
  assert.equal(N['botas-montanhista'].origem.drops, undefined);
});
