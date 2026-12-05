import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { PURIFICADOR } from '../public/shared/tecnicas/purificador.mjs';
import { tecnicasDoPerfil, tecnicaDisponivel } from '../public/shared/tecnicas/barra-tecnicas.mjs';

// Purificador de Almas (Pedro, 02/12/2026): só na forma Gogeta, ×35 do ataque, 60 Ki, 15 s, persegue o alvo, só dano.
function cena(forma = 'gogeta', vocacao = 'goku') {
  const g = new Game({ now: 1000, populate: false, randomCombat: () => .5 });
  const p = g.addPlayer('p', 'Goku', { level: 800, vocacao });
  g.levar(p, lugar('inicial')); p.x += 300; p.seguroAte = 0; p.autoHeal = false; p.forma = forma;
  const m = g.addMob('melee', p.x + 200, p.y, p.area); m.hp = m.maxHp = 1e12; m.speed = 0; m.attackReady = Infinity;
  p.targetId = m.id; p.ki = p.stats.ki;
  return { g, p, m };
}
const passar = (g, s) => { for (let i = 0; i < Math.round(s / .02); i++) g.tick(.02); };

test('só na forma Gogeta: custa 60 Ki, recarga de 15 s e recusa fora da forma', () => {
  assert.deepEqual([PURIFICADOR.dano, PURIFICADOR.custo, PURIFICADOR.recarga, PURIFICADOR.nivel], [35, 60, 15, CONFIG.skills.gogeta]);
  for (const forma of ['base', 'ssj4', 'vegito']) assert.equal(cena(forma).g.cast(cena(forma).p, 'purificador').ok, false, forma);
  assert.equal(cena('base', 'vegeta').g.cast(cena('base', 'vegeta').p, 'purificador').ok, false);
  const { g, p } = cena(), ki = p.ki;
  assert.equal(g.cast(p, 'purificador').ok, true);
  assert.equal(ki - p.ki, 60);
  assert.ok(p.charge?.purificador);
  assert.equal(g.cast(p, 'purificador').ok, false, 'recarga');
  assert.ok(Math.abs(p.purificadorReady - g.time - 15) < 1e-9);
});

test('carrega, lança a esfera, persegue o alvo e acerta ×35 do ataque', () => {
  const { g, p, m } = cena();
  const ataque = p.stats.attack;
  g.cast(p, 'purificador');
  passar(g, PURIFICADOR.carga + .05);
  const s = g.projectiles.find(x => x.kind === 'purificador');
  assert.ok(s, 'esfera saiu');
  assert.ok(p.purificadorLancado);
  m.x += 60; m.y += 40;   // o alvo anda: a esfera vai atrás
  const hp = m.hp;
  passar(g, 1);
  assert.ok(s.impactoEm !== undefined, 'acertou');
  const esperado = Math.round(ataque * 35 * 100 / (100 + m.defesa * 3));
  assert.ok(Math.abs((hp - m.hp) - esperado) <= 2, (hp - m.hp) + ' ≈ ' + esperado);
  passar(g, PURIFICADOR.impacto + .1);
  assert.equal(g.projectiles.some(x => x.kind === 'purificador'), false, 'some depois do impacto');
});

test('aparece na aba Técnicas só do Goku e só disponível no Gogeta', () => {
  assert.ok(tecnicasDoPerfil('goku').some(t => t.id === 'skill:purificador'));
  assert.ok(!tecnicasDoPerfil('vegeta').some(t => t.id === 'skill:purificador'));
  const base = { vocacao: 'goku', level: 800, ki: 3000, stats: { ki: 3000 } };
  assert.equal(tecnicaDisponivel('skill:purificador', { ...base, forma: 'gogeta' }), true);
  assert.equal(tecnicaDisponivel('skill:purificador', { ...base, forma: 'ssj4' }), false);
  assert.equal(tecnicaDisponivel('skill:purificador', { ...base, forma: 'gogeta', purificadorRemaining: 3 }), false);
});
