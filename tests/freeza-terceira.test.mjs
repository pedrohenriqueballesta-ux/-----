import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar, areaPorId } from '../public/shared/nucleo/config.mjs';
import { CHEFES_TESTE, TIPOS_CHEFE, TEMPO_CHEFE_RARO, mobStats } from '../public/shared/nucleo/enemies.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { FREEZA_TERCEIRA, CHUVA_RAIOS_MORTE } from '../public/shared/sistemas/freeza-terceira.mjs';

// Freeza 3ª Forma (Pedro, 09/12/2026): chefe raro novo da Cratera de Nail (hunt do Piccolo Daimaoh), mais raro que a
// Neva, derruba o set da Força Freeza e tem a Chuva de Raios da Morte: 8 raios em 2 s, cada um persegue o alvo.
const AREA = 'norte';

test('chefe raro da Cratera de Nail, separado da Neva, mais raro que ela e no God Mode', () => {
  const g = new Game({ now: 1000 }), f = [...g.mobs.values()].filter(m => m.type === FREEZA_TERCEIRA);
  assert.equal(f.length, 1); assert.equal(f[0].area, AREA); assert.ok(f[0].raro, 'chefe raro');
  assert.ok([...g.mobs.values()].some(m => m.type === 'neva' && m.raro), 'a Neva continua');
  assert.ok(TIPOS_CHEFE.has(FREEZA_TERCEIRA));
  assert.ok(CHEFES_TESTE.some(b => b.type === FREEZA_TERCEIRA && b.area === AREA), 'God Mode');
  assert.ok(TEMPO_CHEFE_RARO.freezaTerceira.minimo > TEMPO_CHEFE_RARO.neva.maximo, 'mais raro que a Neva');
  assert.equal(mobStats(FREEZA_TERCEIRA, AREA).name, 'Freeza 3ª Forma BOSS');
});

test('derruba as 4 peças do set da Força Freeza, com as chances do Freeza BOSS', () => {
  const drops = Object.fromEntries(dropsEspecificos(FREEZA_TERCEIRA).map(d => [d.id ?? d.item ?? d[0], d]));
  const freeza = Object.fromEntries(dropsEspecificos('freezaBoss').map(d => [d.id ?? d.item ?? d[0], d]));
  for (const id of ['armadura-freeza', 'botas-freeza', 'capacete-freeza', 'saia-freeza']) {
    assert.ok(drops[id], id + ' cai'); assert.deepEqual(drops[id], freeza[id], id + ' com a mesma chance');
  }
});

test('Chuva de Raios da Morte: aviso, depois 8 raios um atrás do outro; cada um persegue o alvo e acerta', () => {
  const C = CHUVA_RAIOS_MORTE;
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 900 }); p.connected = true;
  g.levar(p, lugar(AREA));
  const m = g.addMob(FREEZA_TERCEIRA, p.x + 300, p.y + 250, AREA); m.attackReady = 0;
  p.x = m.x + 250; p.y = m.y; p.seguroAte = 0; p.hp = 1e12;
  g.updateMob(m, .05);
  assert.equal(m.strike?.kind, C.golpe); assert.equal(m.telegraph?.alvoId, p.id);
  const raios = () => g.projectiles.filter(s => s.owner === m.id && s.visual === C.visual);
  assert.equal(raios().length, 0, 'durante o aviso ainda não sai raio');
  const inicio = m.telegraph.until, x0 = m.x, vistos = new Set();
  while (g.time < inicio + C.raios * C.intervalo + .2) { g.time += .05; g.updateMob(m, .05); for (const s of raios()) vistos.add(s.id); }
  assert.equal(vistos.size, C.raios, 'saíram os 8 raios');
  assert.equal(m.x, x0, 'fica parado disparando');
  assert.ok(raios().every(s => s.kind === 'mobKiTarget' && s.alvoId === p.id), 'todos perseguem o alvo');
  const total = raios().reduce((t, s) => t + s.damage, 0);
  assert.ok(Math.abs(total - m.attack * C.danoTotal) < 1e-6, 'dano total = ×' + C.danoTotal + ' o ataque');
  const hp = p.hp; for (let i = 0; i < 80 && raios().length; i++) { p.x += 3; g.tick(.05); }
  assert.ok(p.hp < hp, 'acertou mesmo com o alvo andando');
  const impactos = g.events.filter(e => e.type === 'impactoRaioMorte' && e.alvoId === p.id);
  assert.ok(impactos.length >= 1 && impactos.every(e => e.area === AREA), 'cada acerto deixa a explosão no alvo');
  assert.ok(existsSync(new URL('../public/assets/skills/raio-da-morte/voo.png', import.meta.url)) && existsSync(new URL('../public/assets/skills/raio-da-morte/impacto.png', import.meta.url)), 'arte do raio e do impacto');
  assert.ok(m.especialReady > g.time, 'tem recarga');
});

test('morto no meio da Chuva, os raios que faltavam não saem quando ele renasce', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 900 }); p.connected = true;
  g.levar(p, lugar(AREA));
  const m = g.addMob(FREEZA_TERCEIRA, p.x + 300, p.y + 250, AREA); m.attackReady = 0;
  p.x = m.x + 250; p.y = m.y; p.seguroAte = 0;
  g.updateMob(m, .05); g.time = m.telegraph.until + .01; g.updateMob(m, .05); g.time += .3; g.updateMob(m, .05);
  assert.ok(m.chuvaRaios?.restantes > 0);
  p.x = m.x; p.y = m.y; assert.equal(g.hit(p, m, 1e15), true);
  assert.equal(m.chuvaRaios, null);
});

test('5 folhas próprias (5×4, no tamanho do PNG), com a do especial', async () => {
  for (const [arq, S] of [['parado', 'PARADO'], ['andar', 'PASSO'], ['soco', 'SOCO'], ['ki', 'KI'], ['especial', 'ESPECIAL']]) {
    const f = (await import('../public/art/personagens/freeza-terceira/freeza-terceira-' + arq + '.mjs'))['FREEZA_TERCEIRA_' + S];
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width, f.file); assert.equal(png.readUInt32BE(20), f.height, f.file);
  }
  globalThis.Image ??= class { complete = true; naturalWidth = 1024; };
  const { GOLPE } = await import('../public/art/atlas.mjs');
  assert.ok(GOLPE.freezaTerceira && GOLPE.freezaTerceiraKi && GOLPE.freezaTerceiraEspecial);
  assert.ok(areaPorId(AREA));
});
