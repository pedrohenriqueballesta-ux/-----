import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { NOVOS_ITENS, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { tasksHunt } from '../public/shared/sistemas/tasks-hunt.mjs';
import { detalhesItem } from '../public/render/hud/detalhes-habilidades.mjs';

// Itens dos chefes da Floresta do Sudeste e task do Tao Pai Pai repetível (pedido de 18/12/2026).
const chance = (mob, item) => dropsEspecificos(mob).find(d => d.item === item)?.chance;

test('Capacete e Espada de Tao Pai Pai caem do Cyborg; Chapéu do Mestre Tsuru do Tsuru, com as chances exatas', () => {
  const capacete = NOVOS_ITENS['capacete-tao-pai-pai'], espada = NOVOS_ITENS['espada-tao-pai-pai'], chapeu = NOVOS_ITENS['chapeu-tsuru'];
  assert.deepEqual([capacete.slot, capacete.defesa, capacete.kiPorSegundo], ['cabeca', 8, 1.8]);
  assert.deepEqual([espada.slot, espada.ataque, espada.kiPorSegundo, espada.hpPorSegundo], ['arma', 22, 1.5, 2]);
  assert.deepEqual([chapeu.slot, chapeu.defesa, chapeu.kiPorSegundo, chapeu.vidaMaxima, chapeu.kiMaximo], ['cabeca', 9, 1.5, 300, 300]);
  assert.equal(chance('taoCyborg', 'capacete-tao-pai-pai'), .07);
  assert.equal(chance('taoCyborg', 'espada-tao-pai-pai'), .05);
  assert.equal(chance('mestreTsuru', 'chapeu-tsuru'), .03);
  assert.equal(dropsEspecificos('tenshinhanBoss').some(d => NOVOS_ITENS[d.item]?.slot), false, 'Tenshinhan BOSS: drops depois');
});

test('Chapéu do Mestre Tsuru: +300 de vida e de Ki máximos e atuais ao equipar; tirar devolve tudo como estava', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 80 });
  p.inventory['chapeu-tsuru'] = 1;
  const vidaMax = p.stats.hp, kiMax = p.stats.ki; p.hp = vidaMax - 100; p.ki = kiMax - 50;
  assert.ok(g.action(p.id, { type: 'equiparItem', item: 'chapeu-tsuru', slot: 'cabeca' }).ok);
  assert.deepEqual([p.stats.hp, p.stats.ki, p.hp, p.ki], [vidaMax + 300, kiMax + 300, vidaMax + 200, kiMax + 250]);
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'chapeu-tsuru', slot: 'cabeca' }).ok);
  assert.deepEqual([p.stats.hp, p.stats.ki, p.hp, p.ki], [vidaMax, kiMax, vidaMax - 100, kiMax - 50]);
  // Com pouca vida, tirar o chapéu não mata.
  g.action(p.id, { type: 'equiparItem', item: 'chapeu-tsuru', slot: 'cabeca' }); p.hp = 50;
  g.action(p.id, { type: 'desequiparItem', item: 'chapeu-tsuru', slot: 'cabeca' });
  assert.equal(p.hp, 1);
  const linhas = Object.fromEntries(detalhesItem('chapeu-tsuru', { level: 80 }).linhas);
  assert.equal(linhas['Vida máxima'], '+300 enquanto equipado');
  assert.equal(linhas['Ki máximo'], '+300 enquanto equipado');
});

test('task do Tao Pai Pai pode ser feita quantas vezes quiser', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 60 });
  const task = tasksHunt().find(t => t.area === 'terra-floresta');
  assert.equal(task.repetivel, true);
  for (let vez = 1; vez <= 2; vez++) {
    assert.ok(g.action(p.id, { type: 'aceitarTask', id: task.id }).ok, 'aceitar ' + vez);
    p.missoes.tasksAtivas[task.id] = task.meta;
    const zeni = p.zeni;
    assert.ok(g.action(p.id, { type: 'resgatarMissao', id: task.id }).ok, 'resgatar ' + vez);
    assert.equal(p.zeni - zeni, task.recompensa.zeni);
  }
  assert.deepEqual(p.missoes.resgatadas.filter(id => id === task.id), [task.id], 'registrada uma vez só');
  // As outras tasks continuam de uma vez só.
  const outra = tasksHunt().find(t => t.area === 'terra-descampado');
  assert.equal(outra.repetivel, false);
});
