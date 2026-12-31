import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { fatorTreinamento } from '../public/shared/tecnicas/treinamento-config.mjs';
import { curaPorNivel } from '../public/shared/tecnicas/cura.mjs';
import { detalhesItem } from '../public/render/hud/detalhes-habilidades.mjs';

// Set do Goku (pedido de 28/12/2026): mais forte que o do Cell. A vida fica com o Cell; o Goku ganha dano das técnicas de Ki
// (armadura), dano contra chefes (calça) e Cura de Vida mais forte (botas).
const SET = { peito: 'gi-goku', calca: 'calca-goku', botas: 'botas-goku' };
const CURA_BOTAS = NOVOS_ITENS['botas-goku'].curaVida;
const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' × ' + b);

test('peças do set do Goku: atributos, nível e raridade', () => {
  const ficha = id => { const i = NOVOS_ITENS[id]; return [i.nivel, i.raridade, i.defesa, i.kiPorSegundo, i.danoKi, i.danoChefes, i.curaVida, i.vidaMaxima]; };
  assert.deepEqual(ficha('gi-goku'), [470, 'epico', 42, 5.2, .05, 0, 0, 0]);
  assert.deepEqual(ficha('calca-goku'), [235, 'lendario', 23, 4.55, 0, .06, 0, 0]);
  assert.deepEqual(ficha('botas-goku'), [470, 'epico', 22, 4.2, 0, 0, .1, 0]);
  assert.equal(NOVOS_ITENS['botas-goku'].precoNpc, null, 'fora do Vender Tudo');
  for (const [goku, cell] of [['gi-goku', 'armadura-cell'], ['calca-goku', 'calca-cell'], ['botas-goku', 'botas-cell']])
    assert.ok(NOVOS_ITENS[goku].defesa > NOVOS_ITENS[cell].defesa && NOVOS_ITENS[goku].kiPorSegundo > NOVOS_ITENS[cell].kiPorSegundo, goku);
});

test('os atributos novos aparecem na descrição e na ficha do item', () => {
  for (const [id, texto] of [['gi-goku', 'Dano das técnicas de Ki +5%'], ['calca-goku', 'Dano contra chefes +6%'], ['botas-goku', 'Cura de Vida +10%']]) {
    assert.ok(descricaoItem(NOVOS_ITENS[id]).includes(texto), id);
    const linhas = detalhesItem(id, { level: 480, inventory: {} }).linhas.map(l => l.join(' '));
    assert.ok(linhas.some(l => /técnicas de Ki|contra chefes|Cura de Vida/.test(l)), id);
  }
});

function jogador(equipar = true) {
  const g = new Game({ populate: false, random: () => .5, randomCombat: () => .5 });
  const p = g.addPlayer('p', 'P', { level: 480, inventory: Object.fromEntries(Object.values(SET).map(i => [i, 1])) });
  p.connected = true; p.seguroAte = 0; p.x = 1200; p.y = 1200;
  if (equipar) for (const [slot, item] of Object.entries(SET)) assert.ok(g.action(p.id, { type: 'equiparItem', item, slot }).ok, item);
  return { g, p };
}

test('os bônus entram ao equipar, saem ao tirar e exigem o nível da peça', () => {
  const { g, p } = jogador();
  assert.deepEqual([p.stats.danoKi, p.stats.danoChefes, p.stats.curaVida], [.05, .06, .1]);
  assert.equal(p.stats.hp, statsFor(480, p.vocacao).hp, 'o set não dá vida');
  for (const [slot, item] of Object.entries(SET)) assert.ok(g.action(p.id, { type: 'desequiparItem', item, slot }).ok, item);
  assert.deepEqual([p.stats.danoKi, p.stats.danoChefes, p.stats.curaVida], [undefined, undefined, undefined]);
  const baixo = statsFor(469, 'goku', SET);
  assert.deepEqual([baixo.danoKi, baixo.danoChefes, baixo.curaVida], [undefined, .06, undefined]);
});

test('Cura de Vida cura 10% a mais com as botas, soma com o treino e não muda outras curas', () => {
  const curar = p => { p.p.hp = 1000; p.p.ki = p.p.stats.ki; p.p.healReady = 0; assert.ok(p.g.curarVida(p.p).ok); return p.p.hp - 1000; };
  const sem = curar(jogador(false)), com = curar(jogador());
  perto(com / sem, 1 + CURA_BOTAS);
  perto(sem, jogador(false).p.stats.hp * curaPorNivel(480).percentual);
  const p = { stats: { curaVida: .1 }, treinamento: { ranks: { 'skill:heal:cura': 5, 'skill:regeneracaoNamekuseijin:cura': 5 } } };
  perto(fatorTreinamento(p, 'heal', 'cura'), 1.2);
  perto(fatorTreinamento(p, 'regeneracaoNamekuseijin', 'cura'), 1.1);
  perto(fatorTreinamento(p, 'heal', 'recarga'), 1);
  perto(fatorTreinamento(p, 'heal', 'ki'), 1);
});

test('dano: técnicas +5%, chefes +6%, soco sem bônus de Ki; no duelo só o de Ki', () => {
  const golpe = (equipar, tipo, opcoes) => {
    const { g, p } = jogador(equipar);
    const m = g.addMob(tipo, p.x + 30, p.y, p.area); m.hp = m.maxHp = 1e9; m.area = p.area; m.planet = p.planet;
    assert.ok(g.hit(p, m, 1e6, opcoes)); return 1e9 - m.hp;
  };
  const razao = (tipo, opcoes) => Number((golpe(true, tipo, opcoes) / golpe(false, tipo, opcoes)).toFixed(4));
  assert.equal(razao('passaro'), 1.05);
  assert.equal(razao('passaro', { soco: true }), 1);
  assert.equal(razao('subboss'), 1.113);
  assert.equal(razao('subboss', { soco: true }), 1.06);
  const pvp = equipar => {
    const { g, p } = jogador(equipar), alvo = g.addPlayer('q', 'Q', { level: 480 });
    alvo.connected = true; alvo.seguroAte = 0; alvo.x = p.x + 30; alvo.y = p.y; alvo.area = p.area; alvo.planet = p.planet; alvo.dashUntil = 0; alvo.stats = { ...alvo.stats, hp: 1e9 }; alvo.hp = 1e9; g.canPvp = () => true; g.protegido = () => false;
    const antes = alvo.hp; assert.ok(g.hit(p, alvo, 1e6)); return antes - alvo.hp;
  };
  // Decidido em 30/12/2026: o dano de Ki vale contra jogador (duelo); o de chefes, não.
  assert.equal(Number((pvp(true) / pvp(false)).toFixed(4)), 1.05);
});
