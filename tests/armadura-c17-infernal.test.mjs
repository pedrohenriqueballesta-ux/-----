import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { NOVOS_ITENS, dropsEspecificos, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { itemElegivelVendaNpc } from '../public/shared/sistemas/venda-npc.mjs';
import { taxasRegeneracao } from '../public/shared/sistemas/regeneracao.mjs';
import { velocidadeMovimento, VELOCIDADES_MONTARIA } from '../public/shared/sistemas/montarias.mjs';

const ID = 'armadura-c17-infernal';

function jogador(level = 700) {
  const g = new Game({ populate: false }), p = g.addPlayer('inf', 'Teste', { level, inventory: { [ID]: 1 } });
  p.connected = true;
  return { g, p, equipar: () => g.action(p.id, { type: 'equiparItem', item: ID, slot: 'peito' }),
    tirar: () => g.action(p.id, { type: 'desequiparItem', item: ID, slot: 'peito' }) };
}

test('Armadura do C17 Infernal: lendária, peito, 5% exatos no C17 Infernal e sem venda ao NPC', () => {
  const item = NOVOS_ITENS[ID];
  assert.deepEqual({ nome: item.nome, raridade: item.raridade, slot: item.slot, nivel: item.nivel, peso: item.peso, defesa: item.defesa,
    ataque: item.ataque, kiPorSegundo: item.kiPorSegundo, hpPorSegundo: item.hpPorSegundo, velocidade: item.velocidade, reducaoRecarga: item.reducaoRecarga, precoNpc: item.precoNpc },
  { nome: 'Armadura do C17 Infernal', raridade: 'lendario', slot: 'peito', nivel: 690, peso: 5, defesa: 50,
    ataque: 0, kiPorSegundo: 7, hpPorSegundo: 4, velocidade: 30, reducaoRecarga: 0, precoNpc: null });
  assert.equal(dropsEspecificos('c17Infernal').find(d => d.item === ID).chance, .05);
  assert.equal(itemElegivelVendaNpc(ID), false);
  assert.equal(descricaoItem(item), 'Lendário · Peso 5 kg · Nível 690 · Defesa +50 · Ki/s +7 · Vida/s +4 · Velocidade a pé +30 · Forja até o tier 10');
  // Mais forte que qualquer peito obtível, exceto a Armadura da Força Freeza (52): de propósito, o Freeza é o peito
  // "casca grossa" e a do C17 Infernal é utilidade (velocidade), decisão de 15/12/2026.
  const peitos = Object.values(NOVOS_ITENS).filter(i => i.slot === 'peito' && i.origem.drops && i.id !== ID && i.id !== 'armadura-freeza');
  assert.ok(peitos.every(i => i.defesa < item.defesa));
});

test('equipar a armadura dá defesa, Ki/s, Vida/s e +30 de velocidade a pé, sem acumular', () => {
  assert.equal(jogador(689).equipar().ok, false);
  const { g, p, equipar, tirar } = jogador(700);
  const base = statsFor(700, p.vocacao), pe = velocidadeMovimento(p);
  assert.ok(equipar().ok);
  assert.ok(Math.abs(p.stats.defense - (base.defense + 50)) < 1e-9);
  assert.equal(p.stats.hpEquipamento, 4);
  assert.ok(Math.abs((p.stats.kiEquipamento ?? 0) - (base.kiEquipamento ?? 0) - 7) < 1e-9);
  assert.equal(p.stats.mobility, base.mobility + 30);
  assert.equal(velocidadeMovimento(p), pe + 30);
  // Tirar volta tudo; pôr de novo não soma duas vezes; subir de nível e morrer recalculam do zero.
  assert.ok(tirar().ok); assert.equal(p.stats.mobility, base.mobility); assert.equal(p.stats.hpEquipamento ?? 0, 0);
  assert.ok(equipar().ok); assert.equal(p.stats.mobility, base.mobility + 30);
  g.awardXp(p, 1e12);
  assert.equal(p.stats.mobility, statsFor(p.level, p.vocacao).mobility + 30);
  // Reconectar (save) mantém o bônus uma vez só.
  const salvo = g.addPlayer('inf2', 'Teste', g.exportPlayer(p));
  assert.equal(salvo.stats.mobility, statsFor(salvo.level, salvo.vocacao).mobility + 30);
});

test('a velocidade da armadura vale só a pé: montaria continua com a velocidade fixa', () => {
  const { p, equipar } = jogador(700);
  assert.ok(equipar().ok);
  p.montaria = 'nimbus'; assert.equal(velocidadeMovimento(p, 0), VELOCIDADES_MONTARIA.free);
  p.montaria = 'nimbus-vip'; p.vipAte = 10; assert.equal(velocidadeMovimento(p, 0), VELOCIDADES_MONTARIA.vip);
  p.montaria = null; assert.equal(velocidadeMovimento(p, 0), p.stats.mobility);
});

test('Vida/s da armadura regenera 4 de HP por segundo', () => {
  const { g, p, equipar } = jogador(700);
  assert.ok(equipar().ok);
  assert.equal(taxasRegeneracao(p, g.time, g.agora()).hpEquipamento, 4);
  p.hp = p.stats.hp - 100; const antes = p.hp;
  for (let i = 0; i < 10; i++) g.tick(.1);
  assert.ok(Math.abs(p.hp - antes - 4) < 1e-6, 'regenerou ' + (p.hp - antes));
});

test('janela de detalhes mostra a velocidade de movimento da armadura', async () => {
  const { detalhesItem } = await import('../public/render/hud/detalhes-habilidades.mjs');
  const linhas = Object.fromEntries(detalhesItem(ID, { level: 700, inventory: { [ID]: 1 } }).linhas);
  assert.equal(linhas['Defesa'], '+50');
  assert.equal(linhas['Regeneração de Ki'], '+7 Ki/s');
  assert.equal(linhas['Regeneração de vida'], '+4 HP/s');
  assert.equal(linhas['Velocidade de movimento'], '+30 a pé');
  assert.ok(!('Recarga das técnicas' in linhas));
});

test('C17 Infernal da task deixa cair a armadura quando o sorteio sai abaixo de 5%', () => {
  for (const [sorteio, cai] of [[.049, 1], [.051, 0]]) {
    const g = new Game({ populate: false, random: () => sorteio }), p = g.addPlayer('k', 'Teste', { level: 700 });
    p.connected = true; g.levar(p, lugar('terra-neve')); p.stats.capacity = 1e6;
    Object.assign(p.sagaAndroides, { aceita: true, contagens: { androide18: 5000, androide17: 0, androide16: 0 } });
    g.proximaSincroniaSaga = 0; g.sincronizarChefesPessoais();
    const m = [...g.mobs.values()].find(m => m.type === 'c17Infernal');
    p.x = m.x; p.y = m.y; p.seguroAte = 0;
    assert.ok(g.hit(p, m, 1e12));
    assert.equal(p.inventory[ID] ?? 0, cai, 'sorteio ' + sorteio);
  }
});

test('com a armadura o personagem anda de verdade 30 unidades/s mais rápido a pé, e igual na Nimbus', () => {
  const g = new Game({ populate: false, now: 1000 });
  const comum = g.addPlayer('a', 'A', { level: 700, inventory: {} });
  const armado = g.addPlayer('b', 'B', { level: 700, inventory: { [ID]: 1 } });
  for (const p of [comum, armado]) p.connected = true;
  assert.ok(g.action(armado.id, { type: 'equiparItem', item: ID, slot: 'peito' }).ok);
  const andar = montaria => {
    for (const [p, dy] of [[comum, 40], [armado, -40]]) {
      g.levar(p, lugar('inicial')); p.x += 300; p.y += dy; p.seguroAte = 0; p.montaria = montaria;
      p.input = { x: 1, y: 0 }; p.inputAt = g.time; p.hp = p.stats.hp;
    }
    const inicio = [comum.x, armado.x];
    g.tick(0.1);
    return [comum.x - inicio[0], armado.x - inicio[1]];
  };
  const [aPe, aPeArmado] = andar(null);
  assert.ok(aPe > 0);
  assert.ok(Math.abs(aPeArmado - aPe - 30 * 0.1) < 1e-6, `a pé: ${aPe} × ${aPeArmado}`);
  const [nimbus, nimbusArmado] = andar('nimbus');
  assert.ok(nimbus > aPe);
  assert.ok(Math.abs(nimbusArmado - nimbus) < 1e-6, `Nimbus: ${nimbus} × ${nimbusArmado}`);
});
