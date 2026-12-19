import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, CURA_CHEFE } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';

// Todo chefe que fica 10 s sem tomar dano recupera 10% da vida máxima por segundo (pedido de 18/12/2026).
function cena(nivel = 260) {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: nivel }); p.connected = true;
  p.sagaCell.etapa = 2; g.levar(p, lugar('terra-deserto'));
  g.proximaSincroniaSaga = 0; g.tick(.05);
  const semi = [...g.mobs.values()].find(m => m.dono === p.id);
  return { g, p, semi };
}
const passar = (g, segundos) => { for (let t = 0; t < segundos - 1e-9; t += .05) g.tick(.05); };

test('regra: 10 s de espera e 10% da vida por segundo', () => {
  assert.deepEqual(CURA_CHEFE, { espera: 10, porSegundo: 0.10 });
});

test('chefe sem dano por 10 s começa a se curar e fica cheio uns 10 s depois', () => {
  const { g, semi } = cena();
  const ferido = Math.round(semi.maxHp * .4); semi.hp = ferido; semi.ultimoDanoEm = g.time;
  const curar = s => { g.time += s; g.curarChefeSemDano(semi); };
  curar(9.5); assert.equal(semi.hp, ferido, 'antes de 10 s não cura');
  curar(1.5); assert.ok(Math.abs(semi.hp - ferido - semi.maxHp * .1) < 1, 'passou de 10 s: 1 s de cura = 10%');
  const antes = semi.hp; curar(1); assert.ok(Math.abs(semi.hp - antes - semi.maxHp * .1) < 1, '10% por segundo');
  curar(10); assert.equal(semi.hp, semi.maxHp, 'volta cheio');
});

test('quem sai da hunt e volta encontra o chefe curado pelo tempo que ficou fora', () => {
  const { g, p, semi } = cena();
  semi.hp = Math.round(semi.maxHp * .4); semi.ultimoDanoEm = g.time;
  g.levar(p, lugar('terra-hub')); passar(g, 30);
  g.levar(p, lugar('terra-deserto')); passar(g, .1);
  const atual = [...g.mobs.values()].find(m => m.dono === p.id);
  assert.equal(atual.hp, atual.maxHp);
});

test('qualquer dano interrompe a cura e o contador recomeça', () => {
  const { g, p, semi } = cena();
  p.x = semi.x; p.y = semi.y; p.seguroAte = 0;
  semi.hp = Math.round(semi.maxHp * .4); semi.ultimoDanoEm = g.time - 11;   // já passou dos 10 s
  g.time += .5; g.curarChefeSemDano(semi); const curando = semi.hp; assert.ok(curando > semi.maxHp * .4);
  assert.equal(g.hit(p, semi, 1000), true); const depoisDoGolpe = semi.hp;
  g.time += 5; g.curarChefeSemDano(semi); assert.equal(semi.hp, depoisDoGolpe, 'o golpe parou a cura');
  g.time += 6; g.curarChefeSemDano(semi); assert.ok(semi.hp > depoisDoGolpe, '10 s depois do golpe volta a curar');
});

test('chefe nunca atingido e mob comum não se curam por esta regra', () => {
  const { g, semi } = cena();
  semi.hp = semi.maxHp * .5; g.time += 30; g.curarChefeSemDano(semi); assert.equal(semi.hp, semi.maxHp * .5);
  const comum = g.addMob('cellJr', 0, 0, 'terra-deserto'); comum.hp = 10; comum.ultimoDanoEm = g.time - 60;
  g.curarChefeSemDano(comum); assert.equal(comum.hp, 10);
});

test('morrer para o chefe da saga: ele volta com a vida cheia, a etapa continua', () => {
  const { g, p, semi } = cena(140);
  p.x = semi.x + 60; p.y = semi.y; p.seguroAte = 0;
  semi.hp = Math.round(semi.maxHp * .4); semi.ultimoDanoEm = g.time;
  for (let t = 0; t < 240 && p.hp > 0; t += .05) g.tick(.05);
  assert.ok(p.hp <= 0, 'o nível 140 morreu para ele');
  passar(g, 40);
  const atual = [...g.mobs.values()].find(m => m.dono === p.id);
  assert.equal(atual.hp, atual.maxHp, 'chefe cheio de novo');
  assert.equal(p.sagaCell.etapa, 2); assert.equal(p.sagaCell.venceu, false);
});
