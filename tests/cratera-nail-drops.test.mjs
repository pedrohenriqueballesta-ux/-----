import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { NOVOS_ITENS, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { aceitarTask, chefesTaskPendentes, listarTasks, registrarAbateTask, registrarChefeDaTask } from '../public/shared/sistemas/tasks-hunt.mjs';
import { resgatarMissao, restaurarMissoes } from '../public/shared/sistemas/missoes.mjs';

// Cratera de Nail (pedido de 28/12/2026): equipamento próprio da hunt 570–690 e task da Neva repetível.
const N = NOVOS_ITENS, ID = 'task-norte', META = 3050;

test('as três peças da hunt: atributos, nível, raridade e fontes', () => {
  const ficha = id => { const i = N[id]; return [i.nivel, i.raridade, i.defesa, i.kiPorSegundo, i.hpPorSegundo, i.reducaoRecarga, i.precoNpc]; };
  assert.deepEqual(ficha('botas-faixas-azuis'), [570, 'epico', 14, 2.6, 4, 0, null]);
  assert.deepEqual(ficha('calca-roxa'), [570, 'epico', 15, 2.7, 5, 0, null]);
  assert.deepEqual(ficha('botas-piccolo'), [570, 'epico', 18, 3.4, 6, .01, null]);
  assert.deepEqual(N['botas-faixas-azuis'].origem.drops, { nail: .00004, piccoloDaimaoh: .00008 });
  assert.deepEqual(N['calca-roxa'].origem.drops, { nail: .00003, piccoloDaimaoh: .00006 });
  assert.deepEqual(N['botas-piccolo'].origem.drops, { neva: .1 });
  for (const mob of ['nail', 'piccoloDaimaoh']) assert.ok(!dropsEspecificos(mob).some(d => d.item === 'botas-piccolo'), mob);
});

test('ficam acima das peças de Bardock e abaixo das do Goku', () => {
  for (const [id, bardock, goku] of [['botas-faixas-azuis', 'botas-bardock', 'botas-goku'], ['botas-piccolo', 'botas-bardock', 'botas-goku'], ['calca-roxa', 'calca-bardock', 'calca-goku']])
    for (const a of ['defesa', 'kiPorSegundo']) assert.ok(N[bardock][a] < N[id][a] && N[id][a] < N[goku][a], id + ' ' + a);
});

test('as peças de Piccolo divididas com o Campo de Batalha não mudaram', () => {
  const ficha = id => [N[id].nivel, N[id].defesa, N[id].kiPorSegundo];
  assert.deepEqual(ficha('kimono-piccolo'), [38, 7, 1.1]); assert.deepEqual(ficha('capa-piccolo'), [40, 9, 1.3]);
  assert.deepEqual(ficha('turbante-piccolo'), [32, 3, .8]); assert.deepEqual(ficha('calca-piccolo'), [36, 5, .91]);
});

test('Botas de Piccolo: vida por segundo e recarga entram ao equipar e saem ao tirar', () => {
  const g = new Game({ populate: false }), p = g.addPlayer('p', 'P', { level: 570, inventory: { 'botas-piccolo': 1 } }); p.connected = true;
  const antes = g.recarga(p, 10, 'galick');
  assert.ok(g.action(p.id, { type: 'equiparItem', item: 'botas-piccolo', slot: 'botas' }).ok);
  assert.equal(p.stats.hpEquipamento, 6);
  assert.ok(Math.abs(g.recarga(p, 10, 'galick') - antes * .99) < 1e-9);
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'botas-piccolo', slot: 'botas' }).ok);
  assert.equal(p.stats.hpEquipamento, undefined); assert.equal(p.stats.reducaoRecarga, undefined);
});

test('task da Neva repete: um encontro por conclusão, zeni e XP só no primeiro resgate', () => {
  const g = new Game({ populate: false }), p = g.addPlayer('p', 'P', { level: 600 }); p.connected = true;
  const ganhos = [];
  for (let volta = 1; volta <= 2; volta++) {
    assert.ok(aceitarTask(p, ID).ok, 'aceita na volta ' + volta);
    p.missoes.tasksAtivas[ID] = META - 1; assert.equal(chefesTaskPendentes(p).length, 0);
    registrarAbateTask(p, { type: 'nail', area: 'norte' });
    assert.deepEqual(chefesTaskPendentes(p).map(c => c.type), ['neva']);
    const zeni = p.zeni; assert.ok(resgatarMissao(g, p, ID).ok); ganhos.push(p.zeni - zeni);
    assert.equal(chefesTaskPendentes(p).length, 1, 'resgatar não perde o encontro');
    registrarChefeDaTask(p, { type: 'neva', area: 'norte', dono: p.id });
    assert.equal(chefesTaskPendentes(p).length, 0);
    assert.equal(listarTasks(p).find(t => t.id === ID).estado, 'disponivel');
  }
  assert.deepEqual(ganhos, [100248, 0]);
});

test('save de antes da Neva repetível: quem devia o encontro o mantém, quem já venceu só refaz a task', () => {
  const save = extra => restaurarMissoes({ resgatadas: [], tasksAtivas: {}, chefesTaskVencidos: [], chefesTaskEncontros: { yamchaBoss: 0, boss: 2 }, ...extra });
  assert.equal(save({ resgatadas: [ID] }).chefesTaskEncontros.neva, 1);
  assert.equal(save({ tasksAtivas: { [ID]: META } }).chefesTaskEncontros.neva, 1);
  assert.equal(save({ resgatadas: [ID], chefesTaskVencidos: ['neva'] }).chefesTaskEncontros.neva, 0);
  assert.equal(save({ tasksAtivas: { [ID]: 100 } }).chefesTaskEncontros.neva, 0);
  const s = save({ resgatadas: [ID] }); assert.equal(s.chefesTaskEncontros.boss, 2);
  s.chefesTaskEncontros.neva = 0; assert.equal(restaurarMissoes(s).chefesTaskEncontros.neva, 0, 'não devolve o encontro de novo');
});
