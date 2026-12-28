import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';
import { velocidadeMovimento } from '../public/shared/sistemas/montarias.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';

// Rebalanceamento do set da Força Freeza (15/12/2026 e 28/12/2026): atributos pela dificuldade de obter, com atributos extras.
const SET = {
  'armadura-freeza': { slot: 'peito', defesa: 52, kiPorSegundo: 9, hpPorSegundo: 7, velocidade: 0, reducaoRecarga: 0, defesaPercentual: .04 },
  'saia-freeza': { slot: 'calca', defesa: 36, kiPorSegundo: 8.4, hpPorSegundo: 0, velocidade: 10, reducaoRecarga: .005, defesaPercentual: .02 },
  'botas-freeza': { slot: 'botas', defesa: 41, kiPorSegundo: 8.6, hpPorSegundo: 5.2, velocidade: 15, reducaoRecarga: 0, defesaPercentual: .02 },
  'capacete-freeza': { slot: 'cabeca', defesa: 24, kiPorSegundo: 7.5, hpPorSegundo: 0, velocidade: 0, reducaoRecarga: .005, defesaPercentual: .02 }
};

test('peças da Força Freeza têm os atributos do rebalanceamento', () => {
  for (const [id, esperado] of Object.entries(SET)) {
    const i = NOVOS_ITENS[id];
    assert.equal(i.nivel, 570, id);
    assert.deepEqual([i.raridade, i.precoNpc], ['epico', null], id);   // não vende ao NPC nem entra no "Vender Tudo"
    assert.equal(i.ataque, { 'armadura-freeza': 60, 'saia-freeza': 35, 'botas-freeza': 25 }[id] ?? 0, id);
    assert.deepEqual({ slot: i.slot, defesa: i.defesa, kiPorSegundo: i.kiPorSegundo, hpPorSegundo: i.hpPorSegundo, velocidade: i.velocidade,
      reducaoRecarga: i.reducaoRecarga, defesaPercentual: i.defesaPercentual }, esperado, id);
  }
});

test('cada peça Freeza supera as peças obtíveis do mesmo encaixe em defesa e Ki/s', () => {
  for (const [id, { slot }] of Object.entries(SET)) {
    const freeza = NOVOS_ITENS[id];
    const rivais = Object.values(NOVOS_ITENS).filter(i => i.slot === slot && i.id !== id && i.origem.drops);
    assert.ok(rivais.length > 0, slot);
    for (const r of rivais) assert.ok(freeza.defesa >= r.defesa && freeza.kiPorSegundo > r.kiPorSegundo, id + ' × ' + r.id);
  }
});

test('o set completo soma defesa, Ki/s, Vida/s, velocidade a pé e recarga sem acumular', () => {
  const g = new Game({ populate: false });
  const p = g.addPlayer('fz', 'Teste', { level: 580, inventory: Object.fromEntries(Object.keys(SET).map(id => [id, 1])) });
  p.connected = true;
  const base = statsFor(580, p.vocacao), pe = velocidadeMovimento(p, 0);
  const antes = { ...p.stats };
  for (const [id, { slot }] of Object.entries(SET)) assert.ok(g.action(p.id, { type: 'equiparItem', item: id, slot }).ok, id);
  // Defesa = defesa do personagem × (1 + 4% da armadura + 2% de cada uma das outras três) + defesa fixa de todas as peças equipadas.
  assert.ok(p.stats.defense > antes.defense);
  const fixa = Object.values(p.equipamentos).reduce((t, i) => t + (NOVOS_ITENS[i]?.defesa ?? 0), 0);
  assert.ok(Math.abs(p.stats.defense - (base.defense * 1.1 + fixa)) < 1e-9);
  assert.ok(Math.abs(p.stats.defesaPercentual - .1) < 1e-12);
  assert.ok(Math.abs(p.stats.hpEquipamento - 12.2) < 1e-9);
  assert.ok(Math.abs(p.stats.reducaoRecarga - .01) < 1e-12);
  assert.equal(velocidadeMovimento(p, 0), pe + 25);
  assert.ok(Math.abs(g.recarga(p, 10, 'galick') - 9.9) < 1e-9);
  // Tirar as botas tira só os +15 de velocidade e os +5,2 Vida/s (e os 2% de defesa).
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'botas-freeza', slot: 'botas' }).ok);
  assert.equal(velocidadeMovimento(p, 0), pe + 10);
  assert.ok(Math.abs(p.stats.hpEquipamento - 7) < 1e-9);
  // Sem armadura e capacete sobram os 2% da Proteção de Cintura.
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'armadura-freeza', slot: 'peito' }).ok);
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'capacete-freeza', slot: 'cabeca' }).ok);
  assert.ok(Math.abs(p.stats.defesaPercentual - .02) < 1e-12);
  // Reconectar mantém tudo uma vez só.
  assert.ok(g.action(p.id, { type: 'equiparItem', item: 'armadura-freeza', slot: 'peito' }).ok);
  const salvo = g.addPlayer('fz2', 'Teste', g.exportPlayer(p));
  assert.equal(salvo.stats.mobility, statsFor(580, salvo.vocacao).mobility + 10);
  assert.equal(salvo.stats.hpEquipamento, 7);
  assert.ok(Math.abs(salvo.stats.defesaPercentual - .06) < 1e-12);
});

test('a % de defesa vale só sobre a defesa do personagem, soma com o treino de Defesa e exige o nível da peça', () => {
  const base = statsFor(580, 'goku').defense;
  // Só a armadura: defesa do personagem ×1,04 + 52 fixos (os 4% não incidem sobre os 52).
  assert.ok(Math.abs(statsFor(580, 'goku', { peito: 'armadura-freeza' }).defense - (base * 1.04 + 52)) < 1e-9);
  // Com 1 rank de Defesa no treino (+2%): os dois somam, ×1,06, como três pontos de bestiário.
  const treino = { ranks: { 'atributo:defesa': 1 } };
  assert.ok(Math.abs(statsFor(580, 'goku', { peito: 'armadura-freeza' }, 0, treino).defense - (base * 1.06 + 52)) < 1e-9);
  // Abaixo do nível da peça nada vale.
  const baixo = statsFor(569, 'goku', { peito: 'armadura-freeza', cabeca: 'capacete-freeza' });
  assert.equal(baixo.defense, statsFor(569, 'goku').defense);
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
  // A defesa usada no combate é a do personagem ×1,06 + a fixa das peças.
  assert.ok(Math.abs(p.stats.defense - (vocacao * 1.06 + fixa)) < 1e-9);
  const danoCom = golpe();
  assert.ok(danoCom < danoSem, danoCom + ' < ' + danoSem);
  assert.ok(Math.abs(danoCom - previsto(p.stats.defense)) <= 1);
  // Só a parte percentual (6% da defesa do personagem) já tira dano: sem ela o golpe seria maior.
  const semPercentual = previsto(p.stats.defense - vocacao * .06);
  assert.ok(semPercentual > danoCom, semPercentual + ' > ' + danoCom);
});

test('armadura e botas Freeza regeneram de verdade 12,2 de HP por segundo', () => {
  const g = new Game({ populate: false });
  const p = g.addPlayer('regen', 'Teste', { level: 580, inventory: { 'armadura-freeza': 1, 'botas-freeza': 1 } });
  p.connected = true;
  for (const [item, slot] of [['armadura-freeza', 'peito'], ['botas-freeza', 'botas']])
    assert.ok(g.action(p.id, { type: 'equiparItem', item, slot }).ok, item);
  p.hp = p.stats.hp - 100; const antes = p.hp;
  for (let i = 0; i < 10; i++) g.tick(.1);
  assert.ok(Math.abs(p.hp - antes - 12.2) < 1e-6, 'regenerou ' + (p.hp - antes));
});

test('janela de detalhes mostra os atributos extras de cada peça Freeza', async () => {
  const { detalhesItem } = await import('../public/render/hud/detalhes-habilidades.mjs');
  const linhas = id => Object.fromEntries(detalhesItem(id, { level: 580, inventory: { [id]: 1 } }).linhas);
  const armadura = linhas('armadura-freeza'), cintura = linhas('saia-freeza'), botas = linhas('botas-freeza'), capacete = linhas('capacete-freeza');
  assert.equal(armadura['Defesa'], '+52');
  assert.equal(armadura['Regeneração de vida'], '+7 HP/s');
  assert.equal(armadura['Defesa do personagem'], '+4% (como o treino de Defesa)');
  assert.equal(cintura['Velocidade de movimento'], '+10 a pé');
  assert.equal(cintura['Recarga das técnicas'], '−0,5% em todas as técnicas');
  assert.equal(botas['Regeneração de vida'], '+5,2 HP/s');
  for (const peca of [cintura, botas]) assert.equal(peca['Defesa do personagem'], '+2% (como o treino de Defesa)');
  assert.equal(botas['Velocidade de movimento'], '+15 a pé');
  assert.equal(capacete['Recarga das técnicas'], '−0,5% em todas as técnicas');
  assert.equal(capacete['Defesa do personagem'], '+2% (como o treino de Defesa)');
});
