import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';
import { NOVOS_ITENS, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { ITENS_NEGOCIAVEIS } from '../public/shared/sistemas/itens-negociaveis.mjs';
import { idComTier, tierDoId, tierMaximo, TIER_MAXIMO, SLOTS_FORJA } from '../public/shared/sistemas/forja-config.mjs';
import { itemElegivelVendaNpc } from '../public/shared/sistemas/venda-npc.mjs';
import { produtoMarket, quantidadeAnunciavel } from '../public/shared/sistemas/mercado.mjs';
import { CONFIG } from '../public/shared/nucleo/config.mjs';

// Forja, etapa 1 (pedido do Pedro, 16/12/2026): cada tier é uma variante do item, com o tier no id.
const BASE = 'bandana-bardock';   // Bandana de Guerreiro: rara, cabeça, tier máximo 3

test('o tier fica no id do item', () => {
  assert.equal(idComTier(BASE, 0), BASE);
  assert.equal(idComTier(BASE, 2), BASE + '+2');
  assert.deepEqual(tierDoId(BASE + '+2'), { base: BASE, tier: 2 });
  assert.deepEqual(tierDoId(BASE), { base: BASE, tier: 0 });
  assert.deepEqual(tierDoId('luvas+10'), { base: 'luvas', tier: 10 });
});

test('só arma, peito, cabeça e botas têm tier, até o máximo da raridade', () => {
  assert.deepEqual(TIER_MAXIMO, { comum: 1, incomum: 2, raro: 3, epico: 5, lendario: 10 });
  const bases = Object.values(NOVOS_ITENS).filter(i => !i.tier);
  for (const item of bases) {
    const max = SLOTS_FORJA.includes(item.slot) ? TIER_MAXIMO[item.raridade] : 0;
    assert.equal(tierMaximo(item), max, item.id);
    for (let t = 1; t <= 10; t++) assert.equal(Object.hasOwn(NOVOS_ITENS, item.id + '+' + t), t <= max, item.id + '+' + t);
  }
  assert.equal(NOVOS_ITENS['calca-piccolo+1'], undefined, 'a calça fica de fora');
});

test('a variante herda a peça e só muda nome, tier, referência e venda ao NPC', () => {
  const base = NOVOS_ITENS[BASE], v = NOVOS_ITENS[BASE + '+2'];
  assert.equal(v.nome, 'Bandana de Guerreiro (Tier 2)');
  assert.equal(v.tier, 2); assert.equal(v.base, BASE);
  for (const k of ['slot', 'nivel', 'defesa', 'kiPorSegundo', 'ataque', 'peso', 'icone', 'raridade']) assert.equal(v[k], base[k], k);
  assert.equal(v.precoReferencia, base.precoReferencia * 4);
  assert.equal(v.precoNpc, null);
  assert.equal(itemElegivelVendaNpc(BASE + '+2'), false);
  assert.equal(CONFIG.itemWeights[BASE + '+2'], base.peso);
  assert.equal(ITENS_NEGOCIAVEIS[BASE + '+2'], v);
  assert.ok(produtoMarket(BASE + '+2'), 'pode ir ao market');
  assert.match(descricaoItem(v), /Tier 2 de 3/);
  assert.match(descricaoItem(base), /Forja até o tier 3/);
  assert.equal(NOVOS_ITENS[BASE + '+2'].origem.drops, undefined, 'a variante não cai de monstro');
});

test('a peça com tier fica na mochila, equipa, conta peso e sobrevive ao save', () => {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.connected = true;
  game.levar(p, lugar('media'));
  const id = BASE + '+2';
  p.inventory[id] = 2;
  assert.equal(quantidadeAnunciavel(p, id, 'mochila'), 2);
  assert.ok(game.equiparItem(p, id, {}).ok);
  assert.equal(p.equipamentos.cabeca, id);
  assert.equal(p.inventory[id], 1);
  const salvo = JSON.parse(JSON.stringify(game.exportPlayer(p)));
  const r = game.addPlayer('r', 'R', salvo);
  assert.equal(r.equipamentos.cabeca, id);
  assert.equal(r.inventory[id], 1);
  assert.equal(r.inventory[BASE] ?? 0, 0, 'não vira a peça comum');
});

test('Núcleo da Forja: épico, negociável, sem NPC, 3% em todos os chefes e pacote de 10 por 100 na Store', async () => {
  const { FORJA } = await import('../public/shared/sistemas/forja-config.mjs');
  const { TIPOS_CHEFE } = await import('../public/shared/sistemas/recompensas-mobs.mjs');
  const { dropsEspecificos } = await import('../public/shared/sistemas/catalogo-itens.mjs');
  const { PRODUTOS_STORE } = await import('../public/shared/sistemas/premium-config.mjs');
  const n = NOVOS_ITENS[FORJA.nucleo];
  assert.equal(n.nome, 'Núcleo da Forja');
  assert.equal(n.raridade, 'epico');
  assert.equal(n.precoNpc, null);
  assert.equal(itemElegivelVendaNpc(FORJA.nucleo), false);
  assert.ok(produtoMarket(FORJA.nucleo));
  // O Rei Piccolo BOSS da Jarra Selada (19/12/2026) dá 25%: a jarra custa fragmentos e zeni.
  for (const chefe of TIPOS_CHEFE) assert.equal(dropsEspecificos(chefe).find(d => d.item === FORJA.nucleo)?.chance, ['reiPiccolo', 'superC17'].includes(chefe) ? 0.25 : 0.03, chefe);   // Super C17: 25% desde 20/12/2026
  assert.equal(dropsEspecificos('guerreiro').find(d => d.item === FORJA.nucleo), undefined, 'mob comum não dropa');
  const pacote = PRODUTOS_STORE.find(p => p.pacote?.item === FORJA.nucleo);
  assert.equal(pacote.preco, 100);
  assert.equal(pacote.pacote.quantidade, 10);
});

test('o Núcleo cai de verdade ao matar um chefe', () => {
  const game = new Game({ populate: false, random: () => 0 });
  const p = game.addPlayer('p', 'P', { level: 300 }); p.connected = true;
  game.levar(p, lugar('media')); const c = lugar('media').chegada; p.x = c.x + 900; p.y = c.y; p.seguroAte = 0;
  const m = game.addMob('subboss', p.x + 30, p.y, 'media'); m.attackReady = Infinity;
  game.hit(p, m, 1e9);
  assert.ok((p.inventory['nucleo-forja'] ?? 0) > 0);
});
