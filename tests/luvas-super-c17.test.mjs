import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { statsFor, fatorArma } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS, dropsEspecificos, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { itemElegivelVendaNpc } from '../public/shared/sistemas/venda-npc.mjs';
import { taxasRegeneracao } from '../public/shared/sistemas/regeneracao.mjs';
import { fatorTreinamento } from '../public/shared/tecnicas/treinamento-config.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { spawnPoints } from '../public/shared/nucleo/enemies.mjs';
import { perfilPersonagem } from '../public/shared/sistemas/perfil.mjs';

const ID = 'luvas-super-c17';

function jogador(level = 700) {
  const g = new Game({ populate: false }), p = g.addPlayer('c17', 'Teste', { level, inventory: { [ID]: 1 } });
  p.connected = true;
  return { g, p, equipar: () => g.action(p.id, { type: 'equiparItem', item: ID, slot: 'arma' }) };
}

test('Luvas do Super C17: lendárias, encaixe da arma, 10% exatos no Super C17 e sem venda ao NPC', () => {
  const item = NOVOS_ITENS[ID];
  assert.deepEqual({ nome: item.nome, raridade: item.raridade, slot: item.slot, nivel: item.nivel, peso: item.peso, defesa: item.defesa,
    ataque: item.ataque, kiPorSegundo: item.kiPorSegundo, hpPorSegundo: item.hpPorSegundo, reducaoRecarga: item.reducaoRecarga, precoNpc: item.precoNpc },
  { nome: 'Luvas do Super C17', raridade: 'lendario', slot: 'arma', nivel: 690, peso: 1.5, defesa: 20,
    ataque: 80, kiPorSegundo: 7, hpPorSegundo: 5, reducaoRecarga: .01, precoNpc: null });
  assert.equal(dropsEspecificos('superC17').find(d => d.item === ID).chance, .1);
  assert.equal(itemElegivelVendaNpc(ID), false);
  assert.equal(descricaoItem(item), 'Lendário · Peso 1,5 kg · Nível 690 · Defesa +20 · Ki/s +7 · Atk 80 (ataque físico ×2,6) · Vida/s +5 · Recarga das técnicas −1% · Forja até o tier 10');
  // Nenhuma peça reduz mais a recarga que as luvas; as Botas de Piccolo empatam em 1% (pedido de 28/12/2026).
  assert.ok(Object.values(NOVOS_ITENS).filter(i => i.id !== ID && i.base !== ID).every(i => (i.reducaoRecarga ?? 0) <= item.reducaoRecarga));
});

test('equipar as luvas exige nível 690 e aplica Atk, defesa, Ki/s, Vida/s e recarga sem acumular', () => {
  const baixo = jogador(689);
  assert.equal(baixo.equipar().ok, false);
  const { g, p, equipar } = jogador(700);
  const base = statsFor(700, p.vocacao);
  assert.ok(equipar().ok);
  assert.equal(p.equipamentos.arma, ID);
  assert.equal(p.stats.atkArma, 80); assert.equal(fatorArma(p.stats.atkArma), 2.6);
  assert.equal(p.stats.hpEquipamento, 5); assert.equal(p.stats.reducaoRecarga, .01);
  assert.ok(Math.abs(p.stats.defense - (base.defense + 20)) < 1e-9);
  // Tirar e pôr de novo não acumula; tirar zera.
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: ID, slot: 'arma' }).ok);
  assert.equal(p.stats.hpEquipamento ?? 0, 0); assert.equal(p.stats.reducaoRecarga ?? 0, 0); assert.equal(p.stats.atkArma, 0);
  assert.ok(equipar().ok);
  assert.equal(p.stats.hpEquipamento, 5); assert.equal(p.stats.reducaoRecarga, .01);
  // Subir de nível recalcula do zero e mantém os valores.
  g.awardXp(p, 1e12);
  assert.equal(p.stats.hpEquipamento, 5); assert.equal(p.stats.reducaoRecarga, .01);
});

test('Vida/s das luvas regenera 5 de HP por segundo e aparece no perfil', () => {
  const { g, p, equipar } = jogador(700);
  assert.ok(equipar().ok);
  assert.equal(taxasRegeneracao(p, g.time, g.agora()).hpEquipamento, 5);
  p.hp = p.stats.hp - 100;
  const antes = p.hp;
  for (let i = 0; i < 10; i++) g.tick(.1);   // o ciclo limita cada passo a 0,1 s
  assert.ok(Math.abs(p.hp - antes - 5) < 1e-6, 'regenerou ' + (p.hp - antes));
  const perfil = perfilPersonagem(p, g.time, g.agora());
  assert.deepEqual(perfil.regeneracao.hp.fontes.find(([nome]) => nome === 'Equipamentos'), ['Equipamentos', 5]);
  // Morto não regenera.
  p.hp = 0; assert.equal(taxasRegeneracao(p, g.time, g.agora()).hpEquipamento, 0);
});

test('recarga das técnicas cai 1% com as luvas; o golpe básico não muda e o treino continua somando', () => {
  const { g, p, equipar } = jogador(700);
  assert.equal(g.recarga(p, 10, 'galick'), 10);
  assert.ok(equipar().ok);
  assert.ok(Math.abs(g.recarga(p, 10, 'galick') - 9.9) < 1e-9);
  assert.ok(Math.abs(g.recarga(p, 4) - 3.96) < 1e-9, 'recarga sem técnica nomeada (ex.: dash) também cai');
  assert.equal(fatorTreinamento(p, 'basic', 'recarga'), 1);
  // Com 5 ranks de recarga do treino (−10%), as duas reduções se multiplicam: 0,9 × 0,99.
  p.treinamento.ranks['skill:galick:recarga'] = 5;
  assert.ok(Math.abs(fatorTreinamento(p, 'galick', 'recarga') - .891) < 1e-9);
  // Sem as luvas, nenhum efeito.
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: ID, slot: 'arma' }).ok);
  assert.ok(Math.abs(fatorTreinamento(p, 'galick', 'recarga') - .9) < 1e-9);
});

test('Ki/s das luvas soma 7 à regeneração de Ki do equipamento', () => {
  const { g, p, equipar } = jogador(700);
  const antes = p.stats.kiEquipamento ?? 0;
  assert.ok(equipar().ok);
  assert.ok(Math.abs(p.stats.kiEquipamento - antes - 7) < 1e-9);
  p.ki = 0; p.forma = 'base';
  const taxa = taxasRegeneracao(p, g.time, g.agora());
  for (let i = 0; i < 10; i++) g.tick(.1);
  assert.ok(Math.abs(p.ki - (taxa.kiEquipamento + taxa.kiNatural + taxa.kiComida)) < 1e-6, 'Ki recuperado em 1 s: ' + p.ki);
  assert.ok(taxa.kiEquipamento >= 7);
});

test('Cura lançada de verdade fica com a recarga 1% menor usando as luvas', () => {
  const { g, p, equipar } = jogador(700);
  Object.assign(p, { autoHeal: false, autoFood: false });
  p.hp = p.stats.hp / 2; p.ki = p.stats.ki;
  assert.ok(g.action(p.id, { type: 'skill', skill: 'heal' }).ok);
  const semLuvas = p.healReady - g.time;
  p.healReady = 0; p.hp = p.stats.hp / 2; p.ki = p.stats.ki;
  assert.ok(equipar().ok);
  assert.ok(g.action(p.id, { type: 'skill', skill: 'heal' }).ok);
  assert.ok(Math.abs((p.healReady - g.time) - semLuvas * .99) < 1e-6, `${p.healReady - g.time} ≈ ${semLuvas * .99}`);
});

test('Super C17 morto deixa cair as luvas quando o sorteio sai abaixo de 10%', () => {
  for (const [sorteio, cai] of [[.099, 1], [.101, 0]]) {
    const g = new Game({ populate: false, random: () => sorteio }), p = g.addPlayer('k', 'Teste', { level: 830 });
    p.connected = true; g.levar(p, lugar('terra-neve')); p.stats.capacity = 1e6;
    const ponto = spawnPoints(() => .5).find(s => s.type === 'superC17');   // fora da zona segura da chegada
    const m = g.addMob('superC17', ponto.x, ponto.y, 'terra-neve');
    p.x = ponto.x; p.y = ponto.y; p.seguroAte = 0;
    assert.ok(g.hit(p, m, 1e12));
    assert.equal(p.inventory[ID] ?? 0, cai, 'sorteio ' + sorteio);
  }
});

test('janela de detalhes das luvas mostra a regeneração de vida e a redução de recarga', async () => {
  const { detalhesItem } = await import('../public/render/hud/detalhes-habilidades.mjs');
  const linhas = Object.fromEntries(detalhesItem(ID, { level: 700, inventory: { [ID]: 1 } }).linhas);
  assert.equal(linhas['Regeneração de Ki'], '+7 Ki/s');
  assert.equal(linhas['Regeneração de vida'], '+5 HP/s');
  assert.equal(linhas['Recarga das técnicas'], '−1% em todas as técnicas');
  assert.equal(linhas['Ataque da arma'], 'Atk 80 · ataque físico ×2,6');
  // Outro equipamento não ganha as linhas novas.
  const espada = Object.fromEntries(detalhesItem('espada-yamcha', { level: 1 }).linhas);
  assert.ok(!('Regeneração de vida' in espada) && !('Recarga das técnicas' in espada));
});
