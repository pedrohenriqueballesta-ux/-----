import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar, areaPorId } from '../public/shared/nucleo/config.mjs';
import { CHEFES_TESTE, TIPOS_CHEFE, TEMPO_CHEFE_RARO, mobStats } from '../public/shared/nucleo/enemies.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { FREEZA_TERCEIRA, CHUVA_RAIOS_MORTE, SUPERNOVA_TERCEIRA } from '../public/shared/sistemas/freeza-terceira.mjs';
import { abrirHunts } from './_instancias.mjs';

// Freeza 3ª Forma (Pedro, 09/12/2026): chefe raro novo da Cratera de Nail (hunt do Piccolo Daimaoh), mais raro que a
// Neva, derruba o set da Força Freeza e tem a Chuva de Raios da Morte: 8 raios em 2 s, cada um persegue o alvo.
const AREA = 'norte';

test('chefe raro da Cratera de Nail, separado da Neva, mais raro que ela e no God Mode', () => {
  const g = abrirHunts(new Game({ now: 1000 })), f = [...g.mobs.values()].filter(m => m.type === FREEZA_TERCEIRA);
  assert.equal(f.length, 1); assert.equal(f[0].area, AREA); assert.ok(f[0].raro, 'chefe raro');
  assert.ok([...g.mobs.values()].some(m => m.type === 'neva' && m.raro), 'a Neva continua');
  assert.ok(TIPOS_CHEFE.has(FREEZA_TERCEIRA));
  assert.ok(CHEFES_TESTE.some(b => b.type === FREEZA_TERCEIRA && b.area === AREA), 'God Mode');
  assert.ok(TEMPO_CHEFE_RARO.freezaTerceira.minimo > TEMPO_CHEFE_RARO.neva.maximo, 'mais raro que a Neva');
  assert.equal(mobStats(FREEZA_TERCEIRA, AREA).name, 'Freeza 3ª Forma BOSS');
});

// Pedro, 10/12/2026: a chance da peça acompanha a força da forma. O 3ª Forma, mais forte, fica como estava; o Freeza
// BOSS derruba 10% menos.
test('derruba as 4 peças do set da Força Freeza; o Freeza BOSS, mais fraco, derruba 10% menos', () => {
  const chance = tipo => Object.fromEntries(dropsEspecificos(tipo).map(d => [d.id ?? d.item ?? d[0], d.chance ?? d.fracaoLoot ?? d[1]]));
  const drops = chance(FREEZA_TERCEIRA), freeza = chance('freezaBoss');
  // Chances reais por abate (tabela × escala de chefe .45 de calibrarDrops).
  const esperado = { 'armadura-freeza': .09, 'botas-freeza': .108, 'capacete-freeza': .1125, 'saia-freeza': .099 };
  for (const [id, c] of Object.entries(esperado)) {
    assert.ok(Math.abs(drops[id] - c) < 1e-9, id + ' no 3ª Forma continua ' + c);
    assert.ok(Math.abs(freeza[id] - c * 0.9) < 1e-9, id + ' no Freeza BOSS: 10% mais difícil');
  }
});

test('o Freeza 3ª Forma é mais forte que o Freeza BOSS (~10%), sem passar do nível da hunt', () => {
  const t = mobStats(FREEZA_TERCEIRA, AREA), b = mobStats('freezaBoss', 'vegeta-cratera');
  for (const k of ['hp', 'attack', 'xp']) assert.ok(Math.abs(t[k] / b[k] - 1.1) < 0.001, k);
  assert.ok(t.defesa > b.defesa); assert.equal(t.level, 690);
  assert.ok(t.hp > 2 * mobStats('neva', AREA).hp, 'muito acima da Neva');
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

test('6 folhas próprias (5×4, no tamanho do PNG), com a do especial e a da Supernova', async () => {
  for (const [arq, S] of [['parado', 'PARADO'], ['andar', 'PASSO'], ['soco', 'SOCO'], ['ki', 'KI'], ['especial', 'ESPECIAL'], ['supernova', 'SUPERNOVA']]) {
    const f = (await import('../public/art/personagens/freeza-terceira/freeza-terceira-' + arq + '.mjs'))['FREEZA_TERCEIRA_' + S];
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width, f.file); assert.equal(png.readUInt32BE(20), f.height, f.file);
  }
  globalThis.Image ??= class { complete = true; naturalWidth = 1024; };
  const { GOLPE } = await import('../public/art/atlas.mjs');
  assert.ok(GOLPE.freezaTerceira && GOLPE.freezaTerceiraKi && GOLPE.freezaTerceiraEspecial && GOLPE.freezaTerceiraSupernova);
  assert.ok(areaPorId(AREA));
});

// Supernova (Pedro, 09/12/2026): recarga própria; a bola persegue o alvo e explode em área.
function cenaSupernova() {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'Goku', { level: 900 }); p.connected = true; g.levar(p, lugar(AREA));
  const m = g.addMob(FREEZA_TERCEIRA, p.x + 300, p.y + 250, AREA); m.attackReady = 0;
  p.x = m.x + 300; p.y = m.y; p.seguroAte = 0; p.hp = 1e12;
  return { g, p, m };
}
test('Supernova: não é o primeiro golpe; depois carrega com o dedo erguido e a bola persegue o alvo', () => {
  const S = SUPERNOVA_TERCEIRA, { g, p, m } = cenaSupernova();
  g.updateMob(m, .05);
  assert.equal(m.strike?.kind, CHUVA_RAIOS_MORTE.golpe, 'o primeiro especial é a Chuva');
  assert.ok(m.supernovaReady >= g.time + S.primeira - .1, 'a Supernova espera um pouco antes da primeira');
  m.telegraph = null; m.strike = null; m.chuvaRaios = null; m.attackReady = 0; m.especialReady = g.time + 99; m.supernovaReady = 0;
  g.updateMob(m, .05);
  assert.equal(m.strike?.kind, S.golpe); assert.ok(m.telegraph?.supernovaTerceira); assert.equal(m.telegraph.alvoId, p.id);
  assert.ok(Math.abs(m.telegraph.until - g.time - S.carga) < 1e-9, 'carga');
  assert.ok(m.supernovaReady > g.time + S.recarga, 'recarga própria');
  const bolas = () => g.projectiles.filter(s => s.owner === m.id && s.visual === S.visual);
  assert.equal(bolas().length, 0, 'na carga a bola ainda não saiu');
  const solta = m.telegraph.until; while (g.time < solta + .01) { g.time += .05; g.updateMob(m, .05); }
  assert.equal(bolas().length, 1); const b = bolas()[0];
  assert.equal(b.kind, 'mobKiTarget'); assert.equal(b.alvoId, p.id);
  assert.ok(Math.abs(b.damage - m.attack * S.dano) < 1e-6);
  const hp = p.hp; for (let i = 0; i < 80 && bolas().length; i++) { p.x += 3; g.tick(.05); }
  assert.ok(p.hp < hp, 'acertou mesmo com o alvo andando');
  assert.ok(g.events.some(e => e.type === 'impactoSupernovaTerceira' && e.alvoId === p.id && e.radius === S.raio), 'explosão no alvo');
  assert.ok(existsSync(new URL('../public/assets/skills/supernova-terceira/explosao.png', import.meta.url)), 'arte da explosão');
});
// Hunt instanciada (10/12/2026): outro jogador perto do alvo está em outra cópia da hunt e não é atingido.
test('Supernova: a explosão acerta o alvo e não atravessa para a cópia de outro jogador', () => {
  const S = SUPERNOVA_TERCEIRA, { g, p, m } = cenaSupernova();
  const perto = g.addPlayer('q', 'Goku', { level: 900 }); perto.connected = true; g.levar(perto, lugar(AREA));
  const longe = g.addPlayer('r', 'Goku', { level: 900 }); longe.connected = true; g.levar(longe, lugar(AREA));
  for (const j of [perto, longe]) { j.seguroAte = 0; j.hp = 1e12; }
  perto.x = p.x + S.raio * .5; perto.y = p.y; longe.x = p.x + S.raio * 3; longe.y = p.y;
  g.dispararProjetilMob(m, p.id, { visual: S.visual, damage: 1000, speed: S.velocidade });
  const [hpAlvo, hpPerto, hpLonge] = [p.hp, perto.hp, longe.hp];
  for (let i = 0; i < 60 && g.projectiles.some(s => s.visual === S.visual); i++) g.tick(.05);
  assert.ok(p.hp < hpAlvo, 'o alvo leva dano');
  assert.equal(perto.hp, hpPerto, 'outro jogador perto, mas em outra cópia, não leva');
  assert.equal(longe.hp, hpLonge, 'quem está longe não leva');
});
