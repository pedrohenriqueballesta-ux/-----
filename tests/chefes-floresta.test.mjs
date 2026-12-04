import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { TAOS_POR_CYBORG } from '../public/shared/sistemas/chefes-floresta.mjs';
import { tasksHunt } from '../public/shared/sistemas/tasks-hunt.mjs';
import { CHEFES_TESTE, TIPOS_CHEFE, TEMPO_CHEFE_RARO, CHEFE_RARO } from '../public/shared/nucleo/enemies.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';

// Floresta do Sudeste (Pedro, 04/12/2026): Cyborg a cada 300 Tao Pai Pai (pessoal), Tenshinhan BOSS raro do mundo e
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

test('a task da Floresta pede 300 Tao Pai Pai; os três chefes estão no God Mode e na lista de chefes', () => {
  const task = tasksHunt().find(t => t.area === AREA);
  assert.deepEqual([task.tipo, task.meta], ['taoPaiPai', TAOS_POR_CYBORG]);
  for (const tipo of ['taoCyborg', 'tenshinhanBoss', 'mestreTsuru']) {
    assert.ok(CHEFES_TESTE.some(b => b.type === tipo && b.area === AREA), tipo + ' no God Mode');
    assert.ok(TIPOS_CHEFE.has(tipo), tipo); assert.ok(dropsEspecificos(tipo).length, tipo + ' tem drop');
  }
  assert.equal(CHEFES_TESTE.find(b => b.type === 'tenshinhanBoss').pessoal, undefined, 'o Tenshinhan é do mundo');
  assert.deepEqual(TEMPO_CHEFE_RARO.tenshinhanBoss, CHEFE_RARO);
  const g = new Game({ now: 1000 }), t = [...g.mobs.values()].find(m => m.type === 'tenshinhanBoss');
  assert.ok(t?.raro && t.area === AREA, 'Tenshinhan BOSS é o chefe raro da Floresta');
});

test('Tao Pai Pai Cyborg BOSS: aparece só para quem derrotou 300 Tao Pai Pai e volta a cada 300', () => {
  const { g, p, q } = cena();
  abaterTaos(g, p, TAOS_POR_CYBORG - 1); sincronizar(g);
  assert.equal(pessoal(g, p, 'taoCyborg'), undefined, 'antes dos 300 não aparece');
  abaterTaos(g, p, 1); sincronizar(g);
  const c = pessoal(g, p, 'taoCyborg'); assert.ok(c, 'apareceu'); assert.equal(c.name, 'Tao Pai Pai Cyborg BOSS');
  assert.ok(!g.snapshot(q.id).mobs.some(m => m.id === c.id), 'o outro jogador não vê');
  abaterTaos(g, p, 5); assert.equal(p.chefesFloresta.taos, TAOS_POR_CYBORG, 'com o Cyborg esperando, não acumula');
  vencer(g, p, c); assert.equal(p.chefesFloresta.cyborg, true); assert.equal(p.chefesFloresta.taos, 0);
  sincronizar(g); assert.equal(pessoal(g, p, 'taoCyborg'), undefined, 'some depois de vencido');
  abaterTaos(g, p, TAOS_POR_CYBORG); sincronizar(g); assert.ok(pessoal(g, p, 'taoCyborg'), 'volta a cada 300');
});

test('Mestre Tsuru BOSS: só depois de vencer o Cyborg e o Tenshinhan; vencido, os dois zeram', () => {
  const { g, p, q } = cena();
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

test('Tenshinhan e Chaos com folhas próprias (5×4, no tamanho do PNG); o Tenshinhan BOSS usa as do Tenshinhan', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const [pasta, nome] of [['tenshinhan', 'TENSHINHAN'], ['chaos', 'CHAOS']]) for (const [arq, sufixo] of [['parado', 'PARADO'], ['andar', 'PASSO'], ['soco', 'SOCO'], ['ki', 'KI']]) {
    const f = (await import('../public/art/personagens/' + pasta + '/' + pasta + '-' + arq + '.mjs'))[nome + '_' + sufixo];
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width, f.file); assert.equal(png.readUInt32BE(20), f.height, f.file);
  }
  globalThis.Image ??= class { complete = true; naturalWidth = 1024; };
  const { ARTE_PROVISORIA } = await import('../public/art/atlas.mjs');
  assert.equal(ARTE_PROVISORIA.chaos, undefined); assert.equal(ARTE_PROVISORIA.tenshinhan, undefined);
  assert.equal(ARTE_PROVISORIA.tenshinhanBoss, 'tenshinhan');
});
