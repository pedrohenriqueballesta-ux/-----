import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { FUMACA_SOCO, quadroFumacaSoco, geometriaFumacaSoco } from '../public/render/vfx/fumaca-soco.mjs';

test('atlas RGBA, tempo de 400 ms e deslocamento nas oito direções', () => {
  const png = readFileSync(new URL('../public' + FUMACA_SOCO.caminho, import.meta.url));
  assert.equal(png.readUInt32BE(16), 1256);
  assert.equal(png.readUInt32BE(20), 1256);
  assert.equal(png[25], 6);
  assert.equal(quadroFumacaSoco(-.01), -1);
  assert.equal(quadroFumacaSoco(0), 0);
  assert.equal(quadroFumacaSoco(.025), 1);
  assert.equal(quadroFumacaSoco(.399), 15);
  assert.equal(quadroFumacaSoco(.4), -1);
  for (let i = 0; i < 8; i++) {
    const angulo = i * Math.PI / 4, dx = Math.cos(angulo), dy = Math.sin(angulo);
    const e = { x:100, y:100, dx, dy, distancia:55 };
    const inicio = geometriaFumacaSoco(e, 70, 0);
    const fim = geometriaFumacaSoco(e, 70, .2);
    assert.ok(Math.abs(Math.cos(fim.direcao) - dx) < 1e-9);
    assert.ok(Math.abs(Math.sin(fim.direcao) - dy) < 1e-9);
    assert.ok((fim.x - inicio.x) * dx + (fim.y - inicio.y) * dy > 0);
    assert.deepEqual(geometriaFumacaSoco(e, 70, .3), fim);
    assert.ok(geometriaFumacaSoco({ ...e, distancia:10 }, 70, .2).lado < fim.lado);
  }
});

for (const vocacao of ['goku', 'vegeta', 'boo', 'piccolo']) {
  test('soco de ' + vocacao + ' emite um efeito por ataque liberado', () => {
    const g = new Game({ now:1000, populate:false });
    const p = g.addPlayer('p','Teste',{ vocacao }), q = g.addPlayer('q','Outro');
    for (const jogador of [p,q]) { g.levar(jogador,lugar('inicial')); jogador.x += 200; }
    const mob = g.addMob('inseto',p.x+55,p.y,p.area);
    mob.instancia = p.id;
    p.targetId = mob.id;
    const hpAntes = mob.hp;
    const efeitos = () => g.snapshot(p.id).events.filter(e => e.type === 'punchAir');
    assert.ok(g.cast(p,'basic').ok);
    assert.equal(g.cast(p,'basic').ok,false);
    if (vocacao === 'boo' || vocacao === 'piccolo') {
      assert.equal(efeitos().length,0);
      assert.equal(mob.hp,hpAntes);
      g.time += .18;
      g.updatePlayer(p,0);
    }
    const [e] = efeitos();
    assert.equal(efeitos().length,1);
    assert.equal(e.vocacao,vocacao);
    assert.ok(e.distancia >= 0 && e.distancia <= 70);
    assert.ok(mob.hp < hpAntes);
    assert.ok(!g.snapshot(q.id).events.some(e => e.type === 'punchAir'));
  });
}
