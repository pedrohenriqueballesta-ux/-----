import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';
import { velocidadeMovimento } from '../public/shared/sistemas/montarias.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';

// Rebalanceamento do set da Força Freeza (15/12/2026): atributos pela dificuldade de obter, com atributos extras.
const SET = {
  'armadura-freeza': { slot: 'peito', defesa: 52, kiPorSegundo: 7.5, hpPorSegundo: 5, velocidade: 0, reducaoRecarga: 0, defesaPercentual: .02 },
  'saia-freeza': { slot: 'calca', defesa: 36, kiPorSegundo: 6.6, hpPorSegundo: 0, velocidade: 10, reducaoRecarga: .005, defesaPercentual: 0 },
  'botas-freeza': { slot: 'botas', defesa: 41, kiPorSegundo: 7.2, hpPorSegundo: 3, velocidade: 15, reducaoRecarga: 0, defesaPercentual: 0 },
  'capacete-freeza': { slot: 'cabeca', defesa: 24, kiPorSegundo: 6, hpPorSegundo: 0, velocidade: 0, reducaoRecarga: .005, defesaPercentual: .02 }
};

test('peças da Força Freeza têm os atributos do rebalanceamento', () => {
  for (const [id, esperado] of Object.entries(SET)) {
    const i = NOVOS_ITENS[id];
    assert.deepEqual({ slot: i.slot, defesa: i.defesa, kiPorSegundo: i.kiPorSegundo, hpPorSegundo: i.hpPorSegundo, velocidade: i.velocidade,
      reducaoRecarga: i.reducaoRecarga, defesaPercentual: i.defesaPercentual }, esperado, id);
  }
});

test('cada peça Freeza supera as peças obtíveis do mesmo encaixe até o nível 210 (Cell incluso) em defesa e Ki/s', () => {
  for (const [id, { slot }] of Object.entries(SET)) {
    const freeza = NOVOS_ITENS[id];
    const rivais = Object.values(NOVOS_ITENS).filter(i => i.slot === slot && i.id !== id && i.nivel <= 210 && i.origem.drops);
    assert.ok(rivais.length > 0, slot);
    for (const r of rivais) assert.ok(freeza.defesa >= r.defesa && freeza.kiPorSegundo > r.kiPorSegundo, id + ' × ' + r.id);
  }
});

test('o set completo soma defesa, Ki/s, Vida/s, velocidade a pé e recarga sem acumular', () => {
  const g = new Game({ populate: false });
  const p = g.addPlayer('fz', 'Teste', { level: 150, inventory: Object.fromEntries(Object.keys(SET).map(id => [id, 1])) });
  p.connected = true;
  const base = statsFor(150, p.vocacao), pe = velocidadeMovimento(p, 0);
  const antes = { ...p.stats };
  for (const [id, { slot }] of Object.entries(SET)) assert.ok(g.action(p.id, { type: 'equiparItem', item: id, slot }).ok, id);
  // Defesa = defesa do personagem × (1 + 2% da armadura + 2% do capacete) + defesa fixa de todas as peças equipadas.
  assert.ok(p.stats.defense > antes.defense);
  const fixa = Object.values(p.equipamentos).reduce((t, i) => t + (NOVOS_ITENS[i]?.defesa ?? 0), 0);
  assert.ok(Math.abs(p.stats.defense - (base.defense * 1.04 + fixa)) < 1e-9);
  assert.ok(Math.abs(p.stats.defesaPercentual - .04) < 1e-12);
  assert.equal(p.stats.hpEquipamento, 8);
  assert.ok(Math.abs(p.stats.reducaoRecarga - .01) < 1e-12);
  assert.equal(velocidadeMovimento(p, 0), pe + 25);
  assert.ok(Math.abs(g.recarga(p, 10, 'galick') - 9.9) < 1e-9);
  // Tirar as botas tira só os +15 de velocidade e os +3 Vida/s.
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'botas-freeza', slot: 'botas' }).ok);
  assert.equal(velocidadeMovimento(p, 0), pe + 10);
  assert.equal(p.stats.hpEquipamento, 5);
  // Tirar armadura e capacete tira a % de defesa.
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'armadura-freeza', slot: 'peito' }).ok);
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'capacete-freeza', slot: 'cabeca' }).ok);
  assert.equal(p.stats.defesaPercentual, undefined);
  // Reconectar mantém tudo uma vez só.
  assert.ok(g.action(p.id, { type: 'equiparItem', item: 'armadura-freeza', slot: 'peito' }).ok);
  const salvo = g.addPlayer('fz2', 'Teste', g.exportPlayer(p));
  assert.equal(salvo.stats.mobility, statsFor(150, salvo.vocacao).mobility + 10);
  assert.equal(salvo.stats.hpEquipamento, 5);
  assert.ok(Math.abs(salvo.stats.defesaPercentual - .02) < 1e-12);
});

test('a % de defesa vale só sobre a defesa do personagem, soma com o treino de Defesa e exige o nível da peça', () => {
  const base = statsFor(150, 'goku').defense;
  // Só a armadura: defesa do personagem ×1,02 + 52 fixos (os 2% não incidem sobre os 52).
  assert.ok(Math.abs(statsFor(150, 'goku', { peito: 'armadura-freeza' }).defense - (base * 1.02 + 52)) < 1e-9);
  // Com 1 rank de Defesa no treino (+2%): os dois somam, ×1,04, como dois pontos de bestiário.
  const treino = { ranks: { 'atributo:defesa': 1 } };
  assert.ok(Math.abs(statsFor(150, 'goku', { peito: 'armadura-freeza' }, 0, treino).defense - (base * 1.04 + 52)) < 1e-9);
  // Abaixo do nível da peça nada vale.
  const baixo = statsFor(100, 'goku', { peito: 'armadura-freeza', cabeca: 'capacete-freeza' });
  assert.equal(baixo.defense, statsFor(100, 'goku').defense);
  assert.equal(baixo.defesaPercentual, undefined);
});

test('em combate real o mob causa menos dano com as peças Freeza, e a % de defesa também reduz o dano', () => {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('dano', 'Teste', { level: 690, inventory: { 'armadura-freeza': 1, 'capacete-freeza': 1 } });
  p.connected = true;
  g.levar(p, lugar('inicial')); p.x += 180; p.seguroAte = 0;
  const m = g.addMob('melee', p.x + 100, p.y, p.area), BRUTO = 100000;
  const golpe = () => { p.hp = p.stats.hp; const antes = p.hp; assert.ok(g.hit(m, p, BRUTO)); return antes - p.hp; };
  // Sem as peças Freeza: mede o dano e deduz o fator da hunt (constante entre os golpes).
  const defesaSem = p.stats.defense, danoSem = golpe();
  const fator = danoSem * (100 + defesaSem * 3) / (100 * BRUTO);
  const previsto = defesa => Math.max(1, Math.round(BRUTO * fator * 100 / (100 + defesa * 3)));
  for (const [item, slot] of [['armadura-freeza', 'peito'], ['capacete-freeza', 'cabeca']])
    assert.ok(g.action(p.id, { type: 'equiparItem', item, slot }).ok, item);
  const fixa = Object.values(p.equipamentos).reduce((t, i) => t + (NOVOS_ITENS[i]?.defesa ?? 0), 0);
  const vocacao = statsFor(690, p.vocacao).defense;
  // A defesa usada no combate é a do personagem ×1,04 + a fixa das peças.
  assert.ok(Math.abs(p.stats.defense - (vocacao * 1.04 + fixa)) < 1e-9);
  const danoCom = golpe();
  assert.ok(danoCom < danoSem, danoCom + ' < ' + danoSem);
  assert.ok(Math.abs(danoCom - previsto(p.stats.defense)) <= 1);
  // Só a parte percentual (4% da defesa do personagem) já tira dano: sem ela o golpe seria maior.
  const semPercentual = previsto(p.stats.defense - vocacao * .04);
  assert.ok(semPercentual > danoCom, semPercentual + ' > ' + danoCom);
});

test('armadura e botas Freeza regeneram de verdade 8 de HP por segundo', () => {
  const g = new Game({ populate: false });
  const p = g.addPlayer('regen', 'Teste', { level: 150, inventory: { 'armadura-freeza': 1, 'botas-freeza': 1 } });
  p.connected = true;
  for (const [item, slot] of [['armadura-freeza', 'peito'], ['botas-freeza', 'botas']])
    assert.ok(g.action(p.id, { type: 'equiparItem', item, slot }).ok, item);
  p.hp = p.stats.hp - 100; const antes = p.hp;
  for (let i = 0; i < 10; i++) g.tick(.1);
  assert.ok(Math.abs(p.hp - antes - 8) < 1e-6, 'regenerou ' + (p.hp - antes));
});

test('janela de detalhes mostra os atributos extras de cada peça Freeza', async () => {
  const { detalhesItem } = await import('../public/render/hud/detalhes-habilidades.mjs');
  const linhas = id => Object.fromEntries(detalhesItem(id, { level: 150, inventory: { [id]: 1 } }).linhas);
  const armadura = linhas('armadura-freeza'), cintura = linhas('saia-freeza'), botas = linhas('botas-freeza'), capacete = linhas('capacete-freeza');
  assert.equal(armadura['Defesa'], '+52');
  assert.equal(armadura['Regeneração de vida'], '+5 HP/s');
  assert.equal(armadura['Defesa do personagem'], '+2% (como o treino de Defesa)');
  assert.equal(cintura['Velocidade de movimento'], '+10 a pé');
  assert.equal(cintura['Recarga das técnicas'], '−0,5% em todas as técnicas');
  assert.equal(botas['Regeneração de vida'], '+3 HP/s');
  assert.equal(botas['Velocidade de movimento'], '+15 a pé');
  assert.equal(capacete['Recarga das técnicas'], '−0,5% em todas as técnicas');
  assert.equal(capacete['Defesa do personagem'], '+2% (como o treino de Defesa)');
});
