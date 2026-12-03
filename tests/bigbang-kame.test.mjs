import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { BIG_BANG_KAME } from '../public/shared/tecnicas/bigbang-kame.mjs';
import { tecnicasDoPerfil, tecnicaDisponivel } from '../public/shared/tecnicas/barra-tecnicas.mjs';
import { FOLHAS_GOKU_VEGETTO } from '../public/art/personagens/goku/goku-vegetto.mjs';
import { DIRECTIONS } from '../public/render/mapa/camera.mjs';
globalThis.Image = class { complete = true; naturalWidth = 1024; };
const { drawGoku } = await import('../public/art/personagens/goku/goku.mjs');
const { art } = await import('../public/art/assets.mjs');

// Big Bang Kamehameha (Pedro, 03/12/2026): só na forma Vegetto, ×45 do ataque, 75 Ki, 18 s, persegue o alvo, só dano.
function cena(forma = 'vegito', vocacao = 'goku') {
  const g = new Game({ now: 1000, populate: false, randomCombat: () => .5 });
  const p = g.addPlayer('p', 'Goku', { level: 900, vocacao });
  g.levar(p, lugar('inicial')); p.x += 300; p.seguroAte = 0; p.autoHeal = false; p.forma = forma;
  const m = g.addMob('melee', p.x + 200, p.y, p.area); m.hp = m.maxHp = 1e12; m.speed = 0; m.attackReady = Infinity;
  p.targetId = m.id; p.ki = p.stats.ki;
  return { g, p, m };
}
const passar = (g, s) => { for (let i = 0; i < Math.round(s / .02); i++) g.tick(.02); };

test('só na forma Vegetto: custa 75 Ki, recarga de 18 s e recusa fora da forma', () => {
  assert.deepEqual([BIG_BANG_KAME.dano, BIG_BANG_KAME.custo, BIG_BANG_KAME.recarga, BIG_BANG_KAME.nivel], [45, 75, 18, CONFIG.skills.vegito]);
  for (const forma of ['base', 'ssj4', 'gogeta']) assert.equal(cena(forma).g.cast(cena(forma).p, 'bigBangKame').ok, false, forma);
  assert.equal(cena('base', 'vegeta').g.cast(cena('base', 'vegeta').p, 'bigBangKame').ok, false);
  const { g, p } = cena(), ki = p.ki;
  assert.equal(g.cast(p, 'bigBangKame').ok, true);
  assert.equal(ki - p.ki, 75);
  assert.ok(p.charge?.bigBangKame);
  assert.equal(g.cast(p, 'bigBangKame').ok, false, 'recarga');
  assert.ok(Math.abs(p.bigBangKameReady - g.time - 18) < 1e-9);
});

test('carrega, dispara a esfera, persegue o alvo e acerta ×45 do ataque', () => {
  const { g, p, m } = cena();
  const ataque = p.stats.attack;
  g.cast(p, 'bigBangKame');
  passar(g, BIG_BANG_KAME.carga + .05);
  const s = g.projectiles.find(x => x.kind === 'bigBangKame');
  assert.ok(s, 'esfera saiu');
  assert.ok(p.bigBangKameLancado);
  m.x += 60; m.y += 40;   // o alvo anda: a esfera vai atrás
  const hp = m.hp;
  passar(g, 1);
  assert.ok(s.impactoEm !== undefined, 'acertou');
  const esperado = Math.round(ataque * 45 * 100 / (100 + m.defesa * 3));
  assert.ok(Math.abs((hp - m.hp) - esperado) <= 2, (hp - m.hp) + ' ≈ ' + esperado);
  passar(g, BIG_BANG_KAME.impacto + .1);
  assert.equal(g.projectiles.some(x => x.kind === 'bigBangKame'), false, 'some depois do impacto');
});

test('aparece na aba Técnicas só do Goku e só disponível no Vegetto', () => {
  assert.ok(tecnicasDoPerfil('goku').some(t => t.id === 'skill:bigBangKame'));
  assert.ok(!tecnicasDoPerfil('vegeta').some(t => t.id === 'skill:bigBangKame'));
  const base = { vocacao: 'goku', level: 900, ki: 3000, stats: { ki: 3000 } };
  assert.equal(tecnicaDisponivel('skill:bigBangKame', { ...base, forma: 'vegito' }), true);
  assert.equal(tecnicaDisponivel('skill:bigBangKame', { ...base, forma: 'gogeta' }), false);
  assert.equal(tecnicaDisponivel('skill:bigBangKame', { ...base, forma: 'vegito', bigBangKameRemaining: 3 }), false);
});

test('pose do Vegetto: carga nas colunas 0–2 e disparo na 3, nas oito direções', () => {
  for (const facing of DIRECTIONS) for (const [dados, coluna] of [
    [{ charge: { bigBangKame: true, started: 10 } }, 0], [{ charge: { bigBangKame: true, started: 10 - BIG_BANG_KAME.carga * .5 } }, 1],
    [{ charge: { bigBangKame: true, started: 10 - BIG_BANG_KAME.carga * .9 } }, 2], [{ bigBangKameLancado: { started: 9.9 } }, 3]]) {
    const desenhos = [], c = { save() {}, restore() {}, translate() {}, scale() {}, drawImage(...a) { desenhos.push(a); } };
    assert.ok(drawGoku(c, { forma: 'vegito', transformed: true, facing, ...dados }, { x: 0, y: 0 }, 10, null));
    const [folha] = FOLHAS_GOKU_VEGETTO.bigbang;
    assert.equal(desenhos[0][0], art.gokuVegettoBigbang, facing.label);
    const linha = folha.frames.find(l => l.some(q => q[0] === desenhos[0][1] && q[1] === desenhos[0][2]));
    assert.equal(linha.findIndex(q => q[0] === desenhos[0][1] && q[1] === desenhos[0][2]), coluna, facing.label + ' coluna ' + coluna);
  }
});
