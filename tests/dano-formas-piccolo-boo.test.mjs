import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { DANO_DA_FORMA, FORMAS_BOO, danoDaFormaPiccolo, multiplicadorDaForma } from '../public/shared/tecnicas/formas.mjs';
import { PERFIS_CLASSES } from '../public/shared/sistemas/identidade-classes.mjs';
import { estagioTecnicasBoo } from '../public/shared/tecnicas/majin-boo.mjs';

// Dano das formas altas (pedido de 28/12/2026) e das formas dos níveis 100 e 200 (29/12/2026), PROVISÓRIO.
const PICCOLO = { fusaoNail: 1.4, fusaoKami: 2, potencialDespertado: 2.3, orangePiccolo: 2.6 };
const BOO = { evilBoo: 1.4, superBoo: 1.6, buutenks: 1.8, buuhan: 2.1, kidBoo: 2.4 };
const perto = (a, b, folga, msg) => assert.ok(Math.abs(a - b) <= folga, msg + ': ' + a + ' × ' + b);

test('multiplicadores das formas do Piccolo e do Boo', () => {
  for (const [forma, dano] of Object.entries(PICCOLO)) { assert.equal(danoDaFormaPiccolo(forma), dano, forma); assert.equal(multiplicadorDaForma(forma, 'soco'), dano, forma); }
  assert.deepEqual(Object.fromEntries(FORMAS_BOO.map(f => [f.forma, f.dano])), BOO);
  for (const [forma, dano] of Object.entries(BOO)) {
    assert.equal(multiplicadorDaForma(forma, 'soco'), dano, forma);
    perto(multiplicadorDaForma(forma, 'rajada'), 1.4 * dano, .001, forma);
  }
});

test('as fusões do Goku não mudam e cada forma do Vegeta depois do SSJ4 bate um pouco mais', () => {
  assert.deepEqual(['ssj4', 'gogeta', 'vegito'].map(f => DANO_DA_FORMA[f].soco), [5.063, 7.595, 11.393]);
  for (const [forma, k] of [['ssjGod', 1.05], ['ssjBlue', 1.1], ['ultraEgo', 1.15]]) for (const golpe of ['soco', 'rajada', 'kame', 'genki'])
    perto(DANO_DA_FORMA[forma][golpe], DANO_DA_FORMA.ssj4[golpe] * k, .001, forma + ' ' + golpe);
});

function cena(vocacao, forma) {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'P', { level: 950, vocacao }); p.connected = true;
  g.levar(p, lugar('inicial')); p.x += 300; p.seguroAte = 0; p.ki = p.stats.ki; p.forma = forma;
  const m = g.addMob('melee', p.x + 45, p.y, p.area); m.hp = m.maxHp = 1e9; p.targetId = m.id; g.updateMob = () => {};
  return { g, p, m };
}

test('no jogo, o soco cresce com a forma nas duas classes', () => {
  const soco = (vocacao, forma) => {
    const { g, p, m } = cena(vocacao, forma); assert.ok(g.cast(p, 'basic').ok, forma);
    for (let i = 0; i < 20 && m.hp === 1e9; i++) { g.time += .05; g.updatePlayer(p, 0); }
    return 1e9 - m.hp;
  };
  for (const [vocacao, formas] of [['piccolo', PICCOLO], ['boo', BOO]]) {
    const base = soco(vocacao, 'base'); assert.ok(base > 0, vocacao);
    // Além da forma, as altas têm o bônus da classe (+20% desde 01/01/2027).
    for (const [forma, dano] of Object.entries(formas)) perto(soco(vocacao, forma) / base, dano * (PERFIS_CLASSES.equipe[vocacao].danoForma[forma] ?? 1), .01, forma);
  }
});

test('no jogo, a rajada do Boo cresce com a forma e as técnicas próprias não', () => {
  const rajada = forma => { const { g, p } = cena('boo', forma); g.dispararRajada(p, { x: 1, y: 0 }); return g.projectiles.at(-1).damage; };
  for (const [forma, dano] of Object.entries(BOO)) perto(rajada(forma) / rajada('base'), dano, .01, forma);
  assert.deepEqual([estagioTecnicasBoo('kidBoo').danoAngry, estagioTecnicasBoo('kidBoo').danoNova, estagioTecnicasBoo('kidBoo').danoChocolate], [6.4, .85, .58]);
});
