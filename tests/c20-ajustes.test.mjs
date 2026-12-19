import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';
import { ABSORCAO_C20, BILHETE_LABORATORIO, METAS_SAGA_CELL, registrarAbateSaga } from '../public/shared/sistemas/saga-cell.mjs';

// Ajustes do C20 (pedido de 18/12/2026, valores PROVISÓRIOS).
test('escada de força da Saga do Cell: C20 < Cell Semiperfeito (igual no Deserto e na Ilha) < Cell Perfeito', () => {
  const c20 = mobStats('c20', 'terra-deserto'), semi = mobStats('cellSemiperfeito', 'terra-deserto');
  const semiIlha = mobStats('cellSemiperfeito', 'terra-ilha'), perfeito = mobStats('cellPerfeito', 'terra-deserto');
  // Proporções sobre o C20 da escala automática do Deserto (acompanham a faixa da hunt; arredondadas a 10).
  const perto = (a, b) => Math.abs(a - b) <= 10;
  assert.ok(c20.attack > 4 * mobStats('cellImperfeito', 'terra-deserto').attack);
  assert.ok(perto(semi.hp, 2.5 * c20.hp) && perto(semi.attack, 1.5 * c20.attack));
  assert.deepEqual([semiIlha.hp, semiIlha.attack], [semi.hp, semi.attack], 'a Ilha tem a mesma força do Deserto');
  assert.ok(perto(perfeito.hp, 2.5 * semi.hp) && perto(perfeito.attack, 1.5 * semi.attack));
});

test('metas da Saga do Cell: 1000 Cell Jr. e 1200 Cell Imperfeito; na Ilha 1000 C17 e 1000 C18, sem Cell Imperfeito', () => {
  assert.deepEqual(METAS_SAGA_CELL, { filhos: { cellJr: 1000, cellImperfeito: 1200 }, ilha: { androide17Pos: 1000, androide18Pos: 1000 } });
  const p = { id: 'p', sagaCell: { etapa: 3, contagens: { cellJr: 0, cellImperfeito: 0, androide17Pos: 0, androide18Pos: 0 }, venceu: false } };
  assert.equal(registrarAbateSaga(p, { type: 'cellImperfeito', area: 'terra-ilha' }), null);
  assert.equal(p.sagaCell.contagens.cellImperfeito, 0, 'Cell Imperfeito da Ilha não conta');
  registrarAbateSaga(p, { type: 'androide17Pos', area: 'terra-ilha' }); assert.equal(p.sagaCell.contagens.androide17Pos, 1);
});

test('a bola da cauda do Cell Semiperfeito persegue o alvo até chegar (target direto)', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 260 }); p.connected = true;
  g.levar(p, lugar('terra-deserto')); p.seguroAte = 0;
  // Longe da chegada (zona segura), como no teste da absorção do C20.
  const semi = g.addMob('cellSemiperfeito', p.x + 300, p.y + 300, 'terra-deserto'); semi.attackReady = 0;
  p.x = semi.x + 250; p.y = semi.y; p.hp = p.stats.hp;
  g.updateMob(semi, .05); assert.equal(semi.telegraph?.kind, 'bolaNegra');
  // O jogador sai do ponto onde estava (antes a bola caía ali e errava); agora ela o acompanha e explode nele.
  p.x -= 150; p.y += 120; const hp = p.hp;
  for (let t = 0; t < 2 && semi.telegraph?.kind === 'bolaNegra'; t += .05) { g.time += .05; g.updateMob(semi, .05); }
  assert.ok(p.hp < hp, 'a bola acertou mesmo com o jogador fora do ponto inicial');
});

test('a absorção do C20 alcança mais longe, volta mais rápido e cura também 3% da vida máxima dele', () => {
  assert.deepEqual(ABSORCAO_C20, { alcance: 180, aviso: 0.9, recarga: 6, dano: 0.9, ki: 0.15, cura: 1, curaVida: 0.03 });
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 230 }); p.connected = true;
  g.levar(p, lugar('terra-deserto'));
  const c20 = g.addMob('c20', p.x + 300, p.y + 300, 'terra-deserto'); c20.hp = c20.maxHp * .5; c20.attackReady = 0;
  // A 150 de distância: antes (alcance 110) não pegava.
  p.x = c20.x + 150; p.y = c20.y; p.seguroAte = 0; p.hp = p.stats.hp; p.ki = p.stats.ki;
  const hpC20 = c20.hp, hp = p.hp, ki = p.ki;
  g.updateMob(c20, .05); assert.equal(c20.telegraph?.kind, 'absorcao');
  g.time = c20.telegraph.until + .01; g.updateMob(c20, .05);
  const dano = hp - p.hp, kiSugado = ki - p.ki;
  assert.ok(dano > 0, 'tirou vida');
  assert.equal(c20.hp - hpC20, Math.round(dano * ABSORCAO_C20.cura + kiSugado + c20.maxHp * ABSORCAO_C20.curaVida));
  assert.ok(c20.hp - hpC20 >= c20.maxHp * .03, 'cura ao menos 3% da vida máxima');
  assert.ok(c20.absorcaoReady > 1000 && c20.absorcaoReady <= g.time + ABSORCAO_C20.recarga, 'recarga de 6 s');
});

test('matar o C20 entrega o Bilhete de Ouro do Dr. Gero em ~50% das vezes', () => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let bilhetes = 0; const n = 400;
  for (let i = 0; i < n; i++) {
    const g = new Game({ now: 1000, random: r, randomCombat: r });
    const p = g.addPlayer('p', 'Goku', { level: 140 });
    g.levar(p, lugar('terra-deserto')); p.seguroAte = 0; g.garantirInstancia(p, 'terra-deserto');
    const m = [...g.mobs.values()].find(m => m.type === 'c20' && m.area === 'terra-deserto' && m.instancia === p.id);
    m.hp = m.maxHp; p.x = m.x; p.y = m.y;
    assert.equal(g.hit(p, m, 1e9), true);
    if (p.inventory[BILHETE_LABORATORIO]) bilhetes++;
  }
  assert.ok(Math.abs(bilhetes / n - .5) < .08, 'saiu em ' + bilhetes + ' de ' + n);
});

test('o tiro comum do Cell Perfeito sai da mão da folha de Ki e vai em linha reta até o alvo', async () => {
  const { desvioTiroMob, MAO_TIRO_MOB, ALTURA_TIRO_MOB } = await import('../public/render/vfx/projetil-mob.mjs');
  const tiro = { id: 't1', dx: 1, dy: 0, started: 10, chegaEm: 10.5 };
  // Leste: no disparo, o desenho sobe da altura padrão (28) para a mão (53 acima dos pés).
  assert.deepEqual(desvioTiroMob('cellPerfeito', tiro, 10), { x: 33, y: -53 + ALTURA_TIRO_MOB });
  const meio = desvioTiroMob('cellPerfeito', tiro, 10.25); assert.ok(Math.abs(meio.x - 16.5) < 1e-9);
  const fim = desvioTiroMob('cellPerfeito', tiro, 10.5); assert.ok(fim.x === 0 && Math.abs(fim.y) === 0, 'chega no peito do alvo');
  // A mão é a da direção do disparo, mesmo que o tiro vire no voo.
  tiro.dx = -1; assert.equal(desvioTiroMob('cellPerfeito', tiro, 10).x, 33);
  assert.equal(MAO_TIRO_MOB.cellPerfeito.length, 8);
  assert.equal(desvioTiroMob('cellJr', tiro, 10), null, 'mob sem mão medida fica como antes');
});

test('saga num só cartão: cada etapa manda um objetivo por monstro ou chefe', async () => {
  const { listarSagaCell, restaurarSagaCell } = await import('../public/shared/sistemas/saga-cell.mjs');
  const p = { id: 'p', inventory: {}, sagaCell: restaurarSagaCell({ etapa: 1, contagens: { cellJr: 230, cellImperfeito: 1500 } }) };
  const [bilhete, filhos, semi] = listarSagaCell(p);
  assert.equal(bilhete.estado, 'resgatada'); assert.equal(bilhete.etapaNome, 'O bilhete do C20');
  assert.equal(semi.estado, 'bloqueada'); assert.equal(semi.objetivos, undefined);
  assert.deepEqual(filhos.objetivos, [{ nome: 'Cell Jr.', atual: 230, meta: 1000 }, { nome: 'Cell Imperfeito', atual: 1200, meta: 1200 }]);
  assert.equal(filhos.progresso, 1430); assert.equal(filhos.meta, 2200);
  p.sagaCell = restaurarSagaCell({ etapa: 3, contagens: { androide17Pos: 1000, androide18Pos: 10 } });
  assert.deepEqual(listarSagaCell(p)[3].objetivos.map(o => o.nome), ['C17', 'C18', 'Cell Semiperfeito']);
  p.sagaCell = restaurarSagaCell({ etapa: 0 }); p.inventory['bilhete-laboratorio'] = 1;
  const [b] = listarSagaCell(p);
  assert.deepEqual(b.objetivos, [{ nome: 'Bilhete de Ouro do Dr. Gero', atual: 1, meta: 1 }]); assert.equal(b.estado, 'concluida');
});

test('Deserto das Mesas com 40 mobs comuns espalhados pela hunt (antes 20)', async () => {
  const { spawnPoints } = await import('../public/shared/nucleo/enemies.mjs');
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const comuns = spawnPoints(rnd).filter(p => p.area === 'terra-deserto' && !p.raro && !p.pessoal);
  assert.equal(comuns.length, 40);
  assert.ok(comuns.filter(p => p.type === 'cellJr').length > comuns.filter(p => p.type === 'cellImperfeito').length);
  // Bem distribuídos: ocupam a largura e a altura da hunt, não um canto só.
  const xs = comuns.map(p => p.x), ys = comuns.map(p => p.y);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 4000 && Math.max(...ys) - Math.min(...ys) > 2000);
});

test('o Deserto das Mesas não tem task de hunt: a Saga do Cell já pede os Cell Jr.', async () => {
  const { tasksHunt } = await import('../public/shared/sistemas/tasks-hunt.mjs');
  const { restaurarMissoes } = await import('../public/shared/sistemas/missoes.mjs');
  assert.equal(tasksHunt().some(t => t.area === 'terra-deserto'), false);
  // Quem tinha a task aceita perde só ela; as outras continuam.
  const s = restaurarMissoes({ tasksAtivas: { 'task-terra-deserto': 300, 'task-terra-ilha': 5 } });
  assert.deepEqual(s.tasksAtivas, { 'task-terra-ilha': 5 });
});
