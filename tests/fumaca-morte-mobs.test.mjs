import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { FUMACA_MORTE, quadroFumacaMorte } from '../public/render/vfx/fumaca-morte.mjs';

test('atlas RGBA tem 16 quadros de 50 ms e termina sem loop', () => {
  const png = readFileSync(new URL('../public' + FUMACA_MORTE.caminho, import.meta.url));
  assert.equal(png.readUInt32BE(16), 1256);
  assert.equal(png.readUInt32BE(20), 1256);
  assert.equal(png[25], 6);
  assert.equal(quadroFumacaMorte(-.001), -1);
  assert.equal(quadroFumacaMorte(0), 0);
  assert.equal(quadroFumacaMorte(.25), 5);
  assert.equal(quadroFumacaMorte(.79999), 15);
  assert.equal(quadroFumacaMorte(.8), -1);
});

test('emite somente na morte confirmada e novamente se o mesmo mob morrer depois do respawn', () => {
  const g = new Game({ now:1000, populate:false });
  const a = g.addPlayer('a'), b = g.addPlayer('b');
  for (const p of [a,b]) { g.levar(p, lugar('inicial')); p.x += 200; }
  const m = g.addMob('inseto', a.x + 40, a.y, a.area);
  m.instancia = a.id;
  const mortes = p => g.snapshot(p.id).events.filter(e => e.type === 'mobDeath');
  assert.equal(g.hit(a, m, 1), true);
  assert.equal(mortes(a).length, 0);
  assert.equal(g.hit(a, m, 1e8), true);
  assert.equal(m.hp, 0);
  assert.equal(a.kills, 1);
  assert.ok(!g.snapshot(a.id).mobs.some(mob => mob.id === m.id));
  const [evento] = mortes(a);
  assert.equal(mortes(a).length, 1);
  assert.equal(evento.mobId, m.id);
  assert.equal(evento.x, m.x);
  assert.equal(evento.y, m.y);
  assert.equal(evento.instancia, a.id);
  assert.equal(mortes(b).length, 0);
  g.hit(a, m, 1e8);
  assert.equal(mortes(a).length, 1);
  g.time = m.deadUntil;
  g.updateMob(m, 0);
  assert.ok(m.hp > 0);
  a.x = m.x + 20;
  a.y = m.y;
  assert.equal(g.hit(a, m, 1e8), true);
  assert.notEqual(mortes(a).at(-1).id, evento.id);
  assert.equal(a.kills, 2);
});
