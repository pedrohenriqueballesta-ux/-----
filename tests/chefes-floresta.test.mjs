import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { TAOS_POR_CYBORG } from '../public/shared/sistemas/chefes-floresta.mjs';
import { tasksHunt } from '../public/shared/sistemas/tasks-hunt.mjs';
import { CHEFES_TESTE, TIPOS_CHEFE, TEMPO_CHEFE_RARO, CHEFE_RARO } from '../public/shared/nucleo/enemies.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { abrirHunts } from './_instancias.mjs';

// Floresta do Sudeste (Pedro, 04/12/2026): Cyborg a cada 2.500 Tao Pai Pai (pessoal), Tenshinhan BOSS raro do mundo e
// Mestre Tsuru pessoal só depois de vencer os dois; vencido o Tsuru, é preciso vencer os dois de novo.
const AREA = 'terra-floresta';
const sincronizar = g => { g.proximaSincroniaSaga = 0; g.tick(.01); };
const pessoal = (g, p, tipo) => [...g.mobs.values()].find(m => m.dono === p.id && m.type === tipo);
function cena() {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 900 }), q = g.addPlayer('q', 'Outro', { level: 900 });
  p.connected = q.connected = true; g.levar(p, lugar(AREA)); g.levar(q, lugar(AREA));
  return { g, p, q };
}
function abaterTaos(g, p, n) {
  const m = [...g.mobs.values()].find(m => m.type === 'taoPaiPai' && m.area === AREA && !m.dono);
  for (let i = 0; i < n; i++) { m.hp = m.maxHp; p.x = m.x; p.y = m.y; assert.equal(g.hit(p, m, 1e12), true); }
  m.hp = m.maxHp;
}
function vencer(g, p, m) { p.x = m.x; p.y = m.y; m.hp = Math.min(m.hp, m.maxHp); assert.equal(g.hit(p, m, 1e12), true); }

test('a task da Floresta pede 2.500 Tao Pai Pai; os três chefes estão no God Mode e na lista de chefes', () => {
  const task = tasksHunt().find(t => t.area === AREA);
  assert.deepEqual([task.tipo, task.meta], ['taoPaiPai', TAOS_POR_CYBORG]);
  for (const tipo of ['taoCyborg', 'tenshinhanBoss', 'mestreTsuru']) {
    assert.ok(CHEFES_TESTE.some(b => b.type === tipo && b.area === AREA), tipo + ' no God Mode');
    assert.ok(TIPOS_CHEFE.has(tipo), tipo); assert.ok(dropsEspecificos(tipo).length, tipo + ' tem drop');
  }
  assert.equal(CHEFES_TESTE.find(b => b.type === 'tenshinhanBoss').pessoal, undefined, 'o Tenshinhan é do mundo');
  assert.deepEqual(TEMPO_CHEFE_RARO.tenshinhanBoss, CHEFE_RARO);
  const g = abrirHunts(new Game({ now: 1000 })), t = [...g.mobs.values()].find(m => m.type === 'tenshinhanBoss');
  assert.ok(t?.raro && t.area === AREA, 'Tenshinhan BOSS é o chefe raro da Floresta');
});

test('Tao Pai Pai Cyborg BOSS: aparece só para quem derrotou 2.500 Tao Pai Pai e volta a cada 2.500', () => {
  const { g, p, q } = cena();
  assert.ok(g.action(p.id, { type:'aceitarTask', id:'task-terra-floresta' }).ok);
  abaterTaos(g, p, TAOS_POR_CYBORG - 1); sincronizar(g);
  assert.equal(pessoal(g, p, 'taoCyborg'), undefined, 'antes dos 2.500 não aparece');
  abaterTaos(g, p, 1); sincronizar(g);
  const c = pessoal(g, p, 'taoCyborg'); assert.ok(c, 'apareceu'); assert.equal(c.name, 'Tao Pai Pai Cyborg BOSS');
  assert.ok(!g.snapshot(q.id).mobs.some(m => m.id === c.id), 'o outro jogador não vê');
  abaterTaos(g, p, 5); assert.equal(p.missoes.tasksAtivas['task-terra-floresta'], TAOS_POR_CYBORG, 'com o Cyborg esperando, não acumula');
  vencer(g, p, c); assert.equal(p.chefesFloresta.cyborg, true); assert.equal(p.chefesFloresta.taos, 0);
  sincronizar(g); assert.equal(pessoal(g, p, 'taoCyborg'), undefined, 'some depois de vencido');
  abaterTaos(g, p, TAOS_POR_CYBORG); sincronizar(g); assert.ok(pessoal(g, p, 'taoCyborg'), 'volta a cada 2.500');
});

test('Mestre Tsuru BOSS: só depois de vencer o Cyborg e o Tenshinhan; vencido, os dois zeram', () => {
  const { g, p, q } = cena();
  assert.ok(g.action(p.id, { type:'aceitarTask', id:'task-terra-floresta' }).ok);
  const tenshinhan = () => { const t = [...g.mobs.values()].find(m => m.type === 'tenshinhanBoss'); t.hp = t.maxHp; t.deadUntil = 0; return t; };
  vencer(g, p, tenshinhan()); assert.equal(p.chefesFloresta.tenshinhan, true);
  sincronizar(g); assert.equal(pessoal(g, p, 'mestreTsuru'), undefined, 'só o Tenshinhan não basta');
  abaterTaos(g, p, TAOS_POR_CYBORG); sincronizar(g); vencer(g, p, pessoal(g, p, 'taoCyborg'));
  sincronizar(g); const tsuru = pessoal(g, p, 'mestreTsuru');
  assert.ok(tsuru, 'o Tsuru apareceu'); assert.equal(tsuru.name, 'Mestre Tsuru BOSS');
  assert.equal(pessoal(g, q, 'mestreTsuru'), undefined, 'não aparece para quem não venceu os dois');
  const salvo = createPlayer('p2', 'Goku', exportPlayer(p), 1000);
  assert.deepEqual([salvo.chefesFloresta.cyborg, salvo.chefesFloresta.tenshinhan], [true, true], 'fica salvo');
  vencer(g, p, tsuru);
  assert.deepEqual([p.chefesFloresta.cyborg, p.chefesFloresta.tenshinhan, p.chefesFloresta.tsuruVencidos], [false, false, 1]);
  sincronizar(g); assert.equal(pessoal(g, p, 'mestreTsuru'), undefined, 'precisa vencer os dois de novo');
});

test('folhas próprias de toda a Floresta (5×4, no tamanho do PNG): 4 por mob comum, 5 por chefe (com o especial)', async () => {
  const { readFile } = await import('node:fs/promises');
  const comuns = [['tenshinhan', 'TENSHINHAN'], ['chaos', 'CHAOS']], chefes = [['tao-cyborg', 'TAO_CYBORG'], ['tenshinhan-boss', 'TENSHINHAN_BOSS'], ['mestre-tsuru', 'MESTRE_TSURU']];
  const folhas = [['parado', 'PARADO'], ['andar', 'PASSO'], ['soco', 'SOCO'], ['ki', 'KI']];
  for (const [[pasta, nome], extra] of [...comuns.map(c => [c, []]), ...chefes.map(c => [c, [['especial', 'ESPECIAL']]])]) for (const [arq, sufixo] of [...folhas, ...extra]) {
    const f = (await import('../public/art/personagens/' + pasta + '/' + pasta + '-' + arq + '.mjs'))[nome + '_' + sufixo];
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width, f.file); assert.equal(png.readUInt32BE(20), f.height, f.file);
  }
  globalThis.Image ??= class { complete = true; naturalWidth = 1024; };
  const { ARTE_PROVISORIA, GOLPE } = await import('../public/art/atlas.mjs');
  // Só o Rei Piccolo BOSS da Jarra Selada (19/12/2026) usa arte emprestada, até a folha dele chegar.
  assert.deepEqual(ARTE_PROVISORIA, { reiPiccolo: 'piccoloDaimaoh' }, 'sem arte emprestada na Floresta');
  for (const tipo of ['taoCyborg', 'tenshinhanBoss', 'mestreTsuru']) assert.ok(GOLPE[tipo] && GOLPE[tipo + 'Ki'] && GOLPE[tipo + 'Especial'], tipo);
});

test('especial de cada chefe da Floresta: aviso com a pose e projétil que persegue o alvo', async () => {
  const { ESPECIAIS_FLORESTA } = await import('../public/shared/sistemas/chefes-floresta.mjs');
  for (const [tipo, E] of Object.entries(ESPECIAIS_FLORESTA)) {
    const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 900 }); p.connected = true;
    g.levar(p, lugar(AREA));
    const m = g.addMob(tipo, p.x + 300, p.y + 250, AREA); m.attackReady = 0;
    p.x = m.x + 200; p.y = m.y; p.seguroAte = 0;
    g.updateMob(m, .05);
    assert.equal(m.telegraph?.especial, E.golpe, tipo + ' começa o especial'); assert.equal(m.strike.kind, E.golpe);
    assert.ok(m.especialReady > g.time, 'tem recarga');
    g.time = m.telegraph.until + .01; g.updateMob(m, .05);
    const s = g.projectiles.find(s => s.visual === E.visual && s.owner === m.id);
    assert.ok(s, tipo + ' soltou o projétil'); assert.equal(s.kind, 'mobKiTarget', 'persegue o alvo'); assert.equal(s.alvoId, p.id);
    const hp = p.hp; for (let i = 0; i < 80 && s.ttl !== 0; i++) { p.x += 4; g.tick(.05); }
    assert.ok(p.hp < hp, tipo + ': acertou mesmo com o alvo andando');
  }
});
